import { useAtomValue, useSetAtom } from 'jotai';
import { ChevronRight, Package } from 'lucide-react';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { shipmentsAtom, shipmentFilterAtom, selectedShipmentAtom } from '@/atoms/app.atom';

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function ShipmentTable() {
  const shipments  = useAtomValue(shipmentsAtom);
  const filter     = useAtomValue(shipmentFilterAtom);
  const setSelected = useSetAtom(selectedShipmentAtom);

  const filtered = shipments.filter((s) => {
    const q = filter.query.toLowerCase();
    const matchesQuery =
      !q ||
      s.shipmentId.toLowerCase().includes(q) ||
      s.origin.toLowerCase().includes(q) ||
      s.destination.toLowerCase().includes(q) ||
      s.paperType.toLowerCase().includes(q);
    const matchesStatus = filter.status === 'ALL' || s.status === filter.status;
    return matchesQuery && matchesStatus;
  });

  if (shipments.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm">
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center mb-4">
            <Package size={24} className="text-slate-400" />
          </div>
          <p className="text-sm font-semibold text-slate-700">No shipments yet</p>
          <p className="text-xs text-slate-400 mt-1">
            Create a shipment or run the simulator to get started.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      {/* Table header info */}
      <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
        <span className="text-xs text-slate-500 font-medium">
          {filtered.length} of {shipments.length} shipments
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-100">
              {['Shipment ID', 'Paper Type', 'Qty', 'Origin', 'Destination', 'Status', 'Updated', ''].map((h) => (
                <th
                  key={h}
                  className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center py-10 text-sm text-slate-400">
                  No shipments match your filter.
                </td>
              </tr>
            ) : (
              filtered.map((s) => (
                <tr
                  key={s._id}
                  className="hover:bg-slate-50/80 cursor-pointer transition-colors group"
                  onClick={() => setSelected(s)}
                >
                  <td className="px-4 py-3.5">
                    <span className="font-mono text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-1 rounded-md">
                      {s.shipmentId}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-slate-700 font-medium">{s.paperType}</td>
                  <td className="px-4 py-3.5 text-slate-500">{s.quantity}</td>
                  <td className="px-4 py-3.5 text-slate-600">{s.origin}</td>
                  <td className="px-4 py-3.5 text-slate-600">{s.destination}</td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={s.status} />
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-400 whitespace-nowrap">
                    {timeAgo(s.updatedAt)}
                  </td>
                  <td className="px-4 py-3.5">
                    <ChevronRight
                      size={14}
                      className="text-slate-300 group-hover:text-slate-500 transition-colors"
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
