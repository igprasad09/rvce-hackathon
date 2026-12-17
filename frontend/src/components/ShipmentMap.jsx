import { useEffect, useState } from 'react';
import { useAtomValue, useSetAtom } from 'jotai';
import { MapPin, Navigation, Package, Truck, CheckCircle2, AlertTriangle } from 'lucide-react';
import { shipmentsAtom, selectedShipmentAtom } from '@/atoms/app.atom';
import { StatusBadge } from '@/components/ui/StatusBadge';

const STAGE_BY_STATUS = {
  CREATED:          { pct: 8,   point: { x: 70,  y: 125 }, location: 'Origin Hub · Awaiting Pack',       color: '#64748b' },
  PACKED:           { pct: 24,  point: { x: 145, y: 90  }, location: 'Origin Warehouse · Packed & Ready', color: '#0891b2' },
  DISPATCHED:       { pct: 42,  point: { x: 225, y: 66  }, location: 'Departed Origin Facility',          color: '#4f46e5' },
  IN_TRANSIT:       { pct: 64,  point: { x: 325, y: 82  }, location: 'Highway Corridor · In Transit',     color: '#2563eb' },
  OUT_FOR_DELIVERY: { pct: 84,  point: { x: 425, y: 110 }, location: 'Destination City · Out for Delivery', color: '#7c3aed' },
  DELIVERED:        { pct: 100, point: { x: 510, y: 78  }, location: 'Delivered at Destination',          color: '#059669' },
  DELAYED:          { pct: 55,  point: { x: 285, y: 70  }, location: 'Transit Checkpoint · Delayed',      color: '#d97706' },
  LOST:             { pct: 48,  point: { x: 255, y: 67  }, location: 'Last Ping · Signal Lost',           color: '#dc2626' },
};

export function ShipmentMap() {
  const shipments   = useAtomValue(shipmentsAtom);
  const selected    = useAtomValue(selectedShipmentAtom);
  const setSelected = useSetAtom(selectedShipmentAtom);

  const [activeId, setActiveId] = useState('');

  useEffect(() => {
    if (selected?.shipmentId) {
      setActiveId(selected.shipmentId);
    } else if (shipments.length > 0 && !shipments.some((s) => s.shipmentId === activeId)) {
      setActiveId(shipments[0].shipmentId);
    }
  }, [selected, shipments, activeId]);

  const current = shipments.find((s) => s.shipmentId === activeId) || shipments[0] || null;
  const stage   = current ? (STAGE_BY_STATUS[current.status] ?? STAGE_BY_STATUS.CREATED) : null;
  const isAlert = current?.status === 'DELAYED' || current?.status === 'LOST';

  return (
    <section className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 md:px-5 md:py-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center gap-2 sm:justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
            <Navigation size={14} className="text-blue-600" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-800">Product Location Map</h2>
            <p className="text-[11px] text-slate-400">Visual route & live product checkpoint</p>
          </div>
        </div>

        {shipments.length > 0 && (
          <div className="flex items-center gap-2">
            <select
              value={current?.shipmentId || ''}
              onChange={(e) => setActiveId(e.target.value)}
              aria-label="Select shipment for map"
              className="w-full sm:w-56 px-2.5 py-1.5 text-xs font-medium border border-slate-200 rounded-lg bg-slate-50 text-slate-700 outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
            >
              {shipments.map((s) => (
                <option key={s.id ?? s.shipmentId} value={s.shipmentId}>
                  {s.shipmentId} · {s.origin} → {s.destination}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Map Body */}
      {!current ? (
        <div className="py-12 text-center px-4">
          <MapPin size={22} className="text-slate-300 mx-auto mb-2" />
          <p className="text-xs text-slate-400">Add a shipment to see its route and current location on the map.</p>
        </div>
      ) : (
        <div className="p-4 md:p-5 space-y-3">
          {/* Stylized Route Map Canvas */}
          <div className="relative rounded-xl border border-slate-200/80 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 overflow-hidden">
            {/* Subtle map grid */}
            <svg viewBox="0 0 580 185" className="w-full h-44 sm:h-52 block">
              <defs>
                <pattern id="mapGrid" width="28" height="28" patternUnits="userSpaceOnUse">
                  <path d="M 28 0 L 0 0 0 28" fill="none" stroke="rgba(148,163,184,0.10)" strokeWidth="1" />
                </pattern>
                <linearGradient id="routeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="50%" stopColor="#6366f1" />
                  <stop offset="100%" stopColor="#10b981" />
                </linearGradient>
              </defs>

              <rect width="580" height="185" fill="url(#mapGrid)" />

              {/* Decorative terrain / city rings */}
              <circle cx="70" cy="125" r="34" fill="rgba(56,189,248,0.06)" stroke="rgba(56,189,248,0.18)" strokeDasharray="3 3" />
              <circle cx="510" cy="78" r="34" fill="rgba(16,185,129,0.06)" stroke="rgba(16,185,129,0.18)" strokeDasharray="3 3" />

              {/* Planned route (dashed) */}
              <path
                d="M 70 125 C 165 55, 290 60, 380 96 C 430 116, 470 105, 510 78"
                fill="none"
                stroke="rgba(148,163,184,0.35)"
                strokeWidth="3"
                strokeDasharray="6 6"
              />

              {/* Completed route highlight */}
              <path
                d="M 70 125 C 165 55, 290 60, 380 96 C 430 116, 470 105, 510 78"
                fill="none"
                stroke="url(#routeGrad)"
                strokeWidth="3.5"
                strokeLinecap="round"
                pathLength="100"
                strokeDasharray={`${stage.pct} 100`}
              />

              {/* Intermediate checkpoint dots */}
              {[
                { x: 145, y: 90, label: 'Pack' },
                { x: 225, y: 66, label: 'Dispatch' },
                { x: 325, y: 82, label: 'Transit' },
                { x: 425, y: 110, label: 'Hub' },
              ].map((cp) => (
                <g key={cp.label}>
                  <circle cx={cp.x} cy={cp.y} r="3.5" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.5" />
                  <text x={cp.x} y={cp.y + 15} textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="system-ui">
                    {cp.label}
                  </text>
                </g>
              ))}

              {/* Origin Pin */}
              <circle cx="70" cy="125" r="7" fill="#0ea5e9" stroke="#ffffff" strokeWidth="2" />
              <text x="70" y="148" textAnchor="middle" fill="#e2e8f0" fontSize="10" fontWeight="600" fontFamily="system-ui">
                {current.origin}
              </text>

              {/* Destination Pin */}
              <circle cx="510" cy="78" r="7" fill="#10b981" stroke="#ffffff" strokeWidth="2" />
              <text x="510" y="101" textAnchor="middle" fill="#e2e8f0" fontSize="10" fontWeight="600" fontFamily="system-ui">
                {current.destination}
              </text>

              {/* Live Product Pin */}
              <g transform={`translate(${stage.point.x}, ${stage.point.y})`}>
                <circle r="16" fill={stage.color} fillOpacity="0.25">
                  <animate attributeName="r" values="10;18;10" dur="2s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.6;0.1;0.6" dur="2s" repeatCount="indefinite" />
                </circle>
                <circle r="8.5" fill={stage.color} stroke="#ffffff" strokeWidth="2.5" />
              </g>
            </svg>

            {/* Top-left floating shipment badge */}
            <div className="absolute top-2.5 left-2.5 flex items-center gap-2 bg-slate-950/75 backdrop-blur-sm border border-slate-700/70 rounded-lg px-2.5 py-1.5">
              <span className="font-mono text-[11px] font-semibold text-white">{current.shipmentId}</span>
              <StatusBadge status={current.status} />
            </div>

            {/* Top-right progress badge */}
            <div className="absolute top-2.5 right-2.5 bg-slate-950/75 backdrop-blur-sm border border-slate-700/70 rounded-lg px-2.5 py-1 text-[11px] font-medium text-slate-200">
              {stage.pct}% route
            </div>
          </div>

          {/* Current Location Footer Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50 rounded-xl px-3.5 py-2.5 border border-slate-100">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${isAlert ? 'bg-amber-100 text-amber-700' : current.status === 'DELIVERED' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>
                {isAlert ? <AlertTriangle size={15} /> : current.status === 'DELIVERED' ? <CheckCircle2 size={15} /> : current.status === 'CREATED' || current.status === 'PACKED' ? <Package size={15} /> : <Truck size={15} />}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-800 truncate">{stage.location}</p>
                <p className="text-[11px] text-slate-500 truncate">
                  {current.paperType} · {current.quantity} reams · {current.origin} → {current.destination}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelected(current)}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 shrink-0 self-start sm:self-center"
            >
              Inspect Details →
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
