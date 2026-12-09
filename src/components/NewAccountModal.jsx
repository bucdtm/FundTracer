import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, Plus, Building2, Wallet, DollarSign, Calendar, TrendingUp, Lock, Scale } from 'lucide-react';
import { useData } from '../context/DataContext';
import { getLocalTodayYMD } from '../utils/formatters';

export default function NewAccountModal({ isOpen, onClose }) {
  const { companies, addAccount, eurusdRate = 1.1583, fetchLiveRate } = useData();

  const [companyId, setCompanyId] = useState(companies[0]?.id || '');
  const [name, setName] = useState('');
  const [type, setType] = useState('evaluation'); // 'evaluation' | 'live'
  const [size, setSize] = useState('50000');
  const [initialCost, setInitialCost] = useState('');
  const [customRate, setCustomRate] = useState(eurusdRate ? Number(eurusdRate).toFixed(4) : '1.1583');
  const [isFetchingLive, setIsFetchingLive] = useState(false);
  const [date, setDate] = useState(() => getLocalTodayYMD());

  const prevIsOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !prevIsOpenRef.current) {
      setCompanyId(companies[0]?.id || '');
      setName('');
      setType('evaluation');
      setSize('50000');
      setInitialCost('');
      setCustomRate(eurusdRate ? Number(eurusdRate).toFixed(4) : '1.1583');
      setDate(getLocalTodayYMD());
    }
    prevIsOpenRef.current = isOpen;
  }, [isOpen, companies, eurusdRate]);

  const handleUseLiveRate = async () => {
    setIsFetchingLive(true);
    if (fetchLiveRate) {
      const live = await fetchLiveRate();
      if (live) {
        setCustomRate(Number(live).toFixed(4));
      }
    } else {
      setCustomRate(Number(eurusdRate || 1.1583).toFixed(4));
    }
    setIsFetchingLive(false);
  };

  if (!isOpen) return null;

  const parsedSize = Number(size) > 0 ? Number(size) : 50000;
  const parsedCost = Number(initialCost) || 0;
  const parsedRate = Number(customRate) > 0 ? Number(customRate) : (Number(eurusdRate) || 1.1583);
  const convertedEur = parsedCost > 0 ? (parsedCost / parsedRate).toFixed(2) : '0.00';

  const commonSizes = [25000, 50000, 100000, 150000, 200000, 300000];

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !companyId) return;

    addAccount({
      name: name.trim(),
      company_id: companyId,
      type: type,
      state: 'in_progress',
      size: parsedSize,
      initial_balance: parsedSize,
      current_balance: parsedSize,
      exchange_rate: parsedRate,
      cost: parsedCost
    }, parsedCost, date, parsedRate);

    setName('');
    setSize('50000');
    setInitialCost('');
    onClose();
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/75 animate-fade-in">
      <div className="fixed inset-0" onClick={onClose} />
      <div className="relative z-10 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 w-full max-w-md overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-700 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-purple-50 dark:bg-purple-950/50 flex items-center justify-center text-purple-600 dark:text-purple-400">
              <Plus className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-slate-900 dark:text-white text-base">
              Nueva Cuenta de Fondeo
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1">
          <div className="p-6 space-y-4">
            {/* Company Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-purple-600" />
                Empresa (Prop Firm)
              </label>
              <select
                value={companyId}
                onChange={(e) => setCompanyId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                required
              >
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Account Name */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Wallet className="w-3.5 h-3.5 text-purple-600" />
                Nombre de la Cuenta
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Topstep_50K_1234"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                required
              />
            </div>

            {/* Account Type */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Tipo de Cuenta
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setType('evaluation')}
                  className={`py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all border ${
                    type === 'evaluation'
                      ? 'bg-purple-600 text-white border-purple-600 shadow-sm shadow-purple-500/20'
                      : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Evaluación
                </button>
                <button
                  type="button"
                  onClick={() => setType('live')}
                  className={`py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all border ${
                    type === 'live'
                      ? 'bg-purple-600 text-white border-purple-600 shadow-sm shadow-purple-500/20'
                      : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Live / Fondeada
                </button>
              </div>
            </div>

            {/* Account Size */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5 text-purple-600" />
                Tamaño de Cuenta ($ USD)
              </label>
              <input
                type="number"
                step="1000"
                min="1000"
                value={size}
                onChange={(e) => setSize(e.target.value)}
                placeholder="50000"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 font-mono"
                required
              />
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {commonSizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSize(s.toString())}
                    className={`px-2 py-0.5 text-[10px] rounded-md font-semibold transition-colors ${
                      Number(size) === s
                        ? 'bg-purple-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300 hover:bg-purple-50 dark:hover:bg-purple-950/40'
                    }`}
                  >
                    {s / 1000}k
                  </button>
                ))}
              </div>
            </div>

            {/* Cost & Date in 2 cols */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1">
                  <DollarSign className="w-3.5 h-3.5 text-purple-600" />
                  Coste Inicial ($ USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={initialCost}
                  onChange={(e) => setInitialCost(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-purple-600" />
                  Fecha
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>
            </div>

            {/* EUR/USD Exchange Rate Configuration */}
            <div className="p-3.5 bg-slate-50 dark:bg-slate-900/70 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-purple-600" />
                  Tipo de Cambio EUR/USD
                </label>
                <button
                  type="button"
                  onClick={handleUseLiveRate}
                  disabled={isFetchingLive}
                  className="text-[11px] font-bold text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 transition-colors"
                >
                  {isFetchingLive ? 'Cargando...' : 'Usar Tasa en Vivo'}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <span className="absolute left-3 top-2.5 text-xs font-bold text-slate-400">1 € =</span>
                  <input
                    type="number"
                    step="0.0001"
                    min="0.0001"
                    value={customRate}
                    onChange={(e) => setCustomRate(e.target.value)}
                    placeholder="1.1583"
                    className="w-full pl-14 pr-14 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 font-mono"
                    required
                  />
                  <span className="absolute right-3 top-2.5 text-xs font-bold text-slate-400">$ USD</span>
                </div>
              </div>

              {/* Live Conversion Preview Card */}
              {parsedCost > 0 && (
                <div className="p-2.5 rounded-lg border bg-slate-100/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 flex items-center justify-between text-xs animate-fade-in">
                  <div className="flex items-center gap-1.5">
                    <Lock className="w-3 h-3 text-slate-400 flex-shrink-0" />
                    <span>Equivalente en Euros:</span>
                  </div>
                  <span className="font-mono font-black text-sm text-slate-900 dark:text-white">
                    {convertedEur} €
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 px-6 py-4 bg-slate-50 dark:bg-slate-900/40 border-t border-slate-100 dark:border-slate-700 flex-shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs sm:text-sm font-semibold shadow-sm shadow-purple-500/20"
            >
              Crear Cuenta
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
