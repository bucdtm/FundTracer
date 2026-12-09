import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { X, DollarSign, Calendar, Tag, Building2, TrendingUp, Lock } from 'lucide-react';
import { useData } from '../context/DataContext';
import { getLocalTodayYMD } from '../utils/formatters';

export default function EditTransactionModal({ isOpen, onClose, transaction }) {
  const { updateTransaction, eurusdRate = 1.1583, fetchLiveRate } = useData();

  const [type, setType] = useState('withdrawal');
  const [amount, setAmount] = useState('');
  const [fee, setFee] = useState('');
  const [date, setDate] = useState('');
  const [customRate, setCustomRate] = useState('1.1583');
  const [payoutPlatform, setPayoutPlatform] = useState('Rise');
  const [customPlatform, setCustomPlatform] = useState('');
  const [isFetchingLive, setIsFetchingLive] = useState(false);

  useEffect(() => {
    if (isOpen && transaction) {
      setType(transaction.type || transaction.activity_type || 'withdrawal');
      setAmount(String(transaction.amount ?? transaction.activity_amount ?? ''));
      setFee(transaction.fee ? String(transaction.fee) : '');
      
      const rawDate = transaction.date || transaction.activity_date || getLocalTodayYMD();
      setDate(rawDate.split('T')[0]);

      const rate = transaction.exchange_rate || eurusdRate || 1.1583;
      setCustomRate(Number(rate).toFixed(4));

      const plat = transaction.payout_platform || 'Rise';
      const knownPlatforms = ['Rise', 'Deel', 'Wise', 'WorldMarket', 'Transferencia Bancaria', 'Criptomonedas'];
      if (knownPlatforms.includes(plat)) {
        setPayoutPlatform(plat);
        setCustomPlatform('');
      } else {
        setPayoutPlatform('Otro');
        setCustomPlatform(plat || '');
      }
    }
  }, [isOpen, transaction, eurusdRate]);

  if (!isOpen || !transaction) return null;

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

  const handleSubmit = (e) => {
    e.preventDefault();
    if (amount === '' || amount === null || amount === undefined) return;

    const amountNum = Number(amount);
    if (!Number.isFinite(amountNum) || (type === 'activation' ? amountNum < 0 : amountNum <= 0)) return;

    const rate = Number(customRate) > 0 ? Number(customRate) : (Number(eurusdRate) || 1.1583);
    const feeNum = type === 'withdrawal' ? (Number(fee) || 0) : 0;
    const amountEurNum = Number((amountNum / rate).toFixed(2));
    const effectivePlatform = type === 'withdrawal' 
      ? (payoutPlatform === 'Otro' ? (customPlatform.trim() || 'Otro') : payoutPlatform) 
      : null;

    const txId = transaction.id || transaction.activity_id;

    updateTransaction(txId, {
      type,
      amount: amountNum,
      fee: feeNum,
      date,
      payout_platform: effectivePlatform,
      exchange_rate: rate,
      amount_eur: amountEurNum
    });

    onClose();
  };

  const typeOptions = [
    { value: 'withdrawal', label: 'Retiro / Payout', desc: 'Ganancia' },
    { value: 'evaluation', label: 'Evaluación / Compra', desc: 'Gasto' },
    { value: 'activation', label: 'Activación Live', desc: 'Gasto' },
    { value: 'reset', label: 'Reset de Cuenta', desc: 'Gasto' },
  ];

  const parsedAmount = Number(amount) || 0;
  const parsedRate = Number(customRate) > 0 ? Number(customRate) : 1.1583;
  const convertedEur = parsedAmount > 0 ? (parsedAmount / parsedRate).toFixed(2) : '0.00';
  const accountDisplayName = transaction.account_name || 'Cuenta';

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/75 animate-fade-in">
      <div className="fixed inset-0" onClick={onClose} />
      <div className="relative z-10 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 w-full max-w-md overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-700 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-purple-50 dark:bg-purple-950/50 flex items-center justify-center text-purple-600 dark:text-purple-400">
              <DollarSign className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                Editar Transacción
              </h3>
              <p className="text-[11px] text-slate-400 font-medium">
                {accountDisplayName}
              </p>
            </div>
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
            {/* Type Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-purple-600" />
                Tipo de Transacción
              </label>
              <div className="grid grid-cols-2 gap-2">
                {typeOptions.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setType(opt.value)}
                    className={`p-2.5 rounded-xl text-left transition-all border ${
                      type === opt.value
                        ? 'bg-purple-50 dark:bg-purple-950/60 border-purple-600 text-purple-900 dark:text-purple-200 font-bold'
                        : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    <p className="text-xs font-bold leading-tight">{opt.label}</p>
                    <span className={`text-[10px] font-semibold ${
                      opt.value === 'withdrawal' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                    }`}>
                      {opt.desc}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Payout Platform & Fee (Only for withdrawals) */}
            {type === 'withdrawal' && (
              <div className="space-y-3 p-3.5 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-700/80 animate-fade-in">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-purple-600" />
                      Plataforma del Payout
                    </label>
                    <select
                      value={payoutPlatform}
                      onChange={(e) => setPayoutPlatform(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    >
                      <option value="Rise">Rise</option>
                      <option value="Deel">Deel</option>
                      <option value="Wise">Wise</option>
                      <option value="WorldMarket">WorldMarket</option>
                      <option value="Transferencia Bancaria">Transferencia Bancaria</option>
                      <option value="Criptomonedas">Criptomonedas</option>
                      <option value="Otro">Otro (Especificar)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-purple-600" />
                      Comisión Pasarela ($ USD)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={fee}
                      onChange={(e) => setFee(e.target.value)}
                      placeholder="0.00"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500 font-mono"
                    />
                  </div>
                </div>

                {payoutPlatform === 'Otro' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Nombre de la Plataforma
                    </label>
                    <input
                      type="text"
                      value={customPlatform}
                      onChange={(e) => setCustomPlatform(e.target.value)}
                      placeholder="Escribe la plataforma..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                      required
                    />
                  </div>
                )}

                {Number(fee) > 0 && parsedAmount > 0 && (
                  <div className="p-2 rounded-lg bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-800/40 text-[11px] text-emerald-700 dark:text-emerald-300 flex items-center justify-between">
                    <span>Neto tras comisión:</span>
                    <span className="font-bold font-mono">
                      ${(Math.max(0, parsedAmount - Number(fee))).toFixed(2)} USD
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Amount & Date in 2 cols */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1">
                  <DollarSign className="w-3.5 h-3.5 text-purple-600" />
                  Monto ($ USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={type === 'activation' ? '0' : '0.01'}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500 font-mono"
                  required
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

            {/* Exchange Rate */}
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

              <div className="relative">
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

              {/* Conversion Preview */}
              {parsedAmount > 0 && (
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
              Guardar Cambios
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
