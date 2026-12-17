import { useEffect, useState } from 'react';
import { useAtom, useAtomValue, useSetAtom } from 'jotai';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, RefreshCw, AlertTriangle, ScanLine, PackageCheck, QrCode } from 'lucide-react';
import toast from 'react-hot-toast';

import { SummaryCards } from '@/components/SummaryCards';
import { ShipmentMap } from '@/components/ShipmentMap';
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
  qrScanConfigAtom,
} from '@/atoms/app.atom';

const STATUS_OPTIONS = [
  'ALL', 'CREATED', 'PACKED', 'DISPATCHED',
  'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'DELAYED', 'LOST',
];

export default function Dashboard() {
  useShipmentStream();
  const navigate = useNavigate();

  const [shipments, setShipments] = useAtom(shipmentsAtom);
  const [filter, setFilter]       = useAtom(shipmentFilterAtom);
  const feed      = useAtomValue(activityFeedAtom);
  const activeTab = useAtomValue(activeSidebarTabAtom);
  const setQRConfig = useSetAtom(qrScanConfigAtom);

  const [loading,   setLoading]   = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    setLoading(true);
    api.getShipments()
      .then((res) => { setShipments(res.data); setLoadError(null); })
      .catch((err) => { setLoadError(err.message || 'Failed to load shipments'); toast.error('Could not load shipments'); })
      .finally(() => setLoading(false));
  }, []);

  const handleRetry = () => {
    setLoading(true); setLoadError(null);
    api.getShipments()
      .then((res) => { setShipments(res.data); })
      .catch((err) => { setLoadError(err.message); toast.error('Retry failed'); })
      .finally(() => setLoading(false));
  };

  const FilterBar = () => (
    <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
      {STATUS_OPTIONS.map((s) => (
        <button
          key={s}
          onClick={() => setFilter((p) => ({ ...p, status: s }))}
          className={`text-xs px-3 py-1.5 rounded-full font-medium border transition-all shrink-0 whitespace-nowrap ${
            filter.status === s
              ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
              : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
          }`}
        >
          {s === 'ALL' ? 'All' : <StatusBadge status={s} />}
        </button>
      ))}
    </div>
  );

  const openDashboardScanner = () => {
    setQRConfig({
      shipment: null,
      role: 'verify',
      label: 'Dashboard',
      expectedStatus: null,
      nextStatus: null,
      onSuccess: () => {},
    });
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Header */}
      <header className="bg-white border-b border-slate-100 px-4 py-3 md:px-6 md:py-4 flex flex-col lg:flex-row lg:items-center gap-3 shrink-0">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-base md:text-lg font-bold text-slate-900">
              {activeTab === 'overview'  && 'Shipment Overview'}
              {activeTab === 'shipments' && 'All Shipments'}
              {activeTab === 'activity'  && 'Activity Feed'}
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">Path 04 · Dunder Mifflin Supply Chain</p>
          </div>
          <div className="lg:hidden">
            <ConnectionBadge />
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2 flex-wrap lg:ml-auto">
          {/* Search */}
          <div className="relative w-full sm:w-56">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={filter.query}
              onChange={(e) => setFilter((p) => ({ ...p, query: e.target.value }))}
              placeholder="Search shipments…"
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl bg-slate-50 outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 focus:bg-white transition"
            />
          </div>

          <div className="hidden lg:block">
            <ConnectionBadge />
          </div>

          <Button onClick={openDashboardScanner} variant="outline" size="sm"
            className="gap-1.5 shrink-0 text-blue-700 border-blue-200 hover:bg-blue-50">
            <QrCode size={14} /> Scan QR
          </Button>

          <Button onClick={() => navigate('/picker')} variant="outline" size="sm"
            className="hidden md:inline-flex gap-1.5 shrink-0 text-cyan-700 border-cyan-200 hover:bg-cyan-50">
            <ScanLine size={14} /> Picker
          </Button>

          <Button onClick={() => navigate('/delivery')} variant="outline" size="sm"
            className="hidden md:inline-flex gap-1.5 shrink-0 text-indigo-700 border-indigo-200 hover:bg-indigo-50">
            <PackageCheck size={14} /> Delivery
          </Button>

          <Button onClick={() => setShowCreate(true)} size="sm"
            className="bg-blue-600 hover:bg-blue-700 text-white border-0 gap-1.5 shrink-0 ml-auto sm:ml-0">
            <Plus size={14} /> Add Shipment
          </Button>
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 py-4 md:px-6 md:py-6 space-y-4 md:space-y-6">

        {/* OVERVIEW */}
        {activeTab === 'overview' && (
          <>
            <SummaryCards />
            <ShipmentMap />
            <FilterBar />

            {loadError && (
              <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start gap-3">
                <AlertTriangle size={16} className="text-red-500 mt-0.5 shrink-0" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-red-700">Could not load shipments</p>
                  <p className="text-xs text-red-600 mt-0.5">{loadError}</p>
                </div>
                <Button variant="outline" onClick={handleRetry} className="gap-2 text-xs shrink-0">
                  <RefreshCw size={12} /> Retry
                </Button>
              </div>
            )}

            {loading && !loadError && (
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-3">
                {[...Array(5)].map((_, i) => <div key={i} className="h-10 bg-slate-100 rounded-xl animate-pulse" />)}
              </div>
            )}

            {!loading && !loadError && <ShipmentTable />}
            {!loading && <ActivityFeed />}
          </>
        )}

        {/* SHIPMENTS */}
        {activeTab === 'shipments' && (
          <>
            <SummaryCards />
            <FilterBar />
            {loading
              ? <div className="bg-white rounded-2xl border border-slate-100 p-6 space-y-3">
                  {[...Array(6)].map((_, i) => <div key={i} className="h-10 bg-slate-100 rounded-xl animate-pulse" />)}
                </div>
              : <ShipmentTable />
            }
          </>
        )}

        {/* ACTIVITY */}
        {activeTab === 'activity' && (
          <div className="max-w-2xl">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm">
              <div className="px-5 py-4 border-b border-slate-100">
                <h3 className="text-sm font-semibold text-slate-800">All Status Changes</h3>
                <p className="text-xs text-slate-400 mt-0.5">Most recent first · updates in real time</p>
              </div>
              {feed.length === 0 ? (
                <div className="py-16 text-center text-sm text-slate-400">No activity yet.</div>
              ) : (
                <div className="divide-y divide-slate-50">
                  {feed.map((event) => (
                    <div key={event.id} className="px-5 py-4">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-semibold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                          {event.shipmentId}
                        </span>
                        {event.previousStatus && <><StatusBadge status={event.previousStatus} /><span className="text-slate-400">→</span></>}
                        <StatusBadge status={event.newStatus} />
                      </div>
                      {event.note && <p className="text-xs text-slate-500 mt-1">{event.note}</p>}
                      <p className="text-[11px] text-slate-400 mt-1">{new Date(event.timestamp).toLocaleString('en-IN')}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <ShipmentDrawer />
      {showCreate && <CreateShipmentModal onClose={() => setShowCreate(false)} />}
    </div>
  );
}
