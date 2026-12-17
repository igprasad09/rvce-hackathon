import { useAtomValue } from 'jotai';
import { Package, Truck, CheckCircle, AlertTriangle, ScanLine, PackageCheck } from 'lucide-react';
import { shipmentsAtom } from '@/atoms/app.atom';

export function SummaryCards() {
  const shipments = useAtomValue(shipmentsAtom);

  const total      = shipments.length;
  const created    = shipments.filter((s) => s.status === 'CREATED').length;
  const packed     = shipments.filter((s) => s.status === 'PACKED').length;
  const dispatched = shipments.filter((s) => s.status === 'DISPATCHED').length;
  const inTransit  = shipments.filter((s) => s.status === 'IN_TRANSIT' || s.status === 'OUT_FOR_DELIVERY').length;
  const delivered  = shipments.filter((s) => s.status === 'DELIVERED').length;
  const issues     = shipments.filter((s) => s.status === 'DELAYED' || s.status === 'LOST').length;

  const cards = [
    { label: 'Total',       value: total,      icon: Package,      color: 'bg-blue-50 text-blue-600',    border: 'border-blue-100' },
    { label: 'To Pack',     value: created,    icon: ScanLine,     color: 'bg-slate-50 text-slate-600',  border: 'border-slate-200' },
    { label: 'Packed',      value: packed,     icon: ScanLine,     color: 'bg-cyan-50 text-cyan-600',    border: 'border-cyan-100' },
    { label: 'Dispatched',  value: dispatched, icon: PackageCheck, color: 'bg-indigo-50 text-indigo-600',border: 'border-indigo-100' },
    { label: 'In Transit',  value: inTransit,  icon: Truck,        color: 'bg-violet-50 text-violet-600',border: 'border-violet-100' },
    { label: 'Delivered',   value: delivered,  icon: CheckCircle,  color: 'bg-emerald-50 text-emerald-600', border: 'border-emerald-100' },
    { label: 'Issues',      value: issues,     icon: AlertTriangle,color: 'bg-amber-50 text-amber-600',  border: 'border-amber-100' },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
      {cards.map(({ label, value, icon: Icon, color, border }) => (
        <div key={label} className={`bg-white rounded-2xl p-4 border ${border} shadow-sm`}>
          <div className={`w-8 h-8 rounded-xl flex items-center justify-center mb-2 ${color}`}>
            <Icon size={15} />
          </div>
          <p className="text-xl font-bold text-slate-900 leading-none">{value}</p>
          <p className="text-[11px] text-slate-500 mt-1 font-medium">{label}</p>
        </div>
      ))}
    </div>
  );
}
