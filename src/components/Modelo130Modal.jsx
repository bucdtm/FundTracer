import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Printer, FileText, CheckCircle2, AlertCircle, Building2, HelpCircle } from 'lucide-react';
import { getTransactionEurAmount, getDeductibleEurAmount } from '../utils/formatters';

export default function Modelo130Modal({
  isOpen,
  onClose,
  initialYear = new Date().getFullYear(),
  initialQuarter = 'q1',
  transactions = [],
  deductibleExpenses = [],
  accountMap = new Map(),
  accountObjectMap = null,
  hideValues = false,
  eurusdRate = 1.1583
}) {
  const [selectedYear, setSelectedYear] = useState(initialYear);
  const [selectedQuarter, setSelectedQuarter] = useState(initialQuarter === 'all' ? 'q1' : initialQuarter);

  // Keep modal period synced with TaxationPage selection whenever modal opens or props change
  useEffect(() => {
    if (isOpen) {
      setSelectedYear(initialYear);
      setSelectedQuarter(initialQuarter === 'all' ? 'q1' : initialQuarter);
    }
  }, [isOpen, initialYear, initialQuarter]);

  const effectiveAccountLookup = accountObjectMap || accountMap;

  // Available fiscal years (timezone-safe string parsing)
  const availableYears = useMemo(() => {
    const years = new Set();
    years.add(new Date().getFullYear());
    const addYearFromRaw = (rawDate) => {
      if (!rawDate) return;
      const yearPart = parseInt(String(rawDate).split('T')[0].split('-')[0], 10);
      if (!isNaN(yearPart) && yearPart >= 1900 && yearPart <= 2999) {
        years.add(yearPart);
      }
    };
    transactions.forEach(t => addYearFromRaw(t.date || t.created_at));
    deductibleExpenses.forEach(e => addYearFromRaw(e.date));
    return Array.from(years).sort((a, b) => b - a);
  }, [transactions, deductibleExpenses]);

  // Helper to compute cumulative figures from Jan 1 of selectedYear to end of quarter
  const computeQuarterData = (quarterKey) => {
    const endDates = {
      q1: `${selectedYear}-03-31`,
      q2: `${selectedYear}-06-30`,
      q3: `${selectedYear}-09-30`,
      q4: `${selectedYear}-12-31`
    };
    const startDate = `${selectedYear}-01-01`;
    const endDate = endDates[quarterKey];

    // Cumulative transactions from Jan 1 to endDate
    const cumTxs = transactions.filter(t => {
      const d = (t.date || t.created_at || '').split('T')[0];
      return d >= startDate && d <= endDate;
    });

    const ingresosEur = cumTxs
      .filter(t => t.type === 'withdrawal')
      .reduce((sum, t) => sum + getTransactionEurAmount(t, effectiveAccountLookup, eurusdRate), 0);

    const gastosTxsEur = cumTxs
      .filter(t => t.type !== 'withdrawal')
      .reduce((sum, t) => sum + getTransactionEurAmount(t, effectiveAccountLookup, eurusdRate), 0);

    // Cumulative manual deductibles from Jan 1 to endDate
    const cumDeds = deductibleExpenses.filter(e => {
      const d = (e.date || '').split('T')[0];
      return d >= startDate && d <= endDate;
    });

    const gastosDedsEur = cumDeds.reduce((sum, e) => sum + getDeductibleEurAmount(e, eurusdRate), 0);

    const totalGastosEur = gastosTxsEur + gastosDedsEur;
    const rendimientoNetoEur = ingresosEur - totalGastosEur;
    const pagoFraccionadoEur = rendimientoNetoEur > 0 ? Number((rendimientoNetoEur * 0.20).toFixed(2)) : 0;

    return {
      ingresosEur,
      totalGastosEur,
      rendimientoNetoEur,
      pagoFraccionadoEur
    };
  };

  // Compute for all quarters in order to compute Casilla 05
  const q1Data = useMemo(() => computeQuarterData('q1'), [transactions, deductibleExpenses, selectedYear, eurusdRate, effectiveAccountLookup]);
  const q2Data = useMemo(() => computeQuarterData('q2'), [transactions, deductibleExpenses, selectedYear, eurusdRate, effectiveAccountLookup]);
  const q3Data = useMemo(() => computeQuarterData('q3'), [transactions, deductibleExpenses, selectedYear, eurusdRate, effectiveAccountLookup]);
  const q4Data = useMemo(() => computeQuarterData('q4'), [transactions, deductibleExpenses, selectedYear, eurusdRate, effectiveAccountLookup]);

  const currentData = useMemo(() => {
    if (selectedQuarter === 'q1') return q1Data;
    if (selectedQuarter === 'q2') return q2Data;
    if (selectedQuarter === 'q3') return q3Data;
    return q4Data;
  }, [selectedQuarter, q1Data, q2Data, q3Data, q4Data]);

  // Casilla 05: Payments made in previous quarters of the SAME year
  const casilla05 = useMemo(() => {
    if (selectedQuarter === 'q1') return 0;
    if (selectedQuarter === 'q2') return q1Data.pagoFraccionadoEur;
    if (selectedQuarter === 'q3') return Math.max(q1Data.pagoFraccionadoEur, q2Data.pagoFraccionadoEur);
    return Math.max(q1Data.pagoFraccionadoEur, q2Data.pagoFraccionadoEur, q3Data.pagoFraccionadoEur);
  }, [selectedQuarter, q1Data, q2Data, q3Data]);

  // Official Casillas
  const casilla01 = Number(currentData.ingresosEur.toFixed(2));
  const casilla02 = Number(currentData.totalGastosEur.toFixed(2));
  const casilla03 = Number(currentData.rendimientoNetoEur.toFixed(2));
  const casilla04 = currentData.pagoFraccionadoEur;
  const casilla07 = Number(Math.max(0, casilla04 - casilla05).toFixed(2));

  const quarterNames = {
    q1: '1T · Primer Trimestre (1 Ene - 31 Mar)',
    q2: '2T · Segundo Trimestre (1 Ene - 30 Jun)',
    q3: '3T · Tercer Trimestre (1 Ene - 30 Sep)',
    q4: '4T · Cuarto Trimestre (1 Ene - 31 Dic)'
  };

  const handlePrint = () => {
    window.print();
  };

  const formatEurValue = (val) => {
    if (hideValues) return '•••••';
    return `${val.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
  };

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/80 animate-fade-in overflow-y-auto print:p-0 print:bg-white print:static">
      <div className="fixed inset-0 print:hidden" onClick={onClose} />

      <div id="printable-modelo-130" className="relative z-10 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-3xl overflow-hidden my-6 flex flex-col max-h-[90vh] print:my-0 print:max-w-none print:max-h-none print:overflow-visible print:shadow-none print:border-none print:rounded-none">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white flex-shrink-0 print:bg-white print:text-black print:border-b-2 print:border-slate-900">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-sm shadow print:border print:border-slate-900 print:text-black print:bg-white">
              130
            </div>
            <div>
              <h2 className="font-bold text-base text-white flex items-center gap-2 print:text-black">
                Borrador Modelo 130 · IRPF Trimestral
              </h2>
              <p className="text-xs text-slate-300 print:text-slate-600">
                Agencia Estatal de Administración Tributaria (AEAT) · Estimación Directa
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 print:hidden">
            <button
              onClick={handlePrint}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              title="Imprimir borrador oficial"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">Imprimir</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Period Selector Bar */}
        <div className="bg-slate-100 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 px-6 py-3 flex flex-wrap items-center justify-between gap-3 text-xs flex-shrink-0 print:hidden">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-600 dark:text-slate-300">Ejercicio Fiscal:</span>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="px-3 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold text-slate-900 dark:text-white"
            >
              {availableYears.map(y => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1">
            {['q1', 'q2', 'q3', 'q4'].map(qKey => (
              <button
                key={qKey}
                onClick={() => setSelectedQuarter(qKey)}
                className={`px-3 py-1 rounded-lg font-bold transition-all ${
                  selectedQuarter === qKey
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                }`}
              >
                {qKey.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Official Form Content */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1 text-slate-900 dark:text-slate-100 print:overflow-visible print:text-black">
          {/* Information Callout */}
          <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-800/50 text-xs text-blue-900 dark:text-blue-300 flex items-start gap-3">
            <HelpCircle className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Periodo seleccionado: {quarterNames[selectedQuarter]} del año {selectedYear}</p>
              <p className="text-blue-700/90 dark:text-blue-300/90 text-[11px] mt-0.5">
                El Modelo 130 se liquida de forma <strong>acumulativa</strong> desde el 1 de enero hasta el último día del trimestre. Las casillas 01 y 02 reflejan todos los ingresos y gastos deducibles registrados en el año natural hasta la fecha.
              </p>
            </div>
          </div>

          {/* Seccion I: Estimación Directa */}
          <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden shadow-sm">
            <div className="bg-slate-800 text-white px-4 py-2.5 text-xs font-bold flex items-center justify-between">
              <span>I. ACTIVIDADES ECONÓMICAS EN ESTIMACIÓN DIRECTA (MODALIDAD NORMAL O SIMPLIFICADA)</span>
              <span className="font-mono text-blue-300">AEAT MOD. 130</span>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-700/80 text-xs">
              {/* Casilla 01 */}
              <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                <div className="flex items-start gap-3">
                  <span className="px-2 py-1 rounded bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-mono font-bold text-xs flex-shrink-0">
                    [01]
                  </span>
                  <div>
                    <p className="font-bold text-slate-800 dark:text-slate-200">
                      Ingresos computables del ejercicio
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Total de retiros / payouts acumulados desde el 1 de enero en euros
                    </p>
                  </div>
                </div>
                <div className="text-right font-mono font-bold text-sm text-emerald-600 dark:text-emerald-400">
                  {formatEurValue(casilla01)}
                </div>
              </div>

              {/* Casilla 02 */}
              <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                <div className="flex items-start gap-3">
                  <span className="px-2 py-1 rounded bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-mono font-bold text-xs flex-shrink-0">
                    [02]
                  </span>
                  <div>
                    <p className="font-bold text-slate-800 dark:text-slate-200">
                      Gastos fiscalmente deducibles del ejercicio
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Evaluaciones, fees de activación, resets y gastos en formación/herramientas
                    </p>
                  </div>
                </div>
                <div className="text-right font-mono font-bold text-sm text-rose-600 dark:text-rose-400">
                  {formatEurValue(casilla02)}
                </div>
              </div>

              {/* Casilla 03 */}
              <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50/50 dark:bg-slate-800/30">
                <div className="flex items-start gap-3">
                  <span className="px-2 py-1 rounded bg-blue-600 text-white font-mono font-bold text-xs flex-shrink-0">
                    [03]
                  </span>
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">
                      Rendimiento neto (Casilla [01] − Casilla [02])
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Beneficio fiscal acumulado antes de pagos fraccionados
                    </p>
                  </div>
                </div>
                <div className={`text-right font-mono font-bold text-base ${
                  casilla03 >= 0 ? 'text-slate-900 dark:text-white' : 'text-rose-600 dark:text-rose-400'
                }`}>
                  {formatEurValue(casilla03)}
                </div>
              </div>

              {/* Casilla 04 */}
              <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-blue-50/40 dark:bg-blue-950/20">
                <div className="flex items-start gap-3">
                  <span className="px-2 py-1 rounded bg-amber-500 text-white font-mono font-bold text-xs flex-shrink-0">
                    [04]
                  </span>
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">
                      Pago fraccionado a cuenta (20% del importe positivo de la Casilla [03])
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Si la casilla [03] es negativa o cero, el resultado es 0,00 €
                    </p>
                  </div>
                </div>
                <div className="text-right font-mono font-black text-base text-amber-600 dark:text-amber-400">
                  {formatEurValue(casilla04)}
                </div>
              </div>

              {/* Casilla 05 */}
              <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                <div className="flex items-start gap-3">
                  <span className="px-2 py-1 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono font-bold text-xs flex-shrink-0">
                    [05]
                  </span>
                  <div>
                    <p className="font-semibold text-slate-700 dark:text-slate-300">
                      A deducir: Pagos fraccionados de trimestres anteriores
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Importe ya ingresado en el modelo 130 de trimestres previos de {selectedYear}
                    </p>
                  </div>
                </div>
                <div className="text-right font-mono font-bold text-sm text-slate-600 dark:text-slate-400">
                  {formatEurValue(casilla05)}
                </div>
              </div>

              {/* Casilla 07: Total a ingresar */}
              <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-blue-900 to-indigo-900 text-white rounded-b-xl print:bg-none print:bg-slate-100 print:text-black">
                <div className="flex items-center gap-3">
                  <span className="px-2.5 py-1.5 rounded-lg bg-white text-blue-900 font-mono font-black text-sm">
                    [07]
                  </span>
                  <div>
                    <p className="font-black text-sm uppercase tracking-wide">
                      Resultado de la autoliquidación a ingresar
                    </p>
                    <p className="text-xs text-blue-200 print:text-slate-600">
                      Casilla [04] − Casilla [05] (Total a pagar a Hacienda en {selectedQuarter.toUpperCase()})
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-xl sm:text-2xl font-black font-mono block text-white print:text-black">
                    {formatEurValue(casilla07)}
                  </span>
                  <span className="text-[11px] text-blue-200 font-medium print:text-slate-600">
                    {casilla07 > 0 ? 'Importe a ingresar' : 'Sin ingreso (cuota cero)'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-700 flex-shrink-0 text-xs print:hidden">
          <span className="text-slate-500 dark:text-slate-400">
            Cálculos generados para fines informativos y de previsión fiscal.
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold hover:opacity-90"
          >
            Cerrar Borrador
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
