import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { X, DollarSign, Wallet, Calendar, Tag, Building2, TrendingUp, Lock } from 'lucide-react';
import { useData } from '../context/DataContext';
import { getLocalTodayYMD } from '../utils/formatters';

export default function NewTransactionModal({ isOpen, onClose, defaultAccountId = null }) {
  const { accounts, addTransaction, eurusdRate = 1.1583, fetchLiveRate } = useData();

  // Filter only eligible accounts (exclude suspended ones)
  const eligibleAccounts = useMemo(() => {
    return accounts.filter((a) => a.state !== 'suspended');
  }, [accounts]);

  const [accountId, setAccountId] = useState('');
  const [type, setType] = useState('evaluation'); // 'evaluation' | 'activation' | 'reset' | 'withdrawal'
  const [amount, setAmount] = useState('');
  const [customRate, setCustomRate] = useState(eurusdRate ? eurusdRate.toString() : '1.1583');
  const [isFetchingLive, setIsFetchingLive] = useState(false);
  const [date, setDate] = useState(() => getLocalTodayYMD());
  const [payoutPlatform, setPayoutPlatform] = useState('Rise');
  const [customPlatform, setCustomPlatform] = useState('');
  const [fee, setFee] = useState('');

  const prevIsOpenRef = React.useRef(false);

  // Sync selected account and reset form when modal opens or defaultAccountId changes
  useEffect(() => {
    if (isOpen && !prevIsOpenRef.current) {
      const targetId = defaultAccountId && eligibleAccounts.some((a) => a.id === defaultAccountId)
        ? defaultAccountId
        : (eligibleAccounts[0]?.id || '');

      setAccountId(targetId);

      const currentAcc = eligibleAccounts.find((a) => a.id === targetId);
      if (currentAcc) {
        if (currentAcc.type === 'live') {
          setType('withdrawal');
        } else {
          setType('evaluation');
        }
      }

      setAmount('');
      setFee('');
      const initialRate = currentAcc?.exchange_rate
        ? Number(currentAcc.exchange_rate).toFixed(4)
        : (eurusdRate ? Number(eurusdRate).toFixed(4) : '1.1583');
      setCustomRate(initialRate);
      setDate(getLocalTodayYMD());
      setPayoutPlatform('Rise');
      setCustomPlatform('');
    }
    prevIsOpenRef.current = isOpen;
  }, [isOpen, defaultAccountId, eligibleAccounts, eurusdRate]);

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

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!accountId || !amount) return;

    const rate = Number(customRate) > 0 ? Number(customRate) : (Number(eurusdRate) || 1.1583);
    const amountNum = Number(amount);
    const feeNum = type === 'withdrawal' ? (Number(fee) || 0) : 0;
    const amountEurNum = Number((amountNum / rate).toFixed(2));

    const effectivePlatform = type === 'withdrawal'
      ? (payoutPlatform === 'Otro' ? (customPlatform.trim() || 'Otro') : payoutPlatform)
      : null;

    addTransaction({
      account_id: accountId,
      type: type,
      amount: amountNum,
      fee: feeNum,
      date: date,
      payout_platform: effectivePlatform,
      exchange_rate: rate,
      amount_eur: amountEurNum
    });

    setAmount('');
    setFee('');
    setCustomPlatform('');
    onClose();
  };

  const typeOptions = [
    { value: 'evaluation', label: 'Evaluación / Compra', desc: 'Gasto' },
    { value: 'activation', label: 'Activación (PA / Live)', desc: 'Gasto' },
    { value: 'reset', label: 'Reset de Cuenta', desc: 'Gasto' },
    { value: 'withdrawal', label: 'Retiro / Payout', desc: 'Ganancia' },
  ];

  const parsedAmount = Number(amount) || 0;
  const parsedRate = Number(customRate) > 0 ? Number(customRate) : (Number(eurusdRate) || 1.1583);
  const convertedEur = parsedAmount > 0 ? (parsedAmount / parsedRate).toFixed(2) : '0.00';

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
            <h3 className="font-bold text-slate-900 dark:text-white text-base">
              Nueva Transacción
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
            {/* Account Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Wallet className="w-3.5 h-3.5 text-purple-600" />
                Cuenta Asociada
              </label>
              <select
                value={accountId}
                onChange={(e) => {
                  const newId = e.target.value;
                  setAccountId(newId);
                  const selectedAcc = eligibleAccounts.find((a) => a.id === newId);
                  if (selectedAcc?.type === 'live' && (type === 'evaluation' || type === 'reset')) {
                    setType('withdrawal');
                  } else if (selectedAcc?.type === 'evaluation' && type === 'withdrawal') {
                    setType('evaluation');
                  }
                  if (selectedAcc?.exchange_rate) {
                    setCustomRate(Number(selectedAcc.exchange_rate).toFixed(4));
                  }
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                required
              >
                {eligibleAccounts.length === 0 ? (
                  <option value="" disabled>No hay cuentas activas disponibles</option>
                ) : (
                  eligibleAccounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.type === 'live' ? 'Live' : 'Eval'})
                    </option>
                  ))
                )}
              </select>
            </div>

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
                    <span>Neto recibido tras comisión:</span>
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
                  min="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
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

            {/* User-decided EUR/USD Exchange Rate */}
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
              {parsedAmount > 0 && (
                <div className={`p-2.5 rounded-lg border flex items-center justify-between text-xs animate-fade-in ${
                  type === 'withdrawal'
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-200/80 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300'
                    : 'bg-slate-100/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}>
                  <div className="flex items-center gap-1.5">
                    <Lock className="w-3 h-3 text-slate-400 flex-shrink-0" />
                    <span>Equivalente en Euros:</span>
                  </div>
                  <span className="font-mono font-black text-sm">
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
              Guardar Transacción
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
