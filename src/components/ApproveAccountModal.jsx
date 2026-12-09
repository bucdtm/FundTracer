import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, CheckCircle2, DollarSign, Calendar, Wallet, TrendingUp, Lock } from 'lucide-react';
import { useData } from '../context/DataContext';
import { getLocalTodayYMD } from '../utils/formatters';

export default function ApproveAccountModal({ isOpen, onClose, account }) {
  const { approveAccount, eurusdRate = 1.1583, fetchLiveRate } = useData();

  const [fee, setFee] = useState('130.00');
  const [name, setName] = useState('');
  const [customRate, setCustomRate] = useState(eurusdRate ? Number(eurusdRate).toFixed(4) : '1.1583');
  const [isFetchingLive, setIsFetchingLive] = useState(false);
  const [date, setDate] = useState(() => getLocalTodayYMD());

  const prevIsOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && account && !prevIsOpenRef.current) {
      setFee('130.00');
      setName(account.name ? account.name.replace('_Eval', '_PA').replace('_EVAL', '_LIVE') : '');
      const rate = account?.exchange_rate ? Number(account.exchange_rate).toFixed(4) : (eurusdRate ? Number(eurusdRate).toFixed(4) : '1.1583');
      setCustomRate(rate);
      setDate(getLocalTodayYMD());
    }
    prevIsOpenRef.current = isOpen;
  }, [isOpen, account, eurusdRate]);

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

  if (!isOpen || !account) return null;

  const parsedFee = Number(fee) || 0;
  const parsedRate = Number(customRate) > 0 ? Number(customRate) : (Number(eurusdRate) || 1.1583);
  const convertedEur = parsedFee > 0 ? (parsedFee / parsedRate).toFixed(2) : '0.00';

  const handleSubmit = (e) => {
    e.preventDefault();
    approveAccount(account.id, parsedFee, date, name.trim() || null, parsedRate);
    onClose();
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/75 animate-fade-in">
      <div className="fixed inset-0" onClick={onClose} />
      <div className="relative z-10 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 w-full max-w-md overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-700 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-slate-900 dark:text-white text-base">
              Aprobar / Pasar a Live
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
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/40 text-emerald-800 dark:text-emerald-300 text-xs">
              ¡Enhorabuena! Esta cuenta pasará a ser una <strong>Cuenta Live / Fondeada</strong>.
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1">
                <Wallet className="w-3.5 h-3.5 text-emerald-600" />
                Nombre de la Cuenta Live
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={account.name}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1">
                  <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                  PA Fee ($ USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={fee}
                  onChange={(e) => setFee(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                  Fecha Activación
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>
            </div>

            {/* EUR/USD Exchange Rate Configuration */}
            {parsedFee > 0 && (
              <div className="p-3.5 bg-slate-50 dark:bg-slate-900/70 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2 animate-fade-in">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                    Tipo de Cambio EUR/USD
                  </label>
                  <button
                    type="button"
                    onClick={handleUseLiveRate}
                    disabled={isFetchingLive}
                    className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors"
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
                      className="w-full pl-14 pr-14 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                      required
                    />
                    <span className="absolute right-3 top-2.5 text-xs font-bold text-slate-400">$ USD</span>
                  </div>
                </div>

                {/* Live Conversion Preview Card */}
                <div className="p-2.5 rounded-lg border bg-slate-100/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 flex items-center justify-between text-xs animate-fade-in">
                  <div className="flex items-center gap-1.5">
                    <Lock className="w-3 h-3 text-slate-400 flex-shrink-0" />
                    <span>Equivalente en Euros:</span>
                  </div>
                  <span className="font-mono font-black text-sm text-slate-900 dark:text-white">
                    {convertedEur} €
                  </span>
                </div>
              </div>
            )}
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
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold shadow-sm"
            >
              Activar Cuenta Live
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
