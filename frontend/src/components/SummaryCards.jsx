import { useAtomValue } from 'jotai';
import { Package, Truck, CheckCircle, AlertTriangle } from 'lucide-react';
import { shipmentsAtom } from '@/atoms/app.atom';

export function SummaryCards() {
  const shipments = useAtomValue(shipmentsAtom);

  const total      = shipments.length;
  const inTransit  = shipments.filter((s) => s.status === 'IN_TRANSIT' || s.status === 'OUT_FOR_DELIVERY').length;
  const delivered  = shipments.filter((s) => s.status === 'DELIVERED').length;
  const delayed    = shipments.filter((s) => s.status === 'DELAYED' || s.status === 'LOST').length;

  const cards = [
    {
      label: 'Total Shipments',
      value: total,
      icon: Package,
      color: 'bg-blue-50 text-blue-600',
      border: 'border-blue-100',
    },
    {
      label: 'In Transit',
      value: inTransit,
      icon: Truck,
      color: 'bg-violet-50 text-violet-600',
      border: 'border-violet-100',
    },
    {
      label: 'Delivered',
      value: delivered,
      icon: CheckCircle,
      color: 'bg-emerald-50 text-emerald-600',
      border: 'border-emerald-100',
    },
    {
      label: 'Delayed / Lost',
      value: delayed,
      icon: AlertTriangle,
      color: 'bg-amber-50 text-amber-600',
      border: 'border-amber-100',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map(({ label, value, icon: Icon, color, border }) => (
        <div key={label} className={`bg-white rounded-2xl p-5 border ${border} shadow-sm`}>
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${color}`}>
            <Icon size={18} />
          </div>
          <p className="text-2xl font-bold text-slate-900 leading-none">{value}</p>
          <p className="text-xs text-slate-500 mt-1 font-medium">{label}</p>
        </div>
      ))}
    </div>
  );
}
