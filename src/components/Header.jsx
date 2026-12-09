import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Calendar, Menu, Moon, Sun, Check, Sliders, TrendingUp } from 'lucide-react';
import { useData } from '../context/DataContext';
import { DEFAULT_HEADER_ACTIONS_ORDER } from '../utils/layoutDefaults';

function HeaderComponent({
  onToggleMobileSidebar
}) {
  const {
    theme,
    setTheme,
    dateRange,
    currency,
    setCurrency,
    setDateFilter,
    eurusdRate,
    rateLastUpdated,
    setIsSettingsOpen,
    headerActionsOrder,
    headerActionsHidden
  } = useData();
  const location = useLocation();

  const [isDateDropdownOpen, setIsDateDropdownOpen] = useState(false);
  const [isCurrencyTooltipOpen, setIsCurrencyTooltipOpen] = useState(false);
  const [localPreset, setLocalPreset] = useState(dateRange.preset || 'all');
  const [customStart, setCustomStart] = useState(dateRange.startDate || '');
  const [customEnd, setCustomEnd] = useState(dateRange.endDate || '');

  useEffect(() => {
    setLocalPreset(dateRange.preset || 'all');
    setCustomStart(dateRange.startDate || '');
    setCustomEnd(dateRange.endDate || '');
  }, [dateRange]);

  const handlePresetSelect = (presetId) => {
    setLocalPreset(presetId);
    if (presetId !== 'custom') {
      setDateFilter(presetId);
      setIsDateDropdownOpen(false);
    }
  };

  const handleApplyCustom = () => {
    let start = customStart || null;
    let end = customEnd || null;
    if (start && end && start > end) {
      [start, end] = [end, start];
      setCustomStart(start);
      setCustomEnd(end);
    }
    const label = `${start || 'Inicio'} - ${end || 'Hoy'}`;
    setDateFilter('custom', start, end, label);
    setIsDateDropdownOpen(false);
  };

  const presets = [
    { id: 'all', label: 'Todos los periodos' },
    { id: '12m', label: 'Últimos 12 meses' },
    { id: 'today', label: 'Hoy' },
    { id: '7d', label: 'Últimos 7 días' },
    { id: 'month', label: 'Este Mes' },
    { id: 'last_month', label: 'Mes Pasado' },
    { id: 'year', label: 'Este Año' },
    { id: 'custom', label: 'Personalizado' },
  ];

  const getPageInfo = () => {
    switch (location.pathname) {
      case '/dashboard':
      case '/':
        return { title: 'Dashboard', subtitle: 'Resumen de tu rendimiento' };
      case '/dashboard/accounts':
        return { title: 'Cuentas', subtitle: 'Gestiona tus cuentas de trading' };
      case '/dashboard/activity':
        return { title: 'P&L Cuentas', subtitle: 'Historial de transacciones y resultados' };
      case '/dashboard/pnl-mensual':
        return { title: 'Pérdidas y Ganancias', subtitle: 'Ingresos, gastos y beneficio neto por mes' };
      case '/dashboard/ranking':
        return { title: 'Ranking Prop Firms', subtitle: 'Clasificación y rendimiento por empresa' };
      case '/dashboard/fiscalidad':
        return { title: 'Fiscalidad & IRPF', subtitle: 'Cálculo estimado de impuestos e ingresos netos' };
      case '/dashboard/exportar':
        return { title: 'Copias de seguridad', subtitle: 'Protege y restaura toda tu información' };
      default:
        return { title: 'FundTracer', subtitle: 'Sección no disponible' };
    }
  };

  const { title, subtitle } = getPageInfo();

  // Action elements renderers
  const renderCurrencyAction = () => (
    <div
      key="currency"
      className="relative"
      onMouseEnter={() => setIsCurrencyTooltipOpen(true)}
      onMouseLeave={() => setIsCurrencyTooltipOpen(false)}
    >
      <div className="flex items-center bg-slate-200/60 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-300/40 dark:border-slate-700 text-xs font-semibold cursor-pointer">
        <button
          type="button"
          onClick={() => setCurrency('USD')}
          className={`px-2 py-1 rounded-md transition-all font-black ${
            currency === 'USD'
              ? 'bg-white dark:bg-slate-700 text-purple-600 dark:text-purple-400 shadow-sm'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
          title="Dólar Estadounidense ($)"
        >
          $
        </button>
        <button
          type="button"
          onClick={() => setCurrency('EUR')}
          className={`px-2 py-1 rounded-md transition-all font-black ${
            currency === 'EUR'
              ? 'bg-white dark:bg-slate-700 text-purple-600 dark:text-purple-400 shadow-sm'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
          title="Euro (€)"
        >
          €
        </button>
      </div>

      {/* Tooltip */}
      {isCurrencyTooltipOpen && (
        <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 w-56 p-3 bg-slate-900 dark:bg-slate-800 text-white rounded-xl shadow-2xl border border-slate-700 z-50 text-xs animate-fade-in pointer-events-none">
          <div className="flex items-center gap-1.5 font-bold text-purple-400 text-[11px] mb-1">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Tipo de Cambio Activo</span>
          </div>
          <p className="font-extrabold text-sm text-white">
            1 EUR = {Number(eurusdRate || 1.1583).toFixed(4)} USD
          </p>
          <div className="mt-1.5 pt-1.5 border-t border-slate-700/80 text-[10px] text-slate-400">
            <p>Conversión en vivo aplicada.</p>
            <p className="opacity-75 mt-0.5">Actualizado: {rateLastUpdated}</p>
          </div>
        </div>
      )}
    </div>
  );

  const renderDateFilterAction = () => (
    <div key="date_filter" className="relative">
      <button
        type="button"
        onClick={() => setIsDateDropdownOpen(prev => !prev)}
        className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 shadow-sm transition-colors"
      >
        <Calendar className="w-4 h-4 text-purple-600 dark:text-purple-400" />
        <span>{dateRange.label || 'Todos los periodos'}</span>
      </button>

      {isDateDropdownOpen && (
        <>
          <div
            className="fixed inset-0 z-30"
            onClick={() => setIsDateDropdownOpen(false)}
          />
          <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 p-3.5 z-40 animate-fade-in text-slate-800 dark:text-slate-200">
            <div className="space-y-1">
              {presets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handlePresetSelect(p.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-semibold text-left transition-colors ${
                    localPreset === p.id
                      ? 'bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-700/60 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span>{p.label}</span>
                  {localPreset === p.id && <Check className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />}
                </button>
              ))}
            </div>

            {localPreset === 'custom' && (
              <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700/80 space-y-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                    Fecha de Inicio
                  </label>
                  <input
                    type="date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                    Fecha de Fin
                  </label>
                  <input
                    type="date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setLocalPreset('all');
                      setDateFilter('all');
                      setIsDateDropdownOpen(false);
                    }}
                    className="flex-1 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700/60"
                  >
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyCustom}
                    className="flex-1 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold shadow-sm shadow-purple-500/20"
                  >
                    Aplicar
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );

  const renderThemeAction = () => (
    <button
      key="theme"
      type="button"
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      className="p-2 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 shadow-sm text-slate-600 dark:text-slate-300 transition-colors"
      title={theme === 'dark' ? 'Modo Claro' : 'Modo Oscuro'}
    >
      {theme === 'dark' ? (
        <Sun className="w-4 h-4 text-amber-500" />
      ) : (
        <Moon className="w-4 h-4 text-slate-500" />
      )}
    </button>
  );

  const renderSettingsAction = () => (
    <button
      key="settings"
      type="button"
      onClick={() => setIsSettingsOpen(true)}
      className="p-2 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 shadow-sm text-purple-600 dark:text-purple-400 hover:text-purple-700 transition-colors"
      title="Opciones"
    >
      <Sliders className="w-4 h-4" />
    </button>
  );

  const activeHeaderOrder = headerActionsOrder && headerActionsOrder.length > 0 ? headerActionsOrder : DEFAULT_HEADER_ACTIONS_ORDER;
  const hiddenHeaderList = headerActionsHidden || [];

  return (
    <header className="sticky top-0 z-20 bg-slate-50 dark:bg-slate-900 px-4 sm:px-6 lg:px-8 py-4 sm:py-5 border-b border-slate-200/60 dark:border-slate-800/80">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Left: Hamburger & Dynamic Title/Subtitle */}
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleMobileSidebar}
            className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Abrir menú"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white leading-tight">
              {title}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-semibold">
              {subtitle}
            </p>
          </div>
        </div>

        {/* Right: Actions in user-configured order */}
        <div className="flex items-center justify-end gap-2 flex-wrap">
          {activeHeaderOrder.map((actionId) => {
            if (hiddenHeaderList.includes(actionId)) return null;
            if (actionId === 'currency') return renderCurrencyAction();
            if (actionId === 'date_filter') return renderDateFilterAction();
            if (actionId === 'theme') return renderThemeAction();
            if (actionId === 'settings') return renderSettingsAction();
            return null;
          })}
        </div>
      </div>
    </header>
  );
}

export default React.memo(HeaderComponent);
