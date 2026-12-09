import React from 'react';
import { Link } from 'react-router-dom';
import { LayoutDashboard, WalletCards, Compass } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-[75vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full text-center space-y-6 bg-white dark:bg-slate-800/90 p-8 sm:p-10 rounded-2xl border border-slate-200 dark:border-slate-700/80 animate-fade-in">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 flex items-center justify-center">
          <Compass className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-[-0.02em]">
            Sección no disponible
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
            La sección que buscas no está disponible en este momento. Puedes volver al panel principal o revisar tus cuentas.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-1">
          <Link
            to="/dashboard"
            className="flex-1 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Ir al panel principal</span>
          </Link>

          <Link
            to="/dashboard/accounts"
            className="flex-1 px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-700/80 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <WalletCards className="w-4 h-4" />
            <span>Ver cuentas</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
