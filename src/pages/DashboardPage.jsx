import React, { useState, useMemo } from 'react';
import {
  FileText,
  CheckCircle,
  Percent,
  TrendingDown,
  TrendingUp,
  DollarSign,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Check,
  RotateCcw,
  Sparkles,
  Eye,
  EyeOff
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { formatCurrency, formatPercentage, formatAmount, parseLocalDate } from '../utils/formatters';
import StatCard from '../components/StatCard';
import CapitalChart from '../components/CapitalChart';
import CompanyAnalysis from '../components/CompanyAnalysis';

export default function DashboardPage() {
  const {
    indicators,
    accounts = [],
    transactions = [],
    hideValues,
    currency,
    dateRange = {},
    dashboardWidgets,
    hiddenWidgets = [],
    setDashboardWidgets,
    resetDashboardWidgets,
    toggleWidgetVisibility,
    isEditingDashboard,
    setIsEditingDashboard
  } = useData();

  const [draggedWidgetId, setDraggedWidgetId] = useState(null);
  const [dragOverWidgetId, setDragOverWidgetId] = useState(null);

  const netProfitUSD = indicators?.net_profit || 0;
  const netProfitEUR = indicators?.net_profit_eur || 0;
  const isProfitPositive = (currency === 'EUR' ? netProfitEUR : netProfitUSD) >= 0;

  // Calculate dynamic average expense in USD and EUR filtered to active dateRange
  const periodExpenseCount = useMemo(() => {
    const filteredExpenseTxs = transactions.filter(t => {
      if (t.type === 'withdrawal' || (Number(t.amount) || 0) <= 0) return false;
      const rawDate = t.date || t.created_at;
      if (!rawDate) return !dateRange?.startDate && !dateRange?.endDate;
      const txDate = rawDate.split('T')[0];
      if (dateRange?.startDate && txDate < dateRange.startDate) return false;
      if (dateRange?.endDate && txDate > dateRange.endDate) return false;
      return true;
    });
    const accountsWithExpenseTxs = new Set(filteredExpenseTxs.map(t => t.account_id));
    const fallbackCostCount = accounts.filter(a => {
      if ((Number(a.cost) || 0) <= 0 || accountsWithExpenseTxs.has(a.id)) return false;
      const rawDate = a.date || a.created_at;
      if (!rawDate) return !dateRange?.startDate && !dateRange?.endDate;
      const accDate = rawDate.split('T')[0];
      if (dateRange?.startDate && accDate < dateRange.startDate) return false;
      if (dateRange?.endDate && accDate > dateRange.endDate) return false;
      return true;
    }).length;
    return filteredExpenseTxs.length + fallbackCostCount;
  }, [transactions, accounts, dateRange?.startDate, dateRange?.endDate]);

  const avgExpenseUSD = useMemo(() => {
    return periodExpenseCount > 0 ? (indicators?.total_expenses || 0) / periodExpenseCount : 0;
  }, [periodExpenseCount, indicators]);

  const avgExpenseEUR = useMemo(() => {
    return periodExpenseCount > 0 ? (indicators?.total_expenses_eur || 0) / periodExpenseCount : 0;
  }, [periodExpenseCount, indicators]);

  // Calculate daily stats (best day, worst day, average daily change based on natural calendar days) in both USD and EUR
  const dailyStats = useMemo(() => {
    const timeline = indicators?.capital_evolution || [];
    if (!timeline.length) {
      return {
        bestDay: 0,
        worstDay: 0,
        avgDaily: 0,
        bestDay_eur: 0,
        worstDay_eur: 0,
        avgDaily_eur: 0,
        totalWithdrawals: indicators?.total_withdrawals || 0
      };
    }

    const changes = timeline.map(d => d.daily_profit - d.daily_expense);
    const bestDay = Math.max(...changes, 0);
    const worstDay = Math.min(...changes, 0);

    const changes_eur = timeline.map(d => (d.daily_profit_eur || 0) - (d.daily_expense_eur || 0));
    const bestDay_eur = Math.max(...changes_eur, 0);
    const worstDay_eur = Math.min(...changes_eur, 0);

    // Compute natural calendar days of the period
    let naturalDays = 1;
    if (dateRange?.startDate && dateRange?.endDate) {
      const start = parseLocalDate(dateRange.startDate);
      const end = parseLocalDate(dateRange.endDate);
      naturalDays = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1);
    } else if (dateRange?.startDate) {
      const start = parseLocalDate(dateRange.startDate);
      const now = new Date();
      const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      naturalDays = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1);
    } else if (timeline.length > 0) {
      const firstDate = parseLocalDate(timeline[0].date);
      const lastDate = parseLocalDate(timeline[timeline.length - 1].date);
      naturalDays = Math.max(1, Math.round((lastDate - firstDate) / (1000 * 60 * 60 * 24)) + 1);
    }

    const avgDaily = netProfitUSD / naturalDays;
    const avgDaily_eur = netProfitEUR / naturalDays;

    return {
      bestDay,
      worstDay,
      avgDaily,
      bestDay_eur,
      worstDay_eur,
      avgDaily_eur,
      naturalDays,
      totalWithdrawals: indicators?.total_withdrawals || 0
    };
  }, [indicators, dateRange, netProfitUSD, netProfitEUR]);

  // Drag and drop handlers
  const handleDragStart = (e, widgetId) => {
    setDraggedWidgetId(widgetId);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', widgetId);
  };

  const handleDragOver = (e, widgetId) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverWidgetId !== widgetId) {
      setDragOverWidgetId(widgetId);
    }
  };

  const handleDragLeave = () => {
    setDragOverWidgetId(null);
  };

  const handleDrop = (e, targetWidgetId) => {
    e.preventDefault();
    if (!draggedWidgetId || draggedWidgetId === targetWidgetId) {
      setDraggedWidgetId(null);
      setDragOverWidgetId(null);
      return;
    }

    const newOrder = [...dashboardWidgets];
    const sourceIndex = newOrder.indexOf(draggedWidgetId);
    const targetIndex = newOrder.indexOf(targetWidgetId);

    if (sourceIndex !== -1 && targetIndex !== -1) {
      newOrder.splice(sourceIndex, 1);
      newOrder.splice(targetIndex, 0, draggedWidgetId);
      setDashboardWidgets(newOrder);
    }

    setDraggedWidgetId(null);
    setDragOverWidgetId(null);
  };

  const handleDragEnd = () => {
    setDraggedWidgetId(null);
    setDragOverWidgetId(null);
  };

  // Move up/down manual actions
  const moveWidget = (widgetId, direction) => {
    const activeList = isEditingDashboard
      ? dashboardWidgets.filter(w => !hiddenWidgets.includes(w))
      : dashboardWidgets;
    const index = activeList.indexOf(widgetId);
    if (index === -1) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= activeList.length) return;

    const targetWidgetId = activeList[targetIndex];
    const newOrder = [...dashboardWidgets];
    const realSourceIdx = newOrder.indexOf(widgetId);
    const realTargetIdx = newOrder.indexOf(targetWidgetId);

    if (realSourceIdx !== -1 && realTargetIdx !== -1) {
      newOrder.splice(realSourceIdx, 1);
      newOrder.splice(realTargetIdx, 0, widgetId);
      setDashboardWidgets(newOrder);
    }
  };

  // Widget renderers
  const widgetTitles = {
    quick_stats: 'Métricas Rápidas',
    capital_chart: 'Evolución del Capital',
    daily_stats: 'Estadísticas Diarias',
    company_analysis: 'Análisis por Empresa'
  };

  const renderWidgetContent = (widgetId) => {
    switch (widgetId) {
      case 'quick_stats':
        return (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
            <StatCard
              title="Evaluaciones"
              value={indicators?.total_evaluations || 0}
              icon={FileText}
              color="blue"
              trend={`${indicators?.in_progress_evaluations || 0} en progreso`}
              trendUp={true}
            />

            <StatCard
              title="Cuentas Live"
              value={indicators?.total_activations || 0}
              icon={CheckCircle}
              color="green"
              trend={`${indicators?.active_live_accounts || 0} activas`}
              trendUp={true}
            />

            <StatCard
              title="Funding Ratio"
              value={formatPercentage(indicators?.funding_ratio || 0)}
              icon={Percent}
              color="purple"
              trend={`Retiros: ${formatPercentage(indicators?.withdrawal_ratio || 0)}`}
              trendUp={true}
            />

            <StatCard
              title="Gastos Totales"
              value={formatAmount(indicators?.total_expenses || 0, indicators?.total_expenses_eur || 0, hideValues, currency)}
              icon={TrendingDown}
              color="red"
              hideWhenPrivate={true}
              trend={`Promedio: ${formatAmount(avgExpenseUSD, avgExpenseEUR, hideValues, currency)}`}
              trendUp={false}
            />

            <StatCard
              title="Ganancias Totales"
              value={formatAmount(indicators?.total_profits || 0, indicators?.total_profits_eur || 0, hideValues, currency)}
              icon={TrendingUp}
              color="green"
              hideWhenPrivate={true}
              trend={`Promedio: ${formatAmount(indicators?.average_withdrawal_amount || 0, indicators?.average_withdrawal_amount_eur || 0, hideValues, currency)}`}
              trendUp={true}
            />

            <StatCard
              title="Beneficio Neto"
              value={formatAmount(netProfitUSD, netProfitEUR, hideValues, currency)}
              icon={DollarSign}
              color={isProfitPositive ? 'green' : 'red'}
              hideWhenPrivate={true}
              trend={indicators?.roi !== 0 ? `ROI: ${indicators?.roi}%` : 'ROI: 0%'}
              trendUp={isProfitPositive}
            />
          </div>
        );

      case 'capital_chart':
        return <CapitalChart />;

      case 'daily_stats':
        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Mejor Día */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/60 dark:border-slate-700 p-5 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">Mejor Día</span>
                <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mt-1">
                  {formatAmount(dailyStats.bestDay, dailyStats.bestDay_eur, hideValues, currency)}
                </h3>
                <span className="text-[11px] text-slate-400 mt-0.5 block">Mayor ganancia diaria</span>
              </div>
              <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 flex items-center justify-center text-emerald-600 dark:text-emerald-400 flex-shrink-0">
                <TrendingUp className="w-5 h-5" />
              </div>
            </div>

            {/* Peor Día */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/60 dark:border-slate-700 p-5 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">Peor Día</span>
                <h3 className="text-lg sm:text-xl font-black text-rose-600 dark:text-rose-400 mt-1">
                  {formatAmount(dailyStats.worstDay, dailyStats.worstDay_eur, hideValues, currency)}
                </h3>
                <span className="text-[11px] text-slate-400 mt-0.5 block">Mayor pérdida diaria</span>
              </div>
              <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/40 flex items-center justify-center text-rose-600 dark:text-rose-400 flex-shrink-0">
                <TrendingDown className="w-5 h-5" />
              </div>
            </div>

            {/* Promedio Diario */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/60 dark:border-slate-700 p-5 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">Promedio Diario</span>
                <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mt-1">
                  {formatAmount(dailyStats.avgDaily, dailyStats.avgDaily_eur, hideValues, currency)}
                </h3>
                <span className="text-[11px] text-slate-400 mt-0.5 block">Cambio promedio por día</span>
              </div>
              <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center text-blue-600 dark:text-blue-400 flex-shrink-0">
                <Percent className="w-5 h-5" />
              </div>
            </div>

            {/* Retiros */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/60 dark:border-slate-700 p-5 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">Retiros</span>
                <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mt-1">
                  {dailyStats.totalWithdrawals}
                </h3>
                <span className="text-[11px] text-slate-400 mt-0.5 block">Número de retiros realizados</span>
              </div>
              <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/40 flex items-center justify-center text-amber-600 dark:text-amber-400 flex-shrink-0">
                <DollarSign className="w-5 h-5" />
              </div>
            </div>
          </div>
        );

      case 'company_analysis':
        return (
          <div className="pt-2">
            <div className="mb-4">
              <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                Análisis por Empresa
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Rendimiento detallado de cada prop firm
              </p>
            </div>
            <CompanyAnalysis allowedWidgets={['ranking_podiums', 'ranking_table']} />
          </div>
        );

      default:
        return null;
    }
  };

  // Filter visible widgets
  const visibleWidgets = dashboardWidgets.filter(wId => !hiddenWidgets.includes(wId));
  const hiddenWidgetsList = dashboardWidgets.filter(wId => hiddenWidgets.includes(wId));

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Edit Mode Banner */}
      {isEditingDashboard ? (
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 rounded-2xl p-4 sm:p-5 text-white shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-fade-in border border-purple-400/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-white flex-shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base">Modo Edición del Dashboard Activo</h3>
              <p className="text-xs text-purple-100 mt-0.5">
                Reorganiza, arrastra o presiona el icono de ojo para ocultar widgets. El resto ocupará todo el espacio.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={resetDashboardWidgets}
              className="flex-1 sm:flex-initial px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restablecer Todo</span>
            </button>
            <button
              type="button"
              onClick={() => setIsEditingDashboard(false)}
              className="flex-1 sm:flex-initial px-4 py-2 rounded-xl bg-white text-purple-900 hover:bg-purple-50 text-xs font-black shadow-md transition-colors flex items-center justify-center gap-1.5"
            >
              <Check className="w-4 h-4 text-purple-700" />
              <span>Listo</span>
            </button>
          </div>
        </div>
      ) : null}

      {/* When all widgets are hidden in normal view */}
      {!isEditingDashboard && visibleWidgets.length === 0 && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-12 text-center border border-slate-200 dark:border-slate-700 shadow-sm space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-purple-50 dark:bg-purple-950/50 flex items-center justify-center text-purple-600 mx-auto">
            <EyeOff className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Todos los widgets están ocultos</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
              Has ocultado todas las secciones del Dashboard. Puedes volver a mostrarlas desde el menú de opciones o restablecer el diseño.
            </p>
          </div>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={resetDashboardWidgets}
              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-sm shadow-purple-500/20"
            >
              Mostrar Todos
            </button>
            <button
              type="button"
              onClick={() => setIsEditingDashboard(true)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700"
            >
              Modo Edición
            </button>
          </div>
        </div>
      )}

      {/* Widgets list (Only visible ones render in the flow, preventing blank spaces) */}
      <div className="space-y-6">
        {visibleWidgets.map((widgetId, index) => {
          const isDragging = draggedWidgetId === widgetId;
          const isOver = dragOverWidgetId === widgetId;

          return (
            <div
              key={widgetId}
              draggable={isEditingDashboard}
              onDragStart={(e) => handleDragStart(e, widgetId)}
              onDragOver={(e) => handleDragOver(e, widgetId)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, widgetId)}
              onDragEnd={handleDragEnd}
              className={`transition-all duration-200 ${
                isEditingDashboard
                  ? `p-3 sm:p-4 rounded-3xl border-2 border-dashed bg-slate-50/50 dark:bg-slate-900/30 ${
                      isDragging
                        ? 'opacity-40 border-purple-500 scale-[0.98]'
                        : isOver
                        ? 'border-purple-600 bg-purple-50/30 dark:bg-purple-950/20 scale-[1.01]'
                        : 'border-slate-300 dark:border-slate-700 hover:border-purple-400'
                    }`
                  : ''
              }`}
            >
              {/* Edit Mode Handle Header */}
              {isEditingDashboard && (
                <div className="flex items-center justify-between px-3 py-2 mb-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
                  <div className="flex items-center gap-2.5 cursor-grab active:cursor-grabbing text-slate-700 dark:text-slate-300">
                    <GripVertical className="w-4 h-4 text-slate-400" />
                    <span className="text-xs font-bold text-slate-900 dark:text-white">{widgetTitles[widgetId] || widgetId}</span>
                    <span className="text-[10px] text-slate-400 bg-slate-100 dark:bg-slate-700 px-1.5 py-0.5 rounded font-mono">
                      #{index + 1}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {/* Hide Button */}
                    <button
                      type="button"
                      onClick={() => toggleWidgetVisibility(widgetId)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-600 dark:text-slate-300 hover:text-rose-600 text-xs font-medium transition-colors flex items-center gap-1"
                      title="Ocultar del Dashboard"
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline text-[11px]">Ocultar</span>
                    </button>

                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => moveWidget(widgetId, 'up')}
                      className={`p-1 rounded-lg transition-colors ${
                        index === 0
                          ? 'text-slate-300 dark:text-slate-600 cursor-not-allowed'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                      title="Mover arriba"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={index === visibleWidgets.length - 1}
                      onClick={() => moveWidget(widgetId, 'down')}
                      className={`p-1 rounded-lg transition-colors ${
                        index === visibleWidgets.length - 1
                          ? 'text-slate-300 dark:text-slate-600 cursor-not-allowed'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                      title="Mover abajo"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* Actual widget content */}
              <div>{renderWidgetContent(widgetId)}</div>
            </div>
          );
        })}
      </div>

      {/* Hidden Widgets Section in Edit Mode */}
      {isEditingDashboard && hiddenWidgetsList.length > 0 && (
        <div className="p-5 bg-slate-100/70 dark:bg-slate-800/60 rounded-3xl border border-slate-200 dark:border-slate-700 space-y-3 animate-fade-in">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <EyeOff className="w-4 h-4 text-slate-500" />
              <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                Widgets Ocultos ({hiddenWidgetsList.length})
              </h4>
            </div>
            <span className="text-[11px] text-slate-400">Pulsa Mostrar para añadirlos de nuevo al Dashboard</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {hiddenWidgetsList.map((wId) => (
              <div
                key={wId}
                className="flex items-center justify-between p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-slate-400" />
                  <span className="font-semibold text-slate-800 dark:text-white">{widgetTitles[wId] || wId}</span>
                </div>
                <button
                  type="button"
                  onClick={() => toggleWidgetVisibility(wId)}
                  className="px-3 py-1 bg-purple-50 dark:bg-purple-950/50 hover:bg-purple-100 dark:hover:bg-purple-900/50 text-purple-700 dark:text-purple-300 rounded-lg font-bold flex items-center gap-1 transition-colors text-[11px]"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Mostrar</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
