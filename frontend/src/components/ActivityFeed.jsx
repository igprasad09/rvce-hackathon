import { useAtomValue } from 'jotai';
import { Activity, ArrowRight } from 'lucide-react';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { activityFeedAtom } from '@/atoms/app.atom';

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function ActivityFeed() {
  const feed = useAtomValue(activityFeedAtom);

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm flex flex-col">
      <div className="flex items-center gap-2 px-5 py-4 border-b border-slate-100">
        <Activity size={15} className="text-slate-500" />
        <h3 className="text-sm font-semibold text-slate-800">Recent Activity</h3>
        {feed.length > 0 && (
          <span className="ml-auto text-xs text-slate-400">{feed.length} events</span>
        )}
      </div>

      <div className="flex-1 overflow-y-auto max-h-80">
        {feed.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center px-4">
            <Activity size={20} className="text-slate-300 mb-2" />
            <p className="text-xs text-slate-400">
              Status changes will appear here in real time.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {feed.map((event) => (
              <div key={event.id} className="px-5 py-3.5 hover:bg-slate-50/60 transition-colors">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs font-semibold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                    {event.shipmentId}
                  </span>
                  {event.previousStatus ? (
                    <>
                      <StatusBadge status={event.previousStatus} />
                      <ArrowRight size={12} className="text-slate-400 shrink-0" />
                      <StatusBadge status={event.newStatus} />
                    </>
                  ) : (
                    <StatusBadge status={event.newStatus} />
                  )}
                </div>
                {event.note && (
                  <p className="text-xs text-slate-500 mt-1 truncate">{event.note}</p>
                )}
                <p className="text-[10px] text-slate-400 mt-1">{timeAgo(event.timestamp)}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
