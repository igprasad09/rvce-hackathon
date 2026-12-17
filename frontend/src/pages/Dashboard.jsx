import { useEffect, useState } from 'react';
import { useAtom, useAtomValue, useSetAtom } from 'jotai';
import { Search, Plus, RefreshCw, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';

import { Sidebar } from '@/components/Sidebar';
import { SummaryCards } from '@/components/SummaryCards';
import { ShipmentTable } from '@/components/ShipmentTable';
import { ActivityFeed } from '@/components/ActivityFeed';
import { ShipmentDrawer } from '@/components/ShipmentDrawer';
import { CreateShipmentModal } from '@/components/CreateShipmentModal';
import { ConnectionBadge } from '@/components/ConnectionBadge';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/StatusBadge';

import { useShipmentStream } from '@/hooks/useShipmentStream';
import { api } from '@/lib/api';
import {
  shipmentsAtom,
  shipmentFilterAtom,
  activeSidebarTabAtom,
  activityFeedAtom,
} from '@/atoms/app.atom';

const STATUS_OPTIONS = ['ALL', 'CREATED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'DELAYED', 'LOST'];

export default function Dashboard() {
  // Real-time SSE connection
  useShipmentStream();

  const [shipments, setShipments] = useAtom(shipmentsAtom);
  const [filter, setFilter] = useAtom(shipmentFilterAtom);
  const feed = useAtomValue(activityFeedAtom);
  const activeTab = useAtomValue(activeSidebarTabAtom);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [showCreate, setShowCreate] = useState(false);

  // Initial load
  useEffect(() => {
    setLoading(true);
    api.getShipments()
      .then((res) => {
        setShipments(res.data);
        setLoadError(null);
      })
      .catch((err) => {
        setLoadError(err.message || 'Failed to load shipments');
        toast.error('Could not load shipments from backend');
      })
      .finally(() => setLoading(false));
  }, []);

  const handleRetry = () => {
    setLoading(true);
    setLoadError(null);
    api.getShipments()
      .then((res) => { setShipments(res.data); })
      .catch((err) => { setLoadError(err.message); toast.error('Retry failed'); })
      .finally(() => setLoading(false));
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      <Sidebar />

      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top Header */}
        <header className="bg-white border-b border-slate-100 px-6 py-4 flex items-center gap-4 shrink-0">
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              {activeTab === 'overview'  && 'Shipment Overview'}
              {activeTab === 'shipments' && 'All Shipments'}
              {activeTab === 'activity'  && 'Activity Feed'}
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">Path 04 · Dunder Mifflin Supply Chain</p>
          </div>

          {/* Search */}
          <div className="relative ml-auto w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={filter.query}
              onChange={(e) => setFilter((p) => ({ ...p, query: e.target.value }))}
              placeholder="Search shipments…"
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl bg-slate-50 outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 focus:bg-white transition"
            />
          </div>

          <ConnectionBadge />

          <Button
            onClick={() => setShowCreate(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white border-0 gap-2 shrink-0"
          >
            <Plus size={14} />
            Add Shipment
          </Button>
        </header>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">

          {/* ── OVERVIEW TAB ───────────────────────────────────────────── */}
          {activeTab === 'overview' && (
            <>
              <SummaryCards />

              {/* Filter bar */}
              <div className="flex items-center gap-2 flex-wrap">
                {STATUS_OPTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => setFilter((p) => ({ ...p, status: s }))}
                    className={`text-xs px-3 py-1.5 rounded-full font-medium border transition-all ${
                      filter.status === s
                        ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {s === 'ALL' ? 'All' : <StatusBadge status={s} />}
                  </button>
                ))}
              </div>

              {/* Error state */}
              {loadError && (
                <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start gap-3">
                  <AlertTriangle size={16} className="text-red-500 mt-0.5 shrink-0" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-red-700">Could not load shipments</p>
                    <p className="text-xs text-red-600 mt-0.5">{loadError}</p>
                    {loadError.toLowerCase().includes('database') && (
                      <p className="text-xs text-red-500 mt-2 font-medium">
                        ⚠️ MongoDB Atlas IP not whitelisted. Go to Atlas → Network Access → Allow Access from Anywhere (0.0.0.0/0).
                      </p>
                    )}
                  </div>
                  <Button variant="outline" onClick={handleRetry} className="gap-2 text-xs shrink-0">
                    <RefreshCw size={12} /> Retry
                  </Button>
                </div>
              )}

              {/* Loading skeleton */}
              {loading && !loadError && (
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-3">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="h-10 bg-slate-100 rounded-xl animate-pulse" />
                  ))}
                </div>
              )}

              {/* Table */}
              {!loading && !loadError && <ShipmentTable />}

              {/* Activity Feed */}
              {!loading && <ActivityFeed />}
            </>
          )}

          {/* ── SHIPMENTS TAB ──────────────────────────────────────────── */}
          {activeTab === 'shipments' && (
            <>
              <SummaryCards />
              <div className="flex items-center gap-2 flex-wrap">
                {STATUS_OPTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => setFilter((p) => ({ ...p, status: s }))}
                    className={`text-xs px-3 py-1.5 rounded-full font-medium border transition-all ${
                      filter.status === s
                        ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {s === 'ALL' ? 'All' : <StatusBadge status={s} />}
                  </button>
                ))}
              </div>
              {loading ? (
                <div className="bg-white rounded-2xl border border-slate-100 p-6 space-y-3">
                  {[...Array(6)].map((_, i) => (
                    <div key={i} className="h-10 bg-slate-100 rounded-xl animate-pulse" />
                  ))}
                </div>
              ) : (
                <ShipmentTable />
              )}
            </>
          )}

          {/* ── ACTIVITY TAB ───────────────────────────────────────────── */}
          {activeTab === 'activity' && (
            <div className="max-w-2xl">
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm">
                <div className="px-5 py-4 border-b border-slate-100">
                  <h3 className="text-sm font-semibold text-slate-800">All Status Changes</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Most recent first · updates in real time</p>
                </div>
                {feed.length === 0 ? (
                  <div className="py-16 text-center text-sm text-slate-400">
                    No activity yet. Update a shipment status to see events here.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-50">
                    {feed.map((event) => (
                      <div key={event.id} className="px-5 py-4">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-semibold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                            {event.shipmentId}
                          </span>
                          {event.previousStatus && (
                            <>
                              <StatusBadge status={event.previousStatus} />
                              <span className="text-slate-400">→</span>
                            </>
                          )}
                          <StatusBadge status={event.newStatus} />
                        </div>
                        {event.note && (
                          <p className="text-xs text-slate-500 mt-1">{event.note}</p>
                        )}
                        <p className="text-[11px] text-slate-400 mt-1">
                          {new Date(event.timestamp).toLocaleString('en-IN')}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Overlays */}
      <ShipmentDrawer />
      {showCreate && <CreateShipmentModal onClose={() => setShowCreate(false)} />}
    </div>
  );
}
