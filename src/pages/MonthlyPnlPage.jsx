import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';
import { TrendingUp, TrendingDown, Scale } from 'lucide-react';
import { useData } from '../context/DataContext';
import { formatCurrency, formatPercentage, formatAmount, getTransactionEurAmount } from '../utils/formatters';

export default function MonthlyPnlPage() {
  const {
    accounts = [],
    transactions = [],
    hideValues,
    theme,
    currency,
    eurusdRate,
    dateRange,
    pageLayouts,
    pageHidden
  } = useData();

  const accountLookup = useMemo(() => {
    const map = new Map();
    accounts.forEach(a => map.set(a.id, a));
    return map;
  }, [accounts]);
 
  // Filter transactions based on active date range
  const filteredTxs = useMemo(() => {
    return transactions.filter(t => {
      const rawDate = t.date || t.created_at;
      if (!rawDate) return !dateRange.startDate && !dateRange.endDate;
      const txDate = rawDate.split('T')[0];
      if (dateRange.startDate && txDate < dateRange.startDate) return false;
      if (dateRange.endDate && txDate > dateRange.endDate) return false;
      return true;
    });
  }, [transactions, dateRange]);

  // Translate month index to Spanish short name
  const getMonthNameShort = (monthIndex) => {
    const months = [
      'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
      'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'
    ];
    return months[monthIndex];
  };

  // Translate month index to Spanish full name
  const getMonthNameFull = (monthIndex) => {
    const fullMonths = [
      'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
      'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];
    return fullMonths[monthIndex];
  };

  // Group transactions by month in sequential order with both USD and individual EUR sums
  const monthlyStats = useMemo(() => {
    const statsMap = {};

    filteredTxs.forEach(tx => {
      const rawDate = tx.date || tx.created_at;
      if (!rawDate) return;
      const parts = rawDate.split('T')[0].split('-');
      const year = parseInt(parts[0], 10);
      const monthIndex = parseInt(parts[1], 10) - 1;
      const monthKey = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;

      if (!statsMap[monthKey]) {
        statsMap[monthKey] = {
          key: monthKey,
          year,
          monthIndex,
          ingresos: 0,
          gastos: 0,
          neto: 0,
          ingresos_eur: 0,
          gastos_eur: 0,
          neto_eur: 0,
        };
      }

      const amtUSD = Number(tx.amount) || 0;
      const amtEUR = getTransactionEurAmount(tx, accountLookup, eurusdRate);
      if (tx.type === 'withdrawal') {
        statsMap[monthKey].ingresos += amtUSD;
        statsMap[monthKey].ingresos_eur += amtEUR;
      } else {
        statsMap[monthKey].gastos += amtUSD;
        statsMap[monthKey].gastos_eur += amtEUR;
      }
    });

    // Generate consecutive months for the selected date range (timezone-safe string parsing)
    const now = new Date();
    const parseYearMonth = (ymdStr) => {
      const parts = String(ymdStr).split('T')[0].split('-');
      const y = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10) - 1;
      return !isNaN(y) && !isNaN(m) ? { year: y, month: m } : null;
    };

    const txSource = dateRange.startDate || dateRange.endDate ? filteredTxs : transactions;
    const sortedYmds = txSource
      .map(t => (t.date || t.created_at || '').split('T')[0])
      .filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d))
      .sort();

    const parsedStart = dateRange.startDate ? parseYearMonth(dateRange.startDate) : null;
    const parsedEnd = dateRange.endDate ? parseYearMonth(dateRange.endDate) : null;
    const firstTxYM = sortedYmds.length > 0 ? parseYearMonth(sortedYmds[0]) : null;
    const lastTxYM = sortedYmds.length > 0 ? parseYearMonth(sortedYmds[sortedYmds.length - 1]) : null;

    let startYear = parsedStart?.year ?? firstTxYM?.year ?? now.getFullYear();
    let startMonth = parsedStart?.month ?? firstTxYM?.month ?? now.getMonth();
    let endYear = parsedEnd?.year ?? lastTxYM?.year ?? (parsedStart ? now.getFullYear() : startYear);
    let endMonth = parsedEnd?.month ?? lastTxYM?.month ?? (parsedStart ? now.getMonth() : startMonth);

    if (startYear > endYear || (startYear === endYear && startMonth > endMonth)) {
      endYear = startYear;
      endMonth = startMonth;
    }

    const monthsList = [];
    let currentY = startYear;
    let currentM = startMonth;

    while (currentY < endYear || (currentY === endYear && currentM <= endMonth)) {
      const monthKey = `${currentY}-${String(currentM + 1).padStart(2, '0')}`;
      const monthData = statsMap[monthKey] || {
        key: monthKey,
        year: currentY,
        monthIndex: currentM,
        ingresos: 0,
        gastos: 0,
        neto: 0,
        ingresos_eur: 0,
        gastos_eur: 0,
        neto_eur: 0,
      };

      monthData.neto = monthData.ingresos - monthData.gastos;
      monthData.neto_eur = monthData.ingresos_eur - monthData.gastos_eur;
      monthsList.push(monthData);

      currentM++;
      if (currentM > 11) {
        currentM = 0;
        currentY++;
      }
    }

    return monthsList;
  }, [filteredTxs, transactions, dateRange, accountLookup, eurusdRate]);

  // Compute aggregations for stats cards in both USD and individual-summed EUR
  const totalIngresosUSD = useMemo(() => monthlyStats.reduce((sum, m) => sum + m.ingresos, 0), [monthlyStats]);
  const totalIngresosEUR = useMemo(() => monthlyStats.reduce((sum, m) => sum + m.ingresos_eur, 0), [monthlyStats]);

  const totalGastosUSD = useMemo(() => monthlyStats.reduce((sum, m) => sum + m.gastos, 0), [monthlyStats]);
  const totalGastosEUR = useMemo(() => monthlyStats.reduce((sum, m) => sum + m.gastos_eur, 0), [monthlyStats]);

  const totalNetoUSD = totalIngresosUSD - totalGastosUSD;
  const totalNetoEUR = totalIngresosEUR - totalGastosEUR;

  const currentNeto = currency === 'EUR' ? totalNetoEUR : totalNetoUSD;
  const currentIngresos = currency === 'EUR' ? totalIngresosEUR : totalIngresosUSD;
  const marginRatio = currentIngresos > 0 ? (currentNeto / currentIngresos) : 0;

  const isDark = theme === 'dark';

  // Format tick labels for YAxis
  const formatYAxis = (val) => {
    const symbol = currency === 'EUR' ? '€' : '$';
    if (Math.abs(val) >= 1000) {
      return `${(val / 1000).toFixed(0)}k ${symbol}`;
    }
    return `${val.toFixed(0)} ${symbol}`;
  };

  // Custom Chart Tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const rowItem = payload[0]?.payload?.rawItem;
      return (
        <div className="bg-white dark:bg-slate-800 p-3.5 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 text-xs space-y-1.5 animate-fade-in">
          <p className="font-bold text-slate-800 dark:text-slate-200">{label}</p>
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-4 text-emerald-600 dark:text-emerald-400 font-medium">
              <span>Ingresos:</span>
              <span className="font-bold">
                {rowItem ? formatAmount(rowItem.ingresos, rowItem.ingresos_eur, hideValues, currency) : '0.00'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 text-rose-600 dark:text-rose-400 font-medium">
              <span>Gastos:</span>
              <span className="font-bold">
                {rowItem ? formatAmount(rowItem.gastos, rowItem.gastos_eur, hideValues, currency) : '0.00'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 text-purple-600 dark:text-purple-400 font-bold border-t border-slate-100 dark:border-slate-700/80 pt-1.5 mt-0.5">
              <span>Neto:</span>
              <span>
                {rowItem ? formatAmount(rowItem.neto, rowItem.neto_eur, hideValues, currency) : '0.00'}
              </span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  // Format data specifically for Recharts
  const chartData = useMemo(() => {
    return monthlyStats.map(item => ({
      name: `${getMonthNameShort(item.monthIndex)} '${String(item.year).substring(2)}`,
      ingresos: currency === 'EUR' ? item.ingresos_eur : item.ingresos,
      gastos: currency === 'EUR' ? item.gastos_eur : item.gastos,
      neto: currency === 'EUR' ? item.neto_eur : item.neto,
      rawItem: item
    }));
  }, [monthlyStats, currency]);

  const activeWidgets = (pageLayouts?.monthly_pnl || ['monthly_kpis', 'monthly_chart', 'monthly_table']).filter(
    (wId) => !(pageHidden?.monthly_pnl || []).includes(wId)
  );

  const renderMonthlyKpis = () => (
    <div key="monthly_kpis" className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {/* Total Income */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/60 dark:border-slate-700 p-5 shadow-sm flex items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 flex items-center justify-center text-emerald-600 dark:text-emerald-400 flex-shrink-0">
          <TrendingUp className="w-6 h-6" />
        </div>
        <div>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
            Ingresos totales
          </span>
          <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1">
            {formatAmount(totalIngresosUSD, totalIngresosEUR, hideValues, currency)}
          </h3>
        </div>
      </div>

      {/* Total Expenses */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/60 dark:border-slate-700 p-5 shadow-sm flex items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-950/40 flex items-center justify-center text-rose-600 dark:text-rose-400 flex-shrink-0">
          <TrendingDown className="w-6 h-6" />
        </div>
        <div>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
            Gastos totales
          </span>
          <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1">
            {formatAmount(totalGastosUSD, totalGastosEUR, hideValues, currency)}
          </h3>
        </div>
      </div>

      {/* Net Profit */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/60 dark:border-slate-700 p-5 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-50 dark:bg-purple-950/40 flex items-center justify-center text-purple-600 dark:text-purple-400 flex-shrink-0">
            <Scale className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
              Beneficio neto
            </span>
            <h3 className={`text-xl sm:text-2xl font-black mt-1 ${currentNeto >= 0 ? 'text-slate-900 dark:text-white' : 'text-rose-600'}`}>
              {formatAmount(totalNetoUSD, totalNetoEUR, hideValues, currency)}
            </h3>
          </div>
        </div>
        <div className={`inline-flex items-center text-xs font-black ${currentNeto >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600'}`}>
          <span>{currentNeto >= 0 ? '↑' : '↓'} {formatPercentage(marginRatio)} margen</span>
        </div>
      </div>
    </div>
  );

  const renderMonthlyChart = () => (
    <div key="monthly_chart" className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/60 dark:border-slate-700 p-5 shadow-sm space-y-4">
      <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
        Evolución mensual
      </h3>
      <div className="h-[320px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={chartData}
            margin={{ top: 20, right: 10, left: -10, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? '#334155' : '#f1f5f9'} />
            <XAxis
              dataKey="name"
              tickLine={false}
              axisLine={false}
              tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11, fontWeight: 500 }}
            />
            <YAxis
              tickFormatter={formatYAxis}
              tickLine={false}
              axisLine={false}
              tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11, fontWeight: 500 }}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'transparent' }} />
            <Bar dataKey="gastos" name="Gastos" fill="#ef4444" radius={[4, 4, 0, 0]} barSize={16} />
            <Bar dataKey="ingresos" name="Ingresos" fill="#10b981" radius={[4, 4, 0, 0]} barSize={16} />
            <Line
              type="monotone"
              dataKey="neto"
              name="Neto"
              stroke="#a855f7"
              strokeWidth={2.5}
              dot={{ r: 4, fill: '#a855f7', strokeWidth: 1 }}
              activeDot={{ r: 6 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      {/* Legends */}
      <div className="flex items-center justify-center gap-6 text-xs font-semibold pt-2">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
          <span className="text-slate-600 dark:text-slate-300">Gastos</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
          <span className="text-slate-600 dark:text-slate-300">Ingresos</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-purple-500" />
          <span className="text-slate-600 dark:text-slate-300">Neto</span>
        </div>
      </div>
    </div>
  );

  const renderMonthlyTable = () => (
    <div key="monthly_table" className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/60 dark:border-slate-700 p-5 shadow-sm space-y-4">
      <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
        Detalle por mes
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-xs sm:text-sm text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-700 text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              <th className="py-3 px-4">Mes</th>
              <th className="py-3 px-4 text-right">Ingresos</th>
              <th className="py-3 px-4 text-right">Gastos</th>
              <th className="py-3 px-4 text-right">Neto</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 dark:divide-slate-700/50">
            {monthlyStats.map((item) => {
              const isNetPositive = (currency === 'EUR' ? item.neto_eur : item.neto) >= 0;
              return (
                <tr key={item.key} className="hover:bg-slate-50/50 dark:hover:bg-slate-700/30 transition-colors">
                  <td className="py-3.5 px-4 font-semibold text-slate-700 dark:text-slate-300">
                    {getMonthNameShort(item.monthIndex)} {item.year}
                  </td>
                  <td className="py-3.5 px-4 text-right font-medium text-emerald-600 dark:text-emerald-400">
                    {formatAmount(item.ingresos, item.ingresos_eur, hideValues, currency)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-medium text-rose-600 dark:text-rose-400">
                    {formatAmount(item.gastos, item.gastos_eur, hideValues, currency)}
                  </td>
                  <td className={`py-3.5 px-4 text-right font-bold ${isNetPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600'}`}>
                    {formatAmount(item.neto, item.neto_eur, hideValues, currency)}
                  </td>
                </tr>
              );
            })}
            {/* Table Footer (Totals) */}
            <tr className="bg-slate-50/50 dark:bg-slate-900/60 font-black border-t border-slate-200 dark:border-slate-700">
              <td className="py-4 px-4 text-slate-900 dark:text-white uppercase tracking-wider">
                Total
              </td>
              <td className="py-4 px-4 text-right text-emerald-600 dark:text-emerald-400">
                {formatAmount(totalIngresosUSD, totalIngresosEUR, hideValues, currency)}
              </td>
              <td className="py-4 px-4 text-right text-rose-600 dark:text-rose-400">
                {formatAmount(totalGastosUSD, totalGastosEUR, hideValues, currency)}
              </td>
              <td className={`py-4 px-4 text-right ${currentNeto >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600'}`}>
                {formatAmount(totalNetoUSD, totalNetoEUR, hideValues, currency)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {activeWidgets.map((wId) => {
        if (wId === 'monthly_kpis') return renderMonthlyKpis();
        if (wId === 'monthly_chart') return renderMonthlyChart();
        if (wId === 'monthly_table') return renderMonthlyTable();
        return null;
      })}
    </div>
  );
}
