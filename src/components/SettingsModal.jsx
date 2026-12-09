import React, { useState, memo } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Sliders,
  Palette,
  Layout,
  Eye,
  EyeOff,
  Moon,
  Sun,
  Check,
  TrendingUp,
  Move,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  Trash2,
  AlertTriangle,
  RotateCcw,
  Coins,
  ShieldAlert,
  PanelLeft,
  Compass,
  FileText,
  Download,
  Upload
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  DEFAULT_PAGE_WIDGETS,
  PAGE_TITLES,
  WIDGET_METADATA,
  DEFAULT_SIDEBAR_ORDER,
  SIDEBAR_ITEMS_CONFIG,
  DEFAULT_HEADER_ACTIONS_ORDER,
  HEADER_ACTIONS_CONFIG
} from '../utils/layoutDefaults';

const COLOR_THEMES = [
  { id: 'purple', name: 'Morado FundTracer', hex: '#7c3aed' },
  { id: 'blue', name: 'Azul Océano', hex: '#2563eb' },
  { id: 'emerald', name: 'Verde Esmeralda', hex: '#059669' },
  { id: 'amber', name: 'Ámbar Dorado', hex: '#d97706' },
  { id: 'rose', name: 'Carmesí / Fresa', hex: '#e11d48' },
  { id: 'cyan', name: 'Cian Neón', hex: '#0891b2' },
  { id: 'orange', name: 'Naranja Sunset', hex: '#ea580c' },
];

const TABS = [
  { id: 'appearance', label: 'Apariencia', icon: Palette },
  { id: 'widgets', label: 'Disposición', icon: Layout },
  { id: 'currency', label: 'Moneda & FX', icon: Coins },
  { id: 'data', label: 'Datos', icon: ShieldAlert }
];

function SettingsModalComponent({ isOpen, onClose }) {
  const {
    accentColor,
    setAccentColor,
    pageLayouts,
    pageHidden,
    setPageLayout,
    togglePageWidgetVisibility,
    resetPageLayout,
    sidebarOrder,
    sidebarHidden,
    setSidebarOrder,
    toggleSidebarItemVisibility,
    resetSidebarOrder,
    headerActionsOrder,
    headerActionsHidden,
    setHeaderActionsOrder,
    toggleHeaderActionVisibility,
    resetHeaderActions,
    resetAllLayouts,
    setIsEditingDashboard,
    currency,
    setCurrency,
    eurusdRate,
    setEurusdRate,
    fetchLiveRate,
    rateLastUpdated,
    hideValues,
    toggleHideValues,
    theme,
    setTheme,
    clearAllData,
    exportData,
    importData
  } = useData();

  const navigate = useNavigate();
  const location = useLocation();

  const [activeTab, setActiveTab] = useState('appearance');
  const [layoutSubTab, setLayoutSubTab] = useState('pages'); // 'pages' | 'sidebar' | 'header'
  const [selectedPageKey, setSelectedPageKey] = useState('dashboard');
  const [confirmClear, setConfirmClear] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [rateInput, setRateInput] = useState(eurusdRate ? Number(eurusdRate).toFixed(4) : '1.1583');
  const [isUpdatingLiveRate, setIsUpdatingLiveRate] = useState(false);

  React.useEffect(() => {
    if (eurusdRate) {
      setRateInput(Number(eurusdRate).toFixed(4));
    }
  }, [eurusdRate]);

  if (!isOpen) return null;

  const showNotification = (msg) => {
    setErrorMessage('');
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(''), 3500);
  };

  const showError = (msg) => {
    setSuccessMessage('');
    setErrorMessage(msg);
    setTimeout(() => setErrorMessage(''), 4500);
  };

  const handleSaveCustomRate = (e) => {
    e?.preventDefault();
    const rateNum = Number(rateInput);
    if (!isNaN(rateNum) && rateNum > 0) {
      setEurusdRate(rateNum);
      showNotification('Tasa EUR/USD guardada correctamente.');
    }
  };

  const handleFetchLiveRate = async () => {
    setIsUpdatingLiveRate(true);
    const live = await fetchLiveRate();
    setIsUpdatingLiveRate(false);
    if (live) {
      setRateInput(Number(live).toFixed(4));
      showNotification('Tasa EUR/USD actualizada en vivo desde el Banco Central Europeo.');
    } else {
      showNotification('Error al consultar la tasa en vivo. Verifica tu conexión.');
    }
  };

  const handleStartEditingDashboard = () => {
    onClose();
    if (location.pathname !== '/dashboard' && location.pathname !== '/') {
      navigate('/dashboard');
    }
    setIsEditingDashboard(true);
  };

  const handleClearAll = () => {
    clearAllData();
    setConfirmClear(false);
    showNotification('Todos los datos han sido eliminados correctamente.');
  };

  // Reordering helpers
  const moveItem = (list, index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= list.length) return list;
    const next = [...list];
    const temp = next[index];
    next[index] = next[targetIndex];
    next[targetIndex] = temp;
    return next;
  };

  const handleMovePageWidget = (pageKey, index, direction) => {
    const currentList = pageLayouts[pageKey] || DEFAULT_PAGE_WIDGETS[pageKey];
    const updated = moveItem(currentList, index, direction);
    setPageLayout(pageKey, updated);
  };

  const handleMoveSidebarItem = (index, direction) => {
    const currentList = sidebarOrder && sidebarOrder.length > 0 ? sidebarOrder : DEFAULT_SIDEBAR_ORDER;
    const updated = moveItem(currentList, index, direction);
    setSidebarOrder(updated);
  };

  const handleMoveHeaderAction = (index, direction) => {
    const currentList = headerActionsOrder && headerActionsOrder.length > 0 ? headerActionsOrder : DEFAULT_HEADER_ACTIONS_ORDER;
    const updated = moveItem(currentList, index, direction);
    setHeaderActionsOrder(updated);
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70">
      {/* Backdrop */}
      <div className="fixed inset-0" onClick={onClose} />

      {/* Modal Dialog with stable fixed height */}
      <div className="relative bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-xl h-[580px] max-h-[92vh] flex flex-col overflow-hidden z-10">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-purple-950/50 flex items-center justify-center text-purple-600 dark:text-purple-400 flex-shrink-0">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-base leading-tight">
                Opciones & Personalización
              </h3>
              <p className="text-[11px] text-slate-400">Configuración general y disposición de widgets</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main Tab Navigation */}
        <div className="flex border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-1.5 gap-1 overflow-x-auto flex-shrink-0">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 min-w-[80px] flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold border transition-colors ${
                  isActive
                    ? 'bg-white dark:bg-slate-800 text-purple-600 dark:text-purple-400 shadow-sm border-slate-200/60 dark:border-slate-700/60'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/50 dark:hover:bg-slate-800/40'
                }`}
              >
                <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1">
          {/* Success Banner */}
          {successMessage && (
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-semibold rounded-2xl flex items-center gap-2 animate-fade-in">
              <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Error Banner */}
          {errorMessage && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 text-xs font-semibold rounded-2xl flex items-center gap-2 animate-fade-in">
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* TAB 1: APARIENCIA */}
          {activeTab === 'appearance' && (
            <div className="space-y-6">
              {/* Theme & Privacy Quick Toggles */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Modo de Pantalla & Privacidad
                </h4>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                    className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 text-left hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-between"
                  >
                    <div>
                      <span className="text-xs font-bold text-slate-800 dark:text-white block">Tema</span>
                      <span className="text-[11px] text-slate-400">
                        {theme === 'dark' ? 'Modo Oscuro' : 'Modo Claro'}
                      </span>
                    </div>
                    {theme === 'dark' ? (
                      <Moon className="w-4 h-4 text-purple-400" />
                    ) : (
                      <Sun className="w-4 h-4 text-amber-500" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={toggleHideValues}
                    className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 text-left hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-between"
                  >
                    <div>
                      <span className="text-xs font-bold text-slate-800 dark:text-white block">Privacidad</span>
                      <span className="text-[11px] text-slate-400">
                        {hideValues ? 'Valores ocultos' : 'Valores visibles'}
                      </span>
                    </div>
                    {hideValues ? (
                      <EyeOff className="w-4 h-4 text-purple-600" />
                    ) : (
                      <Eye className="w-4 h-4 text-slate-400" />
                    )}
                  </button>
                </div>
              </div>

              {/* Color Themes */}
              <div className="space-y-3 pt-2">
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                    Color de Acento
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Personaliza los botones, gráficos y elementos destacados:
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                  {COLOR_THEMES.map((c) => {
                    const isSelected = accentColor === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setAccentColor(c.id)}
                        className={`flex items-center gap-2.5 p-2.5 rounded-2xl border transition-colors text-left ${
                          isSelected
                            ? 'border-purple-500 dark:border-purple-400 bg-purple-50/50 dark:bg-purple-950/30 shadow-sm'
                            : 'border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-800/30 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full flex items-center justify-center text-white shadow-sm flex-shrink-0"
                          style={{ backgroundColor: c.hex }}
                        >
                          {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                        </span>
                        <span className={`text-xs truncate ${isSelected ? 'text-slate-900 dark:text-white font-bold' : 'text-slate-600 dark:text-slate-300 font-medium'}`}>
                          {c.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: DISPOSICIÓN & REORGANIZACIÓN COMPLETA */}
          {activeTab === 'widgets' && (
            <div className="space-y-5">
              {/* Sub-Tabs: Páginas | Menú Lateral | Barra Superior */}
              <div className="flex bg-slate-100 dark:bg-slate-800/70 p-1 rounded-2xl gap-1">
                <button
                  type="button"
                  onClick={() => setLayoutSubTab('pages')}
                  className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 ${
                    layoutSubTab === 'pages'
                      ? 'bg-white dark:bg-slate-700 text-purple-600 dark:text-purple-300 shadow-sm'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Widgets por Página</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLayoutSubTab('sidebar')}
                  className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 ${
                    layoutSubTab === 'sidebar'
                      ? 'bg-white dark:bg-slate-700 text-purple-600 dark:text-purple-300 shadow-sm'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <PanelLeft className="w-3.5 h-3.5" />
                  <span>Menú Izquierdo</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLayoutSubTab('header')}
                  className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 ${
                    layoutSubTab === 'header'
                      ? 'bg-white dark:bg-slate-700 text-purple-600 dark:text-purple-300 shadow-sm'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Barra Superior</span>
                </button>
              </div>

              {/* SUB-TAB 1: WIDGETS POR PÁGINA */}
              {layoutSubTab === 'pages' && (
                <div className="space-y-4">
                  {/* Selector de página */}
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Seleccionar Página:
                    </label>
                    <select
                      value={selectedPageKey}
                      onChange={(e) => setSelectedPageKey(e.target.value)}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    >
                      {Object.entries(PAGE_TITLES).map(([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Header de la página seleccionada */}
                  <div className="flex items-center justify-between pt-1">
                    <p className="text-[11px] text-slate-400 font-medium">
                      Reorganiza con las flechas o activa/desactiva cada bloque:
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        resetPageLayout(selectedPageKey);
                        showNotification(`Disposición de ${PAGE_TITLES[selectedPageKey]} restablecida.`);
                      }}
                      className="text-[11px] text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1 font-semibold"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Restablecer</span>
                    </button>
                  </div>

                  {/* Lista de widgets de la página actual */}
                  <div className="space-y-2">
                    {(() => {
                      const list = pageLayouts[selectedPageKey] || DEFAULT_PAGE_WIDGETS[selectedPageKey] || [];
                      const hiddenList = pageHidden[selectedPageKey] || [];

                      return list.map((wId, idx) => {
                        const meta = WIDGET_METADATA[wId] || { title: wId, desc: '' };
                        const isHidden = hiddenList.includes(wId);
                        const isFirst = idx === 0;
                        const isLast = idx === list.length - 1;

                        return (
                          <div
                            key={wId}
                            className={`p-3 rounded-2xl border transition-colors flex items-center justify-between gap-3 ${
                              !isHidden
                                ? 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700/80 shadow-sm'
                                : 'bg-slate-100/40 dark:bg-slate-900/30 border-dashed border-slate-200 dark:border-slate-800 opacity-60'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="w-6 h-6 rounded-lg bg-slate-200/70 dark:bg-slate-700 text-[11px] font-black flex items-center justify-center text-slate-600 dark:text-slate-300 flex-shrink-0">
                                #{idx + 1}
                              </span>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                  {meta.title}
                                </p>
                                <p className="text-[10px] text-slate-400 truncate">
                                  {meta.desc}
                                </p>
                              </div>
                            </div>

                            {/* Acciones: Subir / Bajar / Ocultar */}
                            <div className="flex items-center gap-1 flex-shrink-0">
                              <button
                                type="button"
                                disabled={isFirst}
                                onClick={() => handleMovePageWidget(selectedPageKey, idx, -1)}
                                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                                title="Mover Arriba"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={isLast}
                                onClick={() => handleMovePageWidget(selectedPageKey, idx, 1)}
                                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                                title="Mover Abajo"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => togglePageWidgetVisibility(selectedPageKey, wId)}
                                className={`p-1.5 rounded-lg border transition-colors ${
                                  !isHidden
                                    ? 'bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-800 text-purple-600 dark:text-purple-400'
                                    : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-700'
                                }`}
                                title={!isHidden ? 'Ocultar widget' : 'Mostrar widget'}
                              >
                                {!isHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                              </button>
                            </div>
                          </div>
                        );
                      });
                    })()}
                  </div>

                  {/* Atajo interactivo solo para Dashboard */}
                  {selectedPageKey === 'dashboard' && (
                    <button
                      type="button"
                      onClick={handleStartEditingDashboard}
                      className="w-full mt-2 py-2.5 px-3 rounded-2xl bg-purple-50 dark:bg-purple-950/30 hover:bg-purple-100 dark:hover:bg-purple-950/50 text-purple-700 dark:text-purple-300 font-bold text-xs flex items-center justify-center gap-2 border border-purple-200/60 dark:border-purple-800/60 transition-colors"
                    >
                      <Move className="w-4 h-4" />
                      <span>Modo Arrastrar Directo en Dashboard</span>
                      <ArrowRight className="w-3.5 h-3.5 ml-auto" />
                    </button>
                  )}
                </div>
              )}

              {/* SUB-TAB 2: MENÚ LATERAL (IZQUIERDA) */}
              {layoutSubTab === 'sidebar' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                        Pestañas del Menú Lateral
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Ordena las secciones de la barra izquierda o desactiva las que no uses:
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        resetSidebarOrder();
                        showNotification('Orden del menú lateral restablecido.');
                      }}
                      className="text-[11px] text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1 font-semibold flex-shrink-0"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Restablecer</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {(() => {
                      const list = sidebarOrder && sidebarOrder.length > 0 ? sidebarOrder : DEFAULT_SIDEBAR_ORDER;
                      const hiddenList = sidebarHidden || [];

                      return list.map((itemId, idx) => {
                        const cfg = SIDEBAR_ITEMS_CONFIG[itemId] || { label: itemId };
                        const isHidden = hiddenList.includes(itemId);
                        const isFirst = idx === 0;
                        const isLast = idx === list.length - 1;

                        return (
                          <div
                            key={itemId}
                            className={`p-3 rounded-2xl border transition-colors flex items-center justify-between gap-3 ${
                              !isHidden
                                ? 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700/80 shadow-sm'
                                : 'bg-slate-100/40 dark:bg-slate-900/30 border-dashed border-slate-200 dark:border-slate-800 opacity-60'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="w-6 h-6 rounded-lg bg-slate-200/70 dark:bg-slate-700 text-[11px] font-black flex items-center justify-center text-slate-600 dark:text-slate-300 flex-shrink-0">
                                #{idx + 1}
                              </span>
                              <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                {cfg.label}
                              </span>
                            </div>

                            <div className="flex items-center gap-1 flex-shrink-0">
                              <button
                                type="button"
                                disabled={isFirst}
                                onClick={() => handleMoveSidebarItem(idx, -1)}
                                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                                title="Subir posición"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={isLast}
                                onClick={() => handleMoveSidebarItem(idx, 1)}
                                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                                title="Bajar posición"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleSidebarItemVisibility(itemId)}
                                className={`p-1.5 rounded-lg border transition-colors ${
                                  !isHidden
                                    ? 'bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-800 text-purple-600 dark:text-purple-400'
                                    : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-700'
                                }`}
                                title={!isHidden ? 'Ocultar del menú' : 'Mostrar en menú'}
                              >
                                {!isHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                              </button>
                            </div>
                          </div>
                        );
                      });
                    })()}
                  </div>
                </div>
              )}

              {/* SUB-TAB 3: BARRA SUPERIOR (DERECHA) */}
              {layoutSubTab === 'header' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                        Herramientas Superiores Derechas
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Organiza la secuencia horizontal de botones en la cabecera:
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        resetHeaderActions();
                        showNotification('Orden de la cabecera restablecido.');
                      }}
                      className="text-[11px] text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1 font-semibold flex-shrink-0"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Restablecer</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {(() => {
                      const list = headerActionsOrder && headerActionsOrder.length > 0 ? headerActionsOrder : DEFAULT_HEADER_ACTIONS_ORDER;
                      const hiddenList = headerActionsHidden || [];

                      return list.map((actId, idx) => {
                        const cfg = HEADER_ACTIONS_CONFIG[actId] || { title: actId, desc: '' };
                        const isHidden = hiddenList.includes(actId);
                        const isFirst = idx === 0;
                        const isLast = idx === list.length - 1;

                        return (
                          <div
                            key={actId}
                            className={`p-3 rounded-2xl border transition-colors flex items-center justify-between gap-3 ${
                              !isHidden
                                ? 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700/80 shadow-sm'
                                : 'bg-slate-100/40 dark:bg-slate-900/30 border-dashed border-slate-200 dark:border-slate-800 opacity-60'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="w-6 h-6 rounded-lg bg-slate-200/70 dark:bg-slate-700 text-[11px] font-black flex items-center justify-center text-slate-600 dark:text-slate-300 flex-shrink-0">
                                #{idx + 1}
                              </span>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                  {cfg.title}
                                </p>
                                <p className="text-[10px] text-slate-400 truncate">
                                  {cfg.desc}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 flex-shrink-0">
                              <button
                                type="button"
                                disabled={isFirst}
                                onClick={() => handleMoveHeaderAction(idx, -1)}
                                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                                title="Mover hacia la izquierda"
                              >
                                <ArrowLeft className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={isLast}
                                onClick={() => handleMoveHeaderAction(idx, 1)}
                                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                                title="Mover hacia la derecha"
                              >
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleHeaderActionVisibility(actId)}
                                className={`p-1.5 rounded-lg border transition-colors ${
                                  !isHidden
                                    ? 'bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-800 text-purple-600 dark:text-purple-400'
                                    : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-700'
                                }`}
                                title={!isHidden ? 'Ocultar acción' : 'Mostrar acción'}
                              >
                                {!isHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                              </button>
                            </div>
                          </div>
                        );
                      });
                    })()}
                  </div>
                </div>
              )}

              {/* Botón Global de Reseteo */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    resetAllLayouts();
                    showNotification('Toda la disposición se ha restablecido por defecto.');
                  }}
                  className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restablecer Toda la Disposición de Fábrica</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: MONEDA & FOREX */}
          {activeTab === 'currency' && (
            <div className="space-y-4">
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Divisa Principal
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Selecciona la moneda en la que deseas visualizar tus balances y métricas:
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setCurrency('USD')}
                  className={`p-3.5 rounded-2xl border text-left transition-colors ${
                    currency === 'USD'
                      ? 'border-purple-500 dark:border-purple-400 bg-purple-50/50 dark:bg-purple-950/30'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-base text-slate-900 dark:text-white">$ USD</span>
                    {currency === 'USD' && <Check className="w-4 h-4 text-purple-600 dark:text-purple-400" />}
                  </div>
                  <span className="text-[11px] text-slate-400 mt-1 block">Dólar Estadounidense</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCurrency('EUR')}
                  className={`p-3.5 rounded-2xl border text-left transition-colors ${
                    currency === 'EUR'
                      ? 'border-purple-500 dark:border-purple-400 bg-purple-50/50 dark:bg-purple-950/30'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-base text-slate-900 dark:text-white">€ EUR</span>
                    {currency === 'EUR' && <Check className="w-4 h-4 text-purple-600 dark:text-purple-400" />}
                  </div>
                  <span className="text-[11px] text-slate-400 mt-1 block">Euro</span>
                </button>
              </div>

              {/* Tasa EUR/USD personalizada y sincronización */}
              <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h5 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      Tipo de Cambio EUR/USD
                    </h5>
                    <p className="text-[11px] text-slate-400">
                      Tasa utilizada para la conversión en vivo de comisiones y cuentas en euros:
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleFetchLiveRate}
                    disabled={isUpdatingLiveRate}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-purple-600 dark:text-purple-400 hover:bg-slate-50 dark:hover:bg-slate-700/60 shadow-sm transition-colors"
                    title="Consultar cotización internacional en tiempo real"
                  >
                    <TrendingUp className={`w-3.5 h-3.5 ${isUpdatingLiveRate ? 'animate-spin' : ''}`} />
                    <span>{isUpdatingLiveRate ? 'Consultando...' : 'Obtener en Vivo'}</span>
                  </button>
                </div>

                <form onSubmit={handleSaveCustomRate} className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      type="number"
                      step="0.0001"
                      min="0.1"
                      max="10"
                      value={rateInput}
                      onChange={(e) => setRateInput(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                      USD / EUR
                    </span>
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-sm shadow-purple-500/20 transition-colors"
                  >
                    Guardar
                  </button>
                </form>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 space-y-1">
                  <div className="flex justify-between">
                    <span>Tasa activa en el sistema:</span>
                    <strong className="text-slate-800 dark:text-slate-200 font-mono">
                      1 EUR = {Number(eurusdRate).toFixed(4)} USD
                    </strong>
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>Última sincronización:</span>
                    <span>{rateLastUpdated}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: DATOS */}
          {activeTab === 'data' && (
            <div className="space-y-4">
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Copias de seguridad y datos
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Protege tu historial o reinicia la aplicación cuando lo necesites:
                </p>
              </div>

              {/* Backup Card */}
              <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h5 className="text-xs font-bold text-slate-900 dark:text-white">
                      Copia de seguridad
                    </h5>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Guarda todas tus cuentas, operaciones y ajustes en un archivo para proteger tu información o llevarla a otro equipo.
                    </p>
                  </div>
                  <Download className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await exportData();
                      if (res?.saved !== false) {
                        showNotification('Copia de seguridad guardada.');
                      }
                    }}
                    className="py-2 px-3 rounded-xl border border-purple-200 dark:border-purple-800/60 bg-purple-50/50 dark:bg-purple-950/20 text-purple-700 dark:text-purple-300 text-xs font-bold hover:bg-purple-100 transition-colors flex items-center justify-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Guardar copia</span>
                  </button>

                  <label className="py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors flex items-center justify-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Restaurar copia</span>
                    <input
                      type="file"
                      accept=".json"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = async (ev) => {
                            try {
                              const parsed = JSON.parse(ev.target.result);
                              const res = await importData(parsed);
                              if (res.success) {
                                showNotification('Copia de seguridad restaurada correctamente.');
                              } else {
                                showError(res.error || 'El archivo seleccionado no es una copia de seguridad válida.');
                              }
                            } catch {
                              showError('No se pudo leer el archivo seleccionado. Verifica que sea una copia de seguridad de FundTracer.');
                            }
                          };
                          reader.readAsText(file);
                        }
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Clear All Data */}
              <div className="p-4 rounded-2xl border border-rose-200 dark:border-rose-900/40 bg-rose-50/30 dark:bg-rose-950/10 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h5 className="text-xs font-bold text-rose-700 dark:text-rose-400">
                      Borrar todos los datos
                    </h5>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Elimina todas tus cuentas, operaciones y gastos deducibles para empezar desde cero.
                    </p>
                  </div>
                  <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                </div>

                {!confirmClear ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="w-full py-2 px-3 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-white dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 text-xs font-bold hover:bg-rose-50 dark:hover:bg-rose-900/40 transition-colors flex items-center justify-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Borrar todos los datos</span>
                  </button>
                ) : (
                  <div className="p-3 bg-rose-50 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-800 space-y-2">
                    <p className="text-[11px] text-rose-800 dark:text-rose-300 font-bold">
                      Esta acción no se puede deshacer. ¿Seguro que quieres borrar todo?
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={handleClearAll}
                        className="flex-1 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 transition-colors"
                      >
                        Sí, borrar todo
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClear(false)}
                        className="flex-1 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-300 transition-colors"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

export default memo(SettingsModalComponent);
