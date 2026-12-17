import { useEffect, useState } from 'react';
import { useAtom, useSetAtom } from 'jotai';
import toast from 'react-hot-toast';
import { X, MapPin, Package, Clock, QrCode } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StatusBadge, STATUS_CONFIG } from '@/components/ui/StatusBadge';
import { selectedShipmentAtom, shipmentsAtom, qrScanShipmentAtom } from '@/atoms/app.atom';
import { ShipmentQRCode } from '@/components/ShipmentQRCode';
import { api } from '@/lib/api';

const STATUS_VALUES = Object.keys(STATUS_CONFIG);

export function ShipmentDrawer() {
  const [selected, setSelected] = useAtom(selectedShipmentAtom);
  const setShipments = useSetAtom(shipmentsAtom);
  const setQRTarget  = useSetAtom(qrScanShipmentAtom);

  const [updating, setUpdating] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [note, setNote] = useState('');
  const [showQR, setShowQR] = useState(false);

  const selectedId = selected?.id ?? selected?._id;
  useEffect(() => {
    setNewStatus('');
    setNote('');
    setShowQR(false);
  }, [selectedId]);

  if (!selected) return null;

  const handleUpdateStatus = async () => {
    if (!newStatus) { toast.error('Select a status'); return; }
    setUpdating(true);
    try {
      const result = await api.updateStatus(selected.id ?? selected._id, { status: newStatus, note });
      setShipments((prev) => prev.map((s) => ((s.id ?? s._id) === (result.data.id ?? result.data._id) ? result.data : s)));
      setSelected(result.data);
      setNewStatus('');
      setNote('');
      toast.success(`Status updated to ${result.data.status}`);
    } catch (err) {
      toast.error(err.message || 'Update failed');
    } finally {
      setUpdating(false);
    }
  };

  const fmt = (iso) =>
    new Date(iso).toLocaleString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm" onClick={() => setSelected(null)} />

      {/* Drawer */}
      <div className="fixed right-0 top-0 h-full w-full max-w-md z-50 bg-white shadow-2xl flex flex-col">

        {/* Header */}
        <div className="flex items-start justify-between p-4 sm:p-6 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                {selected.shipmentId}
              </span>
              <StatusBadge status={selected.status} />
            </div>
            <h2 className="text-lg font-semibold text-slate-900">
              {selected.origin} → {selected.destination}
            </h2>
          </div>
          <div className="flex items-center gap-1">
            {/* QR scan button in drawer header */}
            <button
              onClick={() => { setSelected(null); setQRTarget(selected); }}
              title="Scan QR to verify"
              className="p-1.5 hover:bg-blue-50 hover:text-blue-600 text-slate-400 rounded-lg transition"
            >
              <QrCode size={16} />
            </button>
            <button
              onClick={() => setSelected(null)}
              className="p-1.5 hover:bg-slate-100 rounded-lg transition"
            >
              <X size={16} className="text-slate-500" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 sm:space-y-6">

          {/* QR Code section */}
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <QrCode size={14} className="text-slate-500" />
                <h3 className="text-sm font-semibold text-slate-800">Shipment QR Code</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => { setSelected(null); setQRTarget(selected); }}
                  className="text-xs text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
                >
                  <QrCode size={12} /> Scan to verify
                </button>
                <button
                  onClick={() => setShowQR((v) => !v)}
                  className="text-xs text-slate-500 hover:text-slate-700"
                >
                  {showQR ? 'Hide' : 'Show QR'}
                </button>
              </div>
            </div>
            {showQR && (
              <div className="flex justify-center pt-1">
                <ShipmentQRCode shipmentId={selected.shipmentId} size={160} />
              </div>
            )}
            {!showQR && (
              <p className="text-xs text-slate-400 text-center py-1">
                Click "Show QR" to display the code for this shipment
              </p>
            )}
          </div>

          {/* Metadata */}
          <div className="grid grid-cols-2 gap-4">
            {[
              { icon: Package, label: 'Paper Type', value: selected.paperType },
              { icon: Package, label: 'Quantity', value: `${selected.quantity} reams` },
              { icon: MapPin, label: 'Origin', value: selected.origin },
              { icon: MapPin, label: 'Destination', value: selected.destination },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="bg-slate-50 rounded-xl p-3">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1">
                  <Icon size={12} />
                  {label}
                </div>
                <p className="text-sm font-medium text-slate-900">{value}</p>
              </div>
            ))}
          </div>

          {/* Quick Status Update */}
          <div className="bg-blue-50 rounded-xl p-4 space-y-3">
            <h3 className="text-sm font-semibold text-slate-800">Update Status</h3>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition"
            >
              <option value="">— select new status —</option>
              {STATUS_VALUES.filter((s) => s !== selected.status).map((s) => (
                <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>
              ))}
            </select>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional note…"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition"
            />
            <Button
              onClick={handleUpdateStatus}
              disabled={updating || !newStatus}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white border-0"
            >
              {updating ? 'Updating…' : 'Apply Status Update'}
            </Button>
          </div>

          {/* Status History */}
          <div>
            <h3 className="text-sm font-semibold text-slate-800 mb-3">Status History</h3>
            <div className="relative pl-5">
              <div className="absolute left-2 top-2 bottom-2 w-px bg-slate-200" />
              <div className="space-y-4">
                {[...(selected.statusHistory || [])].reverse().map((entry, i) => (
                  <div key={i} className="relative">
                    <div className="absolute -left-3.5 top-1 w-2.5 h-2.5 rounded-full bg-white border-2 border-blue-400" />
                    <div className="bg-slate-50 rounded-xl p-3">
                      <div className="flex items-center gap-2 mb-1">
                        <StatusBadge status={entry.status} />
                      </div>
                      {entry.note && (
                        <p className="text-xs text-slate-600 mt-1">{entry.note}</p>
                      )}
                      <div className="flex items-center gap-1 text-xs text-slate-400 mt-1.5">
                        <Clock size={10} />
                        {fmt(entry.timestamp)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100">
          <p className="text-xs text-slate-400 text-center">
            Created {fmt(selected.createdAt)}
          </p>
        </div>
      </div>
    </>
  );
}
