/**
 * Dual-mode Client API service:
 * - Inside Tauri v2 desktop app: communicates directly with the embedded Rust + SQLite backend via IPC.
 * - Inside browser / Docker / Node dev mode: communicates with the Express HTTP backend at /api.
 */

import { invoke } from '@tauri-apps/api/core';

const API_BASE = '/api';

export function isTauriRuntime() {
  return typeof window !== 'undefined' && Boolean(window.__TAURI_INTERNALS__);
}

async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  };

  try {
    const res = await fetch(url, config);
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    if (!res.ok || !json?.success) {
      throw new Error(json?.error || `HTTP error ${res.status}`);
    }
    return json.data;
  } catch (err) {
    console.error(`[API Error] Request to ${url} failed:`, err);
    throw err;
  }
}

async function tauriInvoke(command, args = {}) {
  try {
    return await invoke(command, args);
  } catch (err) {
    const message = typeof err === 'string' ? err : (err?.message || String(err));
    console.error(`[Tauri IPC Error] Command "${command}" failed:`, message);
    throw new Error(message);
  }
}

export const api = {
  // Bootstrap initial state
  getBootstrap: () =>
    isTauriRuntime() ? tauriInvoke('get_bootstrap') : request('/bootstrap'),

  // Accounts
  createAccount: (acc) =>
    isTauriRuntime()
      ? tauriInvoke('create_account', { acc })
      : request('/accounts', { method: 'POST', body: JSON.stringify(acc) }),
  updateAccount: (id, updates) =>
    isTauriRuntime()
      ? tauriInvoke('update_account', { id, updates })
      : request(`/accounts/${id}`, { method: 'PUT', body: JSON.stringify(updates) }),
  deleteAccount: (id) =>
    isTauriRuntime()
      ? tauriInvoke('delete_account', { id })
      : request(`/accounts/${id}`, { method: 'DELETE' }),

  // Transactions
  createTransaction: (tx) =>
    isTauriRuntime()
      ? tauriInvoke('create_transaction', { tx })
      : request('/transactions', { method: 'POST', body: JSON.stringify(tx) }),
  updateTransaction: (id, updates) =>
    isTauriRuntime()
      ? tauriInvoke('update_transaction', { id, updates })
      : request(`/transactions/${id}`, { method: 'PUT', body: JSON.stringify(updates) }),
  deleteTransaction: (id) =>
    isTauriRuntime()
      ? tauriInvoke('delete_transaction', { id })
      : request(`/transactions/${id}`, { method: 'DELETE' }),

  // Deductibles
  createDeductible: (exp) =>
    isTauriRuntime()
      ? tauriInvoke('create_deductible', { exp })
      : request('/deductibles', { method: 'POST', body: JSON.stringify(exp) }),
  deleteDeductible: (id) =>
    isTauriRuntime()
      ? tauriInvoke('delete_deductible', { id })
      : request(`/deductibles/${id}`, { method: 'DELETE' }),

  // Companies
  createCompany: (comp) =>
    isTauriRuntime()
      ? tauriInvoke('create_company', { comp })
      : request('/companies', { method: 'POST', body: JSON.stringify(comp) }),
  deleteCompany: (id) =>
    isTauriRuntime()
      ? tauriInvoke('delete_company', { id })
      : request(`/companies/${id}`, { method: 'DELETE' }),

  // Settings
  updateSettings: (settingsObj) =>
    isTauriRuntime()
      ? tauriInvoke('update_settings', { settings: settingsObj })
      : request('/settings', { method: 'PUT', body: JSON.stringify(settingsObj) }),

  // Reset Data
  resetData: (mode = 'sample') =>
    isTauriRuntime()
      ? tauriInvoke('reset_data', { mode })
      : request('/reset-data', { method: 'POST', body: JSON.stringify({ mode }) }),

  // Import / Migrate full database payload
  importData: (payload) =>
    isTauriRuntime()
      ? tauriInvoke('import_data', { payload })
      : request('/import', { method: 'POST', body: JSON.stringify(payload) }),

  // Native Desktop Helpers (Tauri v2)
  saveBackupFile: (filename, content) =>
    isTauriRuntime() ? tauriInvoke('save_backup_file', { filename, content }) : null,

  openExternalUrl: (url) => {
    if (isTauriRuntime()) {
      return tauriInvoke('open_external_url', { url });
    }
    if (typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
    return Promise.resolve(true);
  }
};

export default api;
