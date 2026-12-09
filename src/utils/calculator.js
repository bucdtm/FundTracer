import { getTransactionEurAmount, getAccountCostEur } from './formatters.js';

/**
 * Compute all dashboard indicators dynamically from accounts & transactions
 */
export function calculateIndicators(accounts = [], transactions = [], startDate = null, endDate = null, fallbackRate = 1.1583) {
  // Create account lookup map for rate fallback
  const accountLookup = new Map();
  accounts.forEach(a => accountLookup.set(a.id, a));

  // Filter transactions by date if specified
  const filteredTxs = transactions.filter(t => {
    const rawDate = t.date || t.created_at;
    if (!rawDate) return true;
    const txDate = rawDate.split('T')[0];
    if (startDate && txDate < startDate) return false;
    if (endDate && txDate > endDate) return false;
    return true;
  });

  // Filter accounts created within range or associated with transactions
  const filteredAccs = accounts.filter(a => {
    if (!startDate && !endDate) return true;
    const rawDate = a.date || a.created_at;
    if (!rawDate) return true;
    const accDate = rawDate.split('T')[0];
    if (startDate && accDate < startDate) return false;
    if (endDate && accDate > endDate) return false;
    return true;
  });

  let totalExpensesUSD = 0;
  let totalProfitsUSD = 0;
  let totalExpensesEUR = 0;
  let totalProfitsEUR = 0;

  let totalEvaluations = 0;
  let totalActivations = 0;
  let totalWithdrawals = 0;
  let inProgressEvaluations = 0;
  let activeLiveAccounts = 0;

  // Process accounts within selected period
  filteredAccs.forEach(acc => {
    if (acc.type === 'evaluation') {
      if (acc.state === 'in_progress') inProgressEvaluations++;
    } else if (acc.type === 'live') {
      if (acc.state === 'in_progress') activeLiveAccounts++;
    }
  });

  // Calculate totals from transactions summing individual rates
  filteredTxs.forEach(tx => {
    const amtUSD = Number(tx.amount) || 0;
    const amtEUR = getTransactionEurAmount(tx, accountLookup, fallbackRate);

    if (tx.type === 'withdrawal') {
      totalProfitsUSD += amtUSD;
      totalProfitsEUR += amtEUR;
      totalWithdrawals++;
    } else {
      totalExpensesUSD += amtUSD;
      totalExpensesEUR += amtEUR;
      if (tx.type === 'evaluation') totalEvaluations++;
      if (tx.type === 'activation') totalActivations++;
    }
  });

  // Complement with accounts that have cost > 0 or no explicit eval/activation transactions
  const accountsWithExpenseTxs = new Set();
  const accountsWithEvalTxs = new Set();
  const accountsWithActivationTxs = new Set();
  filteredTxs.forEach(tx => {
    if (tx.type !== 'withdrawal' && (Number(tx.amount) || 0) > 0) {
      accountsWithExpenseTxs.add(tx.account_id);
    }
    if (tx.type === 'evaluation') {
      accountsWithEvalTxs.add(tx.account_id);
    }
    if (tx.type === 'activation') {
      accountsWithActivationTxs.add(tx.account_id);
    }
  });
  const fallbackCostAccounts = [];
  filteredAccs.forEach(a => {
    const costUSD = Number(a.cost) || 0;
    if (costUSD > 0 && !accountsWithExpenseTxs.has(a.id)) {
      const costEUR = getAccountCostEur(a, fallbackRate);
      totalExpensesUSD += costUSD;
      totalExpensesEUR += costEUR;
      fallbackCostAccounts.push({ account: a, costUSD, costEUR });
    }
    // Count evaluation accounts (or passed evaluations) that have no evaluation transaction recorded
    if (!accountsWithEvalTxs.has(a.id) && (a.type === 'evaluation' || Boolean(a.pass_date))) {
      totalEvaluations++;
    }
    // Count live/passed accounts (e.g. $0 direct live accounts) that have no activation transaction recorded
    if (!accountsWithActivationTxs.has(a.id) && (a.type === 'live' || Boolean(a.pass_date))) {
      totalActivations++;
    }
  });

  // Fallback to accounts counts if transaction counts are zero
  if (totalEvaluations === 0) {
    totalEvaluations = filteredAccs.filter(a => a.type === 'evaluation').length;
  }
  if (totalActivations === 0) {
    totalActivations = filteredAccs.filter(a => a.type === 'live').length;
  }

  const netProfitUSD = totalProfitsUSD - totalExpensesUSD;
  const netProfitEUR = totalProfitsEUR - totalExpensesEUR;
  const fundingRatio = totalEvaluations > 0 ? (totalActivations / totalEvaluations) : (totalActivations > 0 ? 1 : 0);
  const withdrawalRatio = totalActivations > 0 ? (totalWithdrawals / totalActivations) : 0;
  const avgWithdrawalAmountUSD = totalWithdrawals > 0 ? (totalProfitsUSD / totalWithdrawals) : 0;
  const avgWithdrawalAmountEUR = totalWithdrawals > 0 ? (totalProfitsEUR / totalWithdrawals) : 0;
  const roi = totalExpensesUSD > 0 ? ((totalProfitsUSD - totalExpensesUSD) / totalExpensesUSD) * 100 : 0;

  // Build capital evolution timeline
  // Sort all transactions by date ascending
  const sortedTxs = [...filteredTxs].sort((a, b) => new Date(a.date || a.created_at) - new Date(b.date || b.created_at));
  const dateMap = new Map();

  sortedTxs.forEach(tx => {
    const rawDate = tx.date || tx.created_at;
    if (!rawDate) return;
    const day = rawDate.split('T')[0];
    if (!dateMap.has(day)) {
      dateMap.set(day, { daily_profit: 0, daily_expense: 0, daily_profit_eur: 0, daily_expense_eur: 0 });
    }
    const item = dateMap.get(day);
    const amtUSD = Number(tx.amount) || 0;
    const amtEUR = getTransactionEurAmount(tx, accountLookup, fallbackRate);

    if (tx.type === 'withdrawal') {
      item.daily_profit += amtUSD;
      item.daily_profit_eur += amtEUR;
    } else {
      item.daily_expense += amtUSD;
      item.daily_expense_eur += amtEUR;
    }
  });

  // Include fallback account costs (accounts with cost > 0 and no expense transactions) in capital timeline
  fallbackCostAccounts.forEach(({ account, costUSD, costEUR }) => {
    const rawDate = account.date || account.created_at;
    if (!rawDate) return;
    const day = rawDate.split('T')[0];
    if (!dateMap.has(day)) {
      dateMap.set(day, { daily_profit: 0, daily_expense: 0, daily_profit_eur: 0, daily_expense_eur: 0 });
    }
    const item = dateMap.get(day);
    item.daily_expense += costUSD;
    item.daily_expense_eur += costEUR;
  });

  let runningTotalUSD = 0;
  let runningTotalEUR = 0;
  const capitalEvolution = [];

  // Sort days
  const sortedDays = Array.from(dateMap.keys()).sort();
  sortedDays.forEach(day => {
    const { daily_profit, daily_expense, daily_profit_eur, daily_expense_eur } = dateMap.get(day);
    runningTotalUSD += (daily_profit - daily_expense);
    runningTotalEUR += (daily_profit_eur - daily_expense_eur);
    capitalEvolution.push({
      date: day,
      daily_profit,
      daily_expense,
      running_total: Number(runningTotalUSD.toFixed(2)),
      daily_profit_eur,
      daily_expense_eur,
      running_total_eur: Number(runningTotalEUR.toFixed(2))
    });
  });

  return {
    total_evaluations: totalEvaluations,
    total_activations: totalActivations,
    in_progress_evaluations: inProgressEvaluations,
    active_live_accounts: activeLiveAccounts,
    funding_ratio: fundingRatio,
    withdrawal_ratio: withdrawalRatio,
    total_expenses: Number(totalExpensesUSD.toFixed(2)),
    total_profits: Number(totalProfitsUSD.toFixed(2)),
    net_profit: Number(netProfitUSD.toFixed(2)),
    total_expenses_eur: Number(totalExpensesEUR.toFixed(2)),
    total_profits_eur: Number(totalProfitsEUR.toFixed(2)),
    net_profit_eur: Number(netProfitEUR.toFixed(2)),
    roi: Number(roi.toFixed(1)),
    total_withdrawals: totalWithdrawals,
    average_withdrawal_amount: Number(avgWithdrawalAmountUSD.toFixed(2)),
    average_withdrawal_amount_eur: Number(avgWithdrawalAmountEUR.toFixed(2)),
    capital_evolution: capitalEvolution
  };
}

/**
 * Compute statistics per Prop Firm company
 */
export function calculateCompanyStatistics(companies = [], accounts = [], transactions = [], startDate = null, endDate = null, fallbackRate = 1.1583) {
  const companyMap = new Map();
  
  // Create lookup for companies
  const companyNameLookup = new Map();
  companies.forEach(c => companyNameLookup.set(c.id, c.name));

  // Filter transactions
  const filteredTxs = transactions.filter(t => {
    const rawDate = t.date || t.created_at;
    if (!rawDate) return true;
    const txDate = rawDate.split('T')[0];
    if (startDate && txDate < startDate) return false;
    if (endDate && txDate > endDate) return false;
    return true;
  });

  // Map account to company and create account lookup
  const accountCompanyMap = new Map();
  const accountLookup = new Map();
  accounts.forEach(a => {
    const compName = companyNameLookup.get(a.company_id) || 'Desconocida';
    accountCompanyMap.set(a.id, { companyName: compName, account: a });
    accountLookup.set(a.id, a);
  });

  // Filter accounts if date range is specified (for account metrics within period)
  const filteredAccs = accounts.filter(a => {
    if (!startDate && !endDate) return true;
    const rawDate = a.date || a.created_at;
    if (!rawDate) return true;
    const accDate = rawDate.split('T')[0];
    if (startDate && accDate < startDate) return false;
    if (endDate && accDate > endDate) return false;
    return true;
  });

  // Helper to get or create company stat entry
  const getOrCreateStat = (compName) => {
    if (!companyMap.has(compName)) {
      companyMap.set(compName, {
        company_name: compName,
        total_accounts: 0,
        active_accounts: 0,
        breached_accounts: 0,
        passed_accounts: 0,
        total_capital: 0,
        total_capital_eur: 0,
        total_cost: 0,
        total_cost_eur: 0,
        total_expenses: 0,
        total_expenses_eur: 0,
        total_profits: 0,
        total_profits_eur: 0,
        total_withdrawals: 0,
      });
    }
    return companyMap.get(compName);
  };

  // Initialize stats for accounts
  filteredAccs.forEach(a => {
    const compName = companyNameLookup.get(a.company_id) || 'Desconocida';
    const stat = getOrCreateStat(compName);
    stat.total_accounts++;
    if (a.state === 'in_progress') {
      stat.active_accounts++;
    }
    if (a.state === 'suspended' || a.state === 'breached' || (a.breach_date && a.state !== 'in_progress' && a.state !== 'passed')) {
      stat.breached_accounts++;
    }
    if (a.type === 'live' || a.pass_date || a.state === 'passed') {
      stat.passed_accounts++;
    }
    const capUSD = Number(a.size) || Number(a.initial_balance) || 0;
    const accRate = Number(a.exchange_rate) || fallbackRate;
    const capEUR = Number((capUSD / accRate).toFixed(2));
    stat.total_capital += capUSD;
    stat.total_capital_eur += capEUR;
  });

  // Track accounts that have explicit expense transactions in filteredTxs
  const accountsWithExpenseTxs = new Set();

  // Add transactions data to company stats summing individual rates
  filteredTxs.forEach(tx => {
    const accInfo = accountCompanyMap.get(tx.account_id);
    const compName = accInfo ? accInfo.companyName : 'Desconocida';
    const stat = getOrCreateStat(compName);
    const amtUSD = Number(tx.amount) || 0;
    const amtEUR = getTransactionEurAmount(tx, accountLookup, fallbackRate);

    if (tx.type === 'withdrawal') {
      stat.total_profits += amtUSD;
      stat.total_profits_eur += amtEUR;
      stat.total_withdrawals++;
    } else {
      stat.total_expenses += amtUSD;
      stat.total_expenses_eur += amtEUR;
      stat.total_cost += amtUSD;
      stat.total_cost_eur += amtEUR;
      if (amtUSD > 0) {
        accountsWithExpenseTxs.add(tx.account_id);
      }
    }
  });

  // Complement with accounts that have a cost but no expense transactions
  filteredAccs.forEach(a => {
    const costUSD = Number(a.cost) || 0;
    if (costUSD > 0 && !accountsWithExpenseTxs.has(a.id)) {
      const compName = companyNameLookup.get(a.company_id) || 'Desconocida';
      const stat = getOrCreateStat(compName);
      const costEUR = getAccountCostEur(a, fallbackRate);
      stat.total_expenses += costUSD;
      stat.total_expenses_eur += costEUR;
      stat.total_cost += costUSD;
      stat.total_cost_eur += costEUR;
    }
  });

  const results = Array.from(companyMap.values()).map(stat => {
    const netProfitUSD = stat.total_profits - stat.total_expenses;
    const netProfitEUR = stat.total_profits_eur - stat.total_expenses_eur;
    const roi = stat.total_expenses > 0 ? ((stat.total_profits - stat.total_expenses) / stat.total_expenses) * 100 : 0;
    const avgWithdrawalUSD = stat.total_withdrawals > 0 ? (stat.total_profits / stat.total_withdrawals) : 0;
    const avgWithdrawalEUR = stat.total_withdrawals > 0 ? (stat.total_profits_eur / stat.total_withdrawals) : 0;
    const passRate = stat.total_accounts > 0 ? ((stat.passed_accounts / stat.total_accounts) * 100) : 0;
    return {
      ...stat,
      total_capital: Number(stat.total_capital.toFixed(2)),
      total_capital_eur: Number(stat.total_capital_eur.toFixed(2)),
      total_cost: Number(stat.total_cost.toFixed(2)),
      total_cost_eur: Number(stat.total_cost_eur.toFixed(2)),
      total_expenses: Number(stat.total_expenses.toFixed(2)),
      total_expenses_eur: Number(stat.total_expenses_eur.toFixed(2)),
      total_profits: Number(stat.total_profits.toFixed(2)),
      total_profits_eur: Number(stat.total_profits_eur.toFixed(2)),
      net_profit: Number(netProfitUSD.toFixed(2)),
      net_profit_eur: Number(netProfitEUR.toFixed(2)),
      roi: Number(roi.toFixed(2)),
      avg_withdrawal_amount: Number(avgWithdrawalUSD.toFixed(2)),
      avg_withdrawal_amount_eur: Number(avgWithdrawalEUR.toFixed(2)),
      pass_rate: Number(passRate.toFixed(1))
    };
  });

  // Sort by net profit descending (or total accounts)
  return results.sort((a, b) => b.net_profit - a.net_profit || b.total_accounts - a.total_accounts);
}

