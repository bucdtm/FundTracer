import React, { useState, useMemo } from 'react';
import { Trophy, Coins } from 'lucide-react';
import { useData } from '../context/DataContext';
import { formatCurrency, formatPercentage, formatAmount } from '../utils/formatters';

export default function CompanyAnalysis({ allowedWidgets = null }) {
  const { companyStats, hideValues, currency, pageLayouts, pageHidden } = useData();
  const [sortField, setSortField] = useState('net_profit');
  const [sortAsc, setSortAsc] = useState(false);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  const sortedCompanyStats = useMemo(() => {
    return [...companyStats].sort((a, b) => {
      let valA = a[sortField];
      let valB = b[sortField];
      
      if (sortField === 'company_name') {
        valA = (a.company_name || '').toLowerCase();
        valB = (b.company_name || '').toLowerCase();
        return sortAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
      }
      
      return sortAsc ? valA - valB : valB - valA;
    });
  }, [companyStats, sortField, sortAsc]);

  const renderSortIcon = (field) => {
    if (sortField !== field) return null;
    return sortAsc ? ' ▲' : ' ▼';
  };

  // Top 3 by ROI (positive only)
  const topRoi = useMemo(() => {
    return [...companyStats]
      .filter(c => c.roi > 0)
      .sort((a, b) => b.roi - a.roi)
      .slice(0, 3);
  }, [companyStats]);

  // Top 3 by Withdrawals (profits > 0)
  const topWithdrawals = useMemo(() => {
    return [...companyStats]
      .filter(c => c.total_profits > 0)
      .sort((a, b) => b.total_profits - a.total_profits)
      .slice(0, 3);
  }, [companyStats]);

  const getRankStyle = (index) => {
    if (index === 0) return 'bg-amber-100/60 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400';
    if (index === 1) return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300';
    return 'bg-amber-50/50 dark:bg-amber-900/10 text-amber-800 dark:text-amber-500';
  };

  const rankingWidgets = allowedWidgets || (pageLayouts?.ranking || ['ranking_podiums', 'ranking_table']).filter(
    (wId) => !(pageHidden?.ranking || []).includes(wId)
  );

  const renderRankingPodiums = () => (
    <div key="ranking_podiums" className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Top ROI Panel */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/60 dark:border-slate-700 p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <Trophy className="w-5 h-5 text-amber-500" />
          <h3 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base">
            Top Empresas por ROI
          </h3>
        </div>

        <div className="space-y-3.5">
          {topRoi.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">No hay datos suficientes</p>
          ) : (
            topRoi.map((comp, idx) => (
              <div key={comp.company_name} className="flex items-center justify-between gap-3 text-xs sm:text-sm">
                <div className="flex items-center gap-3">
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs ${getRankStyle(idx)}`}>
                    {idx + 1}
                  </span>
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">{comp.company_name}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">{comp.total_accounts} cuentas</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-emerald-600 dark:text-emerald-400">{formatPercentage(comp.roi / 100)}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">{formatAmount(comp.net_profit, comp.net_profit_eur, hideValues, currency)}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Top Withdrawals Panel */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/60 dark:border-slate-700 p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <Coins className="w-5 h-5 text-amber-600" />
          <h3 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base">
            Top Empresas por Retiros
          </h3>
        </div>

        <div className="space-y-3.5">
          {topWithdrawals.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">No hay datos suficientes</p>
          ) : (
            topWithdrawals.map((comp, idx) => (
              <div key={comp.company_name} className="flex items-center justify-between gap-3 text-xs sm:text-sm">
                <div className="flex items-center gap-3">
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs ${getRankStyle(idx)}`}>
                    {idx + 1}
                  </span>
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">{comp.company_name}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">{comp.total_withdrawals} retiros</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-slate-900 dark:text-white">{formatAmount(comp.total_profits, comp.total_profits_eur, hideValues, currency)}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Promedio: {formatAmount(comp.avg_withdrawal_amount, comp.avg_withdrawal_amount_eur, hideValues, currency)}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );

  const renderRankingTable = () => (
    <div key="ranking_table" className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/60 dark:border-slate-700 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-700/60 flex justify-between items-center">
        <h3 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base">
          Todas las Empresas
        </h3>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-700/60 text-[10px] font-bold text-slate-400 uppercase tracking-wider select-none">
              <th onClick={() => handleSort('company_name')} className="py-3 px-5 cursor-pointer hover:text-purple-600 dark:hover:text-purple-400 transition-colors">
                Empresa{renderSortIcon('company_name')}
              </th>
              <th onClick={() => handleSort('total_accounts')} className="py-3 px-3 text-center cursor-pointer hover:text-purple-600 dark:hover:text-purple-400 transition-colors">
                Cuentas{renderSortIcon('total_accounts')}
              </th>
              <th onClick={() => handleSort('total_expenses')} className="py-3 px-3 text-right cursor-pointer hover:text-purple-600 dark:hover:text-purple-400 transition-colors">
                Gastos{renderSortIcon('total_expenses')}
              </th>
              <th onClick={() => handleSort('total_profits')} className="py-3 px-3 text-right cursor-pointer hover:text-purple-600 dark:hover:text-purple-400 transition-colors">
                Retiros{renderSortIcon('total_profits')}
              </th>
              <th onClick={() => handleSort('net_profit')} className="py-3 px-3 text-right cursor-pointer hover:text-purple-600 dark:hover:text-purple-400 transition-colors">
                Beneficio{renderSortIcon('net_profit')}
              </th>
              <th onClick={() => handleSort('roi')} className="py-3 px-5 text-right cursor-pointer hover:text-purple-600 dark:hover:text-purple-400 transition-colors">
                ROI{renderSortIcon('roi')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {sortedCompanyStats.map((comp) => (
              <tr key={comp.company_name} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                <td className="py-3.5 px-5">
                  <div>
                    <span className="font-bold text-slate-800 dark:text-white block">
                      {comp.company_name}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {comp.active_accounts} activa{comp.active_accounts !== 1 ? 's' : ''}
                    </span>
                  </div>
                </td>

                <td className="py-3.5 px-3 text-center font-semibold text-slate-700 dark:text-slate-300">
                  {comp.total_accounts}
                </td>

                <td className="py-3.5 px-3 text-right font-medium text-rose-600 dark:text-rose-400">
                  {comp.total_expenses > 0 || comp.total_expenses_eur > 0 ? formatAmount(comp.total_expenses, comp.total_expenses_eur, hideValues, currency) : formatAmount(0, 0, hideValues, currency)}
                </td>

                <td className="py-3.5 px-3 text-right font-medium">
                  <div>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400 block">
                      {comp.total_profits > 0 || comp.total_profits_eur > 0 ? formatAmount(comp.total_profits, comp.total_profits_eur, hideValues, currency) : formatAmount(0, 0, hideValues, currency)}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {comp.total_withdrawals} retiro{comp.total_withdrawals !== 1 ? 's' : ''}
                    </span>
                  </div>
                </td>

                <td className="py-3.5 px-3 text-right">
                  <span className={`font-bold ${
                    (currency === 'EUR' ? comp.net_profit_eur : comp.net_profit) >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                  }`}>
                    {formatAmount(comp.net_profit, comp.net_profit_eur, hideValues, currency)}
                  </span>
                </td>

                <td className={`py-3.5 px-5 text-right font-bold ${
                  comp.roi > 0 
                    ? 'text-emerald-600 dark:text-emerald-400' 
                    : comp.roi < 0 
                    ? 'text-rose-600 dark:text-rose-400' 
                    : 'text-slate-500 dark:text-slate-400'
                }`}>
                  {formatPercentage(comp.roi / 100)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {rankingWidgets.map((wId) => {
        if (wId === 'ranking_podiums') return renderRankingPodiums();
        if (wId === 'ranking_table') return renderRankingTable();
        return null;
      })}
    </div>
  );
}
