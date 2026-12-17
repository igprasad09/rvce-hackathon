import { cn } from '@/lib/utils';

const STATUS_CONFIG = {
  CREATED:          { label: 'Created',          classes: 'bg-slate-100 text-slate-700 border-slate-200' },
  PACKED:           { label: 'Packed',           classes: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
  DISPATCHED:       { label: 'Dispatched',       classes: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  IN_TRANSIT:       { label: 'In Transit',       classes: 'bg-blue-50 text-blue-700 border-blue-200' },
  OUT_FOR_DELIVERY: { label: 'Out for Delivery', classes: 'bg-violet-50 text-violet-700 border-violet-200' },
  DELIVERED:        { label: 'Delivered',        classes: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  DELAYED:          { label: 'Delayed',          classes: 'bg-amber-50 text-amber-700 border-amber-200' },
  LOST:             { label: 'Lost',             classes: 'bg-red-50 text-red-700 border-red-200' },
};

export function StatusBadge({ status, className }) {
  const cfg = STATUS_CONFIG[status] ?? { label: status, classes: 'bg-gray-100 text-gray-700 border-gray-200' };
  return (
    <span className={cn('inline-flex items-center whitespace-nowrap px-2.5 py-0.5 rounded-full text-xs font-medium border', cfg.classes, className)}>
      {cfg.label}
    </span>
  );
}

export { STATUS_CONFIG };
