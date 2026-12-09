import React from 'react';
import { NavLink } from 'react-router-dom';
import { ArrowUpRight, ArrowDownRight, RefreshCw, CheckCircle2, ArrowRight } from 'lucide-react';
import { useData } from '../context/DataContext';
import { formatAmount, formatTimeAgo } from '../utils/formatters';

export default function RecentActivity() {
  const { recentActivity, hideValues, currency } = useData();

  const activityIcons = {
    withdrawal: {
      icon: ArrowUpRight,
      bg: 'bg-emerald-50 dark:bg-emerald-950/40',
      text: 'text-emerald-600 dark:text-emerald-400',
      label: 'Retiro / Payout'
    },
    evaluation: {
      icon: ArrowDownRight,
      bg: 'bg-blue-50 dark:bg-blue-950/40',
      text: 'text-blue-600 dark:text-blue-400',
      label: 'Evaluación'
    },
    activation: {
      icon: CheckCircle2,
      bg: 'bg-purple-50 dark:bg-purple-950/40',
      text: 'text-purple-600 dark:text-purple-400',
      label: 'Activación Live'
    },
    reset: {
      icon: RefreshCw,
      bg: 'bg-amber-50 dark:bg-amber-950/40',
      text: 'text-amber-600 dark:text-amber-400',
      label: 'Reset de Cuenta'
    }
  };

  const latestItems = recentActivity.slice(0, 6);

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700/80 p-4 sm:p-6 transition-all">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
            Actividad Reciente
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Últimas transacciones y movimientos
          </p>
        </div>

        <NavLink
          to="/dashboard/activity"
          className="inline-flex items-center gap-1 text-xs font-semibold text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 transition-colors"
        >
          <span>Ver todas</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </NavLink>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
        {latestItems.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            No hay movimientos registrados todavía.
          </div>
        ) : latestItems.map((item) => {
          const cfg = activityIcons[item.activity_type] || activityIcons.evaluation;
          const Icon = cfg.icon;
          const isPositive = item.activity_type === 'withdrawal';

          return (
            <div key={item.activity_id} className="py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${cfg.bg} ${cfg.text}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {item.account_name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 truncate">
                    <span className="font-medium text-slate-700 dark:text-slate-300">{item.company_name}</span>
                    <span>•</span>
                    <span>{cfg.label}</span>
                  </p>
                </div>
              </div>

              <div className="text-right flex-shrink-0">
                <p className={`text-sm font-bold ${
                  isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-white'
                }`}>
                  {isPositive ? '+' : '-'}{formatAmount(item.activity_amount, item.amount_eur, hideValues, currency)}
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500">
                  {formatTimeAgo(item.activity_date)}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
