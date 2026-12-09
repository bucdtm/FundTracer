import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  WalletCards,
  History,
  Trophy,
  X,
  ShieldCheck,
  Calendar,
  Landmark,
  Sliders
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { DEFAULT_SIDEBAR_ORDER } from '../utils/layoutDefaults';

const NAV_ITEMS_MAP = {
  dashboard: { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  accounts: { to: '/dashboard/accounts', label: 'Cuentas', icon: WalletCards },
  activity: { to: '/dashboard/activity', label: 'P&L Cuentas', icon: History },
  pnl_mensual: { to: '/dashboard/pnl-mensual', label: 'P&L Mensual', icon: Calendar },
  ranking: { to: '/dashboard/ranking', label: 'Ranking Prop', icon: Trophy },
  fiscalidad: { to: '/dashboard/fiscalidad', label: 'Fiscalidad', icon: Landmark }
};

function SidebarComponent({ isOpen, onClose }) {
  const { setIsSettingsOpen, sidebarOrder, sidebarHidden } = useData();

  const activeOrder = sidebarOrder && sidebarOrder.length > 0 ? sidebarOrder : DEFAULT_SIDEBAR_ORDER;
  const hiddenList = sidebarHidden || [];

  const navItems = activeOrder
    .filter(id => !hiddenList.includes(id) && NAV_ITEMS_MAP[id])
    .map(id => ({ id, ...NAV_ITEMS_MAP[id] }));

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-30 bg-slate-950/70 lg:hidden transition-opacity"
        />
      )}

      {/* Sidebar container */}
      <aside
        className={`fixed top-0 left-0 bottom-0 z-40 w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between transition-transform duration-200 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Top Branding & Main Navigation */}
        <div className="flex flex-col flex-1 overflow-y-auto">
          <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 dark:border-slate-800/80 flex-shrink-0">
            <NavLink to="/dashboard" className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl bg-slate-950 dark:bg-slate-950 border border-slate-800 flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                <svg
                  viewBox="0 0 36 36"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-6 h-6 text-purple-400"
                  aria-hidden="true"
                >
                  <path
                    d="M6 25.5L13.5 18.5L18.5 22L29.5 10.5"
                    stroke="currentColor"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M23 10.5H29.5V17"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="29.5" cy="10.5" r="2.2" fill="#ffffff" />
                </svg>
              </div>
              <div className="flex flex-col">
                <span className="font-extrabold text-slate-900 dark:text-white text-lg tracking-[-0.025em] leading-tight">
                  FundTracer
                </span>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 leading-none">
                  Gestión de fondeo
                </span>
              </div>
            </NavLink>

            {/* Mobile close button */}
            <button
              onClick={onClose}
              className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Cerrar menú"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links in User-Configured Order */}
          <nav className="p-4 space-y-1.5 flex-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => onClose && onClose()}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all ${
                      isActive
                        ? 'bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 font-semibold shadow-sm shadow-purple-500/5'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                    }`
                  }
                >
                  <Icon className="w-5 h-5 flex-shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Bottom Section - Docked at the bottom left apart from main items */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-1 bg-slate-50/50 dark:bg-slate-900/50 flex-shrink-0">
          <NavLink
            to="/dashboard/exportar"
            onClick={() => onClose && onClose()}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all ${
                isActive
                  ? 'bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 font-semibold shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white'
              }`
            }
          >
            <ShieldCheck className="w-5 h-5 flex-shrink-0 text-slate-400 dark:text-slate-500" />
            <span>Copias de seguridad</span>
          </NavLink>

          <button
            type="button"
            onClick={() => {
              if (onClose) onClose();
              setIsSettingsOpen(true);
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white transition-all"
          >
            <Sliders className="w-5 h-5 flex-shrink-0 text-purple-600 dark:text-purple-400" />
            <span>Opciones</span>
          </button>
        </div>
      </aside>
    </>
  );
}

export default React.memo(SidebarComponent);
