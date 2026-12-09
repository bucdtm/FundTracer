import React, { useState, useMemo } from 'react';
import {
  History,
  Search,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  CheckCircle2,
  Trash2,
  Edit3,
  TrendingDown,
  TrendingUp,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { formatDate, formatTimeAgo, formatAmount } from '../utils/formatters';
import DeleteConfirmModal from '../components/DeleteConfirmModal';
import EditTransactionModal from '../components/EditTransactionModal';

export default function ActivityPage() {
  const {
    recentActivity,
    deleteTransaction,
    hideValues,
    currency,
    dateRange,
    pageLayouts,
    pageHidden
  } = useData();

  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'withdrawal' | 'evaluation' | 'activation' | 'reset'
  const [searchTerm, setSearchTerm] = useState('');
  const [deleteTxId, setDeleteTxId] = useState(null);
  const [editingTx, setEditingTx] = useState(null);

  // Pagination state: 20 or 50 items per page
  const [pageSize, setPageSize] = useState(20);
  const [currentPage, setCurrentPage] = useState(1);

  const typeConfig = {
    withdrawal: {
      icon: ArrowUpRight,
      bg: 'bg-emerald-50 dark:bg-emerald-950/50',
      text: 'text-emerald-600 dark:text-emerald-400',
      label: 'Retiro / Payout',
      badge: 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
    },
    evaluation: {
      icon: ArrowDownRight,
      bg: 'bg-blue-50 dark:bg-blue-950/50',
      text: 'text-blue-600 dark:text-blue-400',
      label: 'Evaluación',
      badge: 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400'
    },
    activation: {
      icon: CheckCircle2,
      bg: 'bg-purple-50 dark:bg-purple-950/50',
      text: 'text-purple-600 dark:text-purple-400',
      label: 'Activación Live',
      badge: 'bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-400'
    },
    reset: {
      icon: RefreshCw,
      bg: 'bg-amber-50 dark:bg-amber-950/50',
      text: 'text-amber-600 dark:text-amber-400',
      label: 'Reset',
      badge: 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400'
    }
  };

  const filteredItems = useMemo(() => {
    return recentActivity.filter(item => {
      if (typeFilter !== 'all' && item.activity_type !== typeFilter) return false;
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        const matchAcc = (item.account_name || '').toLowerCase().includes(q);
        const matchComp = (item.company_name || '').toLowerCase().includes(q);
        const matchPlatform = (item.payout_platform || '').toLowerCase().includes(q);
        if (!matchAcc && !matchComp && !matchPlatform) return false;
      }
      return true;
    });
  }, [recentActivity, typeFilter, searchTerm]);

  // Reset page when filter or search changes
  const handleTypeFilterChange = (type) => {
    setTypeFilter(type);
    setCurrentPage(1);
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  const handlePageSizeChange = (newSize) => {
    setPageSize(Number(newSize));
    setCurrentPage(1);
  };

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, filteredItems.length);
  const paginatedItems = filteredItems.slice(startIndex, endIndex);

  // Compute period totals from recentActivity in both USD and individual EUR sums
  const periodProfitsUSD = useMemo(() => {
    return recentActivity
      .filter(item => item.activity_type === 'withdrawal')
      .reduce((sum, item) => sum + (Number(item.activity_amount) || 0), 0);
  }, [recentActivity]);

  const periodProfitsEUR = useMemo(() => {
    return recentActivity
      .filter(item => item.activity_type === 'withdrawal')
      .reduce((sum, item) => sum + (Number(item.amount_eur) || (Number(item.activity_amount) / (Number(item.exchange_rate) || 1.1583))), 0);
  }, [recentActivity]);

  const periodExpensesUSD = useMemo(() => {
    return recentActivity
      .filter(item => item.activity_type !== 'withdrawal')
      .reduce((sum, item) => sum + (Number(item.activity_amount) || 0), 0);
  }, [recentActivity]);

  const periodExpensesEUR = useMemo(() => {
    return recentActivity
      .filter(item => item.activity_type !== 'withdrawal')
      .reduce((sum, item) => sum + (Number(item.amount_eur) || (Number(item.activity_amount) / (Number(item.exchange_rate) || 1.1583))), 0);
  }, [recentActivity]);

  const activeWidgets = (pageLayouts?.activity || ['activity_summary', 'activity_table']).filter(
    (wId) => !(pageHidden?.activity || []).includes(wId)
  );

  const renderActivitySummary = () => (
    <div key="activity_summary" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center gap-3 shadow-sm">
        <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
          <TrendingUp className="w-5 h-5" />
        </div>
        <div>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Total Retirado ({dateRange.label || 'Periodo'})</span>
          <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
            {formatAmount(periodProfitsUSD, periodProfitsEUR, hideValues, currency)}
          </p>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center gap-3 shadow-sm">
        <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center flex-shrink-0">
          <TrendingDown className="w-5 h-5" />
        </div>
        <div>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Total Gastado ({dateRange.label || 'Periodo'})</span>
          <p className="text-lg font-bold text-rose-600 dark:text-rose-400">
            {formatAmount(periodExpensesUSD, periodExpensesEUR, hideValues, currency)}
          </p>
        </div>
      </div>
    </div>
  );

  const renderActivityTable = () => (
    <div key="activity_table" className="space-y-4">
      {/* Filter Bar */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Type pills */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            { id: 'all', label: 'Todas', count: recentActivity.length },
            { id: 'withdrawal', label: 'Retiros', count: recentActivity.filter(i => i.activity_type === 'withdrawal').length },
            { id: 'evaluation', label: 'Evaluaciones', count: recentActivity.filter(i => i.activity_type === 'evaluation').length },
            { id: 'activation', label: 'Activaciones', count: recentActivity.filter(i => i.activity_type === 'activation').length },
            { id: 'reset', label: 'Resets', count: recentActivity.filter(i => i.activity_type === 'reset').length },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => handleTypeFilterChange(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                typeFilter === tab.id
                  ? 'bg-purple-600 text-white shadow-sm shadow-purple-500/20'
                  : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-bold ${
                typeFilter === tab.id
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
              }`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-60">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar en actividad..."
            value={searchTerm}
            onChange={handleSearchChange}
            className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>
      </div>

      {/* Activity List */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700/80 divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
                {filteredItems.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <History className="w-10 h-10 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
            <p className="font-semibold text-slate-600 dark:text-slate-400">
              {typeFilter === 'activation' ? 'No hay cuentas activadas en este periodo' : 'No hay movimientos registrados'}
            </p>
            <p className="text-xs text-slate-400 mt-0.5">
              {typeFilter === 'activation'
                ? 'Las cuentas que pases a Live o que se activen aparecerán aquí'
                : 'Las transacciones aparecerán aquí automáticamente'}
            </p>
          </div>
        ) : (
                    paginatedItems.map((item) => {
            const cfg = typeConfig[item.activity_type] || typeConfig.evaluation;
            const Icon = cfg.icon;
            const isWithdrawal = item.activity_type === 'withdrawal';
            const isActivation = item.activity_type === 'activation';
            const hasFee = Number(item.fee) > 0;
            const isFree = isActivation && Number(item.activity_amount) === 0;

            return (
              <div
                key={item.activity_id}
                className="p-4 sm:px-6 flex items-center justify-between gap-4 hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors group"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${cfg.bg} ${cfg.text}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-900 dark:text-white text-sm sm:text-base truncate">
                        {item.account_name}
                      </span>
                      <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${cfg.badge}`}>
                        {cfg.label}
                      </span>
                      {isActivation && item.account_state && (
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          item.account_state === 'in_progress'
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40'
                            : 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800/40'
                        }`}>
                          {item.account_state === 'in_progress' ? 'Activa / En curso' : 'Suspendida'}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5 flex-wrap">
                      <span className="font-medium text-slate-700 dark:text-slate-300">{item.company_name}</span>
                      {item.payout_platform && (
                        <span className="px-1.5 py-0.5 rounded bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 font-bold text-[10px] uppercase tracking-wider">
                          vía {item.payout_platform}
                        </span>
                      )}
                      {hasFee && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 font-semibold text-[10px]">
                          Comisión: -{formatAmount(
                            Number(item.fee) || 0,
                            Number(((Number(item.fee) || 0) / (Number(item.exchange_rate) || 1.1583)).toFixed(2)),
                            hideValues,
                            currency
                          )}
                        </span>
                      )}
                      {item.exchange_rate && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-mono text-[10px] font-semibold">
                          1€ = {Number(item.exchange_rate).toFixed(4)}$
                        </span>
                      )}
                      <span>•</span>
                      <span>{formatDate(item.activity_date)} ({formatTimeAgo(item.activity_date)})</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 flex-shrink-0">
                  <div className="text-right">
                    {(() => {
                      const itemEur = Number(item.amount_eur) || (Number(item.activity_amount) / (Number(item.exchange_rate) || 1.1583));
                      if (isFree) {
                        return (
                          <span className="text-base sm:text-lg font-bold block text-purple-600 dark:text-purple-400">
                            {formatAmount(0, 0, hideValues, currency)}
                          </span>
                        );
                      }
                      return (
                        <span className={`text-base sm:text-lg font-bold block ${
                          isWithdrawal ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                        }`}>
                          {isWithdrawal ? '+' : '-'}{formatAmount(item.activity_amount, itemEur, hideValues, currency)}
                        </span>
                      );
                    })()}
                    <span className="text-[11px] text-slate-400 font-medium">
                      {isWithdrawal 
                        ? (hasFee
                            ? `Neto: ${formatAmount(
                                Math.max(0, (Number(item.activity_amount) || 0) - (Number(item.fee) || 0)),
                                Math.max(
                                  0,
                                  (Number(item.amount_eur) || ((Number(item.activity_amount) || 0) / (Number(item.exchange_rate) || 1.1583))) -
                                    ((Number(item.fee) || 0) / (Number(item.exchange_rate) || 1.1583))
                                ),
                                hideValues,
                                currency
                              )}`
                            : 'Ingreso Payout')
                        : isActivation
                          ? (isFree ? 'Sin Fee • Activada' : 'Fee Activación')
                          : 'Coste'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => setEditingTx(item)}
                      className="p-2 text-slate-400 hover:text-purple-600 dark:hover:text-purple-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700/60 transition-colors"
                      title="Editar transacción"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    {!item.is_account_activation && (
                      <button
                        onClick={() => setDeleteTxId(item.activity_id)}
                        className="p-2 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700/60 transition-colors"
                        title="Eliminar transacción"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pagination Controls */}
      {filteredItems.length > 0 && (
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700/80 p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span>Mostrar</span>
            <select
              value={pageSize}
              onChange={(e) => handlePageSizeChange(e.target.value)}
              className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value={20}>20 por pág.</option>
              <option value={50}>50 por pág.</option>
            </select>
            <span className="text-slate-400">
              (Mostrando {startIndex + 1}-{endIndex} de {filteredItems.length})
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={safeCurrentPage === 1}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              title="Página anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="px-3 py-1 font-semibold text-slate-800 dark:text-slate-200">
              Página {safeCurrentPage} de {totalPages}
            </span>

            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={safeCurrentPage === totalPages}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              title="Página siguiente"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <History className="w-6 h-6 text-purple-600" />
            Historial de Actividad
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Todas las transacciones, compras, activaciones y retiros registrados
          </p>
        </div>

        {/* Active Period Badge */}
        <div className="self-start sm:self-auto flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 text-xs font-bold border border-purple-200/60 dark:border-purple-800/60 shadow-sm">
            {dateRange.label || 'Todos los periodos'} ({recentActivity.length} movimientos)
          </span>
        </div>
      </div>

      {/* Render widgets dynamically in user-configured order */}
      {activeWidgets.map((wId) => {
        if (wId === 'activity_summary') return renderActivitySummary();
        if (wId === 'activity_table') return renderActivityTable();
        return null;
      })}

      <EditTransactionModal
        isOpen={!!editingTx}
        transaction={editingTx}
        onClose={() => setEditingTx(null)}
      />

      <DeleteConfirmModal
        isOpen={!!deleteTxId}
        title="¿Eliminar transacción?"
        message="Esta transacción se eliminará permanentemente y se actualizarán las estadísticas."
        onConfirm={() => deleteTransaction(deleteTxId)}
        onClose={() => setDeleteTxId(null)}
      />
    </div>
  );
}
