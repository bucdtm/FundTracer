/**
 * Tax brackets and progressive IRPF calculation utilities for Spain / Comunidad Valenciana
 */

export const STATE_TAX_BRACKETS = Object.freeze([
  { min: 0, max: 12450, rate: 0.095 },
  { min: 12450, max: 20200, rate: 0.12 },
  { min: 20200, max: 35200, rate: 0.15 },
  { min: 35200, max: 60000, rate: 0.185 },
  { min: 60000, max: 300000, rate: 0.225 },
  { min: 300000, max: Infinity, rate: 0.245 }
]);

export const VALENCIANA_TAX_BRACKETS = Object.freeze([
  { min: 0, max: 12000, rate: 0.088 },
  { min: 12000, max: 22000, rate: 0.117 },
  { min: 22000, max: 32000, rate: 0.147 },
  { min: 32000, max: 42000, rate: 0.172 },
  { min: 42000, max: 52000, rate: 0.197 },
  { min: 52000, max: 62000, rate: 0.222 },
  { min: 62000, max: 72000, rate: 0.247 },
  { min: 72000, max: 100000, rate: 0.262 },
  { min: 100000, max: 150000, rate: 0.272 },
  { min: 150000, max: 200000, rate: 0.282 },
  { min: 200000, max: Infinity, rate: 0.2935 }
]);

/**
 * Calculates progressive marginal tax for given taxable base and bracket scale
 */
export function calculateMarginalTax(base, brackets) {
  let tax = 0;
  const details = [];

  for (let i = 0; i < brackets.length; i++) {
    const b = brackets[i];
    if (base > b.min) {
      const taxableInBracket = Math.min(base - b.min, b.max - b.min);
      const bracketTax = taxableInBracket * b.rate;
      tax += bracketTax;
      details.push({
        bracketIndex: i,
        min: b.min,
        max: b.max,
        rate: b.rate,
        taxable: taxableInBracket,
        tax: bracketTax
      });
    } else {
      break;
    }
  }

  return { tax, details };
}

/**
 * Single-pass complete fiscal calculations for transactions and deductibles in a fiscal period
 */
import { getTransactionEurAmount, getDeductibleEurAmount } from './formatters.js';

export function calculateTaxationSummary({
  accounts = [],
  transactions = [],
  deductibleExpenses = [],
  fiscalRange,
  eurusdRate = 1.1583
}) {
  const accountObjectMap = new Map();
  if (Array.isArray(accounts)) {
    accounts.forEach(a => {
      if (a && a.id) accountObjectMap.set(a.id, a);
    });
  }

  const startDate = fiscalRange?.startDate;
  const endDate = fiscalRange?.endDate;

  // Filter transactions within fiscal range
  const filteredTransactions = transactions.filter(t => {
    const rawDate = t.date || t.created_at;
    if (!rawDate) return false;
    const txDate = rawDate.split('T')[0];
    if (startDate && txDate < startDate) return false;
    if (endDate && txDate > endDate) return false;
    return true;
  });

  const payouts = [];
  const fundingPurchases = [];
  let totalPayoutsUSD = 0;
  let totalPayoutsEUR = 0;
  let totalFundingPurchasesUSD = 0;
  let totalFundingPurchasesEUR = 0;
  let totalActivationFeesUSD = 0;
  let totalActivationFeesEUR = 0;
  let evaluationsCount = 0;
  let resetsCount = 0;
  let activationCount = 0;

  const platformMap = {};

  filteredTransactions.forEach(t => {
    const amtUSD = Number(t.amount) || 0;
    const amtEUR = getTransactionEurAmount(t, accountObjectMap, eurusdRate);

    if (t.type === 'withdrawal') {
      payouts.push(t);
      totalPayoutsUSD += amtUSD;
      totalPayoutsEUR += amtEUR;
      const platform = t.payout_platform || 'Sin especificar';
      if (!platformMap[platform]) {
        platformMap[platform] = { usd: 0, eur: 0 };
      }
      platformMap[platform].usd += amtUSD;
      platformMap[platform].eur += amtEUR;
    } else if (t.type === 'evaluation' || t.type === 'reset' || t.type === 'activation') {
      fundingPurchases.push(t);
      totalFundingPurchasesUSD += amtUSD;
      totalFundingPurchasesEUR += amtEUR;
      if (t.type === 'evaluation') evaluationsCount++;
      else if (t.type === 'reset') resetsCount++;
      else if (t.type === 'activation') {
        activationCount++;
        totalActivationFeesUSD += amtUSD;
        totalActivationFeesEUR += amtEUR;
      }
    }
  });

  const totalGrossIncomeUSD = totalPayoutsUSD;
  const totalGrossIncomeEUR = totalPayoutsEUR;

  // Filter manual deductible expenses
  const filteredManualExpenses = deductibleExpenses.filter(e => {
    if (!e.date) return false;
    const expDate = e.date.split('T')[0];
    if (startDate && expDate < startDate) return false;
    if (endDate && expDate > endDate) return false;
    return true;
  });

  let totalManualExpensesUSD = 0;
  let totalManualExpensesEUR = 0;
  filteredManualExpenses.forEach(e => {
    totalManualExpensesUSD += (Number(e.amount) || 0);
    totalManualExpensesEUR += getDeductibleEurAmount(e, eurusdRate);
  });

  const totalDeductiblesUSD = totalFundingPurchasesUSD + totalManualExpensesUSD;
  const totalDeductiblesEUR = totalFundingPurchasesEUR + totalManualExpensesEUR;

  const netTaxableAmountUSD = totalGrossIncomeUSD - totalDeductiblesUSD;
  const netTaxableAmountEUR = totalGrossIncomeEUR - totalDeductiblesEUR;

  const taxableBaseUSD = Math.max(0, netTaxableAmountUSD);
  const taxableBaseEUR = Math.max(0, netTaxableAmountEUR);

  // Progressive Tax calculation (Spanish tax brackets are officially evaluated on EUR base)
  const stateTaxResultEUR = calculateMarginalTax(taxableBaseEUR, STATE_TAX_BRACKETS);
  const autonomicTaxResultEUR = calculateMarginalTax(taxableBaseEUR, VALENCIANA_TAX_BRACKETS);

  const totalTaxEUR = stateTaxResultEUR.tax + autonomicTaxResultEUR.tax;
  const netIncomeEUR = Number((netTaxableAmountEUR - totalTaxEUR).toFixed(2));
  const effectiveTaxRate = taxableBaseEUR > 0 ? (totalTaxEUR / taxableBaseEUR) * 100 : 0;

  // Also create USD equivalent of taxes based on effective rate or proportional conversion
  const stateTaxResultUSD = {
    tax: Number((stateTaxResultEUR.tax * (Number(eurusdRate) || 1.1583)).toFixed(2)),
    details: stateTaxResultEUR.details.map(d => ({
      ...d,
      tax: Number((d.tax * (Number(eurusdRate) || 1.1583)).toFixed(2))
    }))
  };
  const autonomicTaxResultUSD = {
    tax: Number((autonomicTaxResultEUR.tax * (Number(eurusdRate) || 1.1583)).toFixed(2)),
    details: autonomicTaxResultEUR.details.map(d => ({
      ...d,
      tax: Number((d.tax * (Number(eurusdRate) || 1.1583)).toFixed(2))
    }))
  };
  const totalTaxUSD = stateTaxResultUSD.tax + autonomicTaxResultUSD.tax;
  const netIncomeUSD = Number((netTaxableAmountUSD - totalTaxUSD).toFixed(2));

  const platformSummary = Object.entries(platformMap)
    .map(([platform, data]) => ({ platform, amount: data.usd, amount_eur: data.eur }))
    .sort((a, b) => b.amount - a.amount);

  return {
    filteredTransactions,
    payouts,
    fundingPurchases,
    filteredManualExpenses,
    totalGrossIncome: totalGrossIncomeUSD,
    totalGrossIncome_eur: totalGrossIncomeEUR,
    totalPayouts: totalPayoutsUSD,
    totalPayouts_eur: totalPayoutsEUR,
    totalFundingPurchases: totalFundingPurchasesUSD,
    totalFundingPurchases_eur: totalFundingPurchasesEUR,
    totalActivationFees: totalActivationFeesUSD,
    totalActivationFees_eur: totalActivationFeesEUR,
    evaluationsCount,
    resetsCount,
    activationCount,
    totalManualExpenses: totalManualExpensesUSD,
    totalManualExpenses_eur: totalManualExpensesEUR,
    totalDeductibles: totalDeductiblesUSD,
    totalDeductibles_eur: totalDeductiblesEUR,
    taxableBase: taxableBaseUSD,
    taxableBase_eur: taxableBaseEUR,
    netTaxableAmount: netTaxableAmountUSD,
    netTaxableAmount_eur: netTaxableAmountEUR,
    stateTaxResult: stateTaxResultUSD,
    stateTaxResult_eur: stateTaxResultEUR,
    autonomicTaxResult: autonomicTaxResultUSD,
    autonomicTaxResult_eur: autonomicTaxResultEUR,
    totalTax: totalTaxUSD,
    totalTax_eur: totalTaxEUR,
    netIncome: netIncomeUSD,
    netIncome_eur: netIncomeEUR,
    effectiveTaxRate,
    platformSummary
  };
}
