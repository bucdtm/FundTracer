import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, Edit3, Wallet, TrendingUp, Building2, DollarSign, Scale, Calendar } from 'lucide-react';
import { useData } from '../context/DataContext';

export default function EditAccountModal({ isOpen, onClose, account }) {
  const { companies = [], updateAccount, eurusdRate = 1.1583, fetchLiveRate } = useData();
  
  const [name, setName] = useState('');
  const [companyId, setCompanyId] = useState('');
  const [size, setSize] = useState('50000');
  const [cost, setCost] = useState('0');
  const [accountDate, setAccountDate] = useState('');
  const [exchangeRate, setExchangeRate] = useState('1.1583');
  const [isFetchingLive, setIsFetchingLive] = useState(false);

  const prevIsOpenRef = useRef(false);
  const currentAccountIdRef = useRef(null);

  useEffect(() => {
    if (isOpen && account) {
      if (!prevIsOpenRef.current || currentAccountIdRef.current !== account.id) {
        setName(account.name || '');
        setCompanyId(account.company_id || companies[0]?.id || '');
        setSize(account.size ? account.size.toString() : '50000');
        setCost(account.cost !== undefined && account.cost !== null ? account.cost.toString() : '0');
        const rawDate = account.date || account.created_at || '';
        setAccountDate(rawDate.split('T')[0]);
        const rate = account.exchange_rate ? Number(account.exchange_rate).toFixed(4) : (eurusdRate ? Number(eurusdRate).toFixed(4) : '1.1583');
        setExchangeRate(rate);
        currentAccountIdRef.current = account.id;
      }
    }
    prevIsOpenRef.current = isOpen;
  }, [isOpen, account, companies, eurusdRate]);

  if (!isOpen || !account) return null;

  const handleUseLiveRate = async () => {
    setIsFetchingLive(true);
    if (fetchLiveRate) {
      const live = await fetchLiveRate();
      if (live) {
        setExchangeRate(Number(live).toFixed(4));
      }
    } else {
      setExchangeRate(Number(eurusdRate || 1.1583).toFixed(4));
    }
    setIsFetchingLive(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    const parsedRate = Number(exchangeRate) > 0 ? Number(exchangeRate) : (Number(account.exchange_rate) || Number(eurusdRate) || 1.1583);
    const parsedSize = Number(size) > 0 ? Number(size) : (Number(account.size) || 50000);
    const parsedCost = Number(cost) >= 0 ? Number(cost) : 0;
    const finalDate = accountDate || (account.date || account.created_at || '').split('T')[0];

    updateAccount(account.id, { 
      name: name.trim(),
      company_id: companyId || account.company_id,
      size: parsedSize,
      cost: parsedCost,
      exchange_rate: parsedRate,
      date: finalDate,
      created_at: finalDate
    });
    onClose();
  };

  const commonSizes = [25000, 50000, 100000, 150000, 200000, 300000];

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/75 animate-fade-in">
      <div className="fixed inset-0" onClick={onClose} />
      <div className="relative z-10 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 w-full max-w-lg overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-700 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-purple-50 dark:bg-purple-950/50 flex items-center justify-center text-purple-600 dark:text-purple-400">
              <Edit3 className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-slate-900 dark:text-white text-base">
              Editar Cuenta
            </h3>
          </div>
          <button
            type="button"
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
                placeholder="Ingresa el nombre"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                required
              />
            </div>

            {/* Size & Cost in 2 cols */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {commonSizes.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSize(s.toString())}
                      className={`px-1.5 py-0.5 text-[10px] rounded font-semibold transition-colors ${
                        Number(size) === s
                          ? 'bg-purple-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300 hover:bg-purple-50'
                      }`}
                    >
                      {s / 1000}k
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <DollarSign className="w-3.5 h-3.5 text-purple-600" />
                  Coste Inicial ($ USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={cost}
                  onChange={(e) => setCost(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 font-mono"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Coste de compra o activación original.
                </p>
              </div>
            </div>

            {/* Account Date */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-purple-600" />
                Fecha de la Cuenta
              </label>
              <input
                type="date"
                value={accountDate}
                onChange={(e) => setAccountDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 font-mono"
                required
              />
              <p className="text-[10px] text-slate-400 mt-1">
                Fecha de compra de la cuenta (determina el mes y trimestre fiscal).
              </p>
            </div>

            {/* Custom Exchange Rate */}
            <div className="p-3.5 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-purple-600" />
                  Tipo de Cambio Guardado (EUR/USD)
                </label>
                <button
                  type="button"
                  onClick={handleUseLiveRate}
                  disabled={isFetchingLive}
                  className="text-[11px] text-purple-600 dark:text-purple-400 hover:underline font-bold"
                >
                  {isFetchingLive ? 'Consultando...' : 'Consultar en directo'}
                </button>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <span className="absolute left-3 top-2.5 text-xs font-bold text-slate-400">1 € =</span>
                  <input
                    type="number"
                    step="0.0001"
                    min="0.0001"
                    value={exchangeRate}
                    onChange={(e) => setExchangeRate(e.target.value)}
                    placeholder="1.0850"
                    className="w-full pl-14 pr-14 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 font-mono"
                    required
                  />
                  <span className="absolute right-3 top-2.5 text-xs font-bold text-slate-400">$ USD</span>
                </div>
              </div>
              <p className="text-[10px] text-slate-400">
                Este tipo de cambio histórico se preservará para todas las conversiones de esta cuenta a Euros.
              </p>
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
              Guardar Cambios
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
