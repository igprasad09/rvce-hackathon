import asyncHandler from '../utils/asyncHandler.js';
import prisma from '../config/db.js';
import { broadcast } from '../utils/sseBroadcaster.js';

const WAREHOUSE_CAPACITY = {
  'A4 Bond':   3000,
  'A3 Bond':   1800,
  'Recycled':  2000,
  'Glossy':    1500,
  'Newsprint': 2200,
  'Cardstock': 1200,
};

const DEFAULT_CAPACITY = 2000;
const BASE_LEAD_DAYS = 2;
const OUTLIER_MAX_QTY = 10000; // Guard against fat-fingered test inputs (e.g. 34,588,826)

/**
 * Compute Data Science + Network-aware inventory shortage predictions strictly from real DB shipments.
 */
function buildPredictions(shipments) {
  if (!shipments.length) {
    return {
      items: [],
      summary: {
        criticalCount: 0,
        highCount: 0,
        healthyCount: 0,
        totalRecommendedReams: 0,
        totalShipmentsAnalyzed: 0,
        outliersExcluded: 0,
        generatedAt: new Date().toISOString(),
      },
    };
  }

  const now = Date.now();
  const grouped = new Map();

  for (const s of shipments) {
    const type = s.paperType || 'Unspecified';
    if (!grouped.has(type)) grouped.set(type, []);
    grouped.get(type).push(s);
  }

  let totalOutliersExcluded = 0;
  const items = [];

  for (const [paperType, list] of grouped.entries()) {
    const capacity = WAREHOUSE_CAPACITY[paperType] ?? DEFAULT_CAPACITY;
    const safetyBuffer = Math.round(capacity * 0.25);

    let outboundQty = 0;
    let pendingQty = 0;
    let delayedCount = 0;
    let lostCount = 0;
    let atRiskQty = 0;
    let restockInboundQty = 0;
    let outlierCount = 0;
    let earliestTs = now;
    const orderQuantities = [];

    for (const s of list) {
      const qty = Number(s.quantity) || 0;
      const createdTs = new Date(s.createdAt).getTime();
      if (createdTs < earliestTs) earliestTs = createdTs;

      if (qty <= 0 || qty > OUTLIER_MAX_QTY) {
        outlierCount += 1;
        totalOutliersExcluded += 1;
        continue;
      }

      const isRestock = String(s.shipmentId || '').startsWith('RST-');
      if (isRestock && s.status !== 'LOST') {
        restockInboundQty += qty;
        continue;
      }

      if (s.status === 'DELAYED') {
        delayedCount += 1;
        atRiskQty += qty;
        orderQuantities.push(qty);
      } else if (s.status === 'LOST') {
        lostCount += 1;
        atRiskQty += qty;
        orderQuantities.push(qty);
      } else if (s.status === 'CREATED' || s.status === 'PACKED') {
        // Pending/packed items are queued, not yet consumed outbound
        pendingQty += qty;
      } else {
        // DISPATCHED, IN_TRANSIT, OUT_FOR_DELIVERY, DELIVERED
        outboundQty += qty;
        orderQuantities.push(qty);
      }
    }

    // Rolling history window: minimum 7 days so same-day orders don't inflate daily velocity
    const actualSpanDays = Math.max(1, Math.ceil((now - earliestTs) / 86400000));
    const historyDays = Math.max(7, actualSpanDays);

    // Daily consumption rate strictly from outbound + lost/delayed fulfillment demand
    const consumedDemand = outboundQty + atRiskQty;
    const dailyRate = Math.round(consumedDemand / historyDays);

    // Network delay penalty: delayed/lost shipments increase effective supplier lead time
    const delayPenaltyDays = Number((delayedCount * 1.5 + lostCount * 2.0).toFixed(1));
    const effectiveLeadDays = Number((BASE_LEAD_DAYS + delayPenaltyDays).toFixed(1));

    // Remaining stock = starting capacity + inbound restocks - consumed demand
    const remainingStock = Math.max(0, capacity + restockInboundQty - consumedDemand);
    const stockPct = Math.min(100, Math.round((remainingStock / capacity) * 100));

    const daysLeft = dailyRate > 0
      ? Number((remainingStock / dailyRate).toFixed(1))
      : null;

    // Exact reorder formula: (dailyRate * effectiveLeadDays) + safetyBuffer - remainingStock
    const targetStockAtReorder = Math.round(dailyRate * effectiveLeadDays + safetyBuffer);
    const rawReorder = Math.max(0, targetStockAtReorder - remainingStock);

    let risk = 'LOW';
    if (remainingStock <= safetyBuffer * 0.5 || (daysLeft !== null && daysLeft <= effectiveLeadDays)) {
      risk = 'CRITICAL';
    } else if (remainingStock <= targetStockAtReorder || (daysLeft !== null && daysLeft <= effectiveLeadDays * 2) || atRiskQty > 0) {
      risk = 'HIGH';
    } else if ((daysLeft !== null && daysLeft <= 14) || stockPct <= 60) {
      risk = 'MEDIUM';
    }

    const recommendedReorderQty = rawReorder > 0
      ? Math.ceil(rawReorder / 50) * 50
      : 0;

    // Statistical confidence from sample size & quantity dispersion (coefficient of variation)
    let rateVariancePct = 0;
    if (orderQuantities.length >= 2) {
      const mean = orderQuantities.reduce((a, b) => a + b, 0) / orderQuantities.length;
      const variance = orderQuantities.reduce((acc, q) => acc + (q - mean) ** 2, 0) / orderQuantities.length;
      rateVariancePct = mean > 0 ? Math.round((Math.sqrt(variance) / mean) * 100) : 0;
    }
    const sampleScore = Math.min(45, orderQuantities.length * 9);
    const stabilityPenalty = Math.min(25, Math.round(rateVariancePct * 0.25));
    const confidence = orderQuantities.length > 0
      ? Math.max(40, Math.min(95, 50 + sampleScore - stabilityPenalty))
      : 40;
    const confidenceBasis = orderQuantities.length > 0
      ? `${orderQuantities.length} outbound/at-risk orders · ±${rateVariancePct}% qty variance`
      : 'Insufficient outbound history (pending orders only)';

    // Clear Agentic AI one-line "why"
    const whyParts = [];
    if (delayedCount > 0 || lostCount > 0) {
      whyParts.push(`${atRiskQty} reams delayed/lost in transit (+${delayPenaltyDays}d network lead penalty)`);
    }
    if (daysLeft !== null) {
      whyParts.push(
        daysLeft <= effectiveLeadDays * 2
          ? `Stock (${remainingStock} reams) will run out in ${daysLeft} days at ${dailyRate} reams/day`
          : `${daysLeft} days of stock cover remaining at ${dailyRate} reams/day`
      );
    } else {
      whyParts.push(`${pendingQty} reams pending pick/pack; no outbound consumption yet`);
    }
    if (outlierCount > 0) {
      whyParts.push(`${outlierCount} anomalous row(s) >${OUTLIER_MAX_QTY.toLocaleString()} reams excluded`);
    }

    const formulaText = `(${dailyRate}/day × ${effectiveLeadDays}d lead + ${safetyBuffer} buffer) − ${remainingStock} stock = ${rawReorder > 0 ? `+${recommendedReorderQty}` : '0'} reams`;

    items.push({
      paperType,
      capacity,
      safetyBuffer,
      remainingStock,
      stockPct,
      outboundQty,
      pendingQty,
      atRiskQty,
      delayedCount,
      lostCount,
      restockInboundQty,
      outlierCount,
      shipmentCount: list.length,
      historyDays,
      dailyRate,
      daysLeft,
      baseLeadDays: BASE_LEAD_DAYS,
      delayPenaltyDays,
      effectiveLeadDays,
      targetStockAtReorder,
      risk,
      recommendedReorderQty,
      formulaText,
      confidence,
      confidenceBasis,
      why: whyParts.join(' · '),
    });
  }

  const riskRank = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
  items.sort((a, b) => riskRank[a.risk] - riskRank[b.risk] || (a.daysLeft ?? 999) - (b.daysLeft ?? 999));

  return {
    items,
    summary: {
      criticalCount: items.filter((i) => i.risk === 'CRITICAL').length,
      highCount: items.filter((i) => i.risk === 'HIGH').length,
      healthyCount: items.filter((i) => i.risk === 'LOW' || i.risk === 'MEDIUM').length,
      totalRecommendedReams: items.reduce((acc, i) => acc + i.recommendedReorderQty, 0),
      totalShipmentsAnalyzed: shipments.length,
      outliersExcluded: totalOutliersExcluded,
      generatedAt: new Date().toISOString(),
    },
  };
}

export const getInventoryPredictions = asyncHandler(async (req, res) => {
  const shipments = await prisma.shipment.findMany({
    include: { statusHistory: { orderBy: { timestamp: 'asc' } } },
    orderBy: { updatedAt: 'desc' },
  });

  const forecast = buildPredictions(shipments);
  res.status(200).json({ success: true, data: forecast });
});

export const createRestockOrder = asyncHandler(async (req, res) => {
  const { paperType, quantity, origin, destination, reason } = req.body;

  if (!paperType || !quantity || Number(quantity) < 1) {
    const err = new Error('paperType and a positive quantity are required');
    err.statusCode = 400;
    throw err;
  }

  const shipmentId = `RST-${String(Date.now()).slice(-5)}`;
  const shipment = await prisma.shipment.create({
    data: {
      shipmentId,
      origin: origin || 'Scranton Paper Mill',
      destination: destination || 'Central Warehouse',
      paperType,
      quantity: Number(quantity),
      status: 'CREATED',
      statusHistory: {
        create: {
          status: 'CREATED',
          note: reason || `🤖 Agentic Restock PO: ${quantity} reams`,
        },
      },
    },
    include: { statusHistory: { orderBy: { timestamp: 'asc' } } },
  });

  broadcast({ type: 'shipment.created', data: shipment });
  res.status(201).json({ success: true, data: shipment });
});
