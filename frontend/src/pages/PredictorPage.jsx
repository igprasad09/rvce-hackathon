import { useCallback, useEffect, useState } from 'react';
import { useAtom, useSetAtom } from 'jotai';
import toast from 'react-hot-toast';
import {
  TrendingUp,
  AlertTriangle,
  PackagePlus,
  RefreshCw,
  CheckCircle2,
  Sparkles,
  Clock,
  Boxes,
  Zap,
  Bot,
  Network,
  Calculator,
  Info,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ConnectionBadge } from '@/components/ConnectionBadge';
import { useShipmentStream } from '@/hooks/useShipmentStream';
import { shipmentsAtom, activityFeedAtom } from '@/atoms/app.atom';
import { api } from '@/lib/api';

const RISK_STYLES = {
  CRITICAL: { badge: 'bg-red-50 text-red-700 border-red-200',     bar: 'bg-red-500',     label: 'Critical' },
  HIGH:     { badge: 'bg-amber-50 text-amber-700 border-amber-200', bar: 'bg-amber-500', label: 'High Risk' },
  MEDIUM:   { badge: 'bg-blue-50 text-blue-700 border-blue-200',   bar: 'bg-blue-500',    label: 'Watch' },
  LOW:      { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', bar: 'bg-emerald-500', label: 'Healthy' },
};

export default function PredictorPage() {
  useShipmentStream();

  const [shipments, setShipments] = useAtom(shipmentsAtom);
  const setFeed = useSetAtom(activityFeedAtom);

  const [forecast, setForecast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reorderingType, setReorderingType] = useState(null);
  const [autoRestocking, setAutoRestocking] = useState(false);
  const [agentLogs, setAgentLogs] = useState([]);

  const fetchForecast = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [predRes, shipRes] = await Promise.all([
        api.getInventoryPredictions(),
        api.getShipments().catch(() => null),
      ]);
      if (shipRes?.success) setShipments(shipRes.data);
      if (predRes?.success) setForecast(predRes.data);
    } catch (err) {
      setError(err.message || 'Could not load live inventory predictions');
    } finally {
      setLoading(false);
    }
  }, [setShipments]);

  useEffect(() => {
    fetchForecast();
  }, [fetchForecast]);

  useEffect(() => {
    if (!forecast) return;
    if (shipments.length !== forecast.summary?.totalShipmentsAnalyzed) {
      api.getInventoryPredictions()
        .then((res) => { if (res?.success) setForecast(res.data); })
        .catch(() => {});
    }
  }, [shipments.length, forecast]);

  const recordAgentAction = (item, poShipment) => {
    setAgentLogs((prev) => [
      {
        id: `${poShipment.id}-${Date.now()}`,
        timestamp: new Date().toISOString(),
        paperType: item.paperType,
        poId: poShipment.shipmentId,
        qty: poShipment.quantity,
        why: item.why,
        formula: item.formulaText,
      },
      ...prev,
    ].slice(0, 6));
  };

  const handleReorder = async (item) => {
    const qty = item.recommendedReorderQty || 200;
    setReorderingType(item.paperType);
    try {
      const res = await api.createRestockOrder({
        paperType: item.paperType,
        quantity: qty,
        reason: `🤖 Agentic PO: ${item.why}`,
      });
      if (res?.success && res.data) {
        setShipments((prev) => [res.data, ...prev]);
        setFeed((prev) => [{
          id: `${res.data.id}-restock`,
          shipmentId: res.data.shipmentId,
          previousStatus: null,
          newStatus: res.data.status,
          note: `🤖 Agentic PO ${res.data.shipmentId}: +${qty} reams (${item.paperType})`,
          timestamp: new Date().toISOString(),
        }, ...prev].slice(0, 50));
        recordAgentAction(item, res.data);
        toast.success(`PO ${res.data.shipmentId} created (+${qty} reams)`);
        await fetchForecast();
      }
    } catch (err) {
      toast.error(err.message || 'Could not place restock order');
    } finally {
      setReorderingType(null);
    }
  };

  const handleAutoRestockAll = async () => {
    const actionable = (forecast?.items ?? []).filter(
      (i) => (i.risk === 'CRITICAL' || i.risk === 'HIGH') && i.recommendedReorderQty > 0
    );
    if (actionable.length === 0) {
      toast('No shortages requiring auto-restock.');
      return;
    }
    setAutoRestocking(true);
    try {
      let placed = 0;
      for (const item of actionable) {
        const res = await api.createRestockOrder({
          paperType: item.paperType,
          quantity: item.recommendedReorderQty,
          reason: `🤖 Auto-Restock PO: ${item.why}`,
        });
        if (res?.success && res.data) {
          placed += 1;
          setShipments((prev) => [res.data, ...prev]);
          recordAgentAction(item, res.data);
        }
      }
      await fetchForecast();
      toast.success(`Agent created ${placed} purchase order(s)`);
    } catch (err) {
      toast.error(err.message || 'Auto-restock failed');
    } finally {
      setAutoRestocking(false);
    }
  };

  const items = forecast?.items ?? [];
  const summary = forecast?.summary ?? {
    criticalCount: 0,
    highCount: 0,
    healthyCount: 0,
    totalRecommendedReams: 0,
    totalShipmentsAnalyzed: 0,
    outliersExcluded: 0,
  };
  const actionableCount = items.filter(
    (i) => (i.risk === 'CRITICAL' || i.risk === 'HIGH') && i.recommendedReorderQty > 0
  ).length;

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Header */}
      <header className="bg-white border-b border-slate-100 px-4 py-3 md:px-6 md:py-4 flex items-center gap-3 flex-wrap shrink-0">
        <div className="w-9 h-9 bg-amber-50 rounded-xl flex items-center justify-center shrink-0">
          <TrendingUp size={18} className="text-amber-600" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-base md:text-lg font-bold text-slate-900">Inventory Predictor</h1>
            <span className="text-[10px] font-semibold uppercase tracking-wider bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
              CP2
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Data Science forecast · Network lead-time triage · Agentic restock
          </p>
        </div>

        <div className="ml-auto flex items-center gap-2 flex-wrap">
          <ConnectionBadge />
          {actionableCount > 0 && (
            <Button
              onClick={handleAutoRestockAll}
              size="sm"
              disabled={autoRestocking}
              className="bg-amber-600 hover:bg-amber-700 text-white border-0 gap-1.5"
            >
              <Zap size={13} />
              {autoRestocking ? 'Creating POs…' : `Auto-Restock (${actionableCount})`}
            </Button>
          )}
          <Button
            onClick={fetchForecast}
            variant="outline"
            size="sm"
            disabled={loading}
            className="gap-1.5"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            Refresh
          </Button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-4 md:px-6 md:py-6 space-y-5">
        {/* Error state */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start gap-3">
            <AlertTriangle size={16} className="text-red-500 mt-0.5 shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-medium text-red-700">Failed to load live inventory predictions</p>
              <p className="text-xs text-red-600 mt-0.5">{error}</p>
            </div>
            <Button variant="outline" size="sm" onClick={fetchForecast} className="gap-1.5 shrink-0">
              <RefreshCw size={12} /> Retry
            </Button>
          </div>
        )}

        {/* Outlier / Data-hygiene banner */}
        {summary.outliersExcluded > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 flex items-start gap-2.5 text-xs text-amber-800">
            <Info size={15} className="text-amber-600 shrink-0 mt-0.5" />
            <span>
              <strong>Data Hygiene Guard:</strong> Excluded {summary.outliersExcluded} anomalous DB shipment row(s) with quantity &gt; 10,000 reams so a bad test entry does not distort daily consumption rates.
            </span>
          </div>
        )}

        {/* Multi-grade tip when DB has < 3 grades */}
        {!loading && items.length > 0 && items.length < 3 && (
          <div className="bg-blue-50 border border-blue-200 rounded-2xl p-3.5 flex items-start gap-2.5 text-xs text-blue-800">
            <Info size={15} className="text-blue-600 shrink-0 mt-0.5" />
            <span>
              Currently showing <strong>{items.length}</strong> paper grade(s) found in your PostgreSQL database. Create shipments for other grades (e.g. <strong>A3 Bond</strong>, <strong>Glossy</strong>, <strong>Recycled</strong>, <strong>Cardstock</strong>) on the Dashboard to view a multi-grade mix of Critical, High-Risk, and Healthy stock.
            </span>
          </div>
        )}

        {/* Summary KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white rounded-2xl border border-red-100 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-slate-500">Critical Shortages</span>
              <AlertTriangle size={15} className="text-red-500" />
            </div>
            <p className="text-2xl font-bold text-red-600">{summary.criticalCount}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Days left ≤ lead time</p>
          </div>

          <div className="bg-white rounded-2xl border border-amber-100 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-slate-500">High-Risk Grades</span>
              <Clock size={15} className="text-amber-500" />
            </div>
            <p className="text-2xl font-bold text-amber-600">{summary.highCount}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Below reorder threshold</p>
          </div>

          <div className="bg-white rounded-2xl border border-blue-100 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-slate-500">Recommended Restock</span>
              <PackagePlus size={15} className="text-blue-600" />
            </div>
            <p className="text-2xl font-bold text-blue-600">{summary.totalRecommendedReams.toLocaleString()}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Reams across risky grades</p>
          </div>

          <div className="bg-white rounded-2xl border border-emerald-100 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-slate-500">Healthy / Watch</span>
              <CheckCircle2 size={15} className="text-emerald-600" />
            </div>
            <p className="text-2xl font-bold text-emerald-600">{summary.healthyCount}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">{summary.totalShipmentsAnalyzed} DB shipments analyzed</p>
          </div>
        </div>

        {/* Predictions List */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="px-4 py-3.5 md:px-5 border-b border-slate-100 flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Sparkles size={15} className="text-amber-500" />
              <h2 className="text-sm font-semibold text-slate-800">Shortage Forecast &amp; Restock Recommendations</h2>
            </div>
            <span className="text-xs text-slate-400">Formula: (rate × lead + buffer) − stock</span>
          </div>

          {loading && !forecast ? (
            <div className="p-5 space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-24 bg-slate-100 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center px-4">
              <Boxes size={28} className="text-slate-300 mx-auto mb-3" />
              <p className="text-sm font-medium text-slate-600">No shipment data in database yet</p>
              <p className="text-xs text-slate-400 mt-1">
                Create shipments on the Dashboard to generate live inventory shortage predictions.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {items.map((item) => {
                const style = RISK_STYLES[item.risk] ?? RISK_STYLES.LOW;
                const canReorder = item.recommendedReorderQty > 0;
                const isBusy = reorderingType === item.paperType;

                return (
                  <div key={item.paperType} className="p-4 md:p-5 space-y-3 hover:bg-slate-50/50 transition-colors">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0 mt-0.5">
                          <Boxes size={15} className="text-slate-600" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold text-slate-900">{item.paperType}</span>
                            <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${style.badge}`}>
                              {style.label}
                            </span>
                            {item.delayPenaltyDays > 0 && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                                <Network size={10} /> +{item.delayPenaltyDays}d network delay
                              </span>
                            )}
                            <span className="text-[11px] text-slate-500">
                              <strong>{item.confidence}%</strong> confidence ({item.confidenceBasis})
                            </span>
                          </div>

                          {/* Agentic AI one-line "why" */}
                          <p className="text-xs text-slate-700 mt-1 flex items-start gap-1.5">
                            <Bot size={13} className="text-amber-600 shrink-0 mt-0.5" />
                            <span>{item.why}</span>
                          </p>
                        </div>
                      </div>

                      {canReorder ? (
                        <Button
                          size="sm"
                          onClick={() => handleReorder(item)}
                          disabled={isBusy}
                          className="w-full sm:w-auto shrink-0 bg-blue-600 hover:bg-blue-700 text-white border-0 gap-1.5"
                        >
                          <PackagePlus size={14} />
                          {isBusy ? 'Ordering…' : `Reorder +${item.recommendedReorderQty} reams`}
                        </Button>
                      ) : (
                        <span className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg self-start shrink-0">
                          No restock needed
                        </span>
                      )}
                    </div>

                    {/* Stock progress bar + Formula + Real DB counts */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs text-slate-500 flex-wrap gap-1">
                        <span>
                          Stock: <strong className="text-slate-800">{item.remainingStock.toLocaleString()}</strong> / {item.capacity.toLocaleString()} reams ({item.stockPct}%) · Safety buffer: {item.safetyBuffer}
                        </span>
                        <span className="font-medium text-slate-700">
                          {item.daysLeft !== null ? `~${item.daysLeft} days left` : 'No outbound burn'} · {item.dailyRate} reams/day ({item.historyDays}d window)
                        </span>
                      </div>

                      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${style.bar}`}
                          style={{ width: `${item.stockPct}%` }}
                        />
                      </div>

                      {/* Visible reorder formula */}
                      <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-600 bg-slate-50 border border-slate-100 rounded-lg px-2.5 py-1.5 overflow-x-auto">
                        <Calculator size={12} className="text-slate-400 shrink-0" />
                        <span className="whitespace-nowrap">{item.formulaText}</span>
                      </div>

                      <div className="flex items-center gap-3 flex-wrap text-[11px] text-slate-400">
                        <span>DB Shipments: <strong className="text-slate-600">{item.shipmentCount}</strong></span>
                        <span>Outbound: <strong className="text-slate-600">{item.outboundQty}</strong></span>
                        <span>Pending/Packed: <strong className="text-slate-600">{item.pendingQty}</strong></span>
                        <span>Effective Lead: <strong className="text-slate-600">{item.effectiveLeadDays}d</strong></span>
                        {item.atRiskQty > 0 && (
                          <span className="text-red-600 font-medium">Delayed/Lost: {item.atRiskQty}</span>
                        )}
                        {item.restockInboundQty > 0 && (
                          <span className="text-emerald-600 font-medium">Restock Inbound: +{item.restockInboundQty}</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Agentic AI Purchase Order Log */}
        {agentLogs.length > 0 && (
          <div className="bg-white rounded-2xl border border-amber-100 shadow-sm overflow-hidden">
            <div className="px-4 py-3 md:px-5 border-b border-amber-100 bg-amber-50/40 flex items-center gap-2">
              <Bot size={15} className="text-amber-600" />
              <h3 className="text-sm font-semibold text-slate-800">Agentic AI Restock Log</h3>
            </div>
            <div className="divide-y divide-slate-100">
              {agentLogs.map((log) => (
                <div key={log.id} className="px-4 py-3 md:px-5 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-semibold text-slate-800">
                      Dispatched PO <span className="font-mono text-blue-700">{log.poId}</span> · +{log.qty} reams ({log.paperType})
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {new Date(log.timestamp).toLocaleTimeString('en-IN')}
                    </span>
                  </div>
                  <p className="text-slate-500">{log.why}</p>
                  <p className="font-mono text-[11px] text-slate-400">{log.formula}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
