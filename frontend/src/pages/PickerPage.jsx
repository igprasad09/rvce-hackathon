import { useEffect } from 'react';
import { useAtom, useSetAtom } from 'jotai';
import { ScanLine, Package } from 'lucide-react';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/button';
import { ShipmentQRCode } from '@/components/ShipmentQRCode';
import { shipmentsAtom, qrScanConfigAtom } from '@/atoms/app.atom';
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

export default function PickerPage() {
  useShipmentStream();

  const [shipments, setShipments] = useAtom(shipmentsAtom);
  const setQRConfig = useSetAtom(qrScanConfigAtom);

  useEffect(() => {
    api.getShipments()
      .then((res) => { if (res.success) setShipments(res.data); })
      .catch(() => {});
  }, [setShipments]);

  const pending = shipments.filter((s) => s.status === 'CREATED');

  const openScanner = (shipment = null) => {
    setQRConfig({
      shipment,
      role: 'picker',
      label: 'Picker',
      expectedStatus: 'CREATED',
      nextStatus: 'PACKED',
      onSuccess: () => {},
    });
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Header */}
      <header className="bg-white border-b border-slate-100 px-4 py-3 md:px-6 md:py-4 flex items-center gap-3 flex-wrap shrink-0">
        <div className="w-9 h-9 bg-cyan-50 rounded-xl flex items-center justify-center shrink-0">
          <ScanLine size={18} className="text-cyan-600" />
        </div>
        <div className="min-w-0">
          <h1 className="text-base md:text-lg font-bold text-slate-900">Picker Station</h1>
          <p className="text-xs text-slate-400">Scan shipments to mark as Packed</p>
        </div>
        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <ConnectionBadge />
          <Button
            onClick={() => openScanner()}
            size="sm"
            className="bg-cyan-600 hover:bg-cyan-700 text-white border-0 gap-1.5"
          >
            <ScanLine size={14} />
            Scan QR
          </Button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-4 md:px-6 md:py-6 space-y-4 md:space-y-5">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-sm">
            <p className="text-xl sm:text-2xl font-bold text-slate-900">{pending.length}</p>
            <p className="text-xs text-slate-500 mt-1">Awaiting Pick</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-sm">
            <p className="text-xl sm:text-2xl font-bold text-cyan-600">
              {shipments.filter((s) => s.status === 'PACKED').length}
            </p>
            <p className="text-xs text-slate-500 mt-1">Packed Today</p>
          </div>
        </div>

        {/* Shipment list */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="px-4 py-3 sm:px-5 sm:py-3.5 border-b border-slate-100 flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-800">Shipments to Pack</span>
            <span className="text-xs text-slate-400">{pending.length} waiting</span>
          </div>

          {pending.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16">
              <Package size={28} className="text-slate-300 mb-3" />
              <p className="text-sm text-slate-500 font-medium">All caught up!</p>
              <p className="text-xs text-slate-400 mt-1">No shipments waiting to be packed.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-50">
              {pending.map((s) => (
                <div key={s.id ?? s._id} className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 px-4 py-4 sm:px-5 hover:bg-slate-50/60 transition-colors">
                  <div className="flex items-center gap-3 sm:gap-4 flex-1 min-w-0">
                    {/* QR code */}
                    <div className="shrink-0">
                      <ShipmentQRCode shipmentId={s.shipmentId} size={64} />
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="font-mono text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                          {s.shipmentId}
                        </span>
                        <StatusBadge status={s.status} />
                      </div>
                      <p className="text-sm text-slate-700 font-medium truncate">{s.paperType} · {s.quantity} reams</p>
                      <p className="text-xs text-slate-400 truncate">{s.origin} → {s.destination}</p>
                      <p className="text-xs text-slate-300 mt-0.5">{timeAgo(s.updatedAt)}</p>
                    </div>
                  </div>

                  {/* Scan button */}
                  <Button
                    onClick={() => openScanner(s)}
                    className="w-full sm:w-auto shrink-0 bg-cyan-600 hover:bg-cyan-700 text-white border-0 gap-1.5"
                    size="sm"
                  >
                    <ScanLine size={13} />
                    Scan
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
