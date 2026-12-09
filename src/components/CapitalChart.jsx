import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { useData } from '../context/DataContext';
import { formatCurrency, formatShortDate, formatAmount, getLocalTodayYMD } from '../utils/formatters';

export default function CapitalChart() {
  const { indicators, hideValues, theme, currency } = useData();
  const currencySymbol = currency === 'EUR' ? '€' : '$';
  const [timeFilter, setTimeFilter] = useState('all'); // '7d' | '1m' | '3m' | '6m' | '1y' | 'all'

  const rawData = indicators?.capital_evolution || [];

  // Filter data according to timeFilter (local date arithmetic with month-end clamping)
  const chartData = useMemo(() => {
    if (!rawData.length) return [];
    if (timeFilter === 'all') return rawData;

    const now = new Date();
    const subtractMonthsClamped = (base, months) => {
      const targetYear = base.getFullYear();
      const targetMonth = base.getMonth() - months;
      const lastDayOfTarget = new Date(targetYear, targetMonth + 1, 0).getDate();
      return new Date(targetYear, targetMonth, Math.min(base.getDate(), lastDayOfTarget));
    };

    let cutoff;
    if (timeFilter === '7d') cutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
    else if (timeFilter === '1m') cutoff = subtractMonthsClamped(now, 1);
    else if (timeFilter === '3m') cutoff = subtractMonthsClamped(now, 3);
    else if (timeFilter === '6m') cutoff = subtractMonthsClamped(now, 6);
    else if (timeFilter === '1y') cutoff = subtractMonthsClamped(now, 12);
    else cutoff = now;

    const cutoffStr = getLocalTodayYMD(cutoff);
    return rawData.filter(d => d.date >= cutoffStr);
  }, [rawData, timeFilter]);

  const isDark = theme === 'dark';

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white dark:bg-slate-800 p-3 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 text-xs">
          <p className="font-semibold text-slate-700 dark:text-slate-200 mb-1.5">{label}</p>
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-4">
              <span className="text-purple-600 dark:text-purple-400 font-medium">Capital Total:</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {formatAmount(data.running_total, data.running_total_eur, hideValues, currency)}
              </span>
            </div>
            {(data.daily_profit > 0 || data.daily_profit_eur > 0) && (
              <div className="flex items-center justify-between gap-4 text-emerald-600 dark:text-emerald-400">
                <span>Ganancia del día:</span>
                <span className="font-semibold">+{formatAmount(data.daily_profit, data.daily_profit_eur, hideValues, currency)}</span>
              </div>
            )}
            {(data.daily_expense > 0 || data.daily_expense_eur > 0) && (
              <div className="flex items-center justify-between gap-4 text-rose-600 dark:text-rose-400">
                <span>Gasto del día:</span>
                <span className="font-semibold">-{formatAmount(data.daily_expense, data.daily_expense_eur, hideValues, currency)}</span>
              </div>
            )}
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700/80 p-4 sm:p-6 transition-all">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
            Evolución del Capital
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Seguimiento de tu rendimiento en el tiempo
          </p>
          {/* Legends */}
          <div className="flex items-center gap-3.5 mt-2 text-xs font-semibold">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-purple-600" />
              <span className="text-slate-600 dark:text-slate-400">Capital</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span className="text-slate-600 dark:text-slate-400">Ganancias</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              <span className="text-slate-600 dark:text-slate-400">Gastos</span>
            </div>
          </div>
        </div>

        {/* Controls & Legends */}
        <div className="flex items-center gap-2 flex-wrap">


          {/* Time range selector */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-900 p-0.5 rounded-lg text-xs font-medium">
            {['7d', '1m', '3m', '6m', '1y', 'all'].map((tab) => (
              <button
                key={tab}
                onClick={() => setTimeFilter(tab)}
                className={`px-2.5 py-1 rounded-md transition-all uppercase ${
                  timeFilter === tab
                    ? 'bg-white dark:bg-slate-800 text-purple-600 dark:text-purple-400 font-bold shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab === 'all' ? 'Todo' : tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Chart Canvas */}
      <div className="h-64 sm:h-72 w-full">
        {chartData.length === 0 ? (
          <div className="h-full flex items-center justify-center text-slate-400 text-sm">
            No hay datos suficientes para el periodo seleccionado
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="capitalGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#7c3aed" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="profitGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="expenseGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.1} />
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#f1f5f9'} vertical={false} />
              <XAxis
                dataKey="date"
                stroke={isDark ? '#64748b' : '#94a3b8'}
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={(val) => formatShortDate(val)}
              />
              <YAxis
                stroke={isDark ? '#64748b' : '#94a3b8'}
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={(val) => {
                  if (hideValues) return '••';
                  const absVal = Math.abs(val);
                  const formattedNum = absVal >= 1000 ? (absVal/1000).toFixed(0) + 'k' : absVal.toFixed(0);
                  return `${val >= 0 ? currencySymbol : '-' + currencySymbol}${formattedNum}`;
                }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey={currency === 'EUR' ? 'running_total_eur' : 'running_total'}
                stroke="#7c3aed"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#capitalGradient)"
              />
              <Area
                type="monotone"
                dataKey={currency === 'EUR' ? 'daily_profit_eur' : 'daily_profit'}
                stroke="#10b981"
                strokeWidth={1.8}
                fillOpacity={1}
                fill="url(#profitGradient)"
              />
              <Area
                type="monotone"
                dataKey={currency === 'EUR' ? 'daily_expense_eur' : 'daily_expense'}
                stroke="#ef4444"
                strokeWidth={1.5}
                fillOpacity={1}
                fill="url(#expenseGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>


    </div>
  );
}
