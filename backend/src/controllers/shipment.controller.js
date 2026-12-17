import asyncHandler from '../utils/asyncHandler.js';
import prisma from '../config/db.js';
import { addClient, broadcast } from '../utils/sseBroadcaster.js';

const STATUS_VALUES = [
  'CREATED', 'PACKED', 'DISPATCHED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'DELAYED', 'LOST',
];

// Helper: fetch a shipment with its full status history
const findFull = (id) =>
  prisma.shipment.findUnique({
    where: { id },
    include: { statusHistory: { orderBy: { timestamp: 'asc' } } },
  });

// ─── SSE Stream ───────────────────────────────────────────────────────────────

export const streamShipments = (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  res.write(`data: ${JSON.stringify({ type: 'connected' })}\n\n`);
  addClient(res);

  const ping = setInterval(() => {
    try { res.write(': ping\n\n'); } catch { clearInterval(ping); }
  }, 25000);

  req.on('close', () => clearInterval(ping));
};

// ─── Create Shipment ──────────────────────────────────────────────────────────

export const createShipment = asyncHandler(async (req, res) => {
  const { shipmentId, origin, destination, paperType, quantity } = req.body;

  if (!shipmentId || !origin || !destination || !paperType || !quantity) {
    const err = new Error('shipmentId, origin, destination, paperType and quantity are required');
    err.statusCode = 400;
    throw err;
  }

  const existing = await prisma.shipment.findUnique({
    where: { shipmentId: shipmentId.toUpperCase() },
  });
  if (existing) {
    const err = new Error(`Shipment ID "${shipmentId.toUpperCase()}" already exists`);
    err.statusCode = 409;
    throw err;
  }

  const shipment = await prisma.shipment.create({
    data: {
      shipmentId: shipmentId.toUpperCase(),
      origin,
      destination,
      paperType,
      quantity: Number(quantity),
      status: 'CREATED',
      statusHistory: {
        create: { status: 'CREATED', note: 'Shipment created' },
      },
    },
    include: { statusHistory: { orderBy: { timestamp: 'asc' } } },
  });

  broadcast({ type: 'shipment.created', data: shipment });
  res.status(201).json({ success: true, data: shipment });
});

// ─── List All Shipments ───────────────────────────────────────────────────────

export const listShipments = asyncHandler(async (req, res) => {
  const shipments = await prisma.shipment.findMany({
    include: { statusHistory: { orderBy: { timestamp: 'asc' } } },
    orderBy: { updatedAt: 'desc' },
  });
  res.status(200).json({ success: true, data: shipments });
});

// ─── Get Single Shipment ──────────────────────────────────────────────────────

export const getShipment = asyncHandler(async (req, res) => {
  const shipment = await findFull(req.params.id);
  if (!shipment) {
    const err = new Error('Shipment not found');
    err.statusCode = 404;
    throw err;
  }
  res.status(200).json({ success: true, data: shipment });
});

// ─── Update Shipment Status ───────────────────────────────────────────────────

export const updateShipmentStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.body;

  if (!status) {
    const err = new Error('status is required');
    err.statusCode = 400;
    throw err;
  }
  if (!STATUS_VALUES.includes(status)) {
    const err = new Error(`Invalid status. Allowed: ${STATUS_VALUES.join(', ')}`);
    err.statusCode = 400;
    throw err;
  }

  const existing = await findFull(req.params.id);
  if (!existing) {
    const err = new Error('Shipment not found');
    err.statusCode = 404;
    throw err;
  }

  if (existing.status === status) {
    return res.status(200).json({ success: true, data: existing, message: 'Status unchanged' });
  }

  const previousStatus = existing.status;

  // Update status + append history in one transaction
  const [shipment] = await prisma.$transaction([
    prisma.shipment.update({
      where: { id: req.params.id },
      data: {
        status,
        statusHistory: {
          create: { status, note: note || '' },
        },
      },
      include: { statusHistory: { orderBy: { timestamp: 'asc' } } },
    }),
  ]);

  broadcast({ type: 'shipment.updated', data: shipment, previousStatus });
  res.status(200).json({ success: true, data: shipment });
});
