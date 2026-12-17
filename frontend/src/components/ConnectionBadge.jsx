import { useAtomValue } from 'jotai';
import { cn } from '@/lib/utils';
import { connectionStatusAtom } from '@/atoms/app.atom';

const CONFIG = {
  live:          { dot: 'bg-emerald-500', ring: 'bg-emerald-500/20', label: 'Live',         text: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200' },
  reconnecting:  { dot: 'bg-amber-500',   ring: 'bg-amber-500/20',   label: 'Reconnecting', text: 'text-amber-700',   bg: 'bg-amber-50 border-amber-200' },
  disconnected:  { dot: 'bg-red-500',     ring: 'bg-red-500/20',     label: 'Disconnected', text: 'text-red-700',     bg: 'bg-red-50 border-red-200' },
};

export function ConnectionBadge() {
  const status = useAtomValue(connectionStatusAtom);
  const cfg = CONFIG[status] ?? CONFIG.disconnected;

  return (
    <div className={cn('inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border', cfg.bg, cfg.text)}>
      <span className="relative flex h-2 w-2">
        {status === 'live' && (
          <span className={cn('animate-ping absolute inline-flex h-full w-full rounded-full opacity-75', cfg.ring)} />
        )}
        <span className={cn('relative inline-flex rounded-full h-2 w-2', cfg.dot)} />
      </span>
      {cfg.label}
    </div>
  );
}
