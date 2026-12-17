import { useEffect, useState } from 'react';
import { useAtomValue, useSetAtom } from 'jotai';
import toast from 'react-hot-toast';
import { PackageCheck, ScanLine, ChevronRight, CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/button';
import { ShipmentDrawer } from '@/components/ShipmentDrawer';
import { shipmentsAtom, qrScanConfigAtom, selectedShipmentAtom } from '@/atoms/app.atom';
import { ConnectionBadge } from '@/components/ConnectionBadge';
import { useShipmentStream } from '@/hooks/useShipmentStream';
import { api } from '@/lib/api';

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  return `${Math.floor(mins / 60)}h ago`;
}

export default function DeliveryPage() {
  useShipmentStream();

  const shipments    = useAtomValue(shipmentsAtom);
  const setShipments = useSetAtom(shipmentsAtom);
  const setQRConfig  = useSetAtom(qrScanConfigAtom);
  const setSelected  = useSetAtom(selectedShipmentAtom);

  const [issueShipment, setIssueShipment] = useState(null); // { shipment, type }

  useEffect(() => {
    api.getShipments()
      .then((res) => { if (res.success) setShipments(res.data); })
      .catch(() => {});
  }, [setShipments]);

  const readyList     = shipments.filter((s) => s.status === 'PACKED');
  const dispatchedList = shipments.filter((s) => s.status === 'DISPATCHED');

  const openDispatchScanner = (shipment = null) => {
    setQRConfig({
      shipment,
      role: 'delivery',
      label: 'Delivery',
      expectedStatus: 'PACKED',
      nextStatus: 'DISPATCHED',
      onSuccess: () => {},
    });
  };

  const handleDeliver = async (s) => {
    try {
      const r = await api.updateStatus(s.id ?? s._id, { status: 'DELIVERED', note: '✅ Delivered by driver' });
      setShipments((prev) => prev.map((x) => ((x.id ?? x._id) === (r.data.id ?? r.data._id) ? r.data : x)));
      toast.success(`${s.shipmentId} delivered!`);
    } catch (err) {
      toast.error(err.message || 'Failed to mark delivered');
    }
  };

  const handleReportIssue = async (s, status) => {
    try {
      const note = status === 'DELAYED' ? '⚠️ Delayed — reported by driver' : '❌ Lost — reported by driver';
      const r = await api.updateStatus(s.id ?? s._id, { status, note });
      setShipments((prev) => prev.map((x) => ((x.id ?? x._id) === (r.data.id ?? r.data._id) ? r.data : x)));
      toast.success(`${s.shipmentId} marked as ${status}`);
      setIssueShipment(null);
    } catch (err) {
      toast.error(err.message || 'Failed to report issue');
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Header */}
      <header className="bg-white border-b border-slate-100 px-4 py-3 md:px-6 md:py-4 flex items-center gap-3 flex-wrap shrink-0">
        <div className="w-9 h-9 bg-indigo-50 rounded-xl flex items-center justify-center shrink-0">
          <PackageCheck size={18} className="text-indigo-600" />
        </div>
        <div className="min-w-0">
          <h1 className="text-base md:text-lg font-bold text-slate-900">Delivery Station</h1>
          <p className="text-xs text-slate-400">Scan to dispatch · Deliver · Report issues</p>
        </div>
        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <ConnectionBadge />
          <Button
            onClick={() => openDispatchScanner()}
            size="sm"
            className="bg-indigo-600 hover:bg-indigo-700 text-white border-0 gap-1.5"
          >
            <ScanLine size={14} />
            Scan to Dispatch
          </Button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-4 md:px-6 md:py-6 space-y-5 md:space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
          {[
            { label: 'Ready to Dispatch', value: readyList.length,      color: 'text-indigo-600' },
            { label: 'On the Way',        value: dispatchedList.length,  color: 'text-blue-600' },
            { label: 'Delivered',         value: shipments.filter(s => s.status === 'DELIVERED').length, color: 'text-emerald-600' },
          ].map(({ label, value, color }) => (
            <div key={label} className="bg-white rounded-2xl border border-slate-100 p-3 sm:p-5 shadow-sm">
              <p className={`text-xl sm:text-2xl font-bold ${color}`}>{value}</p>
              <p className="text-[11px] sm:text-xs text-slate-500 mt-1">{label}</p>
            </div>
          ))}
        </div>

        {/* Ready to dispatch */}
        <Section title="Ready to Dispatch" count={readyList.length} accent="indigo">
          {readyList.length === 0 ? (
            <Empty text="No shipments ready for dispatch." />
          ) : readyList.map((s) => (
            <ShipmentRow
              key={s.id ?? s._id}
              shipment={s}
              actions={
                <Button size="sm" onClick={() => openDispatchScanner(s)} className="bg-indigo-600 hover:bg-indigo-700 text-white border-0 gap-1.5">
                  <ScanLine size={13} /> Scan
                </Button>
              }
              onOpen={() => setSelected(s)}
            />
          ))}
        </Section>

        {/* Dispatched — in the field */}
        <Section title="On the Way" count={dispatchedList.length} accent="blue">
          {dispatchedList.length === 0 ? (
            <Empty text="No shipments currently dispatched." />
          ) : dispatchedList.map((s) => (
            <ShipmentRow
              key={s.id ?? s._id}
              shipment={s}
              onOpen={() => setSelected(s)}
              actions={
                <div className="flex items-center gap-2 flex-wrap shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setSelected(s)}
                    className="gap-1.5"
                  >
                    <Info size={12} /> Open
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleDeliver(s)}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white border-0 gap-1.5"
                  >
                    <CheckCircle2 size={13} /> Deliver
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setIssueShipment(s)}
                    className="text-amber-600 border-amber-200 hover:bg-amber-50 gap-1.5"
                  >
                    <AlertTriangle size={12} /> Issue
                  </Button>
                </div>
              }
            />
          ))}
        </Section>
      </div>

      {/* Report issue mini-modal */}
      {issueShipment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setIssueShipment(null)}>
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-xs p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-semibold text-slate-900">Report Issue — {issueShipment.shipmentId}</h3>
            <div className="space-y-2">
              <Button className="w-full bg-amber-500 hover:bg-amber-600 text-white border-0" onClick={() => handleReportIssue(issueShipment, 'DELAYED')}>
                Mark as Delayed
              </Button>
              <Button className="w-full bg-red-500 hover:bg-red-600 text-white border-0" onClick={() => handleReportIssue(issueShipment, 'LOST')}>
                Mark as Lost
              </Button>
              <Button variant="outline" className="w-full" onClick={() => setIssueShipment(null)}>
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      <ShipmentDrawer />
    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function Section({ title, count, accent, children }) {
  const colors = { indigo: 'text-indigo-600', blue: 'text-blue-600' };
  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
        <span className="text-sm font-semibold text-slate-800">{title}</span>
        <span className={`text-xs font-semibold ${colors[accent] ?? 'text-slate-500'}`}>{count}</span>
      </div>
      <div className="divide-y divide-slate-50">{children}</div>
    </div>
  );
}

function ShipmentRow({ shipment: s, actions, onOpen }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 px-4 py-4 sm:px-5 hover:bg-slate-50/60 transition-colors">
      <div className="flex-1 min-w-0 cursor-pointer" onClick={onOpen}>
        <div className="flex items-center gap-2 flex-wrap mb-1">
          <span className="font-mono text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
            {s.shipmentId}
          </span>
          <StatusBadge status={s.status} />
        </div>
        <p className="text-sm text-slate-700 font-medium truncate">{s.paperType} · {s.quantity} reams</p>
        <p className="text-xs text-slate-400 truncate">{s.origin} → {s.destination}</p>
      </div>
      {actions}
    </div>
  );
}

function Empty({ text }) {
  return (
    <div className="flex items-center justify-center py-10">
      <p className="text-sm text-slate-400">{text}</p>
    </div>
  );
}
