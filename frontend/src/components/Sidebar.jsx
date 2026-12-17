import { useAtom } from 'jotai';
import { Package, LayoutDashboard, Activity, Settings, Truck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { activeSidebarTabAtom } from '@/atoms/app.atom';

const NAV = [
  { id: 'overview',  label: 'Overview',   icon: LayoutDashboard },
  { id: 'shipments', label: 'Shipments',  icon: Truck },
  { id: 'activity',  label: 'Activity',   icon: Activity },
];

export function Sidebar() {
  const [active, setActive] = useAtom(activeSidebarTabAtom);

  return (
    <aside className="w-60 shrink-0 bg-slate-900 text-white flex flex-col h-screen sticky top-0">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-slate-700/60">
        <div className="w-9 h-9 bg-blue-500 rounded-xl flex items-center justify-center shrink-0">
          <Package size={18} className="text-white" />
        </div>
        <div>
          <p className="font-bold text-sm text-white leading-tight">PaperTrack</p>
          <p className="text-[10px] text-slate-400 font-medium tracking-wide uppercase">Supply Chain</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest px-3 mb-2">Menu</p>
        {NAV.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActive(id)}
            className={cn(
              'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all',
              active === id
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            )}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}

        <div className="pt-4">
          <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest px-3 mb-2">System</p>
          <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition-all">
            <Settings size={16} />
            Settings
          </button>
        </div>
      </nav>

      {/* Footer */}
      <div className="px-5 py-4 border-t border-slate-700/60">
        <p className="text-[10px] text-slate-500">Path 04 · Checkpoint 1</p>
        <p className="text-[10px] text-slate-600 mt-0.5">Dunder Mifflin Supply Chain</p>
      </div>
    </aside>
  );
}
