import { useAtom } from 'jotai';
import { useNavigate, useLocation } from 'react-router-dom';
import { Package, LayoutDashboard, Activity, Settings, Truck, ScanLine, PackageCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { activeSidebarTabAtom } from '@/atoms/app.atom';

const MAIN_NAV = [
  { id: 'overview',  label: 'Overview',   icon: LayoutDashboard, path: '/' },
  { id: 'shipments', label: 'Shipments',  icon: Truck,           path: '/' },
  { id: 'activity',  label: 'Activity',   icon: Activity,        path: '/' },
];

const ROLE_NAV = [
  { id: 'picker',   label: 'Picker',    icon: ScanLine,     path: '/picker',   color: 'text-cyan-400',   activeBg: 'bg-cyan-600' },
  { id: 'delivery', label: 'Delivery',  icon: PackageCheck, path: '/delivery', color: 'text-indigo-400', activeBg: 'bg-indigo-600' },
];

export function Sidebar() {
  const [activeTab, setActiveTab] = useAtom(activeSidebarTabAtom);
  const navigate  = useNavigate();
  const location  = useLocation();

  const handleMain = (item) => {
    setActiveTab(item.id);
    if (location.pathname !== '/') navigate('/');
  };

  const isRoleActive = (path) => location.pathname === path;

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

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {/* Main nav */}
        <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest px-3 mb-2">Menu</p>
        {MAIN_NAV.map((item) => {
          const isActive = location.pathname === '/' && activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleMain(item)}
              className={cn(
                'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all',
                isActive
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              )}
            >
              <item.icon size={16} />
              {item.label}
            </button>
          );
        })}

        {/* Role-based nav */}
        <div className="pt-4">
          <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest px-3 mb-2">Roles</p>
          {ROLE_NAV.map((item) => {
            const active = isRoleActive(item.path);
            return (
              <button
                key={item.id}
                onClick={() => navigate(item.path)}
                className={cn(
                  'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all',
                  active
                    ? `${item.activeBg} text-white shadow-lg`
                    : `${item.color} hover:text-white hover:bg-slate-800`
                )}
              >
                <item.icon size={16} />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* System */}
        <div className="pt-4">
          <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest px-3 mb-2">System</p>
          <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition-all">
            <Settings size={16} />
            Settings
          </button>
        </div>
      </nav>

      <div className="px-5 py-4 border-t border-slate-700/60">
        <p className="text-[10px] text-slate-500">Path 04 · Checkpoint 1</p>
        <p className="text-[10px] text-slate-600 mt-0.5">Dunder Mifflin Supply Chain</p>
      </div>
    </aside>
  );
}
