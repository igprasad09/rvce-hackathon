import { useCallback, useEffect, useRef, useState } from 'react';
import { useAtom, useSetAtom } from 'jotai';
import toast from 'react-hot-toast';
import { AlertTriangle, PackagePlus, RefreshCw, CheckCircle2, Clock, Boxes, Bot, ChevronDown, Truck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ConnectionBadge } from '@/components/ConnectionBadge';
import { useShipmentStream } from '@/hooks/useShipmentStream';
import { shipmentsAtom, activityFeedAtom } from '@/atoms/app.atom';
import { api } from '@/lib/api';

const RISK = {
  CRITICAL: { order: 0, label: 'Order now',   badge: 'bg-red-100 text-red-800',         bar: 'bg-red-500',     edge: 'border-l-red-500' },
  HIGH:     { order: 1, label: 'Order soon',  badge: 'bg-amber-100 text-amber-800',     bar: 'bg-amber-500',   edge: 'border-l-amber-500' },
  MEDIUM:   { order: 2, label: 'Keep an eye', badge: 'bg-blue-100 text-blue-800',       bar: 'bg-blue-500',    edge: 'border-l-blue-500' },
  LOW:      { order: 3, label: 'All good',    badge: 'bg-emerald-100 text-emerald-800', bar: 'bg-emerald-500', edge: 'border-l-emerald-500' },
};

const CSS = `
@keyframes rise { from { opacity: 0; transform: translateY(10px) } }
@keyframes grow { from { transform: scaleX(0) } }
.rise { animation: rise .4s ease-out both }
.grow { transform-origin: left; animation: grow .9s cubic-bezier(.2,.8,.2,1) both; transition: width .6s }
@media (prefers-reduced-motion: reduce) { .rise, .grow { animation: none } }
`;

const round = (n) => Math.round(n * 10) / 10;
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function CountUp({ value = 0 }) {
  const [shown, setShown] = useState(0);
  const last = useRef(0);
  useEffect(() => {
    const from = last.current;
    const start = performance.now();
    let id;
    const tick = (now) => {
      const p = Math.max(0, Math.min((now - start) / 700, 1));
      last.current = Math.round(from + (value - from) * (1 - (1 - p) ** 3));
      setShown(last.current);
      if (p < 1) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [value]);
  return shown.toLocaleString('en-IN');
}

function Bar({ label, value, pct, color }) {
  return (
    <div className="grid grid-cols-[6.5rem_1fr_5rem] items-center gap-2 text-xs">
      <span className="text-slate-600">{label}</span>
      <div className="h-3 rounded-full bg-slate-100 overflow-hidden">
        <div className={`grow h-full rounded-full ${color}`} style={{ width: `${Math.min(pct, 100)}%` }} />
      </div>
      <span className="text-right font-semibold text-slate-800">{value}</span>
    </div>
  );
}

function PaperCard({ item, index, busy, onReorder }) {
  const [open, setOpen] = useState(false);
  const risk = RISK[item.risk] ?? RISK.LOW;
  const lasts = item.daysLeft === null ? null : round(item.daysLeft);
  const wait = round(item.effectiveLeadDays);
  const max = Math.max(lasts ?? 0, wait, 1);

  let verdict = 'This paper is not being used right now, so it is not running out.';
  if (lasts !== null) {
    const gap = round(Math.abs(wait - lasts));
    if (lasts < wait) verdict = `If you order today, you could be without this paper for about ${plural(gap, 'day')}.`;
    else if (gap === 0) verdict = 'An order placed today would arrive just as you run out.';
    else verdict = `An order placed today would arrive about ${plural(gap, 'day')} before you run out.`;
  }

  const details = [
    ['Used per day', `${item.dailyRate} reams (last ${item.historyDays} days)`],
    ['Extra backup stock', `${item.safetyBuffer} reams`],
    ['Network delay added', `${item.delayPenaltyDays} days`],
    ['Forecast confidence', `${item.confidence}% (${item.confidenceBasis})`],
    ['Shipments counted', item.shipmentCount],
    ['Sent out', item.outboundQty],
    ['Waiting or packed', item.pendingQty],
    ['Delayed or lost', item.atRiskQty],
    ['Restock on the way', item.restockInboundQty],
  ];

  return (
    <article
      className={`rise bg-white rounded-2xl border border-slate-200 border-l-4 ${risk.edge} p-4 md:p-5 space-y-4`}
      style={{ animationDelay: `${index * 80}ms` }}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-base font-bold text-slate-900">{item.paperType}</h3>
            <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${risk.badge}`}>{risk.label}</span>
            {item.delayPenaltyDays > 0 && (
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800">+{item.delayPenaltyDays} days network delay</span>
            )}
          </div>
          <p className="text-sm text-slate-500 mt-0.5">
            {item.remainingStock.toLocaleString('en-IN')} reams left, out of {item.capacity.toLocaleString('en-IN')}
          </p>
        </div>
        {item.recommendedReorderQty > 0 ? (
          <Button onClick={() => onReorder(item)} disabled={busy} className="w-full sm:w-auto gap-1.5 bg-slate-900 hover:bg-slate-700 text-white active:scale-95 transition">
            <PackagePlus size={15} />
            {busy ? 'Ordering…' : `Order ${item.recommendedReorderQty} reams`}
          </Button>
        ) : (
          <span className="flex items-center gap-1.5 text-sm font-medium text-emerald-700">
            <CheckCircle2 size={16} /> No order needed
          </span>
        )}
      </div>

      <div className="space-y-2">
        <Bar label="Paper lasts" value={lasts === null ? 'Not used' : plural(lasts, 'day')} pct={lasts === null ? 100 : (lasts / max) * 100} color={risk.bar} />
        <Bar label="Delivery takes" value={plural(wait, 'day')} pct={(wait / max) * 100} color="bg-slate-400" />
        <p className="flex items-start gap-2 text-sm text-slate-700 pt-1">
          <Truck size={16} className="shrink-0 mt-0.5 text-slate-400" /> {verdict}
        </p>
        <p className="flex gap-2 text-xs text-slate-700"><Bot size={14} className="shrink-0 text-amber-600" />{item.why}</p>
        <p className="text-[11px] font-mono text-slate-500 bg-slate-50 rounded-lg p-2 break-words">{item.formulaText}</p>
      </div>

      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline">
        {open ? 'Hide details' : 'More details'}
        <ChevronDown size={14} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      <div className={`grid transition-all duration-300 !mt-0 ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 invisible'}`}>
        <div className="overflow-hidden">
          <div className="pt-3 space-y-3">
            <dl className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {details.map(([name, value]) => (
                <div key={name}>
                  <dt className="text-[11px] text-slate-500">{name}</dt>
                  <dd className="text-xs font-semibold text-slate-800">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </article>
  );
}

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
  const [handled, setHandled] = useState({});
  const [checkedAt, setCheckedAt] = useState(null);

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

  // Agent: re-checks stock every 30 seconds while this page is open
  useEffect(() => {
    const id = setInterval(() => {
      api.getInventoryPredictions()
        .then((res) => { if (res?.success) setForecast(res.data); })
        .catch(() => {});
    }, 30000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (forecast) setCheckedAt(new Date());
  }, [forecast]);

  // Refetch only when the shipment count changes (avoids a possible refetch loop)
  const lastCount = useRef(null);
  useEffect(() => {
    if (!forecast || lastCount.current === shipments.length) return;
    const firstLoad = lastCount.current === null;
    lastCount.current = shipments.length;
    if (firstLoad) return;
    api.getInventoryPredictions()
      .then((res) => { if (res?.success) setForecast(res.data); })
      .catch(() => {});
  }, [shipments.length, forecast]);

  const recordAgentAction = (item, po) => {
    setAgentLogs((prev) => [{
      id: `${po.id}-${Date.now()}`,
      timestamp: new Date().toISOString(),
      paperType: item.paperType,
      poId: po.shipmentId,
      qty: po.quantity,
      why: item.why,
      formula: item.formulaText,
    }, ...prev].slice(0, 6));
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
        setHandled((prev) => ({ ...prev, [item.paperType]: true }));
        toast.success(`Order ${res.data.shipmentId} placed (${qty} reams)`);
        await fetchForecast();
      }
    } catch (err) {
      toast.error(err.message || 'Could not place restock order');
    } finally {
      setReorderingType(null);
    }
  };

  const items = forecast?.items ?? [];
  const summary = forecast?.summary ?? {
    criticalCount: 0,
    highCount: 0,
    healthyCount: 0,
    totalRecommendedReams: 0,
    outliersExcluded: 0,
  };
  const drafts = items.filter(
    (i) => (i.risk === 'CRITICAL' || i.risk === 'HIGH') && i.recommendedReorderQty > 0 && !handled[i.paperType]
  );
  const ordering = autoRestocking || reorderingType !== null;
  const approveAll = async () => {
    setAutoRestocking(true);
    for (const item of drafts) await handleReorder(item);
    setAutoRestocking(false);
  };

  const sorted = [...items].sort((a, b) => (RISK[a.risk]?.order ?? 3) - (RISK[b.risk]?.order ?? 3));
  const { criticalCount: critical, highCount: high } = summary;
  const hero = critical > 0
    ? { tone: 'bg-red-50 border-red-200 text-red-900', Icon: AlertTriangle,
        title: `${plural(critical, 'paper type')} may run out before new stock arrives` }
    : high > 0
    ? { tone: 'bg-amber-50 border-amber-200 text-amber-900', Icon: Clock,
        title: `${plural(high, 'paper type')} getting low. Order soon` }
    : { tone: 'bg-emerald-50 border-emerald-200 text-emerald-900', Icon: CheckCircle2,
        title: 'No urgent orders right now' };

  const stats = [
    ['Order now', critical, 'Could run out before delivery', 'text-red-600'],
    ['Order soon', high, 'Stock is getting low', 'text-amber-600'],
    ['Reams to order', summary.totalRecommendedReams, 'Suggested total', 'text-slate-900'],
    ['Doing fine', summary.healthyCount, 'Fine or just watching', 'text-emerald-600'],
  ];

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-slate-50">
      <style>{CSS}</style>
      <header className="bg-white border-b border-slate-200 px-4 py-3 md:px-6 md:py-4 flex items-center justify-between gap-3 flex-wrap shrink-0">
        <div>
          <h1 className="text-lg md:text-xl font-bold text-slate-900">Inventory Predictor <span className="ml-1 align-middle text-xs font-semibold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">CP2</span></h1>
          <p className="text-sm text-slate-500">See which paper will run out, and order more.</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <ConnectionBadge />
          <Button onClick={fetchForecast} variant="outline" size="sm" disabled={loading} className="gap-1.5">
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh
          </Button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-4 md:px-6 md:py-6 space-y-5">
        {error && (
          <div role="alert" className="rise bg-red-50 border border-red-200 rounded-2xl p-4 text-sm text-red-700">
            Could not load the forecast: {error}. Press Refresh to try again.
          </div>
        )}

        {forecast && items.length > 0 && (
          <section className={`rise rounded-2xl border p-4 md:p-5 flex flex-col sm:flex-row sm:items-center gap-3 ${hero.tone}`}>
            <hero.Icon size={28} className="shrink-0" />
            <div className="flex-1">
              <h2 className="text-lg font-bold">{hero.title}</h2>
              <p className="text-sm opacity-80">Compare the two bars on each card. If the paper lasts less time than delivery takes, you are at risk.</p>
            </div>
          </section>
        )}

        {forecast && (
          <section className="rise bg-white rounded-2xl border-2 border-amber-300 p-4 md:p-5 space-y-3">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-slate-900"><Bot size={18} className="text-amber-600" /> Restock agent</h2>
                <p className="text-xs text-slate-500">
                  Checks stock every 30 seconds{checkedAt && `, last at ${checkedAt.toLocaleTimeString('en-IN')}`}. Nothing is ordered until you approve.
                </p>
              </div>
              {drafts.length > 1 && (
                <Button size="sm" onClick={approveAll} disabled={ordering}>Approve all ({drafts.length})</Button>
              )}
            </div>
            {drafts.length === 0 && <p className="text-sm text-slate-600">No draft orders waiting.</p>}
            {drafts.map((item) => (
              <div key={item.paperType} className="rise flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl bg-amber-50 p-3">
                <div className="flex-1">
                  <p className="text-sm font-semibold text-slate-900">Draft order: {item.recommendedReorderQty} reams of {item.paperType}</p>
                  <p className="text-xs text-slate-600">Reason: {item.why}</p>
                  {item.restockInboundQty > 0 && (
                    <p className="text-xs font-semibold text-amber-800">{item.restockInboundQty} reams already on the way. Check before approving.</p>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => handleReorder(item)} disabled={ordering}>Approve</Button>
                  <Button size="sm" variant="outline" disabled={ordering} onClick={() => setHandled((prev) => ({ ...prev, [item.paperType]: true }))}>Skip</Button>
                </div>
              </div>
            ))}
          </section>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {stats.map(([label, value, hint, color]) => (
            <div key={label} className="bg-white rounded-2xl border border-slate-200 p-4">
              <p className="text-sm font-medium text-slate-600">{label}</p>
              <p className={`text-3xl font-bold tabular-nums ${color}`}><CountUp value={value} /></p>
              <p className="text-xs text-slate-400">{hint}</p>
            </div>
          ))}
        </div>

        {loading && !forecast ? (
          [0, 1, 2].map((i) => <div key={i} className="h-40 bg-slate-200/70 rounded-2xl animate-pulse" />)
        ) : items.length === 0 ? (
          !error && (
            <div className="py-16 text-center">
              <Boxes size={32} className="text-slate-300 mx-auto mb-3" />
              <p className="text-sm text-slate-600">No shipments yet. Create one on the Dashboard to see a forecast.</p>
            </div>
          )
        ) : (
          sorted.map((item, i) => (
            <PaperCard key={item.paperType} item={item} index={i} busy={autoRestocking || reorderingType === item.paperType} onReorder={handleReorder} />
          ))
        )}

        {summary.outliersExcluded > 0 && (
          <p className="text-xs text-slate-500">
            Unusual entries: {summary.outliersExcluded} (over 10,000 reams) left out so the forecast stays accurate.
          </p>
        )}

        {agentLogs.length > 0 && (
          <section className="rise bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <h2 className="text-sm font-semibold text-slate-800">Orders placed just now</h2>
            {agentLogs.map((log) => (
              <div key={log.id} className="rise flex items-start gap-2 text-xs">
                <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
                <p className="text-slate-600">
                  <strong className="text-slate-900">{log.qty} reams of {log.paperType}</strong>, order {log.poId}, at {new Date(log.timestamp).toLocaleTimeString('en-IN')}
                  <span className="block">Reason: {log.why}</span>
                  <span className="block font-mono text-[11px] text-slate-400">{log.formula}</span>
                </p>
              </div>
            ))}
          </section>
        )}
      </div>
    </div>
  );
}