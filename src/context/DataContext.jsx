import React, { createContext, useContext, useState, useEffect, useMemo, useRef } from 'react';
import {
  initialCompanies,
  initialAccounts,
  initialTransactions,
  initialUserData
} from '../data/initialData';
import { calculateIndicators, calculateCompanyStatistics } from '../utils/calculator';
import { getTransactionEurAmount, getLocalTodayYMD } from '../utils/formatters';
import { useAuth } from './AuthContext';
import api, { isTauriRuntime } from '../services/api';
import {
  DEFAULT_PAGE_WIDGETS,
  DEFAULT_SIDEBAR_ORDER,
  DEFAULT_HEADER_ACTIONS_ORDER,
  normalizePageLayouts,
  normalizeOrderList
} from '../utils/layoutDefaults';

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const { user } = useAuth();

  // 1. Initial State from localStorage (instant cache)
  const [accounts, setAccounts] = useState(() => {
    const saved = localStorage.getItem('tracker_accounts');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return initialAccounts;
  });

  const [transactions, setTransactions] = useState(() => {
    const saved = localStorage.getItem('tracker_transactions');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return initialTransactions;
  });

  const [companies, setCompanies] = useState(() => {
    const saved = localStorage.getItem('tracker_companies');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return initialCompanies;
  });

  const [hideValues, setHideValues] = useState(() => {
    return localStorage.getItem('tracker_hide_values') === 'true';
  });

  const [theme, setThemeState] = useState(() => {
    return localStorage.getItem('tracker_theme') || 'dark';
  });

  const [currency, setCurrencyState] = useState(() => {
    return localStorage.getItem('tracker_currency') || 'USD';
  });

  const [accentColor, setAccentColorState] = useState(() => {
    return localStorage.getItem('tracker_accent_color') || 'purple';
  });

  // Page Layouts (widgets order per page)
  const [pageLayouts, setPageLayoutsState] = useState(() => {
    const saved = localStorage.getItem('tracker_page_layouts');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return normalizePageLayouts(parsed);
      } catch (e) {}
    }
    return normalizePageLayouts(DEFAULT_PAGE_WIDGETS);
  });

  // Hidden Widgets per page
  const [pageHidden, setPageHiddenState] = useState(() => {
    const saved = localStorage.getItem('tracker_page_hidden');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return {
      dashboard: [],
      accounts: [],
      activity: [],
      monthly_pnl: [],
      ranking: [],
      taxation: []
    };
  });

  // Sidebar navigation order & hidden
  const [sidebarOrder, setSidebarOrderState] = useState(() => {
    const saved = localStorage.getItem('tracker_sidebar_order');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return normalizeOrderList(parsed, DEFAULT_SIDEBAR_ORDER);
        }
      } catch (e) {}
    }
    return DEFAULT_SIDEBAR_ORDER;
  });

  const [sidebarHidden, setSidebarHiddenState] = useState(() => {
    const saved = localStorage.getItem('tracker_sidebar_hidden');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {}
    }
    return [];
  });

  // Header actions order & hidden
  const [headerActionsOrder, setHeaderActionsOrderState] = useState(() => {
    const saved = localStorage.getItem('tracker_header_actions_order');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return normalizeOrderList(parsed, DEFAULT_HEADER_ACTIONS_ORDER);
        }
      } catch (e) {}
    }
    return DEFAULT_HEADER_ACTIONS_ORDER;
  });

  const [headerActionsHidden, setHeaderActionsHiddenState] = useState(() => {
    const saved = localStorage.getItem('tracker_header_actions_hidden');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {}
    }
    return [];
  });

  // Backwards compatibility shortcuts for dashboard
  const dashboardWidgets = pageLayouts.dashboard || DEFAULT_PAGE_WIDGETS.dashboard;
  const hiddenWidgets = pageHidden.dashboard || [];

  const [isEditingDashboard, setIsEditingDashboard] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isBootstrapped, setIsBootstrapped] = useState(false);

  const [eurusdRate, setEurusdRateState] = useState(() => {
    const saved = localStorage.getItem('tracker_eurusd_rate');
    if (saved) {
      const parsed = Number(saved);
      if (!isNaN(parsed) && parsed > 0) {
        if (typeof window !== 'undefined') window.__EURUSD_RATE__ = parsed;
        return parsed;
      }
    }
    const initial = Number(import.meta.env.VITE_EURUSD_RATE) || 1.1583;
    if (typeof window !== 'undefined') window.__EURUSD_RATE__ = initial;
    return initial;
  });
  const [rateLastUpdated, setRateLastUpdated] = useState(() => new Date().toLocaleTimeString());

  const [dateRange, setDateRangeState] = useState({
    preset: 'all',
    startDate: null,
    endDate: null,
    label: 'Todos los periodos'
  });

  const [deductibleExpenses, setDeductibleExpenses] = useState(() => {
    const saved = localStorage.getItem('tracker_deductibles');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return [];
  });

  // Refs for synchronous access in callbacks (prevents StrictMode side effects inside state updaters)
  const accountsRef = useRef(accounts);
  const transactionsRef = useRef(transactions);
  useEffect(() => { accountsRef.current = accounts; }, [accounts]);
  useEffect(() => { transactionsRef.current = transactions; }, [transactions]);

  // Preserve initial localStorage snapshot before SQLite bootstrap runs (so v1 local data isn't wiped before migration)
  const initialLocalSnapshotRef = useRef({
    accounts,
    transactions,
    companies,
    deductibleExpenses
  });

  // 2. Synchronize with local database on initial mount
  useEffect(() => {
    let isMounted = true;
    api.getBootstrap()
      .then(async (data) => {
        if (!isMounted || !data) return;

        const isDbEmpty =
          (!Array.isArray(data.accounts) || data.accounts.length === 0) &&
          (!Array.isArray(data.transactions) || data.transactions.length === 0) &&
          (!Array.isArray(data.deductibleExpenses) || data.deductibleExpenses.length === 0);

        const localSnap = initialLocalSnapshotRef.current;
        const hasLocalData =
          (Array.isArray(localSnap.accounts) && localSnap.accounts.length > 0) ||
          (Array.isArray(localSnap.transactions) && localSnap.transactions.length > 0) ||
          (Array.isArray(localSnap.deductibleExpenses) && localSnap.deductibleExpenses.length > 0);

        if (isDbEmpty && hasLocalData) {
          try {
            const migrated = await api.importData({
              accounts: localSnap.accounts || [],
              transactions: localSnap.transactions || [],
              companies: localSnap.companies || [],
              deductibleExpenses: localSnap.deductibleExpenses || []
            });
            if (!isMounted) return;
            if (migrated) {
              if (Array.isArray(migrated.accounts)) setAccounts(migrated.accounts);
              if (Array.isArray(migrated.transactions)) setTransactions(migrated.transactions);
              if (Array.isArray(migrated.companies)) setCompanies(migrated.companies);
              if (Array.isArray(migrated.deductibleExpenses)) setDeductibleExpenses(migrated.deductibleExpenses);
            }
          } catch {
            // Keep existing local state if automatic import is unavailable
          }
        } else {
          if (Array.isArray(data.accounts)) setAccounts(data.accounts);
          if (Array.isArray(data.transactions)) setTransactions(data.transactions);
          if (Array.isArray(data.companies)) setCompanies(data.companies);
          if (Array.isArray(data.deductibleExpenses)) setDeductibleExpenses(data.deductibleExpenses);
        }

        if (data.settings) {
          if (data.settings.theme) setThemeState(data.settings.theme);
          if (data.settings.currency) setCurrencyState(data.settings.currency);
          if (data.settings.accent_color) setAccentColorState(data.settings.accent_color);
          if (data.settings.hide_values !== undefined) setHideValues(data.settings.hide_values === 'true' || data.settings.hide_values === true);
          if (data.settings.eurusd_rate) {
            const r = Number(data.settings.eurusd_rate);
            if (!isNaN(r) && r > 0) {
              setEurusdRateState(r);
              if (typeof window !== 'undefined') window.__EURUSD_RATE__ = r;
            }
          }
          if (data.settings.page_layouts) {
            setPageLayoutsState(prev => normalizePageLayouts({ ...prev, ...data.settings.page_layouts }));
          }
          if (data.settings.page_hidden) {
            setPageHiddenState(prev => ({ ...prev, ...data.settings.page_hidden }));
          }
          if (Array.isArray(data.settings.sidebar_order)) {
            setSidebarOrderState(normalizeOrderList(data.settings.sidebar_order, DEFAULT_SIDEBAR_ORDER));
          }
          if (Array.isArray(data.settings.sidebar_hidden)) {
            setSidebarHiddenState(data.settings.sidebar_hidden);
          }
          if (Array.isArray(data.settings.header_actions_order)) {
            setHeaderActionsOrderState(normalizeOrderList(data.settings.header_actions_order, DEFAULT_HEADER_ACTIONS_ORDER));
          }
          if (Array.isArray(data.settings.header_actions_hidden)) {
            setHeaderActionsHiddenState(data.settings.header_actions_hidden);
          }
        }
      })
      .catch((err) => {
        console.warn('[DataContext] Usando caché local mientras inicia el almacenamiento:', err.message);
      })
      .finally(() => {
        if (isMounted) setIsBootstrapped(true);
      });

    return () => { isMounted = false; };
  }, []);

  // 3. Keep local cache in sync
  useEffect(() => {
    localStorage.setItem('tracker_accounts', JSON.stringify(accounts));
  }, [accounts]);

  useEffect(() => {
    localStorage.setItem('tracker_transactions', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem('tracker_companies', JSON.stringify(companies));
  }, [companies]);

  useEffect(() => {
    localStorage.setItem('tracker_deductibles', JSON.stringify(deductibleExpenses));
  }, [deductibleExpenses]);

  useEffect(() => {
    localStorage.setItem('tracker_hide_values', hideValues ? 'true' : 'false');
  }, [hideValues]);

  useEffect(() => {
    localStorage.setItem('tracker_currency', currency);
  }, [currency]);

  useEffect(() => {
    localStorage.setItem('tracker_accent_color', accentColor);
    document.documentElement.setAttribute('data-accent', accentColor);
  }, [accentColor]);

  useEffect(() => {
    localStorage.setItem('tracker_page_layouts', JSON.stringify(pageLayouts));
  }, [pageLayouts]);

  useEffect(() => {
    localStorage.setItem('tracker_page_hidden', JSON.stringify(pageHidden));
  }, [pageHidden]);

  useEffect(() => {
    localStorage.setItem('tracker_sidebar_order', JSON.stringify(sidebarOrder));
  }, [sidebarOrder]);

  useEffect(() => {
    localStorage.setItem('tracker_sidebar_hidden', JSON.stringify(sidebarHidden));
  }, [sidebarHidden]);

  useEffect(() => {
    localStorage.setItem('tracker_header_actions_order', JSON.stringify(headerActionsOrder));
  }, [headerActionsOrder]);

  useEffect(() => {
    localStorage.setItem('tracker_header_actions_hidden', JSON.stringify(headerActionsHidden));
  }, [headerActionsHidden]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
    }
    localStorage.setItem('tracker_theme', theme);
  }, [theme]);

  // Set EUR/USD rate
  const setEurusdRate = React.useCallback((newRate) => {
    const rateNum = Number(newRate);
    if (!isNaN(rateNum) && rateNum > 0) {
      setEurusdRateState(rateNum);
      localStorage.setItem('tracker_eurusd_rate', rateNum.toString());
      if (typeof window !== 'undefined') window.__EURUSD_RATE__ = rateNum;
      setRateLastUpdated(new Date().toLocaleTimeString());
      api.updateSettings({ eurusd_rate: rateNum }).catch(() => {});
    }
  }, []);

  const fetchLiveRate = React.useCallback(async () => {
    try {
      const res = await fetch('https://open.er-api.com/v6/latest/EUR');
      if (res.ok) {
        const data = await res.json();
        if (data?.rates?.USD) {
          const liveRate = Number(data.rates.USD);
          setEurusdRateState(liveRate);
          localStorage.setItem('tracker_eurusd_rate', liveRate.toString());
          if (typeof window !== 'undefined') window.__EURUSD_RATE__ = liveRate;
          setRateLastUpdated(new Date().toLocaleTimeString());
          api.updateSettings({ eurusd_rate: liveRate }).catch(() => {});
          return liveRate;
        }
      }
    } catch (e) {
      // Fallback
    }
    return null;
  }, []);

  // Recalculate indicators
  const indicators = useMemo(() => {
    return calculateIndicators(accounts, transactions, dateRange.startDate, dateRange.endDate, eurusdRate);
  }, [accounts, transactions, dateRange.startDate, dateRange.endDate, eurusdRate]);

  // Recalculate company statistics
  const companyStats = useMemo(() => {
    return calculateCompanyStatistics(companies, accounts, transactions, dateRange.startDate, dateRange.endDate, eurusdRate);
  }, [companies, accounts, transactions, dateRange.startDate, dateRange.endDate, eurusdRate]);

  // Compute activity history
  const recentActivity = useMemo(() => {
    const companyLookup = new Map();
    companies.forEach(c => companyLookup.set(c.id, c.name));

    const accountLookup = new Map();
    accounts.forEach(a => accountLookup.set(a.id, a));

    const filteredTxs = transactions.filter(t => {
      const rawDate = t.date || t.created_at;
      if (!rawDate) return !dateRange.startDate && !dateRange.endDate;
      const txDate = rawDate.split('T')[0];
      if (dateRange.startDate && txDate < dateRange.startDate) return false;
      if (dateRange.endDate && txDate > dateRange.endDate) return false;
      return true;
    });

    const txActivities = filteredTxs.map(tx => {
      const acc = accountLookup.get(tx.account_id);
      const compName = acc ? (companyLookup.get(acc.company_id) || 'Prop Firm') : 'Prop Firm';
      const effectiveRate = tx.exchange_rate || (acc ? acc.exchange_rate : null) || eurusdRate || 1.1583;
      const effectiveEur = getTransactionEurAmount(tx, accountLookup, eurusdRate);

      return {
        activity_id: tx.id,
        account_id: tx.account_id,
        activity_type: tx.type,
        activity_amount: Number(tx.amount) || 0,
        fee: Number(tx.fee) || 0,
        activity_date: tx.date || tx.created_at,
        activity_created_at: tx.created_at || tx.date,
        account_name: acc ? acc.name : 'Cuenta',
        account_type: acc ? acc.type : 'evaluation',
        account_state: acc ? acc.state : 'in_progress',
        company_name: compName,
        receipt_url: tx.receipt_url || null,
        payout_platform: tx.payout_platform || null,
        exchange_rate: effectiveRate,
        amount_eur: effectiveEur,
        raw_transaction: tx
      };
    });

    // Detect accounts that already have an explicit activation transaction
    const accountsWithActivationTx = new Set(
      transactions.filter(t => t.type === 'activation').map(t => t.account_id)
    );

    // Complement with any activated account (type === 'live' or pass_date) that doesn't have an explicit activation transaction
    const activatedAccountActivities = [];
    accounts.forEach(acc => {
      if ((acc.type === 'live' || acc.pass_date) && !accountsWithActivationTx.has(acc.id)) {
        const actDate = acc.pass_date || acc.created_at || new Date().toISOString();
        const txDate = actDate.split('T')[0];
        if (dateRange.startDate && txDate < dateRange.startDate) return;
        if (dateRange.endDate && txDate > dateRange.endDate) return;

        const compName = companyLookup.get(acc.company_id) || 'Prop Firm';
        const effectiveRate = Number(acc.exchange_rate) || Number(eurusdRate) || 1.1583;

        activatedAccountActivities.push({
          activity_id: `activation_acc_${acc.id}`,
          account_id: acc.id,
          activity_type: 'activation',
          activity_amount: 0,
          fee: 0,
          activity_date: actDate,
          activity_created_at: acc.created_at || actDate,
          account_name: acc.name,
          account_type: acc.type,
          account_state: acc.state,
          company_name: compName,
          receipt_url: null,
          payout_platform: null,
          exchange_rate: effectiveRate,
          amount_eur: 0,
          is_account_activation: true,
          raw_account: acc
        });
      }
    });

    const combined = [...txActivities, ...activatedAccountActivities];
    return combined.sort((a, b) => new Date(b.activity_date || b.activity_created_at) - new Date(a.activity_date || a.activity_created_at));
  }, [transactions, accounts, companies, dateRange.startDate, dateRange.endDate, eurusdRate]);

  // Layout Management Actions
  const setPageLayout = React.useCallback((pageKey, newOrder) => {
    setPageLayoutsState(prev => {
      const next = { ...prev, [pageKey]: newOrder };
      localStorage.setItem('tracker_page_layouts', JSON.stringify(next));
      api.updateSettings({ page_layouts: next }).catch(() => {});
      return next;
    });
  }, []);

  const togglePageWidgetVisibility = React.useCallback((pageKey, widgetId) => {
    setPageHiddenState(prev => {
      const list = prev[pageKey] || [];
      const nextList = list.includes(widgetId) ? list.filter(id => id !== widgetId) : [...list, widgetId];
      const next = { ...prev, [pageKey]: nextList };
      localStorage.setItem('tracker_page_hidden', JSON.stringify(next));
      api.updateSettings({ page_hidden: next }).catch(() => {});
      return next;
    });
  }, []);

  const resetPageLayout = React.useCallback((pageKey) => {
    if (DEFAULT_PAGE_WIDGETS[pageKey]) {
      setPageLayout(pageKey, DEFAULT_PAGE_WIDGETS[pageKey]);
      setPageHiddenState(prev => {
        const next = { ...prev, [pageKey]: [] };
        localStorage.setItem('tracker_page_hidden', JSON.stringify(next));
        api.updateSettings({ page_hidden: next }).catch(() => {});
        return next;
      });
    }
  }, [setPageLayout]);

  const setSidebarOrder = React.useCallback((newOrder) => {
    setSidebarOrderState(newOrder);
    localStorage.setItem('tracker_sidebar_order', JSON.stringify(newOrder));
    api.updateSettings({ sidebar_order: newOrder }).catch(() => {});
  }, []);

  const toggleSidebarItemVisibility = React.useCallback((itemId) => {
    setSidebarHiddenState(prev => {
      const next = prev.includes(itemId) ? prev.filter(id => id !== itemId) : [...prev, itemId];
      localStorage.setItem('tracker_sidebar_hidden', JSON.stringify(next));
      api.updateSettings({ sidebar_hidden: next }).catch(() => {});
      return next;
    });
  }, []);

  const resetSidebarOrder = React.useCallback(() => {
    setSidebarOrderState(DEFAULT_SIDEBAR_ORDER);
    setSidebarHiddenState([]);
    localStorage.setItem('tracker_sidebar_order', JSON.stringify(DEFAULT_SIDEBAR_ORDER));
    localStorage.setItem('tracker_sidebar_hidden', JSON.stringify([]));
    api.updateSettings({ sidebar_order: DEFAULT_SIDEBAR_ORDER, sidebar_hidden: [] }).catch(() => {});
  }, []);

  const setHeaderActionsOrder = React.useCallback((newOrder) => {
    setHeaderActionsOrderState(newOrder);
    localStorage.setItem('tracker_header_actions_order', JSON.stringify(newOrder));
    api.updateSettings({ header_actions_order: newOrder }).catch(() => {});
  }, []);

  const toggleHeaderActionVisibility = React.useCallback((actionId) => {
    setHeaderActionsHiddenState(prev => {
      const next = prev.includes(actionId) ? prev.filter(id => id !== actionId) : [...prev, actionId];
      localStorage.setItem('tracker_header_actions_hidden', JSON.stringify(next));
      api.updateSettings({ header_actions_hidden: next }).catch(() => {});
      return next;
    });
  }, []);

  const resetHeaderActions = React.useCallback(() => {
    setHeaderActionsOrderState(DEFAULT_HEADER_ACTIONS_ORDER);
    setHeaderActionsHiddenState([]);
    localStorage.setItem('tracker_header_actions_order', JSON.stringify(DEFAULT_HEADER_ACTIONS_ORDER));
    localStorage.setItem('tracker_header_actions_hidden', JSON.stringify([]));
    api.updateSettings({ header_actions_order: DEFAULT_HEADER_ACTIONS_ORDER, header_actions_hidden: [] }).catch(() => {});
  }, []);

  const resetAllLayouts = React.useCallback(() => {
    setPageLayoutsState(DEFAULT_PAGE_WIDGETS);
    setPageHiddenState({
      dashboard: [],
      accounts: [],
      activity: [],
      monthly_pnl: [],
      ranking: [],
      taxation: []
    });
    setSidebarOrderState(DEFAULT_SIDEBAR_ORDER);
    setSidebarHiddenState([]);
    setHeaderActionsOrderState(DEFAULT_HEADER_ACTIONS_ORDER);
    setHeaderActionsHiddenState([]);

    localStorage.setItem('tracker_page_layouts', JSON.stringify(DEFAULT_PAGE_WIDGETS));
    localStorage.setItem('tracker_page_hidden', JSON.stringify({}));
    localStorage.setItem('tracker_sidebar_order', JSON.stringify(DEFAULT_SIDEBAR_ORDER));
    localStorage.setItem('tracker_sidebar_hidden', JSON.stringify([]));
    localStorage.setItem('tracker_header_actions_order', JSON.stringify(DEFAULT_HEADER_ACTIONS_ORDER));
    localStorage.setItem('tracker_header_actions_hidden', JSON.stringify([]));

    api.updateSettings({
      page_layouts: DEFAULT_PAGE_WIDGETS,
      page_hidden: {},
      sidebar_order: DEFAULT_SIDEBAR_ORDER,
      sidebar_hidden: [],
      header_actions_order: DEFAULT_HEADER_ACTIONS_ORDER,
      header_actions_hidden: []
    }).catch(() => {});
  }, []);

  // Dashboard-specific convenience wrappers
  const setDashboardWidgets = React.useCallback((newWidgets) => {
    setPageLayout('dashboard', newWidgets);
  }, [setPageLayout]);

  const resetDashboardWidgets = React.useCallback(() => {
    resetPageLayout('dashboard');
  }, [resetPageLayout]);

  const toggleWidgetVisibility = React.useCallback((widgetId) => {
    togglePageWidgetVisibility('dashboard', widgetId);
  }, [togglePageWidgetVisibility]);

  // Context Actions
  const toggleHideValues = React.useCallback(() => {
    setHideValues(prev => {
      const next = !prev;
      api.updateSettings({ hide_values: next ? 'true' : 'false' }).catch(() => {});
      return next;
    });
  }, []);

  const setTheme = React.useCallback((newTheme) => {
    setThemeState(newTheme);
    api.updateSettings({ theme: newTheme }).catch(() => {});
  }, []);

  const setCurrency = React.useCallback((newCurrency) => {
    setCurrencyState(newCurrency);
    api.updateSettings({ currency: newCurrency }).catch(() => {});
  }, []);

  const setAccentColor = React.useCallback((newColor) => {
    setAccentColorState(newColor);
    api.updateSettings({ accent_color: newColor }).catch(() => {});
  }, []);

  const setDateFilter = React.useCallback((preset, startDate = null, endDate = null, customLabel = null) => {
    let label = customLabel || 'Todos los periodos';
    const now = new Date();

    const toLocalYMD = (d) => {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    if (preset === 'today') {
      const todayStr = toLocalYMD(now);
      startDate = todayStr;
      endDate = todayStr;
      label = 'Hoy';
    } else if (preset === '7d') {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
      startDate = toLocalYMD(d);
      endDate = toLocalYMD(now);
      label = 'Últimos 7 días';
    } else if (preset === 'month') {
      const year = now.getFullYear();
      const month = now.getMonth();
      const lastDay = new Date(year, month + 1, 0).getDate();
      startDate = `${year}-${String(month + 1).padStart(2, '0')}-01`;
      endDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
      label = 'Este Mes';
    } else if (preset === 'last_month') {
      const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const year = prev.getFullYear();
      const month = prev.getMonth();
      const lastDay = new Date(year, month + 1, 0).getDate();
      startDate = `${year}-${String(month + 1).padStart(2, '0')}-01`;
      endDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
      label = 'Mes Pasado';
    } else if (preset === 'year') {
      startDate = `${now.getFullYear()}-01-01`;
      endDate = `${now.getFullYear()}-12-31`;
      label = `Este Año (${now.getFullYear()})`;
    } else if (preset === '12m') {
      const d = new Date(now.getFullYear(), now.getMonth() - 11, 1);
      startDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
      endDate = toLocalYMD(now);
      label = 'Últimos 12 meses';
    } else if (preset === 'all') {
      startDate = null;
      endDate = null;
      label = 'Todos los periodos';
    }

    setDateRangeState({ preset, startDate, endDate, label });
  }, []);

  // Add Transaction
  const addTransaction = React.useCallback((txData) => {
    const newTxId = crypto.randomUUID ? crypto.randomUUID() : `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const now = new Date().toISOString();
    const rate = Number(txData.exchange_rate) > 0 ? Number(txData.exchange_rate) : (Number(eurusdRate) || 1.1583);
    const amountNum = Number(txData.amount) || 0;
    const feeNum = Number(txData.fee) || 0;
    const hasExplicitEur =
      txData.amount_eur !== undefined &&
      txData.amount_eur !== null &&
      Number.isFinite(Number(txData.amount_eur)) &&
      (Number(txData.amount_eur) > 0 || amountNum === 0);
    const amountEurNum = hasExplicitEur
      ? Number(Number(txData.amount_eur).toFixed(2))
      : Number((amountNum / rate).toFixed(2));

    const newTx = {
      id: newTxId,
      account_id: txData.account_id,
      user_id: user?.id || initialUserData.id,
      type: txData.type,
      amount: amountNum,
      fee: feeNum,
      date: txData.date || now,
      created_at: now,
      receipt_url: txData.receipt_url || null,
      payout_platform: txData.payout_platform || null,
      exchange_rate: rate,
      amount_eur: amountEurNum
    };

    setTransactions(prev => [newTx, ...prev]);
    api.createTransaction(newTx).catch(() => {});
    return newTx;
  }, [user, eurusdRate]);

  // Add Account
  const addAccount = React.useCallback((accountData, initialCost = 0, initialDate = null, customExchangeRate = null) => {
    const newId = crypto.randomUUID ? crypto.randomUUID() : `acc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const createdAt = initialDate || new Date().toISOString();
    const rate = Number(customExchangeRate) || Number(accountData.exchange_rate) || Number(eurusdRate) || 1.1583;
    const parsedSize = Number(accountData.size) > 0 ? Number(accountData.size) : 50000;
    const parsedInitialBalance =
      accountData.initial_balance !== undefined && accountData.initial_balance !== null && accountData.initial_balance !== '' && Number.isFinite(Number(accountData.initial_balance))
        ? Number(accountData.initial_balance)
        : parsedSize;
    const parsedCurrentBalance =
      accountData.current_balance !== undefined && accountData.current_balance !== null && accountData.current_balance !== '' && Number.isFinite(Number(accountData.current_balance))
        ? Number(accountData.current_balance)
        : parsedInitialBalance;

    const newAccount = {
      id: newId,
      user_id: user?.id || initialUserData.id,
      name: accountData.name,
      company_id: accountData.company_id,
      type: accountData.type || 'evaluation',
      state: accountData.state || 'in_progress',
      size: parsedSize,
      initial_balance: parsedInitialBalance,
      current_balance: parsedCurrentBalance,
      cost: Number(initialCost) || 0,
      currency: accountData.currency || 'USD',
      exchange_rate: rate,
      date: initialDate || createdAt.split('T')[0],
      created_at: createdAt
    };

    setAccounts(prev => [newAccount, ...prev]);
    api.createAccount(newAccount).catch(() => {});

    if (Number(initialCost) > 0) {
      const newTxId = crypto.randomUUID ? crypto.randomUUID() : `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const amountNum = Number(initialCost);
      const amountEurNum = Number((amountNum / rate).toFixed(2));

      const newTx = {
        id: newTxId,
        account_id: newId,
        user_id: user?.id || initialUserData.id,
        type: accountData.type === 'live' ? 'activation' : 'evaluation',
        amount: amountNum,
        date: createdAt.split('T')[0],
        created_at: createdAt,
        receipt_url: null,
        exchange_rate: rate,
        amount_eur: amountEurNum
      };
      setTransactions(prev => [newTx, ...prev]);
      api.createTransaction(newTx).catch(() => {});
    }

    return newAccount;
  }, [user, eurusdRate]);

  // Update Account
  const updateAccount = React.useCallback((accountId, updates) => {
    const existingAcc = accountsRef.current.find(a => a.id === accountId);
    const currentTxs = transactionsRef.current;

    setAccounts(prev => prev.map(a => a.id === accountId ? { ...a, ...updates } : a));

    const costChanged = updates.cost !== undefined;
    const dateChanged = Boolean(updates.date || updates.created_at);
    const rateChanged =
      updates.exchange_rate !== undefined &&
      updates.exchange_rate !== null &&
      Number(updates.exchange_rate) > 0 &&
      Number(updates.exchange_rate) !== Number(existingAcc?.exchange_rate);

    if (costChanged || dateChanged || rateChanged) {
      const accountTxs = currentTxs
        .filter(tx => tx.account_id === accountId)
        .sort((a, b) => new Date(a.created_at || a.date || 0) - new Date(b.created_at || b.date || 0));

      const isDirectLive = existingAcc?.type === 'live' && !existingAcc?.pass_date;
      const initTx =
        accountTxs.find(tx => tx.type === 'evaluation') ||
        (isDirectLive ? accountTxs.find(tx => tx.type === 'activation') : null);

      const targetDate = (
        updates.date ||
        updates.created_at ||
        existingAcc?.date ||
        existingAcc?.created_at ||
        getLocalTodayYMD()
      ).split('T')[0];

      const targetRate =
        Number(updates.exchange_rate) > 0
          ? Number(updates.exchange_rate)
          : (Number(initTx?.exchange_rate) || Number(existingAcc?.exchange_rate) || Number(eurusdRate) || 1.1583);

      if (initTx) {
        const targetAmt = costChanged ? Number(updates.cost) || 0 : Number(initTx.amount) || 0;
        if (costChanged && targetAmt <= 0) {
          setTransactions(prev => prev.filter(tx => tx.id !== initTx.id));
          api.deleteTransaction(initTx.id).catch(() => {});
        } else {
          const txPatch = {
            amount: targetAmt,
            exchange_rate: targetRate,
            amount_eur: Number((targetAmt / targetRate).toFixed(2)),
            date: targetDate
          };
          setTransactions(prev => prev.map(tx => tx.id === initTx.id ? { ...tx, ...txPatch } : tx));
          api.updateTransaction(initTx.id, txPatch).catch(() => {});
        }
      } else if (costChanged && Number(updates.cost) > 0) {
        addTransaction({
          account_id: accountId,
          type: isDirectLive ? 'activation' : 'evaluation',
          amount: Number(updates.cost),
          date: targetDate,
          exchange_rate: targetRate
        });
      }
    }

    api.updateAccount(accountId, updates).catch(() => {});
  }, [addTransaction, eurusdRate]);

  // Delete Account
  const deleteAccount = React.useCallback((accountId) => {
    setAccounts(prev => prev.filter(a => a.id !== accountId));
    setTransactions(prev => prev.filter(t => t.account_id !== accountId));
    api.deleteAccount(accountId).catch(() => {});
  }, []);

  // Update Transaction
  const updateTransaction = React.useCallback((txId, updates) => {
    if (typeof txId === 'string' && txId.startsWith('activation_acc_')) {
      const accId = txId.replace('activation_acc_', '');
      const rate = updates.exchange_rate !== undefined && Number(updates.exchange_rate) > 0
        ? Number(updates.exchange_rate)
        : (Number(eurusdRate) || 1.1583);
      const amt = updates.amount !== undefined ? Number(updates.amount) : 0;
      const fee = updates.fee !== undefined ? Number(updates.fee) : 0;
      const amtEur = updates.amount_eur !== undefined ? Number(updates.amount_eur) : Number((amt / rate).toFixed(2));
      const targetDate = updates.date || new Date().toISOString();

      return addTransaction({
        account_id: accId,
        type: 'activation',
        amount: amt,
        fee: fee,
        date: targetDate,
        exchange_rate: rate,
        amount_eur: amtEur
      });
    }

    const existingTx = transactionsRef.current.find(tx => tx.id === txId);
    const rate = updates.exchange_rate !== undefined && Number(updates.exchange_rate) > 0
      ? Number(updates.exchange_rate)
      : (Number(existingTx?.exchange_rate) || Number(eurusdRate) || 1.1583);
    const amt = updates.amount !== undefined ? Number(updates.amount) : (Number(existingTx?.amount) || 0);
    const fee = updates.fee !== undefined ? Number(updates.fee) : (Number(existingTx?.fee) || 0);
    const amtEur = updates.amount_eur !== undefined
      ? Number(updates.amount_eur)
      : Number((amt / rate).toFixed(2));

    const normalizedPatch = {
      ...updates,
      amount: amt,
      fee,
      exchange_rate: rate,
      amount_eur: amtEur
    };

    const updatedTx = existingTx ? { ...existingTx, ...normalizedPatch } : null;
    setTransactions(prev => prev.map(tx => tx.id === txId ? { ...tx, ...normalizedPatch } : tx));
    api.updateTransaction(txId, normalizedPatch).catch(() => {});
    return updatedTx;
  }, [addTransaction, eurusdRate]);

  // Delete Transaction
  const deleteTransaction = React.useCallback((txId) => {
    if (typeof txId === 'string' && txId.startsWith('activation_acc_')) {
      return;
    }
    setTransactions(prev => prev.filter(t => t.id !== txId));
    api.deleteTransaction(txId).catch(() => {});
  }, []);

  // Reset Account Modal Action
  const resetAccount = React.useCallback((accountId, resetFee = 0, date = null, customExchangeRate = null) => {
    const targetDate = date || new Date().toISOString();
    const rate = Number(customExchangeRate) || Number(eurusdRate) || 1.1583;
    const amountNum = Number(resetFee) || 0;

    if (amountNum > 0) {
      addTransaction({
        account_id: accountId,
        type: 'reset',
        amount: amountNum,
        date: targetDate,
        exchange_rate: rate,
        amount_eur: Number((amountNum / rate).toFixed(2))
      });
    }

    updateAccount(accountId, { state: 'in_progress', breach_date: null });
  }, [addTransaction, updateAccount, eurusdRate]);

  // Approve Account
  const approveAccount = React.useCallback((accountId, activationFee = 0, date = null, newName = null, customExchangeRate = null) => {
    const targetDate = date || new Date().toISOString();
    const rate = Number(customExchangeRate) || Number(eurusdRate) || 1.1583;
    const amountNum = Number(activationFee) || 0;
    const existingAcc = accountsRef.current.find(a => a.id === accountId);

    const updates = {
      type: 'live',
      state: 'in_progress',
      pass_date: targetDate,
      breach_date: null
    };
    if (!existingAcc?.exchange_rate) {
      updates.exchange_rate = rate;
    }
    if (newName) updates.name = newName;

    updateAccount(accountId, updates);

    addTransaction({
      account_id: accountId,
      type: 'activation',
      amount: amountNum,
      date: targetDate,
      exchange_rate: rate,
      amount_eur: Number((amountNum / rate).toFixed(2))
    });
  }, [addTransaction, updateAccount, eurusdRate]);

  // Deductibles management
  const addDeductibleExpense = React.useCallback((expense) => {
    const newId = crypto.randomUUID ? crypto.randomUUID() : `ded_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const rate = Number(expense.exchange_rate) || Number(eurusdRate) || 1.1583;
    const amountNum = Number(expense.amount) || 0;
    const amountEurNum = Number(expense.amount_eur) || Number((amountNum / rate).toFixed(2));

    const newExpense = {
      id: newId,
      concept: expense.concept,
      amount: amountNum,
      date: expense.date || new Date().toISOString().split('T')[0],
      exchange_rate: rate,
      amount_eur: amountEurNum
    };
    setDeductibleExpenses(prev => [newExpense, ...prev]);
    api.createDeductible(newExpense).catch(() => {});
    return newExpense;
  }, [eurusdRate]);

  const deleteDeductibleExpense = React.useCallback((id) => {
    setDeductibleExpenses(prev => prev.filter(e => e.id !== id));
    api.deleteDeductible(id).catch(() => {});
  }, []);

  // Reset to original sample data
  const resetToOriginal = React.useCallback(() => {
    api.resetData('sample')
      .then((data) => {
        if (data) {
          setAccounts(data.accounts || []);
          setTransactions(data.transactions || []);
          setCompanies(data.companies || []);
          setDeductibleExpenses(data.deductibleExpenses || []);
        }
      })
      .catch(() => {
        setAccounts(initialAccounts);
        setTransactions(initialTransactions);
        setCompanies(initialCompanies);
        setDeductibleExpenses([]);
      });
  }, []);

  // Clear all data
  const clearAllData = React.useCallback(() => {
    localStorage.removeItem('tracker_legacy_backup');
    api.resetData('clear')
      .then(() => {
        setAccounts([]);
        setTransactions([]);
        setDeductibleExpenses([]);
      })
      .catch(() => {
        setAccounts([]);
        setTransactions([]);
        setDeductibleExpenses([]);
      });
  }, []);

  // Export & Import
  const exportData = React.useCallback(async () => {
    const data = {
      exported_at: new Date().toISOString(),
      user,
      companies,
      accounts,
      transactions,
      deductibleExpenses,
      theme,
      currency,
      accentColor,
      hideValues,
      eurusdRate,
      pageLayouts,
      pageHidden,
      sidebarOrder,
      sidebarHidden,
      headerActionsOrder,
      headerActionsHidden
    };
    const jsonContent = JSON.stringify(data, null, 2);
    const filename = `respaldo_fundtracer_${getLocalTodayYMD()}.json`;

    if (isTauriRuntime()) {
      const saved = await api.saveBackupFile(filename, jsonContent);
      return { saved: Boolean(saved) };
    }

    const blob = new Blob([jsonContent], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    return { saved: true };
  }, [user, companies, accounts, transactions, deductibleExpenses, theme, currency, accentColor, hideValues, eurusdRate, pageLayouts, pageHidden, sidebarOrder, sidebarHidden, headerActionsOrder, headerActionsHidden]);

  const importData = React.useCallback(async (jsonData) => {
    try {
      if (!jsonData || typeof jsonData !== 'object') {
        return { success: false, error: 'El archivo seleccionado no es una copia de seguridad válida.' };
      }

      const normalizedLayouts = jsonData.pageLayouts ? normalizePageLayouts(jsonData.pageLayouts) : undefined;
      const normalizedSidebar = Array.isArray(jsonData.sidebarOrder)
        ? normalizeOrderList(jsonData.sidebarOrder, DEFAULT_SIDEBAR_ORDER)
        : undefined;
      const normalizedHeader = Array.isArray(jsonData.headerActionsOrder)
        ? normalizeOrderList(jsonData.headerActionsOrder, DEFAULT_HEADER_ACTIONS_ORDER)
        : undefined;

      const settingsPayload = {};
      if (jsonData.theme) settingsPayload.theme = jsonData.theme;
      if (jsonData.currency) settingsPayload.currency = jsonData.currency;
      if (jsonData.accentColor) settingsPayload.accent_color = jsonData.accentColor;
      if (jsonData.hideValues !== undefined) settingsPayload.hide_values = jsonData.hideValues ? 'true' : 'false';
      if (Number(jsonData.eurusdRate) > 0) settingsPayload.eurusd_rate = Number(jsonData.eurusdRate);
      if (normalizedLayouts) settingsPayload.page_layouts = normalizedLayouts;
      if (jsonData.pageHidden) settingsPayload.page_hidden = jsonData.pageHidden;
      if (normalizedSidebar) settingsPayload.sidebar_order = normalizedSidebar;
      if (Array.isArray(jsonData.sidebarHidden)) settingsPayload.sidebar_hidden = jsonData.sidebarHidden;
      if (normalizedHeader) settingsPayload.header_actions_order = normalizedHeader;
      if (Array.isArray(jsonData.headerActionsHidden)) settingsPayload.header_actions_hidden = jsonData.headerActionsHidden;

      // Persist to SQLite backend with full replace so stale records do not resurface on reload
      const imported = await api.importData({
        replace: true,
        accounts: Array.isArray(jsonData.accounts) ? jsonData.accounts : [],
        transactions: Array.isArray(jsonData.transactions) ? jsonData.transactions : [],
        companies: Array.isArray(jsonData.companies) ? jsonData.companies : undefined,
        deductibleExpenses: Array.isArray(jsonData.deductibleExpenses) ? jsonData.deductibleExpenses : [],
        settings: settingsPayload
      });

      if (imported) {
        if (Array.isArray(imported.accounts)) setAccounts(imported.accounts);
        if (Array.isArray(imported.transactions)) setTransactions(imported.transactions);
        if (Array.isArray(imported.companies)) setCompanies(imported.companies);
        if (Array.isArray(imported.deductibleExpenses)) setDeductibleExpenses(imported.deductibleExpenses);
      } else {
        if (Array.isArray(jsonData.accounts)) setAccounts(jsonData.accounts);
        if (Array.isArray(jsonData.transactions)) setTransactions(jsonData.transactions);
        if (Array.isArray(jsonData.companies)) setCompanies(jsonData.companies);
        if (Array.isArray(jsonData.deductibleExpenses)) setDeductibleExpenses(jsonData.deductibleExpenses);
      }

      if (jsonData.theme) setThemeState(jsonData.theme);
      if (jsonData.currency) setCurrencyState(jsonData.currency);
      if (jsonData.accentColor) setAccentColorState(jsonData.accentColor);
      if (jsonData.hideValues !== undefined) setHideValues(Boolean(jsonData.hideValues));
      if (Number(jsonData.eurusdRate) > 0) {
        const r = Number(jsonData.eurusdRate);
        setEurusdRateState(r);
        localStorage.setItem('tracker_eurusd_rate', r.toString());
        if (typeof window !== 'undefined') window.__EURUSD_RATE__ = r;
      }
      if (normalizedLayouts) setPageLayoutsState(normalizedLayouts);
      if (jsonData.pageHidden) setPageHiddenState(jsonData.pageHidden);
      if (normalizedSidebar) setSidebarOrderState(normalizedSidebar);
      if (Array.isArray(jsonData.sidebarHidden)) setSidebarHiddenState(jsonData.sidebarHidden);
      if (normalizedHeader) setHeaderActionsOrderState(normalizedHeader);
      if (Array.isArray(jsonData.headerActionsHidden)) setHeaderActionsHiddenState(jsonData.headerActionsHidden);

      return { success: true };
    } catch (e) {
      return { success: false, error: e.message };
    }
  }, []);

  const migrateFromLocalStorage = React.useCallback(async () => {
    try {
      const rawAccounts = localStorage.getItem('tracker_accounts');
      const rawTxs = localStorage.getItem('tracker_transactions');
      const rawComps = localStorage.getItem('tracker_companies');
      const rawDeds = localStorage.getItem('tracker_deductibles');

      let localAccounts = rawAccounts ? JSON.parse(rawAccounts) : [];
      let localTransactions = rawTxs ? JSON.parse(rawTxs) : [];
      let localCompanies = rawComps ? JSON.parse(rawComps) : [];
      let localDeductibles = rawDeds ? JSON.parse(rawDeds) : [];

      if (!localAccounts.length && !localTransactions.length && !localDeductibles.length) {
        const legacyRaw = localStorage.getItem('tracker_legacy_backup');
        if (legacyRaw) {
          const legacy = JSON.parse(legacyRaw);
          localAccounts = Array.isArray(legacy.accounts) ? legacy.accounts : [];
          localTransactions = Array.isArray(legacy.transactions) ? legacy.transactions : [];
          localCompanies = Array.isArray(legacy.companies) ? legacy.companies : [];
          localDeductibles = Array.isArray(legacy.deductibleExpenses) ? legacy.deductibleExpenses : [];
        }
      }

      if (!localAccounts.length && !localTransactions.length && !localDeductibles.length) {
        return { success: false, message: 'No se encontraron cuentas o transacciones previas en el almacenamiento local de este navegador.' };
      }

      const migrated = await api.importData({
        accounts: localAccounts,
        transactions: localTransactions,
        companies: localCompanies,
        deductibleExpenses: localDeductibles
      });

      localStorage.removeItem('tracker_legacy_backup');

      if (migrated) {
        if (Array.isArray(migrated.accounts)) setAccounts(migrated.accounts);
        if (Array.isArray(migrated.transactions)) setTransactions(migrated.transactions);
        if (Array.isArray(migrated.companies)) setCompanies(migrated.companies);
        if (Array.isArray(migrated.deductibleExpenses)) setDeductibleExpenses(migrated.deductibleExpenses);
      } else {
        setAccounts(localAccounts);
        setTransactions(localTransactions);
        if (localCompanies.length) setCompanies(localCompanies);
        if (localDeductibles.length) setDeductibleExpenses(localDeductibles);
      }

      return {
        success: true,
        accountCount: localAccounts.length,
        txCount: localTransactions.length,
        deductibleCount: localDeductibles.length
      };
    } catch (err) {
      return { success: false, message: err.message };
    }
  }, []);

  const toggleSettings = React.useCallback(() => {
    setIsSettingsOpen(prev => !prev);
  }, []);

  const contextValue = useMemo(() => ({
    accounts,
    transactions,
    companies,
    indicators,
    companyStats,
    recentActivity,
    hideValues,
    theme,
    currency,
    accentColor,
    pageLayouts,
    pageHidden,
    setPageLayout,
    togglePageWidgetVisibility,
    resetPageLayout,
    sidebarOrder,
    sidebarHidden,
    setSidebarOrder,
    toggleSidebarItemVisibility,
    resetSidebarOrder,
    headerActionsOrder,
    headerActionsHidden,
    setHeaderActionsOrder,
    toggleHeaderActionVisibility,
    resetHeaderActions,
    resetAllLayouts,
    dashboardWidgets,
    hiddenWidgets,
    setDashboardWidgets,
    resetDashboardWidgets,
    toggleWidgetVisibility,
    isEditingDashboard,
    isSettingsOpen,
    isBootstrapped,
    eurusdRate,
    setEurusdRate,
    fetchLiveRate,
    rateLastUpdated,
    dateRange,
    deductibleExpenses,
    toggleHideValues,
    setTheme,
    setCurrency,
    setAccentColor,
    setIsEditingDashboard,
    setIsSettingsOpen,
    toggleSettings,
    setDateFilter,
    addAccount,
    updateAccount,
    deleteAccount,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    resetAccount,
    approveAccount,
    addDeductibleExpense,
    deleteDeductibleExpense,
    exportData,
    importData,
    migrateFromLocalStorage,
    resetToOriginal,
    clearAllData
  }), [
    accounts,
    transactions,
    companies,
    indicators,
    companyStats,
    recentActivity,
    hideValues,
    theme,
    currency,
    accentColor,
    pageLayouts,
    pageHidden,
    setPageLayout,
    togglePageWidgetVisibility,
    resetPageLayout,
    sidebarOrder,
    sidebarHidden,
    setSidebarOrder,
    toggleSidebarItemVisibility,
    resetSidebarOrder,
    headerActionsOrder,
    headerActionsHidden,
    setHeaderActionsOrder,
    toggleHeaderActionVisibility,
    resetHeaderActions,
    resetAllLayouts,
    dashboardWidgets,
    hiddenWidgets,
    setDashboardWidgets,
    resetDashboardWidgets,
    toggleWidgetVisibility,
    isEditingDashboard,
    isSettingsOpen,
    isBootstrapped,
    eurusdRate,
    setEurusdRate,
    fetchLiveRate,
    rateLastUpdated,
    dateRange,
    deductibleExpenses,
    toggleHideValues,
    setTheme,
    setCurrency,
    setAccentColor,
    setIsEditingDashboard,
    setIsSettingsOpen,
    toggleSettings,
    setDateFilter,
    addAccount,
    updateAccount,
    deleteAccount,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    resetAccount,
    approveAccount,
    addDeductibleExpense,
    deleteDeductibleExpense,
    exportData,
    importData,
    migrateFromLocalStorage,
    resetToOriginal,
    clearAllData
  ]);

  return (
    <DataContext.Provider value={contextValue}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData debe utilizarse dentro de un DataProvider');
  }
  return context;
}
