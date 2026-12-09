/**
 * High-performance formatters with cached Intl formatters
 */

const usdFormatter = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const eurFormatter = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const standardDateFormatter = new Intl.DateTimeFormat('es-ES', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
});

const shortDateFormatter = new Intl.DateTimeFormat('es-ES', {
  month: 'short',
  day: 'numeric',
});

/**
 * Returns local calendar date string as YYYY-MM-DD (avoids UTC day-shift)
 */
export function getLocalTodayYMD(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parses date-only strings (YYYY-MM-DD) as local midnight instead of UTC midnight,
 * preventing off-by-one-day shifts in timezones west of UTC.
 */
export function parseLocalDate(dateInput) {
  if (dateInput instanceof Date) return new Date(dateInput.getTime());
  if (typeof dateInput === 'string') {
    const trimmed = dateInput.trim();
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
    if (match) {
      return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    }
  }
  return new Date(dateInput);
}

/**
 * Helper to compute or retrieve the exact EUR amount for a transaction
 * using its saved amount_eur or saved exchange_rate, falling back to account or global rate.
 */
export function getTransactionEurAmount(tx, accountLookup = null, fallbackRate = 1.1583) {
  if (!tx) return 0;
  if (tx.amount_eur !== undefined && tx.amount_eur !== null && !isNaN(Number(tx.amount_eur)) && Number(tx.amount_eur) > 0) {
    return Number(tx.amount_eur);
  }
  const amt = Number(tx.amount) || 0;
  let rate = Number(tx.exchange_rate);
  if (!rate || isNaN(rate) || rate <= 0) {
    if (accountLookup) {
      const acc = typeof accountLookup.get === 'function' ? accountLookup.get(tx.account_id) : accountLookup[tx.account_id];
      if (acc && acc.exchange_rate) rate = Number(acc.exchange_rate);
    }
  }
  if (!rate || isNaN(rate) || rate <= 0) {
    rate = Number(fallbackRate) || (typeof window !== 'undefined' && window.__EURUSD_RATE__) || Number(import.meta.env?.VITE_EURUSD_RATE) || 1.1583;
  }
  return Number((amt / rate).toFixed(2));
}

/**
 * Helper to compute or retrieve the exact EUR initial cost for an account
 */
export function getAccountCostEur(acc, fallbackRate = 1.1583) {
  if (!acc) return 0;
  const cost = Number(acc.cost) || 0;
  if (cost <= 0) return 0;
  const rate = Number(acc.exchange_rate) || Number(fallbackRate) || (typeof window !== 'undefined' && window.__EURUSD_RATE__) || Number(import.meta.env?.VITE_EURUSD_RATE) || 1.1583;
  return Number((cost / rate).toFixed(2));
}

/**
 * Helper to compute or retrieve the exact EUR amount for a deductible expense
 */
export function getDeductibleEurAmount(exp, fallbackRate = 1.1583) {
  if (!exp) return 0;
  if (exp.amount_eur !== undefined && exp.amount_eur !== null && !isNaN(Number(exp.amount_eur)) && Number(exp.amount_eur) > 0) {
    return Number(exp.amount_eur);
  }
  const amt = Number(exp.amount) || 0;
  const rate = Number(exp.exchange_rate) || Number(fallbackRate) || (typeof window !== 'undefined' && window.__EURUSD_RATE__) || Number(import.meta.env?.VITE_EURUSD_RATE) || 1.1583;
  return Number((amt / rate).toFixed(2));
}

/**
 * Primary dual-currency formatter:
 * Takes the precalculated/pre-summed USD and EUR amounts and formats according to active currency
 */
export function formatAmount(usdAmount, eurAmount, hideValues = false, currency = 'USD') {
  if (hideValues) {
    return '•••••';
  }
  if (currency === 'EUR') {
    const num = eurAmount !== undefined && eurAmount !== null && !isNaN(Number(eurAmount))
      ? Number(eurAmount)
      : (Number(usdAmount) || 0) / ((typeof window !== 'undefined' && window.__EURUSD_RATE__) || Number(import.meta.env?.VITE_EURUSD_RATE) || 1.1583);
    return eurFormatter.format(num);
  }
  const num = Number(usdAmount) || 0;
  const formatted = usdFormatter.format(num);
  return formatted.replace('US$', '$').replace('USD', '$');
}

/**
 * Format currency with privacy toggle support and immutable transaction rate support
 */
export function formatCurrency(amount, hideValues = false, currency = 'USD', customRate = null) {
  if (hideValues) {
    return '•••••';
  }
  let num = Number(amount) || 0;
  if (currency === 'EUR') {
    if (customRate === true || customRate === 'already_eur') {
      return eurFormatter.format(num);
    }
    const rate = Number(customRate) || (typeof window !== 'undefined' && window.__EURUSD_RATE__) || Number(import.meta.env?.VITE_EURUSD_RATE) || 1.1583;
    num = num / rate;
    return eurFormatter.format(num);
  }

  const formatted = usdFormatter.format(num);
  return formatted.replace('US$', '$').replace('USD', '$');
}

/**
 * Format standard date
 */
export function formatDate(dateString) {
  if (!dateString) return '-';
  const d = parseLocalDate(dateString);
  if (isNaN(d.getTime())) return dateString;
  return standardDateFormatter.format(d);
}

/**
 * Format short date (day and month)
 */
export function formatShortDate(dateString) {
  if (!dateString) return '-';
  const d = parseLocalDate(dateString);
  if (isNaN(d.getTime())) return dateString;
  return shortDateFormatter.format(d);
}

/**
 * Format relative time ago
 */
export function formatTimeAgo(dateString) {
  if (!dateString) return '';
  const now = new Date();
  const date = parseLocalDate(dateString);
  if (isNaN(date.getTime())) return String(dateString);

  if (typeof dateString === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateString.trim())) {
    const todayYMD = getLocalTodayYMD(now);
    if (dateString.trim() === todayYMD) return 'Hoy';
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffDays = Math.round((todayStart - date) / 86400000);
    if (diffDays <= 0) return 'Hoy';
    if (diffDays < 7) return `${diffDays}d`;
    return standardDateFormatter.format(date);
  }

  const diffMs = now - date;

  if (diffMs < 0) return 'Ahora';

  const diffMinutes = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMinutes < 1) return 'Ahora';
  if (diffMinutes < 60) return `${diffMinutes}m`;
  if (diffHours < 24) return `${diffHours}h`;
  if (diffDays < 7) return `${diffDays}d`;

  return standardDateFormatter.format(date);
}

/**
 * Format percentage
 */
export function formatPercentage(ratio) {
  const num = Number(ratio) || 0;
  return `${(num * 100).toFixed(1)}%`;
}
