import React, { useState, useMemo } from 'react';
import {
  Trophy,
  PieChart as PieIcon,
  TrendingUp,
  Award,
  Wallet,
  Building2,
  DollarSign,
  Percent,
  ArrowUpDown,
  BarChart3
} from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { useData } from '../context/DataContext';
import { formatCurrency, formatPercentage, formatAmount } from '../utils/formatters';

const CHART_COLORS = [
  '#8b5cf6', // purple
  '#06b6d4', // cyan
  '#10b981', // emerald
  '#f59e0b', // amber
  '#ec4899', // pink
  '#3b82f6', // blue
  '#6366f1', // indigo
  '#14b8a6', // teal
  '#f43f5e'  // rose
];

export default function RankingPage() {
  const { companyStats, accounts, hideValues, currency, eurusdRate, dateRange, pageLayouts, pageHidden } = useData();

  const [donutMetric, setDonutMetric] = useState('profits'); // 'profits' | 'capital' | 'cost'
  const [sortField, setSortField] = useState('net_profit');
  const [sortAsc, setSortAsc] = useState(false);

  const totalCapitalUSD = useMemo(() => {
    return companyStats.reduce((acc, c) => acc + (Number(c.total_capital) || 0), 0);
  }, [companyStats]);

  const totalCapitalEUR = useMemo(() => {
    return companyStats.reduce((acc, c) => {
      const eurVal = Number(c.total_capital_eur);
      if (!isNaN(eurVal) && eurVal > 0) return acc + eurVal;
      return acc + ((Number(c.total_capital) || 0) / (Number(eurusdRate) || 1.1583));
    }, 0);
  }, [companyStats, eurusdRate]);

  // Podiums calculations
  const topRoi = useMemo(() => {
    return [...companyStats]
      .filter(c => c.roi > 0)
      .sort((a, b) => b.roi - a.roi)
      .slice(0, 3);
  }, [companyStats]);

  const topWithdrawals = useMemo(() => {
    return [...companyStats]
      .filter(c => c.total_profits > 0)
      .sort((a, b) => b.total_profits - a.total_profits)
      .slice(0, 3);
  }, [companyStats]);

  const topWinRate = useMemo(() => {
    return [...companyStats]
      .filter(c => c.total_accounts > 0 && c.passed_accounts > 0)
      .map(c => ({
        ...c,
        pass_rate: (c.passed_accounts / c.total_accounts) * 100
      }))
      .sort((a, b) => b.pass_rate - a.pass_rate)
      .slice(0, 3);
  }, [companyStats]);

  // Donut chart dataset (preserving pre-summed historical EUR values when in EUR mode)
  const donutData = useMemo(() => {
    return companyStats
      .map((c) => {
        let valUSD = 0;
        let valEUR = 0;
        if (donutMetric === 'profits') {
          valUSD = Number(c.total_profits) || 0;
          valEUR = Number(c.total_profits_eur) || 0;
        } else if (donutMetric === 'capital') {
          valUSD = Number(c.total_capital) || 0;
          valEUR = Number(c.total_capital_eur) || 0;
        } else if (donutMetric === 'cost') {
          valUSD = Number(c.total_cost ?? c.total_expenses) || 0;
          valEUR = Number(c.total_cost_eur ?? c.total_expenses_eur) || 0;
        }

        const activeVal = currency === 'EUR' ? valEUR : valUSD;
        return {
          name: c.company_name,
          value: Math.max(0, activeVal),
          valueUSD: Math.max(0, valUSD),
          valueEUR: Math.max(0, valEUR),
          raw: c
        };
      })
      .filter(item => item.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [companyStats, donutMetric, currency]);

  const donutTotal = useMemo(() => {
    return donutData.reduce((sum, item) => sum + item.value, 0);
  }, [donutData]);

  const donutTotalUSD = useMemo(() => {
    return donutData.reduce((sum, item) => sum + item.valueUSD, 0);
  }, [donutData]);

  const donutTotalEUR = useMemo(() => {
    return donutData.reduce((sum, item) => sum + item.valueEUR, 0);
  }, [donutData]);

  // Sorting for main comparative table
  const sortedCompanies = useMemo(() => {
    return [...companyStats].sort((a, b) => {
      if (sortField === 'company_name') {
        const valA = (a.company_name || '').toLowerCase();
        const valB = (b.company_name || '').toLowerCase();
        return sortAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
      }

      let valA = a[sortField];
      let valB = b[sortField];

      if (currency === 'EUR') {
        if (sortField === 'total_capital') {
          valA = a.total_capital_eur ?? a.total_capital ?? 0;
          valB = b.total_capital_eur ?? b.total_capital ?? 0;
        } else if (sortField === 'total_cost') {
          valA = a.total_cost_eur ?? a.total_expenses_eur ?? 0;
          valB = b.total_cost_eur ?? b.total_expenses_eur ?? 0;
        } else if (sortField === 'total_profits') {
          valA = a.total_profits_eur ?? a.total_profits ?? 0;
          valB = b.total_profits_eur ?? b.total_profits ?? 0;
        } else if (sortField === 'net_profit') {
          valA = a.net_profit_eur ?? a.net_profit ?? 0;
          valB = b.net_profit_eur ?? b.net_profit ?? 0;
        }
      } else if (sortField === 'total_cost') {
        valA = a.total_cost ?? a.total_expenses ?? 0;
        valB = b.total_cost ?? b.total_expenses ?? 0;
      }

      if (sortField === 'pass_rate') {
        valA = a.total_accounts > 0 ? (a.passed_accounts / a.total_accounts) : 0;
        valB = b.total_accounts > 0 ? (b.passed_accounts / b.total_accounts) : 0;
      }

      return sortAsc ? (valA || 0) - (valB || 0) : (valB || 0) - (valA || 0);
    });
  }, [companyStats, sortField, sortAsc, currency]);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  const renderSortIndicator = (field) => {
    if (sortField !== field) return <ArrowUpDown className="w-3 h-3 opacity-40" />;
    return <span className="text-purple-600 font-black text-xs">{sortAsc ? '▲' : '▼'}</span>;
  };

  const getRankBadge = (idx) => {
    if (idx === 0) return 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300/40';
    if (idx === 1) return 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border border-slate-300/40';
    return 'bg-amber-50 text-amber-900 dark:bg-amber-900/30 dark:text-amber-400 border border-amber-600/20';
  };

  // Custom Donut Tooltip
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const pct = donutTotal > 0 ? ((data.value / donutTotal) * 100).toFixed(1) : 0;
      return (
        <div className="bg-slate-900 text-white p-3 rounded-xl shadow-xl border border-slate-700 text-xs space-y-1">
          <p className="font-bold text-sm flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: payload[0].color }} />
            {data.name}
          </p>
          <p className="text-slate-300">
            Cuota: <span className="font-bold text-purple-400 font-mono">{pct}%</span>
          </p>
          <p className="text-slate-300">
            Total: <span className="font-bold text-white font-mono">{formatAmount(data.valueUSD, data.valueEUR, hideValues, currency)}</span>
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Trophy className="w-6 h-6 text-amber-500" />
            Ranking y Comparativa de Prop Firms
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Análisis profundo de rentabilidad, distribución de capital y cuota de cobros por empresa
          </p>
        </div>

        <div className="self-start sm:self-auto flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 text-xs font-bold border border-purple-200/60 dark:border-purple-800/60 shadow-sm">
            {dateRange.label || 'Todos los periodos'} ({companyStats.length} empresas registradas)
          </span>
        </div>
      </div>

      {/* KPI Quick Banner */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Empresas Operadas</span>
          <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">{companyStats.length}</p>
          <span className="text-[10px] text-slate-400">{accounts.length} cuentas en total</span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Top ROI Actual</span>
          <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
            {topRoi[0] ? `${topRoi[0].company_name} (${formatPercentage(topRoi[0].roi / 100)})` : 'N/A'}
          </p>
          <span className="text-[10px] text-slate-400">Mayor retorno sobre inversión</span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Líder en Cobros</span>
          <p className="text-xl font-bold text-purple-600 dark:text-purple-400 mt-1 truncate">
            {topWithdrawals[0] ? topWithdrawals[0].company_name : 'N/A'}
          </p>
          <span className="text-[10px] text-slate-400">
            {topWithdrawals[0] ? formatAmount(topWithdrawals[0].total_profits, topWithdrawals[0].total_profits_eur, hideValues, currency) : (currency === 'EUR' ? '0,00 €' : '$0')}
          </span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Capital Bajo Gestión</span>
          <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">
            {formatAmount(totalCapitalUSD, totalCapitalEUR, hideValues, currency)}
          </p>
          <span className="text-[10px] text-slate-400">Suma total de tamaño asignado</span>
        </div>
      </div>

      {/* SECTION: Gráfico Donut de Distribución de Capital y Ganancias */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <PieIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-slate-900 dark:text-white text-base">
                Distribución y Cuota de Mercado por Empresa
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Visualiza el peso porcentual de cada prop firm en tu portafolio
              </p>
            </div>
          </div>

          {/* Metric Selector Tabs */}
          <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-900 rounded-xl text-xs font-semibold self-start sm:self-auto">
            {[
              { id: 'profits', label: 'Ganancias / Retiros' },
              { id: 'capital', label: 'Capital Asignado' },
              { id: 'cost', label: 'Inversión / Costes' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setDonutMetric(tab.id)}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  donutMetric === tab.id
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {donutData.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <PieIcon className="w-12 h-12 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
            <p className="font-semibold text-slate-600 dark:text-slate-400">No hay datos registrados para esta métrica</p>
            <p className="text-xs text-slate-400 mt-1">Registra retiros o asigna cuentas para ver el desglose gráfico.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Donut Chart */}
            <div className="lg:col-span-6 h-64 sm:h-72 relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={donutData}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={105}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {donutData.map((entry, index) => (
                      <Cell
                        key={`cell-${entry.name}`}
                        fill={CHART_COLORS[index % CHART_COLORS.length]}
                        stroke="transparent"
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>

              {/* Center stat in donut */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Total</span>
                <span className="text-lg font-black text-slate-900 dark:text-white font-mono">
                  {formatAmount(donutTotalUSD, donutTotalEUR, hideValues, currency)}
                </span>
              </div>
            </div>

            {/* Breakdown List */}
            <div className="lg:col-span-6 space-y-2.5">
              {donutData.map((item, idx) => {
                const color = CHART_COLORS[idx % CHART_COLORS.length];
                const pct = donutTotal > 0 ? ((item.value / donutTotal) * 100).toFixed(1) : '0.0';

                return (
                  <div
                    key={item.name}
                    className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-700/60 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-3.5 h-3.5 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
                      <span className="font-bold text-slate-900 dark:text-white truncate">
                        {item.name}
                      </span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {item.raw.total_accounts} ctas
                      </span>
                    </div>

                    <div className="flex items-center gap-4 text-right flex-shrink-0">
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white block font-mono">
                          {formatAmount(item.valueUSD, item.valueEUR, hideValues, currency)}
                        </span>
                      </div>
                      <div className="w-14 text-right">
                        <span className="font-mono font-black text-purple-600 dark:text-purple-400 text-xs">
                          {pct}%
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Dynamic widgets controlled by Settings -> Disposición -> Ranking Prop Firms */}
      {(() => {
        const activeWidgets = (pageLayouts?.ranking || ['ranking_podiums', 'ranking_table']).filter(
          (wId) => !(pageHidden?.ranking || []).includes(wId)
        );

        const renderPodiumsSection = () => (
          <div key="ranking_podiums" className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Top ROI */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <Trophy className="w-5 h-5 text-amber-500" />
                <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                  Top Empresas por ROI
                </h3>
              </div>
              <div className="space-y-3">
                {topRoi.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">No hay empresas con ROI positivo</p>
                ) : (
                  topRoi.map((comp, idx) => (
                    <div key={comp.company_name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2.5">
                        <span className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs ${getRankBadge(idx)}`}>
                          {idx + 1}
                        </span>
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white">{comp.company_name}</p>
                          <p className="text-[10px] text-slate-400">{comp.total_accounts} cuentas</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-emerald-600 dark:text-emerald-400">{formatPercentage(comp.roi / 100)}</p>
                        <p className="text-[10px] text-slate-400">{formatAmount(comp.net_profit, comp.net_profit_eur, hideValues, currency)}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Top Retiros */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <DollarSign className="w-5 h-5 text-emerald-500" />
                <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                  Top Empresas por Retiros
                </h3>
              </div>
              <div className="space-y-3">
                {topWithdrawals.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">No hay retiros registrados</p>
                ) : (
                  topWithdrawals.map((comp, idx) => (
                    <div key={comp.company_name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2.5">
                        <span className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs ${getRankBadge(idx)}`}>
                          {idx + 1}
                        </span>
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white">{comp.company_name}</p>
                          <p className="text-[10px] text-slate-400">{comp.total_accounts} cuentas</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-purple-600 dark:text-purple-400">
                          {formatAmount(comp.total_profits, comp.total_profits_eur, hideValues, currency)}
                        </p>
                        <p className="text-[10px] text-slate-400">{comp.active_accounts} activas</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Top Tasa de Pase a Live */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <Award className="w-5 h-5 text-indigo-500" />
                <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                  Top Tasa de Pase a Live
                </h3>
              </div>
              <div className="space-y-3">
                {topWinRate.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">No hay cuentas aprobadas registradas</p>
                ) : (
                  topWinRate.map((comp, idx) => (
                    <div key={comp.company_name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2.5">
                        <span className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs ${getRankBadge(idx)}`}>
                          {idx + 1}
                        </span>
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white">{comp.company_name}</p>
                          <p className="text-[10px] text-slate-400">{comp.passed_accounts} de {comp.total_accounts} pasadas</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-indigo-600 dark:text-indigo-400">{comp.pass_rate.toFixed(1)}%</p>
                        <p className="text-[10px] text-slate-400">Efectividad</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        );

        const renderTableSection = () => (
          <div key="ranking_table" className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-purple-600" />
                <h3 className="font-bold text-slate-900 dark:text-white text-base">
                  Tabla Clasificatoria Completa
                </h3>
              </div>
              <span className="text-xs text-slate-400">Haz clic en los encabezados para ordenar</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400">
                    <th
                      onClick={() => handleSort('company_name')}
                      className="p-3.5 pl-6 font-semibold cursor-pointer hover:text-purple-600"
                    >
                      <div className="flex items-center gap-1.5">
                        <span>Empresa</span>
                        {renderSortIndicator('company_name')}
                      </div>
                    </th>
                    <th
                      onClick={() => handleSort('total_accounts')}
                      className="p-3.5 font-semibold cursor-pointer hover:text-purple-600"
                    >
                      <div className="flex items-center gap-1.5">
                        <span>Cuentas</span>
                        {renderSortIndicator('total_accounts')}
                      </div>
                    </th>
                    <th
                      onClick={() => handleSort('total_capital')}
                      className="p-3.5 font-semibold cursor-pointer hover:text-purple-600"
                    >
                      <div className="flex items-center gap-1.5">
                        <span>Capital Total</span>
                        {renderSortIndicator('total_capital')}
                      </div>
                    </th>
                    <th
                      onClick={() => handleSort('total_cost')}
                      className="p-3.5 font-semibold cursor-pointer hover:text-purple-600"
                    >
                      <div className="flex items-center gap-1.5">
                        <span>Gastado</span>
                        {renderSortIndicator('total_cost')}
                      </div>
                    </th>
                    <th
                      onClick={() => handleSort('total_profits')}
                      className="p-3.5 font-semibold cursor-pointer hover:text-purple-600"
                    >
                      <div className="flex items-center gap-1.5">
                        <span>Retirado</span>
                        {renderSortIndicator('total_profits')}
                      </div>
                    </th>
                    <th
                      onClick={() => handleSort('net_profit')}
                      className="p-3.5 font-semibold cursor-pointer hover:text-purple-600"
                    >
                      <div className="flex items-center gap-1.5">
                        <span>Beneficio Neto</span>
                        {renderSortIndicator('net_profit')}
                      </div>
                    </th>
                    <th
                      onClick={() => handleSort('roi')}
                      className="p-3.5 font-semibold cursor-pointer hover:text-purple-600"
                    >
                      <div className="flex items-center gap-1.5">
                        <span>ROI</span>
                        {renderSortIndicator('roi')}
                      </div>
                    </th>
                    <th
                      onClick={() => handleSort('pass_rate')}
                      className="p-3.5 pr-6 font-semibold cursor-pointer hover:text-purple-600"
                    >
                      <div className="flex items-center gap-1.5">
                        <span>Tasa Pase</span>
                        {renderSortIndicator('pass_rate')}
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                  {sortedCompanies.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-400">
                        No hay empresas registradas
                      </td>
                    </tr>
                  ) : (
                    sortedCompanies.map((c) => {
                      const passRate = c.total_accounts > 0 ? ((c.passed_accounts / c.total_accounts) * 100).toFixed(0) : '0';
                      const isNetPositive = Number(currency === 'EUR' ? (c.net_profit_eur ?? c.net_profit) : c.net_profit) >= 0;

                      return (
                        <tr
                          key={c.company_name}
                          className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="p-3.5 pl-6 font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <Building2 className="w-4 h-4 text-purple-600 flex-shrink-0" />
                            <span>{c.company_name}</span>
                          </td>
                          <td className="p-3.5 font-medium text-slate-700 dark:text-slate-300">
                            <span>{c.total_accounts}</span>
                            <span className="text-[10px] text-slate-400 ml-1">
                              ({c.active_accounts || 0} activas, {c.breached_accounts || 0} quemadas)
                            </span>
                          </td>
                          <td className="p-3.5 font-mono text-slate-700 dark:text-slate-300">
                            {formatAmount(c.total_capital || 0, c.total_capital_eur, hideValues, currency)}
                          </td>
                          <td className="p-3.5 font-mono text-rose-600 dark:text-rose-400 font-semibold">
                            -{formatAmount(c.total_cost ?? c.total_expenses ?? 0, c.total_cost_eur ?? c.total_expenses_eur ?? 0, hideValues, currency)}
                          </td>
                          <td className="p-3.5 font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                            +{formatAmount(c.total_profits, c.total_profits_eur, hideValues, currency)}
                          </td>
                          <td className="p-3.5 font-mono font-bold">
                            <span className={isNetPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
                              {isNetPositive ? '+' : ''}{formatAmount(c.net_profit, c.net_profit_eur, hideValues, currency)}
                            </span>
                          </td>
                          <td className="p-3.5 font-mono font-bold">
                            <span className={c.roi >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
                              {formatPercentage(c.roi / 100)}
                            </span>
                          </td>
                          <td className="p-3.5 pr-6 font-mono">
                            <div className="flex items-center gap-2">
                              <div className="w-16 h-2 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-purple-600 rounded-full"
                                  style={{ width: `${Math.min(100, Math.max(0, Number(passRate)))}%` }}
                                />
                              </div>
                              <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs">
                                {passRate}%
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );

        return activeWidgets.map((wId) => {
          if (wId === 'ranking_podiums') return renderPodiumsSection();
          if (wId === 'ranking_table') return renderTableSection();
          return null;
        });
      })()}
    </div>
  );
}
