import React, { useState } from 'react';
import {
  ShieldCheck,
  Download,
  Upload,
  CheckCircle2,
  AlertTriangle,
  WalletCards,
  History,
  Receipt
} from 'lucide-react';
import { useData } from '../context/DataContext';

export default function ExportPage() {
  const { accounts, transactions, deductibleExpenses, exportData, importData } = useData();
  const [feedback, setFeedback] = useState(null);
  const [isWorking, setIsWorking] = useState(false);

  const showFeedback = (type, message) => {
    setFeedback({ type, message });
  };

  const handleSaveBackup = async () => {
    setIsWorking(true);
    try {
      const res = await exportData();
      if (res?.saved !== false) {
        showFeedback('success', 'Copia de seguridad guardada correctamente.');
      }
    } catch {
      showFeedback('error', 'No se pudo guardar la copia de seguridad. Inténtalo de nuevo.');
    } finally {
      setIsWorking(false);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsWorking(true);
      const reader = new FileReader();
      reader.onload = async (ev) => {
        try {
          const parsed = JSON.parse(ev.target.result);
          const res = await importData(parsed);
          if (res.success) {
            showFeedback('success', 'Tus datos se han restaurado correctamente.');
          } else {
            showFeedback('error', res.error || 'El archivo seleccionado no es una copia de seguridad válida.');
          }
        } catch {
          showFeedback('error', 'No se pudo leer el archivo seleccionado. Verifica que sea una copia de seguridad de FundTracer.');
        } finally {
          setIsWorking(false);
        }
      };
      reader.onerror = () => {
        setIsWorking(false);
        showFeedback('error', 'No se pudo leer el archivo seleccionado.');
      };
      reader.readAsText(file);
    }
    e.target.value = '';
  };

  const summaryItems = [
    { label: 'Cuentas registradas', value: accounts.length, icon: WalletCards },
    { label: 'Movimientos guardados', value: transactions.length, icon: History },
    { label: 'Gastos deducibles', value: deductibleExpenses.length, icon: Receipt }
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      {feedback && (
        <div
          role="status"
          className={`p-4 rounded-2xl border flex items-center gap-3 text-sm font-medium animate-fade-in ${
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 flex-shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Main backup panel */}
      <section className="bg-white dark:bg-slate-800/90 rounded-2xl border border-slate-200 dark:border-slate-700/80 overflow-hidden">
        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 flex items-center justify-center flex-shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-[-0.02em]">
                Respaldo de tu portafolio
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed">
                Tu información se guarda automáticamente en este equipo. Crea una copia de seguridad cuando quieras conservar un respaldo adicional o trasladar tus datos a otro ordenador.
              </p>
            </div>
          </div>

          {/* Protected counts strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-700/80 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900/40">
            {summaryItems.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="px-4 py-3.5 flex items-center justify-between sm:justify-start gap-3">
                  <Icon className="w-4 h-4 text-purple-600 dark:text-purple-400 flex-shrink-0" />
                  <div className="flex sm:flex-col items-baseline sm:items-start justify-between flex-1 gap-2 sm:gap-0">
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                      {item.label}
                    </span>
                    <span className="text-lg font-extrabold text-slate-900 dark:text-white tabular-nums">
                      {item.value}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
            <button
              type="button"
              disabled={isWorking}
              onClick={handleSaveBackup}
              className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold transition-colors disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>Guardar copia de seguridad</span>
            </button>

            <label
              className={`flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-slate-100 dark:bg-slate-700/80 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-semibold cursor-pointer transition-colors ${
                isWorking ? 'opacity-50 pointer-events-none' : ''
              }`}
            >
              <Upload className="w-4 h-4" />
              <span>Restaurar copia de seguridad</span>
              <input type="file" accept=".json" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>
        </div>

        <div className="px-6 sm:px-8 py-4 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-200/80 dark:border-slate-700/80 text-xs text-slate-500 dark:text-slate-400">
          Al restaurar una copia de seguridad, tus cuentas, movimientos, gastos deducibles y preferencias visuales se actualizarán automáticamente.
        </div>
      </section>
    </div>
  );
}
