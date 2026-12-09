import React, { useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Printer,
  Landmark,
  ShieldCheck,
  BookOpen,
  ShoppingBag,
  CreditCard
} from 'lucide-react';
import { formatCurrency, formatDate, formatAmount, getTransactionEurAmount, getDeductibleEurAmount } from '../utils/formatters';

export default function FiscalReportModal({
  isOpen,
  onClose,
  fiscalRange,
  fiscalYear,
  fiscalQuarter,
  fiscalData = {},
  accountMap,
  accountObjectMap = null,
  currency,
  hideValues,
  eurusdRate = 1.1583
}) {
  const printAreaRef = useRef(null);

  if (!isOpen) return null;

  const effectiveAccountLookup = accountObjectMap || accountMap;

  const {
    totalGrossIncome = 0,
    totalGrossIncome_eur = 0,
    totalPayouts = 0,
    totalPayouts_eur = 0,
    totalFundingPurchases = 0,
    totalFundingPurchases_eur = 0,
    totalActivationFees = 0,
    totalActivationFees_eur = 0,
    totalManualExpenses = 0,
    totalManualExpenses_eur = 0,
    totalDeductibles = 0,
    totalDeductibles_eur = 0,
    taxableBase = 0,
    taxableBase_eur = 0,
    totalTax = 0,
    totalTax_eur = 0,
    effectiveTaxRate = 0,
    stateTaxResult = { tax: 0, details: [] },
    stateTaxResult_eur = { tax: 0, details: [] },
    autonomicTaxResult = { tax: 0, details: [] },
    autonomicTaxResult_eur = { tax: 0, details: [] },
    netIncome = 0,
    netIncome_eur = 0,
    payouts = [],
    fundingPurchases = [],
    filteredManualExpenses = []
  } = fiscalData;

  const handlePrint = () => {
    window.print();
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 overflow-y-auto print:p-0 print:bg-white print:static animate-fade-in">
      <div className="fixed inset-0 print:hidden" onClick={onClose} />

      <div className="relative bg-white dark:bg-slate-900 rounded-3xl shadow-xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden z-10 print:max-w-none print:max-h-none print:border-none print:shadow-none print:rounded-none">
        {/* Modal Header (Hidden on Print) */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 print:hidden bg-slate-50 dark:bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                Informe Fiscal & Certificado de Rendimientos
              </h3>
              <p className="text-xs text-slate-400">
                Periodo: <strong>{fiscalRange.label}</strong> (Listo para gestor / Modelo IRPF)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-sm shadow-purple-500/25 transition-all"
              title="Imprimir o Guardar como PDF"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir / Guardar PDF</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Report Document Body */}
        <div ref={printAreaRef} id="printable-fiscal-report" className="p-6 sm:p-10 overflow-y-auto space-y-8 text-slate-800 dark:text-slate-200 print:text-black print:p-8 print:overflow-visible">
          {/* Document Header Banner */}
          <div className="border-b-2 border-slate-900 dark:border-slate-700 pb-6 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="text-xl font-black tracking-tight text-slate-900 dark:text-white print:text-black">
                  FUNDTRACER
                </span>
                <span className="px-2 py-0.5 rounded-md bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-bold text-[10px] uppercase tracking-wider print:border print:border-slate-400">
                  Informe Oficial
                </span>
              </div>
              <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white print:text-black mt-2">
                ESTADO DE RENDIMIENTOS Y GASTOS DEDUCIBLES
              </h1>
              <p className="text-xs text-slate-500 print:text-slate-600 mt-0.5">
                Actividad Económica: Trading con Cuentas de Fondeo (Prop Firms)
              </p>
            </div>

            <div className="text-left sm:text-right space-y-1 text-xs">
              <p className="font-bold text-slate-900 dark:text-white print:text-black">
                Periodo Fiscal: <span className="text-purple-600 dark:text-purple-400 print:text-black">{fiscalRange.label}</span>
              </p>
              <p className="text-slate-500 print:text-slate-600 text-[11px]">
                Fecha de Emisión: {new Date().toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' })}
              </p>
              <p className="text-slate-400 print:text-slate-500 text-[10px]">
                Moneda Visualizada: {currency === 'EUR' ? 'Euros EUR (€)' : 'Dólares USD ($)'}
              </p>
            </div>
          </div>

          {/* Section 1: Resumen Ejecutivo / Base Imponible */}
          <div className="space-y-3">
            <h2 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white print:text-black flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-1.5">
              <ShieldCheck className="w-4 h-4 text-purple-600 print:text-black" />
              1. Resumen de Rendimiento y Base Imponible Neta
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              {/* Conceptos */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-2.5 print:bg-slate-50 print:border-slate-300">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-400 print:text-slate-700">
                    (+) Ingresos Brutos (Payouts Cobrados)
                  </span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 print:text-black">
                    +{formatAmount(totalPayouts, totalPayouts_eur, hideValues, currency)}
                  </span>
                </div>

                <div className="flex justify-between items-center text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-400 print:text-slate-700">
                    (-) Fees de Activación (Pase a Live / PA)
                  </span>
                  <span className="font-bold text-rose-600 dark:text-rose-400 print:text-black">
                    -{formatAmount(totalActivationFees, totalActivationFees_eur, hideValues, currency)}
                  </span>
                </div>

                <div className="flex justify-between items-center text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-400 print:text-slate-700">
                    (-) Evaluaciones y Resets de Cuentas
                  </span>
                  <span className="font-bold text-rose-600 dark:text-rose-400 print:text-black">
                    -{formatAmount(totalFundingPurchases - totalActivationFees, totalFundingPurchases_eur - totalActivationFees_eur, hideValues, currency)}
                  </span>
                </div>

                <div className="flex justify-between items-center text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-400 print:text-slate-700">
                    (-) Formación, Cursos y Libros Deducibles
                  </span>
                  <span className="font-bold text-rose-600 dark:text-rose-400 print:text-black">
                    -{formatAmount(totalManualExpenses, totalManualExpenses_eur, hideValues, currency)}
                  </span>
                </div>

                <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-between items-center text-xs font-bold">
                  <span className="text-slate-800 dark:text-slate-200 print:text-black">
                    (=) Total Gastos Deducibles
                  </span>
                  <span className="text-rose-600 dark:text-rose-400 print:text-black">
                    -{formatAmount(totalDeductibles, totalDeductibles_eur, hideValues, currency)}
                  </span>
                </div>
              </div>

              {/* Totales & IRPF */}
              <div className="p-4 rounded-2xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200/80 dark:border-purple-900/60 space-y-2.5 print:bg-slate-100 print:border-slate-300 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300 print:text-black block">
                    Base Imponible Neta Computable
                  </span>
                  <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white print:text-black mt-1">
                    {formatAmount(taxableBase, taxableBase_eur, hideValues, currency)}
                  </p>
                  <p className="text-[11px] text-slate-500 print:text-slate-600 mt-0.5">
                    Rendimiento neto a consignar en tu declaración de IRPF / Modelo 130.
                  </p>
                </div>

                <div className="pt-2 border-t border-purple-200/60 dark:border-purple-900/60 space-y-1 text-xs">
                  <div className="flex justify-between items-center text-slate-600 dark:text-slate-400 print:text-slate-700">
                    <span>Estimación IRPF (Estatal + C. Valenciana):</span>
                    <span className="font-bold text-slate-900 dark:text-white print:text-black">
                      {formatAmount(totalTax, totalTax_eur, hideValues, currency)} ({effectiveTaxRate.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-purple-700 dark:text-purple-300 print:text-black font-bold">
                    <span>Beneficio Neto Real (Base Imponible − IRPF):</span>
                    <span>{formatAmount(netIncome, netIncome_eur, hideValues, currency)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Payouts Breakdown Table */}
          <div className="space-y-3">
            <h2 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white print:text-black flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-1.5">
              <span className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-emerald-600 print:text-black" />
                2. Detalle de Payouts y Retiros Cobrados ({payouts.length})
              </span>
              <span className="text-emerald-600 dark:text-emerald-400 font-bold print:text-black">
                Total: +{formatAmount(totalPayouts, totalPayouts_eur, hideValues, currency)}
              </span>
            </h2>

            {payouts.length === 0 ? (
              <p className="text-xs text-slate-400 py-3 italic">No constan cobros registrados en este periodo fiscal.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border border-slate-200 dark:border-slate-800 print:border-slate-300">
                  <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 print:bg-slate-200 print:text-black font-bold uppercase text-[10px]">
                    <tr>
                      <th className="py-2 px-3">Fecha</th>
                      <th className="py-2 px-3">Cuenta</th>
                      <th className="py-2 px-3">Plataforma / Cobro</th>
                      <th className="py-2 px-3 text-right">Importe</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 print:divide-slate-300">
                    {payouts.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/50">
                        <td className="py-2 px-3 font-medium">{formatDate(p.date || p.created_at)}</td>
                        <td className="py-2 px-3 font-semibold">{accountMap.get(p.account_id) || 'Cuenta'}</td>
                        <td className="py-2 px-3">{p.payout_platform || 'Rise / Deel / Transferencia'}</td>
                        <td className="py-2 px-3 text-right font-bold text-emerald-600 dark:text-emerald-400 print:text-black">
                          +{formatAmount(p.amount, getTransactionEurAmount(p, effectiveAccountLookup, eurusdRate), hideValues, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Section 3: Funding Purchases, Fees & Resets Breakdown Table */}
          <div className="space-y-3">
            <h2 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white print:text-black flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-1.5">
              <span className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-purple-600 print:text-black" />
                3. Detalle de Gastos en Cuentas, Fees de Activación y Resets ({fundingPurchases.length})
              </span>
              <span className="text-rose-600 dark:text-rose-400 font-bold print:text-black">
                Total: -{formatAmount(totalFundingPurchases, totalFundingPurchases_eur, hideValues, currency)}
              </span>
            </h2>

            {fundingPurchases.length === 0 ? (
              <p className="text-xs text-slate-400 py-3 italic">No constan gastos de cuentas en este periodo fiscal.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border border-slate-200 dark:border-slate-800 print:border-slate-300">
                  <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 print:bg-slate-200 print:text-black font-bold uppercase text-[10px]">
                    <tr>
                      <th className="py-2 px-3">Fecha</th>
                      <th className="py-2 px-3">Cuenta</th>
                      <th className="py-2 px-3">Concepto / Tipo</th>
                      <th className="py-2 px-3 text-right">Importe</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 print:divide-slate-300">
                    {fundingPurchases.map((t) => {
                      const isReset = t.type === 'reset';
                      const isActivation = t.type === 'activation';
                      return (
                        <tr key={t.id} className="hover:bg-slate-50/50">
                          <td className="py-2 px-3 font-medium">{formatDate(t.date || t.created_at)}</td>
                          <td className="py-2 px-3 font-semibold">{accountMap.get(t.account_id) || 'Cuenta'}</td>
                          <td className="py-2 px-3">
                            <span className="font-semibold">
                              {isReset ? 'Reset de Cuenta' : isActivation ? 'Fee de Activación (Pase a Live)' : 'Compra / Evaluación'}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-right font-bold text-rose-600 dark:text-rose-400 print:text-black">
                            -{formatAmount(t.amount, getTransactionEurAmount(t, effectiveAccountLookup, eurusdRate), hideValues, currency)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Section 4: Manual Expenses (Courses, books) */}
          <div className="space-y-3">
            <h2 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white print:text-black flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-1.5">
              <span className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-purple-600 print:text-black" />
                4. Detalle de Gastos en Formación, Libros y Herramientas ({filteredManualExpenses.length})
              </span>
              <span className="text-rose-600 dark:text-rose-400 font-bold print:text-black">
                Total: -{formatAmount(totalManualExpenses, totalManualExpenses_eur, hideValues, currency)}
              </span>
            </h2>

            {filteredManualExpenses.length === 0 ? (
              <p className="text-xs text-slate-400 py-3 italic">No constan gastos de formación en este periodo fiscal.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border border-slate-200 dark:border-slate-800 print:border-slate-300">
                  <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 print:bg-slate-200 print:text-black font-bold uppercase text-[10px]">
                    <tr>
                      <th className="py-2 px-3">Fecha</th>
                      <th className="py-2 px-3">Concepto / Compra</th>
                      <th className="py-2 px-3">Categoría</th>
                      <th className="py-2 px-3 text-right">Importe</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 print:divide-slate-300">
                    {filteredManualExpenses.map((exp) => (
                      <tr key={exp.id} className="hover:bg-slate-50/50">
                        <td className="py-2 px-3 font-medium">{formatDate(exp.date)}</td>
                        <td className="py-2 px-3 font-semibold">{exp.concept}</td>
                        <td className="py-2 px-3">Material Formativo / Herramientas</td>
                        <td className="py-2 px-3 text-right font-bold text-rose-600 dark:text-rose-400 print:text-black">
                          -{formatAmount(exp.amount, getDeductibleEurAmount(exp, eurusdRate), hideValues, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Footer / Notes */}
          <div className="pt-6 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-400 print:text-slate-600 space-y-1">
            <p className="font-semibold text-slate-600 dark:text-slate-300 print:text-black">
              Notas y Certificación de los Datos:
            </p>
            <p>
              Este informe desglosa de manera fidedigna los cobros de retiros efectivos procedentes de empresas prop firms y los gastos directamente afectos a la actividad económica deducibles para el cálculo del IRPF.
            </p>
          </div>
        </div>

        {/* Modal Footer (Hidden on Print) */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center print:hidden">
          <span className="text-xs text-slate-400 font-medium">
            Generado por <strong>FundTracer</strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors"
            >
              Cerrar
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-sm shadow-purple-500/25 flex items-center gap-1.5 transition-all"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir / PDF</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
