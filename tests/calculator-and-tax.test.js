import test from 'node:test';
import assert from 'node:assert/strict';

import {
  parseLocalDate,
  getLocalTodayYMD,
  formatDate,
  formatShortDate,
  formatAmount,
  formatCurrency,
  getTransactionEurAmount,
  getAccountCostEur,
  getDeductibleEurAmount
} from '../src/utils/formatters.js';
import {
  calculateIndicators,
  calculateCompanyStatistics
} from '../src/utils/calculator.js';
import {
  calculateMarginalTax,
  calculateTaxationSummary,
  STATE_TAX_BRACKETS,
  VALENCIANA_TAX_BRACKETS
} from '../src/utils/taxCalculator.js';
import {
  DEFAULT_PAGE_WIDGETS,
  normalizePageLayouts,
  normalizeOrderList
} from '../src/utils/layoutDefaults.js';

test('formatters: parseLocalDate avoids UTC off-by-one-day shift for YYYY-MM-DD strings', () => {
  const d = parseLocalDate('2026-03-01');
  assert.equal(d.getFullYear(), 2026);
  assert.equal(d.getMonth(), 2); // March (0-indexed)
  assert.equal(d.getDate(), 1);

  const formatted = formatDate('2026-03-01');
  assert.match(formatted, /1/);
  assert.match(formatted, /2026/);

  const shortFormatted = formatShortDate('2026-03-01');
  assert.match(shortFormatted, /1/);

  assert.equal(getLocalTodayYMD(new Date(2026, 0, 5)), '2026-01-05');
});

test('formatters: getTransactionEurAmount handles legacy amount_eur=0 and accountLookup fallback', () => {
  const accountLookup = new Map([
    ['acc-1', { id: 'acc-1', exchange_rate: 1.25 }]
  ]);

  // Explicit positive amount_eur is preserved
  assert.equal(
    getTransactionEurAmount({ account_id: 'acc-1', amount: 100, amount_eur: 92.5, exchange_rate: 1.08 }, accountLookup, 1.15),
    92.5
  );

  // Legacy migrated row with amount_eur=0 and amount>0 recalculates via tx or account rate
  assert.equal(
    getTransactionEurAmount({ account_id: 'acc-1', amount: 125, amount_eur: 0, exchange_rate: 0 }, accountLookup, 1.15),
    100
  );

  // Privacy mode masks values
  assert.equal(formatAmount(500, 420, true, 'USD'), '•••••');
  assert.equal(formatAmount(500, 420, true, 'EUR'), '•••••');
  assert.equal(formatCurrency(500, true, 'USD'), '•••••');

  // Account cost & deductible helpers
  assert.equal(getAccountCostEur({ cost: 120, exchange_rate: 1.2 }, 1.15), 100);
  assert.equal(getDeductibleEurAmount({ amount: 115, amount_eur: 100, exchange_rate: 1.15 }, 1.15), 100);
});

test('calculator: direct live accounts do not inflate total_evaluations and $0 live accounts are counted', () => {
  const accounts = [
    {
      id: 'eval-1',
      company_id: 'c1',
      name: 'Eval 50K',
      type: 'evaluation',
      state: 'in_progress',
      size: 50000,
      cost: 100,
      exchange_rate: 1.0,
      created_at: '2026-02-01'
    },
    {
      id: 'direct-live-paid',
      company_id: 'c1',
      name: 'Direct Live Paid',
      type: 'live',
      state: 'in_progress',
      size: 100000,
      cost: 200,
      exchange_rate: 1.0,
      created_at: '2026-02-02'
    },
    {
      id: 'direct-live-free',
      company_id: 'c1',
      name: 'Direct Live Free',
      type: 'live',
      state: 'in_progress',
      size: 50000,
      cost: 0,
      exchange_rate: 1.0,
      created_at: '2026-02-03'
    }
  ];

  const transactions = [
    {
      id: 'tx-1',
      account_id: 'eval-1',
      type: 'evaluation',
      amount: 100,
      exchange_rate: 1.0,
      amount_eur: 100,
      date: '2026-02-01'
    },
    {
      id: 'tx-2',
      account_id: 'direct-live-paid',
      type: 'activation',
      amount: 200,
      exchange_rate: 1.0,
      amount_eur: 200,
      date: '2026-02-02'
    },
    {
      id: 'tx-3',
      account_id: 'direct-live-paid',
      type: 'withdrawal',
      amount: 1200,
      exchange_rate: 1.2,
      amount_eur: 1000,
      date: '2026-02-10'
    }
  ];

  const ind = calculateIndicators(accounts, transactions, null, null, 1.1583);
  assert.equal(ind.total_evaluations, 1);
  assert.equal(ind.total_activations, 2); // Both direct-live-paid AND direct-live-free counted
  assert.equal(ind.active_live_accounts, 2);
  assert.equal(ind.in_progress_evaluations, 1);
  assert.equal(ind.total_expenses, 300);
  assert.equal(ind.total_profits, 1200);
  assert.equal(ind.net_profit, 900);
  assert.equal(ind.total_expenses_eur, 300);
  assert.equal(ind.total_profits_eur, 1000);
  assert.equal(ind.net_profit_eur, 700);
});

test('calculator: fallback account costs appear in capital_evolution and filtered active counts stay scoped', () => {
  const accounts = [
    {
      id: 'legacy-acc',
      company_id: 'c1',
      name: 'Legacy No-Tx Cost',
      type: 'evaluation',
      state: 'in_progress',
      size: 50000,
      cost: 150,
      exchange_rate: 1.5,
      created_at: '2026-01-10'
    }
  ];

  const allInd = calculateIndicators(accounts, [], null, null, 1.15);
  assert.equal(allInd.total_expenses, 150);
  assert.equal(allInd.net_profit, -150);
  assert.equal(allInd.capital_evolution.length, 1);
  assert.equal(allInd.capital_evolution[0].running_total, -150);
  assert.equal(allInd.capital_evolution[0].running_total_eur, -100);

  // Filtering to February should show 0 in-progress evaluations in that period
  const febInd = calculateIndicators(accounts, [], '2026-02-01', '2026-02-28', 1.15);
  assert.equal(febInd.total_evaluations, 0);
  assert.equal(febInd.in_progress_evaluations, 0);
});

test('calculator: calculateCompanyStatistics does not count reactivated account as breached', () => {
  const companies = [{ id: 'c1', name: 'Topstep' }];
  const accounts = [
    {
      id: 'a1',
      company_id: 'c1',
      name: 'Reactivated Eval',
      type: 'evaluation',
      state: 'in_progress',
      size: 50000,
      cost: 50,
      exchange_rate: 1.0,
      breach_date: '2026-01-15', // stale breach_date on an active account
      created_at: '2026-01-01'
    },
    {
      id: 'a2',
      company_id: 'c1',
      name: 'Suspended Eval',
      type: 'evaluation',
      state: 'suspended',
      size: 50000,
      cost: 50,
      exchange_rate: 1.0,
      breach_date: '2026-01-20',
      created_at: '2026-01-05'
    }
  ];

  const stats = calculateCompanyStatistics(companies, accounts, [], null, null, 1.0);
  assert.equal(stats.length, 1);
  assert.equal(stats[0].total_accounts, 2);
  assert.equal(stats[0].active_accounts, 1);
  assert.equal(stats[0].breached_accounts, 1);
});

test('taxCalculator: uses account exchange_rate fallback and computes progressive IRPF brackets accurately', () => {
  const accounts = [
    { id: 'acc-1', name: 'Live 100K', exchange_rate: 1.2 }
  ];
  const transactions = [
    { id: 't1', account_id: 'acc-1', type: 'withdrawal', amount: 12000, date: '2026-03-10' }, // fallback to acc rate 1.2 => 10,000 EUR
    { id: 't2', account_id: 'acc-1', type: 'evaluation', amount: 1200, date: '2026-01-15' }   // fallback to acc rate 1.2 => 1,000 EUR
  ];
  const deductibleExpenses = [
    { id: 'd1', concept: 'Curso Trading', amount: 1200, amount_eur: 1000, exchange_rate: 1.2, date: '2026-02-01' }
  ];

  const summary = calculateTaxationSummary({
    accounts,
    transactions,
    deductibleExpenses,
    fiscalRange: { startDate: '2026-01-01', endDate: '2026-12-31' },
    eurusdRate: 1.1
  });

  assert.equal(summary.totalGrossIncome_eur, 10000);
  assert.equal(summary.totalFundingPurchases_eur, 1000);
  assert.equal(summary.totalManualExpenses_eur, 1000);
  assert.equal(summary.totalDeductibles_eur, 2000);
  assert.equal(summary.taxableBase_eur, 8000);

  const expectedStateTax = calculateMarginalTax(8000, STATE_TAX_BRACKETS).tax; // 8000 * 0.095 = 760
  const expectedValTax = calculateMarginalTax(8000, VALENCIANA_TAX_BRACKETS).tax; // 8000 * 0.088 = 704
  assert.equal(Number(summary.stateTaxResult_eur.tax.toFixed(2)), Number(expectedStateTax.toFixed(2)));
  assert.equal(Number(summary.autonomicTaxResult_eur.tax.toFixed(2)), Number(expectedValTax.toFixed(2)));
  assert.equal(Number(summary.totalTax_eur.toFixed(2)), 1464);
  assert.equal(summary.netIncome_eur, 6536);
});

test('layoutDefaults: normalizePageLayouts includes fiscal_gateways for legacy cached layouts', () => {
  assert.ok(DEFAULT_PAGE_WIDGETS.taxation.includes('fiscal_gateways'));

  const legacySaved = {
    taxation: ['fiscal_deductibles', 'fiscal_summary', 'fiscal_trimesters', 'fiscal_brackets']
  };
  const normalized = normalizePageLayouts(legacySaved);
  assert.deepEqual(normalized.taxation, [
    'fiscal_deductibles',
    'fiscal_summary',
    'fiscal_trimesters',
    'fiscal_brackets',
    'fiscal_gateways'
  ]);

  const ordered = normalizeOrderList(['b', 'unknown', 'a'], ['a', 'b', 'c']);
  assert.deepEqual(ordered, ['b', 'a', 'c']);
});
