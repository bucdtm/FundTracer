import React, { useState, useMemo, useEffect } from 'react';
import {
  Landmark,
  Plus,
  Trash2,
  HelpCircle,
  TrendingUp,
  Percent,
  BookOpen,
  ShoppingBag,
  ShieldCheck,
  ArrowDownRight,
  ArrowUpRight,
  Calculator,
  Calendar,
  Printer,
  ChevronDown,
  Check,
  Building2,
  CreditCard
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { formatCurrency, formatDate, formatAmount, getTransactionEurAmount, getDeductibleEurAmount, getLocalTodayYMD } from '../utils/formatters';
import FiscalReportModal from '../components/FiscalReportModal';
import Modelo130Modal from '../components/Modelo130Modal';
import {
  calculateTaxationSummary,
  STATE_TAX_BRACKETS,
  VALENCIANA_TAX_BRACKETS
} from '../utils/taxCalculator';

export default function TaxationPage() {
  const {
    accounts,
    transactions,
    deductibleExpenses,
    addDeductibleExpense,
    deleteDeductibleExpense,
    hideValues,
    currency,
    eurusdRate = 1.1583,
    fetchLiveRate,
    pageLayouts,
    pageHidden
  } = useData();

  // Extract available fiscal years from data (timezone-safe string parsing)
  const availableYears = useMemo(() => {
    const yearsSet = new Set();
    const currentYear = new Date().getFullYear();
    yearsSet.add(currentYear);

    const addYearFromRaw = (rawDate) => {
      if (!rawDate) return;
      const yearPart = parseInt(String(rawDate).split('T')[0].split('-')[0], 10);
      if (!isNaN(yearPart) && yearPart >= 1900 && yearPart <= 2999) {
        yearsSet.add(yearPart);
      }
    };

    transactions.forEach(t => addYearFromRaw(t.date || t.created_at));
    accounts.forEach(a => addYearFromRaw(a.date || a.created_at));
    deductibleExpenses.forEach(e => addYearFromRaw(e.date));

    return Array.from(yearsSet).sort((a, b) => b - a);
  }, [transactions, accounts, deductibleExpenses]);

  // Fiscal Filter State (Default: Current/Latest Year & Full Year)
  const [fiscalYear, setFiscalYear] = useState(() => availableYears[0] || new Date().getFullYear());
  const [fiscalQuarter, setFiscalQuarter] = useState('all'); // 'all' | 'q1' | 'q2' | 'q3' | 'q4'

  // State for new deductible expense form
  const [concept, setConcept] = useState('');
  const [amount, setAmount] = useState('');
  const [expenseRate, setExpenseRate] = useState(eurusdRate ? Number(eurusdRate).toFixed(4) : '1.1583');
  const [isFetchingLive, setIsFetchingLive] = useState(false);
  const [date, setDate] = useState(() => getLocalTodayYMD());

  useEffect(() => {
    setExpenseRate(eurusdRate ? Number(eurusdRate).toFixed(4) : '1.1583');
  }, [eurusdRate]);

  const handleUseLiveRate = async () => {
    setIsFetchingLive(true);
    if (fetchLiveRate) {
      const live = await fetchLiveRate();
      if (live) {
        setExpenseRate(Number(live).toFixed(4));
      }
    } else {
      setExpenseRate(Number(eurusdRate || 1.1583).toFixed(4));
    }
    setIsFetchingLive(false);
  };

  // State for showing helper info modals or tooltips
  const [showHelperState, setShowHelperState] = useState(false);
  const [showHelperAutonomic, setShowHelperAutonomic] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isModelo130Open, setIsModelo130Open] = useState(false);
  const [isYearDropdownOpen, setIsYearDropdownOpen] = useState(false);
  const [isQuarterDropdownOpen, setIsQuarterDropdownOpen] = useState(false);

  // Compute fiscal date boundaries based on fiscalYear and fiscalQuarter
  const fiscalRange = useMemo(() => {
    const y = Number(fiscalYear);
    switch (fiscalQuarter) {
      case 'q1':
        return {
          startDate: `${y}-01-01`,
          endDate: `${y}-03-31`,
          label: `1T ${y} (1 Ene - 31 Mar)`,
          shortLabel: `1T ${y}`
        };
      case 'q2':
        return {
          startDate: `${y}-04-01`,
          endDate: `${y}-06-30`,
          label: `2T ${y} (1 Abr - 30 Jun)`,
          shortLabel: `2T ${y}`
        };
      case 'q3':
        return {
          startDate: `${y}-07-01`,
          endDate: `${y}-09-30`,
          label: `3T ${y} (1 Jul - 30 Sep)`,
          shortLabel: `3T ${y}`
        };
      case 'q4':
        return {
          startDate: `${y}-10-01`,
          endDate: `${y}-12-31`,
          label: `4T ${y} (1 Oct - 31 Dic)`,
          shortLabel: `4T ${y}`
        };
      case 'all':
      default:
        return {
          startDate: `${y}-01-01`,
          endDate: `${y}-12-31`,
          label: `Ejercicio Anual ${y} (1 Ene - 31 Dic)`,
          shortLabel: `Año ${y}`
        };
    }
  }, [fiscalYear, fiscalQuarter]);

  // Account lookups (name map for display, object map for FX rate fallback)
  const accountMap = useMemo(() => {
    const map = new Map();
    accounts.forEach(a => map.set(a.id, a.name));
    return map;
  }, [accounts]);

  const accountObjectMap = useMemo(() => {
    const map = new Map();
    accounts.forEach(a => map.set(a.id, a));
    return map;
  }, [accounts]);

  // Single-pass memoized fiscal calculation
  const fiscalData = useMemo(() => {
    return calculateTaxationSummary({
      accounts,
      transactions,
      deductibleExpenses,
      fiscalRange,
      eurusdRate
    });
  }, [accounts, transactions, deductibleExpenses, fiscalRange, eurusdRate]);

  const {
    filteredTransactions,
    payouts,
    fundingPurchases,
    filteredManualExpenses,
    totalGrossIncome,
    totalGrossIncome_eur,
    totalPayouts,
    totalPayouts_eur,
    totalFundingPurchases,
    totalFundingPurchases_eur,
    totalActivationFees,
    totalActivationFees_eur,
    evaluationsCount,
    resetsCount,
    activationCount,
    totalManualExpenses,
    totalManualExpenses_eur,
    totalDeductibles,
    totalDeductibles_eur,
    taxableBase,
    taxableBase_eur,
    stateTaxResult,
    stateTaxResult_eur,
    autonomicTaxResult,
    autonomicTaxResult_eur,
    totalTax,
    totalTax_eur,
    netIncome,
    netIncome_eur,
    effectiveTaxRate,
    platformSummary
  } = fiscalData;

  const handleAddExpense = (e) => {
    e.preventDefault();
    if (!concept || !amount) return;

    const rate = Number(expenseRate) > 0 ? Number(expenseRate) : (Number(eurusdRate) || 1.1583);
    const enteredNum = Number(amount);
    if (!Number.isFinite(enteredNum) || enteredNum <= 0) return;

    const amountUsdNum = currency === 'EUR'
      ? Number((enteredNum * rate).toFixed(2))
      : Number(enteredNum.toFixed(2));
    const amountEurNum = currency === 'EUR'
      ? Number(enteredNum.toFixed(2))
      : Number((enteredNum / rate).toFixed(2));

    addDeductibleExpense({
      concept: concept.trim(),
      amount: amountUsdNum,
      date,
      exchange_rate: rate,
      amount_eur: amountEurNum
    });

    setConcept('');
    setAmount('');
  };

  // Gateway fees tracking
  const gatewayStats = useMemo(() => {
    const map = {};
    let totalFeesUSD = 0;
    let totalFeesEUR = 0;
    let totalGrossUSD = 0;
    let totalGrossEUR = 0;

    payouts.forEach(p => {
      const plat = p.payout_platform || 'Sin pasarela';
      const grossUSD = Number(p.amount) || 0;
      const acc = accountObjectMap.get(p.account_id);
      const rate = Number(p.exchange_rate) || Number(acc?.exchange_rate) || Number(eurusdRate) || 1.1583;
      const feeUSD = Number(p.fee) || 0;
      const grossEUR = getTransactionEurAmount(p, accountObjectMap, eurusdRate);
      const feeEUR = Number((feeUSD / rate).toFixed(2));

      totalGrossUSD += grossUSD;
      totalGrossEUR += grossEUR;
      totalFeesUSD += feeUSD;
      totalFeesEUR += feeEUR;

      if (!map[plat]) {
        map[plat] = {
          name: plat,
          count: 0,
          grossUSD: 0,
          grossEUR: 0,
          feesUSD: 0,
          feesEUR: 0,
          netUSD: 0,
          netEUR: 0
        };
      }

      map[plat].count++;
      map[plat].grossUSD += grossUSD;
      map[plat].grossEUR += grossEUR;
      map[plat].feesUSD += feeUSD;
      map[plat].feesEUR += feeEUR;
      map[plat].netUSD += (grossUSD - feeUSD);
      map[plat].netEUR += (grossEUR - feeEUR);
    });

    return {
      platforms: Object.values(map).sort((a, b) => b.grossUSD - a.grossUSD),
      totalGrossUSD,
      totalGrossEUR,
      totalFeesUSD,
      totalFeesEUR,
      totalNetUSD: totalGrossUSD - totalFeesUSD,
      totalNetEUR: totalGrossEUR - totalFeesEUR,
      effectiveFeeRate: totalGrossUSD > 0 ? (totalFeesUSD / totalGrossUSD) * 100 : 0
    };
  }, [payouts, accountObjectMap, eurusdRate]);

  const activeWidgets = (pageLayouts?.taxation || ['fiscal_summary', 'fiscal_trimesters', 'fiscal_brackets', 'fiscal_gateways', 'fiscal_deductibles']).filter(
    (wId) => !(pageHidden?.taxation || []).includes(wId)
  );

  const calculateQuarterStats = (qId) => {
    let start, end;
    if (qId === 'q1') { start = `${fiscalYear}-01-01`; end = `${fiscalYear}-03-31`; }
    else if (qId === 'q2') { start = `${fiscalYear}-04-01`; end = `${fiscalYear}-06-30`; }
    else if (qId === 'q3') { start = `${fiscalYear}-07-01`; end = `${fiscalYear}-09-30`; }
    else { start = `${fiscalYear}-10-01`; end = `${fiscalYear}-12-31`; }

    const txsInQ = transactions.filter(t => {
      const d = (t.date || t.created_at || '').split('T')[0];
      return d >= start && d <= end;
    });

    const manualInQ = deductibleExpenses.filter(e => {
      const d = (e.date || '').split('T')[0];
      return d >= start && d <= end;
    });

    const incomeUSD = txsInQ
      .filter(t => t.type === 'withdrawal')
      .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

    const incomeEUR = txsInQ
      .filter(t => t.type === 'withdrawal')
      .reduce((sum, t) => sum + getTransactionEurAmount(t, accountObjectMap, eurusdRate), 0);

    const txExpensesUSD = txsInQ
      .filter(t => t.type !== 'withdrawal')
      .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

    const txExpensesEUR = txsInQ
      .filter(t => t.type !== 'withdrawal')
      .reduce((sum, t) => sum + getTransactionEurAmount(t, accountObjectMap, eurusdRate), 0);

    const manualExpensesUSD = manualInQ.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const manualExpensesEUR = manualInQ.reduce((sum, e) => sum + getDeductibleEurAmount(e, eurusdRate), 0);

    const expensesUSD = txExpensesUSD + manualExpensesUSD;
    const expensesEUR = txExpensesEUR + manualExpensesEUR;

    return {
      income: incomeUSD,
      income_eur: incomeEUR,
      expenses: expensesUSD,
      expenses_eur: expensesEUR,
      net: incomeUSD - expensesUSD,
      net_eur: incomeEUR - expensesEUR
    };
  };

  const renderFiscalSummary = () => (
    <div key="fiscal_summary" className="space-y-4">
      {/* Overview stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Gross Income: Payouts */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200/60 dark:border-slate-700 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <span className="text-xs text-slate-400 dark:text-slate-500 font-semibold block truncate">
              Ingresos Brutos ({fiscalRange.shortLabel})
            </span>
            <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-0.5">
              {formatAmount(totalGrossIncome, totalGrossIncome_eur, hideValues, currency)}
            </p>
            <span className="text-[10px] text-slate-400 block truncate">
              {payouts.length} retiros cobrados
            </span>
          </div>
        </div>

        {/* Deductibles indicator */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200/60 dark:border-slate-700 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center flex-shrink-0">
            <BookOpen className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <span className="text-xs text-slate-400 dark:text-slate-500 font-semibold block truncate">Gastos Desgravables</span>
            <p className="text-xl sm:text-2xl font-black text-rose-600 dark:text-rose-400 mt-0.5">
              {formatAmount(totalDeductibles, totalDeductibles_eur, hideValues, currency)}
            </p>
            <span className="text-[10px] text-slate-400 block truncate">
              Cuentas: {formatAmount(totalFundingPurchases, totalFundingPurchases_eur, hideValues, currency)} | Formación: {formatAmount(totalManualExpenses, totalManualExpenses_eur, hideValues, currency)}
            </span>
          </div>
        </div>

        {/* Taxable base indicator */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200/60 dark:border-slate-700 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center flex-shrink-0">
            <Landmark className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <span className="text-xs text-slate-400 dark:text-slate-500 font-semibold block truncate">Base Imponible Neta</span>
            <p className="text-xl sm:text-2xl font-black text-blue-600 dark:text-blue-400 mt-0.5">
              {formatAmount(taxableBase, taxableBase_eur, hideValues, currency)}
            </p>
            <span className="text-[10px] text-slate-400 block truncate">
              Rendimiento neto a tributar
            </span>
          </div>
        </div>

        {/* Estimated tax indicator */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200/60 dark:border-slate-700 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center flex-shrink-0">
            <Percent className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <span className="text-xs text-slate-400 dark:text-slate-500 font-semibold block truncate">Impuesto IRPF Estimado</span>
            <p className="text-xl sm:text-2xl font-black text-amber-600 dark:text-amber-400 mt-0.5">
              {formatAmount(totalTax, totalTax_eur, hideValues, currency)}
            </p>
            <span className="text-[10px] text-slate-400 block truncate">
              Tipo medio: {effectiveTaxRate.toFixed(1)}%
            </span>
          </div>
        </div>
      </div>

      {/* Formula Breakdown Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-purple-950 to-slate-900 dark:from-slate-800 dark:via-slate-800/90 dark:to-slate-800 p-5 rounded-2xl border border-purple-500/20 text-white shadow-sm">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-400/30 flex items-center justify-center text-purple-300">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-white">Cálculo de la Base Imponible Neta ({fiscalRange.shortLabel})</h4>
              <p className="text-xs text-purple-200/80">
                Payouts − Fees Activación − Compras Cuentas − Resets − Cursos, Libros y Formación
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold bg-white/5 dark:bg-slate-900/60 p-2.5 rounded-xl border border-white/10">
            <span className="text-emerald-400 flex items-center gap-1">
              <ArrowUpRight className="w-3.5 h-3.5" />
              {formatAmount(totalPayouts, totalPayouts_eur, hideValues, currency)} (Payouts)
            </span>
            <span className="text-slate-400">−</span>
            <span className="text-purple-300">
              {formatAmount(totalActivationFees, totalActivationFees_eur, hideValues, currency)} (Fees Act.)
            </span>
            <span className="text-slate-400">−</span>
            <span className="text-rose-400 flex items-center gap-1">
              <ArrowDownRight className="w-3.5 h-3.5" />
              {formatAmount(totalFundingPurchases - totalActivationFees, totalFundingPurchases_eur - totalActivationFees_eur, hideValues, currency)} (Cuentas/Resets)
            </span>
            <span className="text-slate-400">−</span>
            <span className="text-rose-300">
              {formatAmount(totalManualExpenses, totalManualExpenses_eur, hideValues, currency)} (Cursos/Libros)
            </span>
            <span className="text-slate-400">=</span>
            <span className="text-blue-400 font-bold bg-blue-500/20 px-2 py-0.5 rounded-lg border border-blue-400/30">
              {formatAmount(taxableBase, taxableBase_eur, hideValues, currency)} Base Neta
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  const renderFiscalTrimesters = () => {
    const quarters = ['q1', 'q2', 'q3', 'q4'];
    const quarterLabels = {
      q1: { name: '1T · Primer Trimestre', date: '1 Ene - 31 Mar' },
      q2: { name: '2T · Segundo Trimestre', date: '1 Abr - 30 Jun' },
      q3: { name: '3T · Tercer Trimestre', date: '1 Jul - 30 Sep' },
      q4: { name: '4T · Cuarto Trimestre', date: '1 Oct - 31 Dic' }
    };

    return (
      <div key="fiscal_trimesters" className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200/60 dark:border-slate-700 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base flex items-center gap-2">
              <Calendar className="w-4 h-4 text-purple-600" />
              <span>Desglose por Trimestres Fiscales ({fiscalYear})</span>
            </h3>
            <p className="text-[11px] text-slate-400">Haz clic en un trimestre para filtrar toda la página a ese periodo</p>
          </div>
          <span className="text-[11px] text-purple-600 dark:text-purple-400 font-bold self-start sm:self-auto">
            Modelos 130 / IRPF
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          {quarters.map((qId) => {
            const qStats = calculateQuarterStats(qId);
            const isSelected = fiscalQuarter === qId;

            return (
              <button
                key={qId}
                type="button"
                onClick={() => setFiscalQuarter(isSelected ? 'all' : qId)}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  isSelected
                    ? 'border-purple-500 bg-purple-50/60 dark:bg-purple-950/30 shadow-sm ring-2 ring-purple-500/20'
                    : 'border-slate-200/80 dark:border-slate-700/80 hover:bg-slate-50 dark:hover:bg-slate-700/30'
                }`}
              >
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-slate-900 dark:text-white">{quarterLabels[qId].name}</span>
                  {isSelected && <span className="text-[10px] font-black text-purple-600 dark:text-purple-400 bg-purple-100 dark:bg-purple-900/50 px-1.5 py-0.5 rounded">ACTIVO</span>}
                </div>
                <span className="text-[10px] text-slate-400 block mt-0.5">{quarterLabels[qId].date}</span>

                <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-700/60 space-y-1 text-xs">
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400 text-[11px]">
                    <span>Ingresos:</span>
                    <span className="font-semibold">{formatAmount(qStats.income, qStats.income_eur, hideValues, currency)}</span>
                  </div>
                  <div className="flex justify-between text-rose-500 text-[11px]">
                    <span>Gastos:</span>
                    <span className="font-semibold">{formatAmount(qStats.expenses, qStats.expenses_eur, hideValues, currency)}</span>
                  </div>
                  <div className={`flex justify-between font-bold text-[11px] pt-1 border-t border-slate-100 dark:border-slate-700/40 ${
                    (currency === 'EUR' ? qStats.net_eur : qStats.net) >= 0 ? 'text-slate-900 dark:text-white' : 'text-rose-600'
                  }`}>
                    <span>Neto:</span>
                    <span>{formatAmount(qStats.net, qStats.net_eur, hideValues, currency)}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-700/60 text-xs">
          <span className="text-slate-500 dark:text-slate-400">
            ¿Necesitas presentar el pago fraccionado trimestral del IRPF?
          </span>
          <button
            type="button"
            onClick={() => setIsModelo130Open(true)}
            className="inline-flex items-center gap-1.5 font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
          >
            <Building2 className="w-4 h-4" />
            <span>Generar Borrador Modelo 130 ({fiscalQuarter === 'all' ? '1T' : fiscalQuarter.toUpperCase()})</span>
          </button>
        </div>
      </div>
    );
  };

  const renderFiscalBrackets = () => (
    <div key="fiscal_brackets" className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/60 dark:border-slate-700 p-6 shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-700/60">
        <div>
          <h3 className="font-bold text-slate-900 dark:text-white text-base">
            Cálculo Estimado de IRPF Progresivo
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">Escala marginal para actividades económicas aplicada a la base imponible neta</p>
        </div>

        {/* Fixed Comunidad Valenciana Badge */}
        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border border-purple-200/60 dark:border-purple-800/60 text-xs font-bold shadow-sm">
            Comunidad Valenciana
          </span>
        </div>
      </div>

      {/* Calculations Breakdown */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-2">
        <div className="bg-slate-50 dark:bg-slate-900/40 p-4 rounded-xl border border-slate-100 dark:border-slate-800/80">
          <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Cuota Estatal</span>
          <p className="text-lg font-bold text-slate-900 dark:text-white mt-1">
            {formatAmount(stateTaxResult.tax, stateTaxResult_eur?.tax, hideValues, currency)}
          </p>
          <button
            type="button"
            onClick={() => setShowHelperState(!showHelperState)}
            className="text-[10px] text-purple-600 dark:text-purple-400 font-semibold hover:underline mt-1.5 flex items-center gap-1"
          >
            <HelpCircle className="w-3 h-3" />
            Ver tramos estatales
          </button>
        </div>

        <div className="bg-slate-50 dark:bg-slate-900/40 p-4 rounded-xl border border-slate-100 dark:border-slate-800/80">
          <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Cuota Autonómica (C. Valenciana)</span>
          <p className="text-lg font-bold text-slate-900 dark:text-white mt-1">
            {formatAmount(autonomicTaxResult.tax, autonomicTaxResult_eur?.tax, hideValues, currency)}
          </p>
          <button
            type="button"
            onClick={() => setShowHelperAutonomic(!showHelperAutonomic)}
            className="text-[10px] text-purple-600 dark:text-purple-400 font-semibold hover:underline mt-1.5 flex items-center gap-1"
          >
            <HelpCircle className="w-3 h-3" />
            Ver tramos autonómicos
          </button>
        </div>

        <div className="bg-purple-50/50 dark:bg-purple-950/20 p-4 rounded-xl border border-purple-100/50 dark:border-purple-900/30">
          <span className="text-[10px] uppercase font-bold text-purple-600 dark:text-purple-400 block tracking-wider">Beneficio Neto</span>
          <p className="text-lg font-black text-purple-700 dark:text-purple-400 mt-1">
            {formatAmount(netIncome, netIncome_eur, hideValues, currency)}
          </p>
          <span className="text-[10px] font-semibold text-slate-400 block mt-1">
            Base Imponible − IRPF (Estatal + Autonómico)
          </span>
        </div>
      </div>

      {/* Bracket tables helpers */}
      {showHelperState && (
        <div className="p-4 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2.5">
          <h4 className="font-bold text-xs text-slate-700 dark:text-slate-300">Desglose de Tramos Estatales Aplicados:</h4>
          <div className="space-y-1.5 text-xs text-slate-500">
            {STATE_TAX_BRACKETS.map((br, i) => {
              const detail = stateTaxResult.details.find(d => d.bracketIndex === i);
              const detailEur = stateTaxResult_eur?.details?.find(d => d.bracketIndex === i);
              const isApplied = !!detail;
              return (
                <div key={i} className={`flex justify-between items-center py-1 border-b border-slate-100 dark:border-slate-800 ${isApplied ? 'text-slate-900 dark:text-white font-medium' : 'opacity-60'}`}>
                  <span>Tramo {i+1} ({br.min.toLocaleString()}€ - {br.max === Infinity ? 'Más' : br.max.toLocaleString()}€) al {(br.rate * 100).toFixed(1)}%</span>
                  <span>{isApplied ? formatAmount(detail.tax, detailEur?.tax, hideValues, currency) : (currency === 'EUR' ? '0,00 €' : '$0.00')}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {showHelperAutonomic && (
        <div className="p-4 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2.5">
          <h4 className="font-bold text-xs text-slate-700 dark:text-slate-300">Desglose de Tramos Autonómicos (Comunidad Valenciana) Aplicados:</h4>
          <div className="space-y-1.5 text-xs text-slate-500 max-h-60 overflow-y-auto">
            {VALENCIANA_TAX_BRACKETS.map((br, i) => {
              const detail = autonomicTaxResult.details.find(d => d.bracketIndex === i);
              const detailEur = autonomicTaxResult_eur?.details?.find(d => d.bracketIndex === i);
              const isApplied = !!detail;
              return (
                <div key={i} className={`flex justify-between items-center py-1 border-b border-slate-100 dark:border-slate-800 ${isApplied ? 'text-slate-900 dark:text-white font-medium' : 'opacity-60'}`}>
                  <span>Tramo {i+1} ({br.min.toLocaleString()}€ - {br.max === Infinity ? 'Más' : br.max.toLocaleString()}€) al {(br.rate * 100).toFixed(1)}%</span>
                  <span>{isApplied ? formatAmount(detail.tax, detailEur?.tax, hideValues, currency) : (currency === 'EUR' ? '0,00 €' : '$0.00')}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );

  const renderGatewayFees = () => (
    <div key="fiscal_gateways" className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/60 dark:border-slate-700 p-6 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-700/60">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-base">
              Seguimiento de Comisiones de Pasarelas de Pago
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Costes de intermediación y comisiones cobradas por Rise, Deel, Wise, Criptomonedas o bancos
            </p>
          </div>
        </div>

        <div className="self-start sm:self-auto">
          <span className="px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 text-xs font-semibold">
            {payouts.length} retiros analizados ({fiscalRange.shortLabel})
          </span>
        </div>
      </div>

      {/* KPI stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800">
          <span className="text-xs text-slate-400 font-semibold block">Total Comisiones Pagadas</span>
          <p className="text-xl font-black text-rose-600 dark:text-rose-400 mt-1">
            -{formatAmount(gatewayStats.totalFeesUSD, gatewayStats.totalFeesEUR, hideValues, currency)}
          </p>
          <span className="text-[11px] text-slate-400">Coste de intermediación soportado</span>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800">
          <span className="text-xs text-slate-400 font-semibold block">Tasa Media de Comisión</span>
          <p className="text-xl font-black text-purple-600 dark:text-purple-400 mt-1">
            {gatewayStats.effectiveFeeRate.toFixed(2)}%
          </p>
          <span className="text-[11px] text-slate-400">Porcentaje medio sobre el bruto</span>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800">
          <span className="text-xs text-slate-400 font-semibold block">Neto Percibido Real</span>
          <p className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
            {formatAmount(gatewayStats.totalNetUSD, gatewayStats.totalNetEUR, hideValues, currency)}
          </p>
          <span className="text-[11px] text-slate-400">Importe limpio en cuenta/billetera</span>
        </div>
      </div>

      {/* Gateway Platforms Breakdown Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-100 dark:border-slate-700/80">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 font-semibold">
              <th className="p-3 pl-4">Pasarela / Método</th>
              <th className="p-3">Operaciones</th>
              <th className="p-3">Monto Bruto Retirado</th>
              <th className="p-3">Comisiones Soportadas</th>
              <th className="p-3">% Coste</th>
              <th className="p-3 pr-4 text-right">Neto Cobrado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
            {gatewayStats.platforms.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-6 text-center text-slate-400">
                  No hay retiros registrados en este periodo fiscal
                </td>
              </tr>
            ) : (
              gatewayStats.platforms.map((plat) => {
                const feePct = plat.grossUSD > 0 ? ((plat.feesUSD / plat.grossUSD) * 100).toFixed(2) : '0.00';
                return (
                  <tr key={plat.name} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="p-3 pl-4 font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-purple-500" />
                      <span>{plat.name}</span>
                    </td>
                    <td className="p-3 font-semibold text-slate-600 dark:text-slate-300">
                      {plat.count} retiros
                    </td>
                    <td className="p-3 font-mono font-bold text-slate-800 dark:text-slate-200">
                      {formatAmount(plat.grossUSD, plat.grossEUR, hideValues, currency)}
                    </td>
                    <td className="p-3 font-mono font-bold text-rose-600 dark:text-rose-400">
                      {plat.feesUSD > 0 ? `-${formatAmount(plat.feesUSD, plat.feesEUR, hideValues, currency)}` : (currency === 'EUR' ? '0,00 €' : '$0.00')}
                    </td>
                    <td className="p-3 font-mono text-purple-600 dark:text-purple-400 font-semibold">
                      {feePct}%
                    </td>
                    <td className="p-3 pr-4 text-right font-mono font-black text-emerald-600 dark:text-emerald-400">
                      {formatAmount(plat.netUSD, plat.netEUR, hideValues, currency)}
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

  const renderFiscalDeductibles = () => (
    <div key="fiscal_deductibles" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left 2 Cols: Deductibles Manager */}
      <div className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/60 dark:border-slate-700 p-6 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-700">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-base">
              Gastos Desgravables y Deducibles
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Compras de cuentas de fondeo, fees de activación, resets, formación y libros deducibles de la base imponible.
            </p>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-xs font-bold self-start sm:self-auto">
            Total a restar: -{formatAmount(totalDeductibles, totalDeductibles_eur, hideValues, currency)}
          </div>
        </div>

        {/* Sub-item: Funding Accounts Purchases, Fees and Resets Auto-summary */}
        <div className="p-4 bg-slate-50 dark:bg-slate-900/40 rounded-xl border border-slate-100 dark:border-slate-800/80 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-purple-100 dark:bg-purple-900/40 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                  Gastos en Cuentas, Fees de Activación y Resets ({fiscalRange.shortLabel})
                </h4>
                <p className="text-[11px] text-slate-400">
                  {fundingPurchases.length} registros deducibles ({evaluationsCount} compras/evaluaciones, {resetsCount} resets y {activationCount} fees de activación)
                </p>
              </div>
            </div>
            <span className="font-bold text-rose-600 dark:text-rose-400 text-sm">
              -{formatAmount(totalFundingPurchases, totalFundingPurchases_eur, hideValues, currency)}
            </span>
          </div>

          {fundingPurchases.length > 0 && (
            <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80 border-t border-slate-200/50 dark:border-slate-800 pt-2">
              {fundingPurchases.map((tx) => {
                const isReset = tx.type === 'reset';
                const isActivation = tx.type === 'activation';
                return (
                  <div key={tx.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div className="min-w-0 pr-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-medium text-slate-800 dark:text-slate-200 truncate block">
                          {accountMap.get(tx.account_id) || 'Cuenta de Fondeo'}
                        </span>
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          isReset 
                            ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400' 
                            : isActivation
                            ? 'bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-400'
                            : 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400'
                        }`}>
                          {isReset ? 'Reset' : isActivation ? 'Fee Activación' : 'Evaluación'}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400">{formatDate(tx.date || tx.created_at)}</span>
                    </div>
                    <span className="font-bold text-rose-600 dark:text-rose-400 flex-shrink-0">
                      -{formatAmount(tx.amount, getTransactionEurAmount(tx, accountObjectMap, eurusdRate), hideValues, currency)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Sub-item: Manual Deductible Expenses (Cursos, Libros, etc.) */}
        <div className="p-4 bg-slate-50 dark:bg-slate-900/40 rounded-xl border border-slate-100 dark:border-slate-800/80 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-rose-100 dark:bg-rose-900/40 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                <BookOpen className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                  Formación, Cursos y Libros Deducibles
                </h4>
                <p className="text-[11px] text-slate-400">Gastos en material formativo para trading imputables</p>
              </div>
            </div>
            <span className="font-bold text-rose-600 dark:text-rose-400 text-sm">
              -{formatAmount(totalManualExpenses, totalManualExpenses_eur, hideValues, currency)}
            </span>
          </div>

          {/* Form to add a new deductible expense */}
          <form onSubmit={handleAddExpense} className="pt-2 border-t border-slate-200/50 dark:border-slate-800 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="Concepto (ej. Curso Order Flow)"
                value={concept}
                onChange={(e) => setConcept(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <div className="relative">
                <input
                  type="number"
                  step="any"
                  placeholder="Importe"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 font-bold uppercase">
                  {currency}
                </span>
              </div>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <button
              type="submit"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold shadow-sm transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Añadir Deducción</span>
            </button>
          </form>

          {/* List of custom expenses */}
          {filteredManualExpenses.length > 0 && (
            <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80 border-t border-slate-200/50 dark:border-slate-800 pt-2">
              {filteredManualExpenses.map((exp) => (
                <div key={exp.id} className="py-2.5 flex items-center justify-between text-xs group">
                  <div>
                    <span className="font-medium text-slate-800 dark:text-slate-200 block">{exp.concept}</span>
                    <span className="text-[10px] text-slate-400">{formatDate(exp.date)}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-rose-600 dark:text-rose-400">
                      -{formatAmount(exp.amount, getDeductibleEurAmount(exp, eurusdRate), hideValues, currency)}
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteDeductibleExpense(exp.id)}
                      className="p-1 rounded text-slate-400 hover:text-rose-600 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Summaries & Payouts by platform */}
      <div className="space-y-6">
        {/* Detailed Tax Breakdown Card */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/60 dark:border-slate-700 p-6 shadow-sm space-y-4">
          <h3 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-purple-600" />
            Resumen Fiscal Computable
          </h3>
          <p className="text-[11px] text-slate-400">Periodo: {fiscalRange.label}</p>

          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between items-center py-1.5 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                (+) Payouts / Retiros
              </span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                +{formatAmount(totalPayouts, totalPayouts_eur, hideValues, currency)}
              </span>
            </div>

            <div className="flex justify-between items-center py-1.5 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-purple-500"></span>
                (-) Fees de Activación
              </span>
              <span className="font-bold text-rose-600 dark:text-rose-400">
                -{formatAmount(totalActivationFees, totalActivationFees_eur, hideValues, currency)}
              </span>
            </div>

            <div className="flex justify-between items-center py-1.5 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                (-) Compras de Cuentas y Resets
              </span>
              <span className="font-bold text-rose-600 dark:text-rose-400">
                -{formatAmount(totalFundingPurchases - totalActivationFees, totalFundingPurchases_eur - totalActivationFees_eur, hideValues, currency)}
              </span>
            </div>

            <div className="flex justify-between items-center py-1.5 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                (-) Cursos, Libros y Formación
              </span>
              <span className="font-bold text-rose-600 dark:text-rose-400">
                -{formatAmount(totalManualExpenses, totalManualExpenses_eur, hideValues, currency)}
              </span>
            </div>

            <div className="pt-2 flex justify-between items-center">
              <span className="font-bold text-slate-900 dark:text-white">
                (=) Base Imponible Neta
              </span>
              <span className="font-black text-blue-600 dark:text-blue-400 text-sm">
                {formatAmount(taxableBase, taxableBase_eur, hideValues, currency)}
              </span>
            </div>
          </div>
        </div>

        {/* Payout platforms Summary Card */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/60 dark:border-slate-700 p-6 shadow-sm space-y-4">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-purple-600" />
              Retiros por Plataforma
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">Distribución de cobros ({fiscalRange.shortLabel})</p>
          </div>

          <div className="space-y-3">
            {platformSummary.length === 0 ? (
              <div className="text-center text-xs text-slate-400 py-6">No hay cobros registrados en este periodo fiscal</div>
            ) : (
              platformSummary.map((item) => (
                <div key={item.platform} className="p-3 bg-slate-50 dark:bg-slate-900/40 rounded-xl border border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3 text-xs sm:text-sm">
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">{item.platform}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {((item.amount / (totalPayouts || 1)) * 100).toFixed(0)}% del total facturado
                    </p>
                  </div>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {formatAmount(item.amount, item.amount_eur, hideValues, currency)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Top Fiscal Filter Bar: Years & Quarters (1T, 2T, 3T, 4T, Anual) */}
      <div className="bg-white dark:bg-slate-800 p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-slate-700 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Header & Year Selector */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 flex items-center justify-center flex-shrink-0">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-tight">
                Fiscalidad & IRPF
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Cálculo de rendimientos por ejercicio fiscal y trimestres
              </p>
            </div>

            {/* Custom Extensible Year Dropdown Popover */}
            <div className="relative ml-0 sm:ml-2">
              <button
                type="button"
                onClick={() => setIsYearDropdownOpen(prev => !prev)}
                className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 shadow-sm transition-all"
              >
                <span className="text-purple-600 dark:text-purple-400 font-extrabold">Año:</span>
                <span>{fiscalYear}</span>
                <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isYearDropdownOpen ? 'rotate-180 text-purple-600' : ''}`} />
              </button>

              {isYearDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setIsYearDropdownOpen(false)}
                  />
                  <div className="absolute left-0 mt-2 w-48 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 p-2 z-40 animate-fade-in space-y-1">
                    <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Ejercicio Fiscal
                    </div>
                    {availableYears.map((y) => {
                      const isSelected = fiscalYear === y;
                      return (
                        <button
                          key={y}
                          type="button"
                          onClick={() => {
                            setFiscalYear(y);
                            setIsYearDropdownOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all text-left ${
                            isSelected
                              ? 'bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 font-black'
                              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/60'
                          }`}
                        >
                          <span>Ejercicio {y}</span>
                          {isSelected && <Check className="w-4 h-4 text-purple-600 dark:text-purple-400 stroke-[2.5]" />}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Custom Extensible Quarter Dropdown Popover */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsQuarterDropdownOpen(prev => !prev)}
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 shadow-sm transition-all"
            >
              <span className="text-purple-600 dark:text-purple-400 font-extrabold">Periodo:</span>
              <span>
                {fiscalQuarter === 'all'
                  ? 'Año Completo'
                  : fiscalQuarter === 'q1'
                  ? '1T (Ene-Mar)'
                  : fiscalQuarter === 'q2'
                  ? '2T (Abr-Jun)'
                  : fiscalQuarter === 'q3'
                  ? '3T (Jul-Sep)'
                  : '4T (Oct-Dic)'}
              </span>
              <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isQuarterDropdownOpen ? 'rotate-180 text-purple-600' : ''}`} />
            </button>

            {isQuarterDropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setIsQuarterDropdownOpen(false)}
                />
                <div className="absolute right-0 sm:left-0 mt-2 w-64 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 p-2 z-40 animate-fade-in space-y-1">
                  <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Trimestre / Periodo
                  </div>
                  {[
                    { id: 'all', label: 'Año Completo', sublabel: '1 Ene - 31 Dic' },
                    { id: 'q1', label: '1T · Primer Trimestre', sublabel: '1 Ene - 31 Mar' },
                    { id: 'q2', label: '2T · Segundo Trimestre', sublabel: '1 Abr - 30 Jun' },
                    { id: 'q3', label: '3T · Tercer Trimestre', sublabel: '1 Jul - 30 Sep' },
                    { id: 'q4', label: '4T · Cuarto Trimestre', sublabel: '1 Oct - 31 Dic' },
                  ].map((q) => {
                    const isSelected = fiscalQuarter === q.id;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => {
                          setFiscalQuarter(q.id);
                          setIsQuarterDropdownOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all text-left ${
                          isSelected
                            ? 'bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 font-black'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/60'
                        }`}
                      >
                        <div>
                          <p>{q.label}</p>
                          <p className="text-[10px] text-slate-400 font-normal">{q.sublabel}</p>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-purple-600 dark:text-purple-400 stroke-[2.5]" />}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* Action Buttons: Modelo 130 & Informe Fiscal */}
          <div className="flex items-center gap-2 flex-wrap self-start md:self-auto">
            <button
              type="button"
              onClick={() => setIsModelo130Open(true)}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm shadow-blue-500/25 transition-all"
              title="Borrador oficial del Modelo 130 de Hacienda (Casillas 01, 02, 03, 04)"
            >
              <Building2 className="w-4 h-4" />
              <span>Borrador Modelo 130</span>
            </button>

            <button
              type="button"
              onClick={() => setIsReportModalOpen(true)}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-sm shadow-purple-500/25 transition-all"
              title="Generar informe para gestor o imprimir en PDF"
            >
              <Printer className="w-4 h-4" />
              <span>Informe Fiscal (PDF)</span>
            </button>
          </div>
        </div>

        {/* Fiscal Range Sub-bar */}
        <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100 dark:border-slate-700/60 flex-wrap gap-2">
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 font-medium">
            <Calendar className="w-3.5 h-3.5 text-purple-600" />
            <span>Periodo fiscal activo: <strong>{fiscalRange.label}</strong></span>
          </div>
          <div className="text-[11px] text-slate-400">
            {filteredTransactions.length} transacciones · {payouts.length} retiros · {fundingPurchases.length} gastos en cuentas (evaluaciones, resets y activaciones)
          </div>
        </div>
      </div>

      {/* Dynamic widgets in user-configured order */}
      {activeWidgets.map((wId) => {
        if (wId === 'fiscal_summary') return renderFiscalSummary();
        if (wId === 'fiscal_trimesters') return renderFiscalTrimesters();
        if (wId === 'fiscal_brackets') return renderFiscalBrackets();
        if (wId === 'fiscal_gateways') return renderGatewayFees();
        if (wId === 'fiscal_deductibles') return renderFiscalDeductibles();
        return null;
      })}

      {/* Modelo 130 Official Draft Modal */}
      <Modelo130Modal
        isOpen={isModelo130Open}
        onClose={() => setIsModelo130Open(false)}
        initialYear={fiscalYear}
        initialQuarter={fiscalQuarter}
        transactions={transactions}
        deductibleExpenses={deductibleExpenses}
        accountMap={accountMap}
        accountObjectMap={accountObjectMap}
        hideValues={hideValues}
        eurusdRate={eurusdRate}
      />

      {/* Fiscal Report Modal (Printable PDF) */}
      <FiscalReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        fiscalRange={fiscalRange}
        fiscalYear={fiscalYear}
        fiscalQuarter={fiscalQuarter}
        fiscalData={fiscalData}
        accountMap={accountMap}
        accountObjectMap={accountObjectMap}
        currency={currency}
        hideValues={hideValues}
        eurusdRate={eurusdRate}
      />
    </div>
  );
}
