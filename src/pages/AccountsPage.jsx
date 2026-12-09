import React, { useState, useMemo } from 'react';
import {
  WalletCards,
  Search,
  Plus,
  DollarSign,
  RefreshCw,
  CheckCircle2,
  Trash2,
  Building2,
  AlertCircle,
  XCircle,
  Edit3
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { formatCurrency, formatDate, formatAmount, getTransactionEurAmount, getAccountCostEur, getLocalTodayYMD } from '../utils/formatters';
import NewAccountModal from '../components/NewAccountModal';
import NewTransactionModal from '../components/NewTransactionModal';
import ResetAccountModal from '../components/ResetAccountModal';
import ApproveAccountModal from '../components/ApproveAccountModal';
import DeleteConfirmModal from '../components/DeleteConfirmModal';
import EditAccountModal from '../components/EditAccountModal';

export default function AccountsPage() {
  const {
    accounts,
    companies,
    transactions,
    deleteAccount,
    updateAccount,
    hideValues,
    currency,
    eurusdRate,
    dateRange,
    pageLayouts,
    pageHidden
  } = useData();

  // Filters
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'evaluation' | 'live'
  const [statusFilter, setStatusFilter] = useState('in_progress'); // default 'in_progress' | 'all' | 'suspended' | 'passed'
  const [companyFilter, setCompanyFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Modals state
  const [isNewAccountOpen, setIsNewAccountOpen] = useState(false);
  const [isNewTxOpen, setIsNewTxOpen] = useState(false);
  const [selectedTxAccountId, setSelectedTxAccountId] = useState(null);
  const [resetModalAccount, setResetModalAccount] = useState(null);
  const [approveModalAccount, setApproveModalAccount] = useState(null);
  const [deleteModalAccountId, setDeleteModalAccountId] = useState(null);
  const [editModalAccount, setEditModalAccount] = useState(null);

  const companyLookup = useMemo(() => {
    const map = new Map();
    companies.forEach(c => map.set(c.id, c.name));
    return map;
  }, [companies]);


  const accountLookup = useMemo(() => {
    const map = new Map();
    accounts.forEach(a => map.set(a.id, a));
    return map;
  }, [accounts]);

  // Financial stats per account across all transactions using each transaction's locked EUR amount
  const accountStatsMap = useMemo(() => {
    const map = new Map();
    const accountsWithExpenseTxs = new Set();

    transactions.forEach(t => {
      if (!t.account_id) return;

      if (!map.has(t.account_id)) {
        map.set(t.account_id, {
          expenses: 0,
          profits: 0,
          expenses_eur: 0,
          profits_eur: 0,
          withdrawalsCount: 0
        });
      }
      const item = map.get(t.account_id);
      const amt = Number(t.amount) || 0;
      const amtEur = getTransactionEurAmount(t, accountLookup, eurusdRate);
      if (t.type === 'withdrawal') {
        item.profits += amt;
        item.profits_eur += amtEur;
        item.withdrawalsCount++;
      } else {
        item.expenses += amt;
        item.expenses_eur += amtEur;
        if (amt > 0) {
          accountsWithExpenseTxs.add(t.account_id);
        }
      }
    });

    // Complement accounts with cost > 0 that have no explicit expense transactions
    accounts.forEach(acc => {
      const costUSD = Number(acc.cost) || 0;
      if (costUSD > 0 && !accountsWithExpenseTxs.has(acc.id)) {
        if (!map.has(acc.id)) {
          map.set(acc.id, {
            expenses: 0,
            profits: 0,
            expenses_eur: 0,
            profits_eur: 0,
            withdrawalsCount: 0
          });
        }
        const item = map.get(acc.id);
        item.expenses += costUSD;
        item.expenses_eur += getAccountCostEur(acc, eurusdRate);
      }
    });

    return map;
  }, [transactions, accounts, accountLookup, eurusdRate]);

  // Filtered accounts list strictly by account creation date (each account belongs ONLY to its creation month)
  const periodFilteredAccounts = useMemo(() => {
    return accounts.filter(acc => {
      // If no date filter is active, show all accounts
      if (!dateRange.startDate && !dateRange.endDate) return true;

      // Filter strictly by account creation date
      const rawDate = acc.date || acc.created_at;
      if (!rawDate) return true;
      const accDate = rawDate.split('T')[0];
      return (!dateRange.startDate || accDate >= dateRange.startDate) &&
             (!dateRange.endDate || accDate <= dateRange.endDate);
    });
  }, [accounts, dateRange.startDate, dateRange.endDate]);

  // Filtered accounts list with UI filters applied
  const filteredAccounts = useMemo(() => {
    return periodFilteredAccounts.filter(acc => {
      if (activeTab !== 'all' && acc.type !== activeTab) return false;
      if (statusFilter === 'passed') {
        if (acc.state !== 'passed' && !acc.pass_date && acc.type !== 'live') return false;
      } else if (statusFilter !== 'all' && acc.state !== statusFilter) {
        return false;
      }
      if (companyFilter !== 'all' && acc.company_id !== companyFilter) return false;
      if (searchTerm) {
        const compName = companyLookup.get(acc.company_id) || '';
        const matchName = (acc.name || '').toLowerCase().includes(searchTerm.toLowerCase());
        const matchComp = compName.toLowerCase().includes(searchTerm.toLowerCase());
        if (!matchName && !matchComp) return false;
      }
      return true;
    });
  }, [periodFilteredAccounts, activeTab, statusFilter, companyFilter, searchTerm, companyLookup]);

  // Total summary counts based on period
  const totalCount = periodFilteredAccounts.length;
  const evalCount = periodFilteredAccounts.filter(a => a.type === 'evaluation').length;
  const liveCount = periodFilteredAccounts.filter(a => a.type === 'live').length;

  // Total balance sum (both USD and individual-summed EUR using each transaction's locked exchange rate)
  const totalBalanceUSD = useMemo(() => {
    return periodFilteredAccounts.reduce((sum, acc) => {
      const s = accountStatsMap.get(acc.id);
      return sum + (s ? (s.profits - s.expenses) : 0);
    }, 0);
  }, [periodFilteredAccounts, accountStatsMap]);

  const totalBalanceEUR = useMemo(() => {
    return periodFilteredAccounts.reduce((sum, acc) => {
      const s = accountStatsMap.get(acc.id);
      if (!s) return sum;
      return sum + (s.profits_eur - s.expenses_eur);
    }, 0);
  }, [periodFilteredAccounts, accountStatsMap]);

  const currentTotalBalance = currency === 'EUR' ? totalBalanceEUR : totalBalanceUSD;

  const activeWidgets = (pageLayouts?.accounts || ['accounts_stats', 'accounts_table']).filter(
    (wId) => !(pageHidden?.accounts || []).includes(wId)
  );

  const renderAccountsStats = () => (
    <div key="accounts_stats" className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
        <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Total Cuentas</span>
        <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">{totalCount}</p>
      </div>
      <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
        <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Live / Fondeadas</span>
        <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">{liveCount}</p>
      </div>
      <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
        <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Evaluaciones</span>
        <p className="text-xl font-bold text-blue-600 dark:text-blue-400 mt-1">{evalCount}</p>
      </div>
      <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
        <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Balance Neto</span>
        <p className={`text-xl font-bold mt-1 ${currentTotalBalance >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
          {formatAmount(totalBalanceUSD, totalBalanceEUR, hideValues, currency)}
        </p>
      </div>
    </div>
  );

  const renderAccountsTable = () => (
    <div key="accounts_table" className="space-y-4">
      {/* Tabs & Filters */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700/80 p-4 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Tabs: Todas, Evaluaciones, Live */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-900 p-1 rounded-xl text-xs sm:text-sm font-medium self-start">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-3.5 py-1.5 rounded-lg transition-all ${
                activeTab === 'all'
                  ? 'bg-white dark:bg-slate-800 text-purple-600 dark:text-purple-400 font-bold shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Todas ({totalCount})
            </button>
            <button
              onClick={() => setActiveTab('evaluation')}
              className={`px-3.5 py-1.5 rounded-lg transition-all ${
                activeTab === 'evaluation'
                  ? 'bg-white dark:bg-slate-800 text-purple-600 dark:text-purple-400 font-bold shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Evaluaciones ({evalCount})
            </button>
            <button
              onClick={() => setActiveTab('live')}
              className={`px-3.5 py-1.5 rounded-lg transition-all ${
                activeTab === 'live'
                  ? 'bg-white dark:bg-slate-800 text-purple-600 dark:text-purple-400 font-bold shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Live / Fondeadas ({liveCount})
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative w-full md:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por nombre o empresa..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>
        </div>

        {/* Sub-filters */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-700/60">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-500">Estado:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              <option value="all">Todos los estados</option>
              <option value="in_progress">Activa / En Progreso</option>
              <option value="passed">Pasada / Aprobada</option>
              <option value="suspended">Suspendida</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-500">Empresa:</span>
            <select
              value={companyFilter}
              onChange={(e) => setCompanyFilter(e.target.value)}
              className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 max-w-[180px] truncate"
            >
              <option value="all">Todas las empresas</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Accounts List Table */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="bg-slate-50 dark:bg-slate-900/60 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider border-b border-slate-200 dark:border-slate-700/80">
              <tr>
                <th className="py-3.5 px-6 min-w-[220px]">Cuenta</th>
                <th className="py-3.5 px-4 text-center min-w-[90px]">Tipo</th>
                <th className="py-3.5 px-4 text-center min-w-[110px]">Estado</th>
                <th className="py-3.5 px-4 text-right min-w-[100px]">Gastos</th>
                <th className="py-3.5 px-4 text-right min-w-[100px]">Ganancias</th>
                <th className="py-3.5 px-4 text-right min-w-[100px]">Balance</th>
                <th className="py-3.5 px-6 text-center min-w-[180px]">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {filteredAccounts.map((acc) => {
                const compName = companyLookup.get(acc.company_id) || 'Prop Firm';
                const stats = accountStatsMap.get(acc.id) || { expenses: 0, profits: 0, expenses_eur: 0, profits_eur: 0, withdrawalsCount: 0 };
                const isLive = acc.type === 'live';
                const isSuspended = acc.state === 'suspended';
                const isPassed = acc.state === 'passed';

                // Use per-transaction locked EUR totals so AccountsPage matches Dashboard, Activity, Monthly PnL, and Taxation
                const expensesEUR = Number((stats.expenses_eur || 0).toFixed(2));
                const profitsEUR = Number((stats.profits_eur || 0).toFixed(2));
                const accBalanceUSD = stats.profits - stats.expenses;
                const accBalanceEUR = profitsEUR - expensesEUR;
                const currentAccBalance = currency === 'EUR' ? accBalanceEUR : accBalanceUSD;

                return (
                  <tr key={acc.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors group">
                    <td className="py-4 px-6">
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white text-sm sm:text-base truncate max-w-[200px]" title={acc.name}>
                          {acc.name}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-1 truncate">
                          <Building2 className="w-3.5 h-3.5 text-purple-600 flex-shrink-0" />
                          <span className="font-medium text-slate-700 dark:text-slate-300">{compName}</span>
                          {acc.exchange_rate ? (
                            <>
                              <span>•</span>
                              <span className="font-mono text-[10px] text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/60 border border-purple-200/60 dark:border-purple-800/60 px-1.5 py-0.5 rounded font-bold" title="Tipo de cambio EUR/USD guardado para esta cuenta">
                                1€ = {Number(acc.exchange_rate).toFixed(4)}$
                              </span>
                            </>
                          ) : (
                            <>
                              <span>•</span>
                              <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-700/60 px-1 py-0.5 rounded font-semibold">
                                1€ = {Number(eurusdRate || 1.1583).toFixed(4)}$
                              </span>
                            </>
                          )}
                          <span>•</span>
                          <span>{formatDate(acc.date || acc.created_at)}</span>
                          {stats.withdrawalsCount > 0 && (
                            <>
                              <span>•</span>
                              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                {stats.withdrawalsCount} {stats.withdrawalsCount === 1 ? 'retiro' : 'retiros'}
                              </span>
                            </>
                          )}
                        </p>
                      </div>
                    </td>

                    <td className="py-4 px-4 text-center">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                        isLive
                          ? 'bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/60'
                          : 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60'
                      }`}>
                        {isLive ? 'Live / Fondeada' : 'Evaluación'}
                      </span>
                    </td>

                    <td className="py-4 px-4 text-center">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                        isSuspended
                          ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60'
                          : isPassed || isLive
                          ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60'
                          : 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/60'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${
                          isSuspended ? 'bg-rose-500' : (isPassed || isLive) ? 'bg-emerald-500' : 'bg-amber-500'
                        }`} />
                        {isSuspended ? 'Suspendida' : isPassed ? 'Pasada' : isLive ? 'Activa' : 'En Progreso'}
                      </span>
                    </td>

                    <td className="py-4 px-4 text-right font-medium text-rose-600 dark:text-rose-400 whitespace-nowrap">
                      {stats.expenses > 0 || expensesEUR > 0 ? (
                        <>-{formatAmount(stats.expenses, expensesEUR, hideValues, currency)}</>
                      ) : (
                        formatAmount(0, 0, hideValues, currency)
                      )}
                    </td>

                    <td className="py-4 px-4 text-right font-medium text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                      {formatAmount(stats.profits, profitsEUR, hideValues, currency)}
                    </td>

                    <td className={`py-4 px-4 text-right font-bold whitespace-nowrap ${
                      currentAccBalance >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                    }`}>
                      {formatAmount(accBalanceUSD, accBalanceEUR, hideValues, currency)}
                    </td>

                    <td className="py-4 px-6 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        {!isSuspended && (
                          <button
                            onClick={() => {
                              setSelectedTxAccountId(acc.id);
                              setIsNewTxOpen(true);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-700/80 hover:bg-purple-50 dark:hover:bg-purple-950/40 text-slate-700 dark:text-slate-300 hover:text-purple-600 dark:hover:text-purple-400 text-xs font-semibold transition-colors"
                            title="Añadir Transacción"
                          >
                            <DollarSign className="w-3.5 h-3.5" />
                            <span>Transacción</span>
                          </button>
                        )}

                        {!isLive && (
                          <button
                            onClick={() => setResetModalAccount(acc)}
                            className="p-2 rounded-lg bg-slate-100 dark:bg-slate-700/80 hover:bg-amber-50 dark:hover:bg-amber-950/40 text-slate-700 dark:text-slate-300 hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
                            title="Resetear Cuenta"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {!isLive && !isSuspended && (
                          <button
                            onClick={() => setApproveModalAccount(acc)}
                            className="p-2 rounded-lg bg-slate-100 dark:bg-slate-700/80 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                            title="Aprobar y Pasar a Live"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {/* Perder cuenta / Reactivar cuenta */}
                        {isSuspended ? (
                          <button
                            onClick={() => updateAccount(acc.id, { state: 'in_progress', breach_date: null })}
                            className="p-2 rounded-lg bg-slate-100 dark:bg-slate-700/80 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                            title={isLive ? "Activar / Restaurar Cuenta Live" : "Reactivar Cuenta de Evaluación"}
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <button
                            onClick={() => updateAccount(acc.id, { state: 'suspended', breach_date: getLocalTodayYMD() })}
                            className="p-2 rounded-lg bg-slate-100 dark:bg-slate-700/80 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-700 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                            title={isLive ? "Perder / Desactivar Cuenta Live" : "Perder Cuenta de Evaluación (Marcar como Suspendida)"}
                          >
                            <XCircle className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {/* Edit button */}
                        <button
                          onClick={() => setEditModalAccount(acc)}
                          className="p-2 text-slate-400 hover:text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-950/30 rounded-lg transition-colors"
                          title="Editar cuenta (nombre y tipo de cambio EUR/USD)"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        {/* Delete button */}
                        <button
                          onClick={() => setDeleteModalAccountId(acc.id)}
                          className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg transition-colors"
                          title="Eliminar cuenta"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {filteredAccounts.length === 0 && (
        <div className="bg-white dark:bg-slate-800 rounded-xl p-12 text-center border border-slate-200 dark:border-slate-700 text-slate-400">
          <AlertCircle className="w-10 h-10 mx-auto mb-3 text-slate-300 dark:text-slate-600" />
          <p className="font-semibold text-slate-700 dark:text-slate-300">No se encontraron cuentas</p>
          <p className="text-xs text-slate-500 mt-1">Prueba cambiando los filtros de búsqueda</p>
        </div>
      )}

    </div>
  );

  return (
    <>
      <div className="space-y-6 animate-fade-in">
        {/* Top Header & New Account Button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <WalletCards className="w-6 h-6 text-purple-600" />
                Cuentas de Trading
              </h1>
              {dateRange.startDate && (
                <span className="px-2.5 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 text-xs font-bold border border-purple-200/60 dark:border-purple-800/60">
                  {dateRange.label}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Gestiona tus evaluaciones y cuentas fondeadas ({periodFilteredAccounts.length} en este periodo · {accounts.length} total)
            </p>
          </div>

          <button
            onClick={() => setIsNewAccountOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold shadow-sm shadow-purple-500/20 transition-all self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Nueva Cuenta</span>
          </button>
        </div>

        {/* Dynamic widgets according to layout configuration */}
        {activeWidgets.map((wId) => {
          if (wId === 'accounts_stats') return renderAccountsStats();
          if (wId === 'accounts_table') return renderAccountsTable();
          return null;
        })}
      </div>

      {/* Modals */}
    <NewAccountModal
      isOpen={isNewAccountOpen}
      onClose={() => setIsNewAccountOpen(false)}
    />

    <NewTransactionModal
      isOpen={isNewTxOpen}
      onClose={() => {
        setIsNewTxOpen(false);
        setSelectedTxAccountId(null);
      }}
      defaultAccountId={selectedTxAccountId}
    />

    <ResetAccountModal
      isOpen={!!resetModalAccount}
      account={resetModalAccount}
      onClose={() => setResetModalAccount(null)}
    />

    <ApproveAccountModal
      isOpen={!!approveModalAccount}
      account={approveModalAccount}
      onClose={() => setApproveModalAccount(null)}
    />

    <DeleteConfirmModal
      isOpen={!!deleteModalAccountId}
      title="¿Eliminar esta cuenta?"
      message="Se eliminarán también todas las transacciones asociadas a esta cuenta."
      onConfirm={() => deleteAccount(deleteModalAccountId)}
      onClose={() => setDeleteModalAccountId(null)}
    />

    <EditAccountModal
      isOpen={!!editModalAccount}
      account={editModalAccount}
      onClose={() => setEditModalAccount(null)}
    />
  </>
);
}
