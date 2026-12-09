/**
 * Configuration and labels for all reorderable widgets, sidebar items, and header actions
 */

export const DEFAULT_PAGE_WIDGETS = {
  dashboard: ['quick_stats', 'capital_chart', 'daily_stats', 'company_analysis'],
  accounts: ['accounts_stats', 'accounts_table'],
  activity: ['activity_summary', 'activity_table'],
  monthly_pnl: ['monthly_kpis', 'monthly_chart', 'monthly_table'],
  ranking: ['ranking_podiums', 'ranking_table'],
  taxation: ['fiscal_summary', 'fiscal_trimesters', 'fiscal_brackets', 'fiscal_gateways', 'fiscal_deductibles']
};

export const PAGE_TITLES = {
  dashboard: 'Dashboard Principal',
  accounts: 'Cuentas de Trading',
  activity: 'P&L Cuentas (Actividad)',
  monthly_pnl: 'Pérdidas y Ganancias Mensual',
  ranking: 'Ranking Prop Firms',
  taxation: 'Fiscalidad & IRPF'
};

export const WIDGET_METADATA = {
  // Dashboard
  quick_stats: {
    title: 'KPIs Principales',
    desc: 'Tarjetas de beneficio neto, ratio de fondeo, retiradas y gastos',
    page: 'dashboard'
  },
  capital_chart: {
    title: 'Gráfico Evolución de Capital',
    desc: 'Curva acumulativa y evolución del capital en el tiempo',
    page: 'dashboard'
  },
  daily_stats: {
    title: 'Estadísticas Diarias',
    desc: 'Mejor día, peor día, promedio diario y estadísticas rápidas',
    page: 'dashboard'
  },
  company_analysis: {
    title: 'Rendimiento por Prop Firm',
    desc: 'Desglose y análisis comparativo por empresa de fondeo',
    page: 'dashboard'
  },

  // Accounts
  accounts_stats: {
    title: 'Métricas de Cuentas',
    desc: 'Tarjetas resumen: total de cuentas, activas, capital y gastos de compra',
    page: 'accounts'
  },
  accounts_table: {
    title: 'Listado y Tabla de Cuentas',
    desc: 'Filtros por empresa/estado y tarjetas interactivas de cuentas',
    page: 'accounts'
  },

  // Activity
  activity_summary: {
    title: 'Resumen de Cobros y Gastos',
    desc: 'Tarjetas de total retirado vs total gastado en el periodo',
    page: 'activity'
  },
  activity_table: {
    title: 'Historial de Transacciones',
    desc: 'Filtros por tipo y tabla cronológica de todos los movimientos',
    page: 'activity'
  },

  // Monthly PnL
  monthly_kpis: {
    title: 'KPIs de Rendimiento Mensual',
    desc: 'Meses en profit, meses negativos y mes récord',
    page: 'monthly_pnl'
  },
  monthly_chart: {
    title: 'Gráfico de Barras y Líneas PnL',
    desc: 'Comparativa visual mensual de ingresos, gastos y neto',
    page: 'monthly_pnl'
  },
  monthly_table: {
    title: 'Tabla de Desglose Mensual',
    desc: 'Detalle numérico mes a mes con porcentajes y estados',
    page: 'monthly_pnl'
  },

  // Ranking
  ranking_podiums: {
    title: 'Podios de Honor Top 3',
    desc: 'Las 3 mejores empresas por ROI y por volumen de retiros',
    page: 'ranking'
  },
  ranking_table: {
    title: 'Tabla Comparativa de Prop Firms',
    desc: 'Clasificación ordenada de todas las empresas con métricas completas',
    page: 'ranking'
  },

  // Taxation
  fiscal_summary: {
    title: 'Resumen Fiscal & Neto',
    desc: 'Tarjetas de beneficios, gastos deducibles, IRPF estimado y neto final',
    page: 'taxation'
  },
  fiscal_trimesters: {
    title: 'Desglose Trimestral (1T - 4T)',
    desc: 'Evolución de ingresos y retenciones por trimestres fiscales',
    page: 'taxation'
  },
  fiscal_brackets: {
    title: 'Tramos Progresivos IRPF',
    desc: 'Visualización de la escala impositiva y tipo medio efectivo',
    page: 'taxation'
  },
  fiscal_gateways: {
    title: 'Comisiones de Pasarelas',
    desc: 'Seguimiento de comisiones cobradas por Rise, Deel, Wise, Cripto o bancos',
    page: 'taxation'
  },
  fiscal_deductibles: {
    title: 'Gestor de Gastos Deducibles',
    desc: 'Añadir y administrar gastos deducibles (cursos, software, herramientas)',
    page: 'taxation'
  }
};

// Sidebar Navigation
export const DEFAULT_SIDEBAR_ORDER = [
  'dashboard',
  'accounts',
  'activity',
  'pnl_mensual',
  'ranking',
  'fiscalidad'
];

export const SIDEBAR_ITEMS_CONFIG = {
  dashboard: { label: 'Dashboard', to: '/dashboard', end: true },
  accounts: { label: 'Cuentas', to: '/dashboard/accounts' },
  activity: { label: 'P&L Cuentas', to: '/dashboard/activity' },
  pnl_mensual: { label: 'P&L Mensual', to: '/dashboard/pnl-mensual' },
  ranking: { label: 'Ranking Prop', to: '/dashboard/ranking' },
  fiscalidad: { label: 'Fiscalidad', to: '/dashboard/fiscalidad' }
};

// Header Actions
export const DEFAULT_HEADER_ACTIONS_ORDER = [
  'currency',
  'date_filter',
  'theme',
  'settings'
];

export const HEADER_ACTIONS_CONFIG = {
  currency: {
    title: 'Selector de Divisa ($ / €)',
    desc: 'Alternar entre USD y EUR con tooltip de tipo de cambio en vivo'
  },
  date_filter: {
    title: 'Filtro Temporal',
    desc: 'Selector de rango de fechas (Hoy, 7d, Mes, Año, Todo, etc.)'
  },
  theme: {
    title: 'Modo Claro / Oscuro',
    desc: 'Alternar tema visual de la aplicación'
  },
  settings: {
    title: 'Botón Opciones',
    desc: 'Acceso directo a la configuración general y personalización'
  }
};

/**
 * Preserve user order for known IDs while automatically appending newly introduced default IDs
 */
export function normalizeOrderList(savedList, defaultList = []) {
  if (!Array.isArray(savedList) || savedList.length === 0) {
    return [...defaultList];
  }
  const defaultSet = new Set(defaultList);
  const seen = new Set();
  const normalized = [];
  for (const item of savedList) {
    if (defaultSet.has(item) && !seen.has(item)) {
      normalized.push(item);
      seen.add(item);
    }
  }
  for (const item of defaultList) {
    if (!seen.has(item)) {
      normalized.push(item);
    }
  }
  return normalized;
}

/**
 * Normalize per-page widget layouts so newly introduced widgets appear automatically
 */
export function normalizePageLayouts(savedLayouts = {}) {
  const result = {};
  for (const [pageKey, defaultWidgets] of Object.entries(DEFAULT_PAGE_WIDGETS)) {
    result[pageKey] = normalizeOrderList(savedLayouts?.[pageKey], defaultWidgets);
  }
  return result;
}
