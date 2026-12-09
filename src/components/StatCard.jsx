import React from 'react';
import { useData } from '../context/DataContext';

export default function StatCard({
  title,
  value,
  icon: Icon,
  color = 'purple',
  trend = null,
  trendUp = true,
  hideWhenPrivate = false
}) {
  const { hideValues } = useData();

  const colorStyles = {
    purple: {
      bg: 'bg-purple-50 dark:bg-purple-950/40',
      text: 'text-purple-600 dark:text-purple-400',
      border: 'border-purple-100 dark:border-purple-900/30'
    },
    blue: {
      bg: 'bg-blue-50 dark:bg-blue-950/40',
      text: 'text-blue-600 dark:text-blue-400',
      border: 'border-blue-100 dark:border-blue-900/30'
    },
    green: {
      bg: 'bg-emerald-50 dark:bg-emerald-950/40',
      text: 'text-emerald-600 dark:text-emerald-400',
      border: 'border-emerald-100 dark:border-emerald-900/30'
    },
    red: {
      bg: 'bg-rose-50 dark:bg-rose-950/40',
      text: 'text-rose-600 dark:text-rose-400',
      border: 'border-rose-100 dark:border-rose-900/30'
    },
    amber: {
      bg: 'bg-amber-50 dark:bg-amber-950/40',
      text: 'text-amber-600 dark:text-amber-400',
      border: 'border-amber-100 dark:border-amber-900/30'
    }
  };

  const currentStyle = colorStyles[color] || colorStyles.purple;

  const displayValue = (hideWhenPrivate && hideValues) ? '•••••' : value;

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200/60 dark:border-slate-700 p-4 transition-all hover:shadow-md flex flex-col justify-between h-[130px]">
      <div className="flex items-center justify-between gap-2">
        {Icon && (
          <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${currentStyle.bg} ${currentStyle.text}`}>
            <Icon className="w-[18px] h-[18px]" />
          </div>
        )}
        {trend && (
          <div className={`inline-flex items-center gap-1 text-[11px] font-bold ${
            trendUp ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
          }`}>
            <span>{trendUp ? '↑' : '↓'}</span>
            <span>{trend}</span>
          </div>
        )}
      </div>

      <div className="mt-2">
        <span className="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 block truncate">
          {title}
        </span>
        <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight mt-0.5">
          {displayValue}
        </h3>
      </div>
    </div>
  );
}
