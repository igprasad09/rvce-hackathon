import { useState } from 'react';
import { useAtom } from 'jotai';
import { useNavigate, useLocation } from 'react-router-dom';
import { Package, LayoutDashboard, Activity, Settings, Truck, ScanLine, PackageCheck, Menu, X, TrendingUp } from 'lucide-react';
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

const CP2_NAV = [
  { id: 'predictor', label: 'Predictor', icon: TrendingUp, path: '/predictor', color: 'text-amber-400', activeBg: 'bg-amber-600' },
];

export function Sidebar() {
  const [activeTab, setActiveTab] = useAtom(activeSidebarTabAtom);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate  = useNavigate();
  const location  = useLocation();

  const handleMain = (item) => {
    setActiveTab(item.id);
    if (location.pathname !== '/') navigate('/');
    setMobileOpen(false);
  };

  const handleRole = (path) => {
    navigate(path);
    setMobileOpen(false);
  };

  const isRoleActive = (path) => location.pathname === path;

  const navContent = (
    <>
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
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

        <div className="pt-4">
          <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest px-3 mb-2">Roles</p>
          {ROLE_NAV.map((item) => {
            const active = isRoleActive(item.path);
            return (
              <button
                key={item.id}
                onClick={() => handleRole(item.path)}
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

        <div className="pt-4">
          <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest px-3 mb-2">Checkpoint 2</p>
          {CP2_NAV.map((item) => {
            const active = isRoleActive(item.path);
            return (
              <button
                key={item.id}
                onClick={() => handleRole(item.path)}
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

        <div className="pt-4">
          <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest px-3 mb-2">System</p>
          <button
            onClick={() => setMobileOpen(false)}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
          >
            <Settings size={16} />
            Settings
          </button>
        </div>
      </nav>

      <div className="px-5 py-4 border-t border-slate-700/60">
        <p className="text-[10px] text-slate-500">Path 04 · Checkpoint 1</p>
        <p className="text-[10px] text-slate-600 mt-0.5">Dunder Mifflin Supply Chain</p>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="md:hidden bg-slate-900 text-white px-4 py-2.5 flex items-center justify-between shrink-0 border-b border-slate-800">
        <button
          onClick={() => handleMain(MAIN_NAV[0])}
          className="flex items-center gap-2.5 text-left min-w-0"
        >
          <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center shrink-0">
            <Package size={16} className="text-white" />
          </div>
          <div className="min-w-0">
            <p className="font-bold text-sm text-white leading-tight truncate">PaperTrack</p>
            <p className="text-[10px] text-slate-400 leading-tight truncate">Supply Chain</p>
          </div>
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition"
          >
            <Menu size={20} />
          </button>
        </div>
      </div>

      {/* Mobile quick navigation strip */}
      <div className="md:hidden bg-slate-900/95 text-white px-2 py-1.5 grid grid-cols-4 gap-1 shrink-0 border-b border-slate-800">
        <button
          onClick={() => handleMain(MAIN_NAV[0])}
          className={cn(
            'flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-medium transition',
            location.pathname === '/' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'
          )}
        >
          <LayoutDashboard size={12} />
          Home
        </button>
        <button
          onClick={() => handleRole('/picker')}
          className={cn(
            'flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-medium transition',
            isRoleActive('/picker') ? 'bg-cyan-600 text-white' : 'text-cyan-300 hover:bg-slate-800'
          )}
        >
          <ScanLine size={12} />
          Picker
        </button>
        <button
          onClick={() => handleRole('/delivery')}
          className={cn(
            'flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-medium transition',
            isRoleActive('/delivery') ? 'bg-indigo-600 text-white' : 'text-indigo-300 hover:bg-slate-800'
          )}
        >
          <PackageCheck size={12} />
          Delivery
        </button>
        <button
          onClick={() => handleRole('/predictor')}
          className={cn(
            'flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-medium transition',
            isRoleActive('/predictor') ? 'bg-amber-600 text-white' : 'text-amber-300 hover:bg-slate-800'
          )}
        >
          <TrendingUp size={12} />
          Predict
        </button>
      </div>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-64 max-w-[80vw] bg-slate-900 text-white flex flex-col h-full z-10 shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700/60">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-blue-500 rounded-xl flex items-center justify-center shrink-0">
                  <Package size={16} className="text-white" />
                </div>
                <div>
                  <p className="font-bold text-sm text-white leading-tight">PaperTrack</p>
                  <p className="text-[10px] text-slate-400 font-medium tracking-wide uppercase">Supply Chain</p>
                </div>
              </div>
              <button
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                <X size={16} />
              </button>
            </div>
            {navContent}
          </aside>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-60 shrink-0 bg-slate-900 text-white flex-col h-full">
        <div className="flex items-center gap-3 px-5 py-5 border-b border-slate-700/60">
          <div className="w-9 h-9 bg-blue-500 rounded-xl flex items-center justify-center shrink-0">
            <Package size={18} className="text-white" />
          </div>
          <div>
            <p className="font-bold text-sm text-white leading-tight">PaperTrack</p>
            <p className="text-[10px] text-slate-400 font-medium tracking-wide uppercase">Supply Chain</p>
          </div>
        </div>
        {navContent}
      </aside>
    </>
  );
}
