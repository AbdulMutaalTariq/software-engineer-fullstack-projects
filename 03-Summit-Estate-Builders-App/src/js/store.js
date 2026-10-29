/**
 * @file store.js
 * Centralized Accounting Data Layer & Double-Entry Engine
 * "Summit Estate & Builders Bahawalpur"
 * 
 * CORE RULES:
 * 1. A Site is NOT a business. It has NO income of its own.
 *    Head Office sends money to the Site (Funds Received). The Site spends it (Site Expenses).
 *    Flow: HEAD OFFICE -> Funds to Site -> Site Expenses -> Cash in Hand at end of day.
 * 2. Project / Client income stays ONLY in Main / System accounts.
 * 3. Sites have NO bank accounts and NO party/client accounts.
 * 4. ONE transfer record creates both sides:
 *    - Main: Site Account (Dr), Main Cash/Bank (Cr) [Payment to Site]
 *    - Site: Cash in Hand (Dr), Head Office A/c (Cr) [Funds Received]
 * 5. Worker payments are records (name, site), NOT separate ledger accounts.
 *    Saving a worker payment automatically creates a Site expense under head "Worker".
 * 6. Cash Book:
 *    - Grouped by day.
 *    - Top row: Opening Cash (= previous day's closing Cash in Hand).
 *    - Bottom row: Day's Total Receipts & Day's Total Expenses.
 *    - Last row: Cash in Hand (day-end closing balance) = Opening + Receipts - Expenses.
 *    - No running balance after every entry. Cash in Hand of Day 1 automatically becomes Opening of Day 2.
 * 7. Trial Balance:
 *    - Site: Cash in Hand (Dr), Expense heads (Dr), Head Office A/c (Cr) -> Exactly balanced!
 *    - Main: Cash/Bank (Dr), Main Expenses (Dr), Site Accounts (Dr), Revenue (Cr), Capital (Cr) -> Balanced!
 *    - All Sites Consolidated: Combines Main + All Sites and eliminates internal transfers!
 */

import {
  fetchCloudData,
  tursoInsertSite,
  tursoUpdateSite,
  tursoDeleteSite,
  tursoInsertWorker,
  tursoUpdateWorker,
  tursoDeleteWorker,
  tursoInsertTransaction,
  tursoUpdateTransaction,
  tursoDeleteTransaction,
  tursoInsertAccount,
  tursoUpdateAccount,
  tursoDeleteAccount
} from './turso.js';

const STORAGE_KEY = 'summit_estate_builders_accounting_core_v18';

export function toCents(amount) {
  if (typeof amount === 'string') {
    amount = parseFloat(amount.replace(/[^0-9.-]+/g, '')) || 0;
  }
  return Math.round((Number(amount) || 0) * 100);
}

export function fromCents(cents) {
  return (Number(cents) || 0) / 100;
}

export function formatMoney(amountInPKROrCents, isAlreadyPKR = true) {
  const pkr = isAlreadyPKR ? Number(amountInPKROrCents) || 0 : fromCents(amountInPKROrCents);
  const formatted = pkr.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return 'PKR ' + formatted;
}

export function formatNumberOnly(amountInPKR) {
  const val = Number(amountInPKR) || 0;
  return val.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

export function normAccountName(str) {
  if (!str) return '';
  return String(str)
    .replace(/\s*\(all sites combined\)/gi, '')
    .replace(/\s*\(main\)/gi, '')
    .replace(/\s*(account|a\/c)\s*$/gi, '')
    .trim()
    .toLowerCase();
}

export function isAccountMatch(nameA, nameB) {
  if (!nameA || !nameB) return false;
  const a = normAccountName(nameA);
  const b = normAccountName(nameB);
  if (a && b && a === b) return true;
  if (isCashSafeAccount(nameA) && isCashSafeAccount(nameB) && !isMainSafeAccount(nameA) && !isMainSafeAccount(nameB)) {
    return true;
  }
  return false;
}

export function isCashSafeAccount(name) {
  if (!name) return false;
  const n = normAccountName(name);
  return n.includes('cash in hand') || n.includes('office safe') || n === 'cash';
}

export function isMainSafeAccount(name) {
  if (!name) return false;
  const n = normAccountName(name);
  if (n.includes('site')) return false;
  return n.includes('office safe') || n.includes('main cash') || n === 'office cash' || n === 'main safe';
}

export function isBankAccount(name, category = '') {
  const n = normAccountName(name);
  const c = normAccountName(category);
  return c.includes('bank') || n.includes('bank') || n.includes('meezan') || n.includes('alfalah');
}

/**
 * Returns current date in Pakistan Standard Time (PKT / Asia/Karachi)
 * Format: YYYY-MM-DD (e.g. 2026-10-07)
 */
export function getPakistanDate() {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi' }).format(new Date());
  } catch (e) {
    return new Date().toISOString().slice(0, 10);
  }
}

export function getPakistanMonth() {
  return getPakistanDate().slice(0, 7);
}

/**
 * Returns formatted live date and time in Pakistan Standard Time (PKT)
 */
export function getPakistanLiveDateTime(lang = 'en') {
  try {
    const now = new Date();
    const dateStr = now.toLocaleDateString(lang === 'ur' ? 'ur-PK' : 'en-US', {
      timeZone: 'Asia/Karachi',
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
    const timeStr = now.toLocaleTimeString('en-US', {
      timeZone: 'Asia/Karachi',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    });
    return { dateStr, timeStr };
  } catch (e) {
    const now = new Date();
    return {
      dateStr: now.toLocaleDateString(),
      timeStr: now.toLocaleTimeString()
    };
  }
}

// Initial Clean Dynamic State (All user data is dynamic and created manually or via transactions)
const INITIAL_DATA = {
  sites: [],
  mainAccounts: [],
  workers: [],
  transactions: []
};

export class Store {
  constructor() {
    this.data = this.load();
    this.onSyncCallbacks = [];
    this.initCloud();
  }

  onSync(callback) {
    if (typeof callback === 'function') {
      this.onSyncCallbacks.push(callback);
    }
  }

  notifySync() {
    this.onSyncCallbacks.forEach(cb => {
      try { cb(); } catch (e) { console.error('Sync callback error:', e); }
    });
  }

  async initCloud() {
    try {
      const cloudData = await fetchCloudData();
      if (cloudData && Array.isArray(cloudData.sites) && Array.isArray(cloudData.transactions)) {
        this.data = {
          ...this.data,
          sites: cloudData.sites,
          workers: cloudData.workers,
          transactions: cloudData.transactions,
          mainAccounts: Array.isArray(cloudData.mainAccounts) ? cloudData.mainAccounts : []
        };
        this.save();
        this.notifySync();
      }
    } catch (e) {
      console.warn('Turso cloud sync fallback to local cache:', e);
    }
  }

  load() {
    try {
      ['summit_estate_builders_accounting_core_v5',
       'summit_estate_builders_accounting_core_v6',
       'summit_estate_builders_accounting_core_v7',
       'summit_estate_builders_accounting_core_v8',
       'summit_estate_builders_accounting_core_v9',
       'summit_estate_builders_accounting_core_v10',
       'summit_estate_builders_accounting_core_v11',
       'summit_estate_builders_accounting_core_v12',
       'summit_estate_builders_accounting_core_v13',
       'summit_estate_builders_accounting_core_v14',
       'summit_estate_builders_accounting_core_v15',
       'summit_estate_builders_accounting_core_v16',
       'summit_estate_builders_accounting_core_v17'
      ].forEach(k => {
        try { localStorage.removeItem(k); } catch (err) {}
      });

      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && Array.isArray(parsed.sites) && Array.isArray(parsed.transactions)) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Could not read from localStorage', e);
    }
    return JSON.parse(JSON.stringify(INITIAL_DATA));
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch (e) {
      console.warn('Could not save to localStorage', e);
    }
  }

  reset() {
    this.data = JSON.parse(JSON.stringify(INITIAL_DATA));
    this.save();
  }

  // =========================================================================
  // 1. SITES MANAGEMENT
  // =========================================================================
  getSites() {
    return this.data.sites.map(s => {
      const summary = this.getFinancialSummary(s.id);
      const inflow = summary.totalAmad;
      const spent = summary.totalExpenses;
      const balance = summary.totalBalance;
      const siteAccounts = (this.data.mainAccounts || []).filter(a => a.siteId === s.id);
      const sTxs = this.data.transactions.filter(t => t.siteId === s.id || t.toSiteId === s.id || t.fromSiteId === s.id);
      return {
        ...s,
        inflow,
        spent,
        balance,
        cash: balance,
        accountsCount: siteAccounts.length,
        entriesCount: sTxs.length
      };
    });
  }

  getSiteById(id) {
    if (!id || id === 'all' || id === 'main') return null;
    return this.data.sites.find(s => s.id === id) || null;
  }

  addSite(siteData) {
    const id = 'site-' + Date.now();
    const existingCount = this.data.sites.length;
    const defaultCode = `SITE-${String.fromCharCode(65 + existingCount)}`;

    const newSite = {
      id,
      code: (siteData.code || defaultCode).toUpperCase().trim(),
      name: siteData.name?.trim() || `Site ${String.fromCharCode(65 + existingCount)}`,
      location: siteData.location?.trim() || '',
      client: siteData.client?.trim() || '',
      budget: Number(siteData.budget) || 0,
      createdDate: siteData.createdDate || getPakistanDate()
    };

    this.data.sites.push(newSite);

    // Auto-create Site Account Head under Main Head Office
    const siteAccId = 'acc-main-site-' + newSite.id;
    if (!this.data.mainAccounts) this.data.mainAccounts = [];
    if (!this.data.mainAccounts.find(a => a.id === siteAccId)) {
      this.data.mainAccounts.push({
        id: siteAccId,
        name: `${newSite.name} Account`,
        category: 'Site Remittance',
        siteId: newSite.id,
        openingBalance: 0
      });
    }

    this.save();
    tursoInsertSite(newSite);
    return newSite;
  }

  updateSite(id, siteData) {
    const site = this.getSiteById(id);
    if (!site) return null;

    if (siteData.name !== undefined) site.name = siteData.name.trim();
    if (siteData.code !== undefined) site.code = siteData.code.toUpperCase().trim();
    if (siteData.location !== undefined) site.location = siteData.location.trim();
    if (siteData.client !== undefined) site.client = siteData.client.trim();
    if (siteData.budget !== undefined) site.budget = Number(siteData.budget) || 0;

    // Also update name of corresponding account in Main
    if (this.data.mainAccounts) {
      const siteAcc = this.data.mainAccounts.find(a => a.id === 'acc-main-site-' + id);
      if (siteAcc) siteAcc.name = `${site.name} Account`;
    }

    this.save();
    tursoUpdateSite(id, site);
    return site;
  }

  deleteSite(id) {
    // Delete site and all associated transactions, and unassign workers so they remain safe in directory
    this.data.sites = this.data.sites.filter(s => s.id !== id);
    this.data.transactions = this.data.transactions.filter(t => {
      if (t.siteId === id) return false;
      if (t.toSiteId === id) return false;
      return true;
    });
    this.data.workers.forEach(w => {
      if (w.siteId === id) w.siteId = '';
    });
    if (this.data.mainAccounts) {
      this.data.mainAccounts = this.data.mainAccounts.filter(a => a.id !== 'acc-main-site-' + id);
    }
    this.save();
    tursoDeleteSite(id);
  }

  // =========================================================================
  // ACCOUNT HEADS MANAGEMENT (Manual Accounts)
  // =========================================================================
  getMainAccounts() {
    return this.data.mainAccounts || [];
  }

  getAccountById(id) {
    if (!this.data.mainAccounts) return null;
    return this.data.mainAccounts.find(a => a.id === id) || null;
  }

  addAccount({ name, category = 'General', siteId = null, openingBalance = 0, balanceType = 'debit' }) {
    const id = 'acc-custom-' + Date.now();
    const newAcc = {
      id,
      name: (name || '').trim(),
      category: (category || 'General').trim(),
      siteId: siteId || null,
      balanceType: balanceType === 'credit' ? 'credit' : 'debit',
      openingBalance: Math.abs(Number(openingBalance) || 0)
    };
    if (!this.data.mainAccounts) this.data.mainAccounts = [];
    this.data.mainAccounts.push(newAcc);
    this.save();
    tursoInsertAccount(newAcc);
    return newAcc;
  }

  updateAccount(id, { name, category, siteId, openingBalance, balanceType }) {
    if (!this.data.mainAccounts) return null;
    const acc = this.data.mainAccounts.find(a => a.id === id);
    if (!acc) return null;
    if (name !== undefined) acc.name = (name || '').trim();
    if (category !== undefined) acc.category = (category || 'General').trim();
    if (siteId !== undefined) acc.siteId = siteId || null;
    if (balanceType !== undefined) acc.balanceType = balanceType === 'credit' ? 'credit' : 'debit';
    if (openingBalance !== undefined) acc.openingBalance = Math.abs(Number(openingBalance) || 0);
    this.save();
    tursoUpdateAccount(id, acc);
    return acc;
  }

  deleteAccount(id) {
    if (!this.data.mainAccounts) return;
    this.data.mainAccounts = this.data.mainAccounts.filter(a => a.id !== id);
    this.save();
    tursoDeleteAccount(id);
  }

  // =========================================================================
  // 2. WORKERS MANAGEMENT
  // =========================================================================
  getWorkers(siteFilter = 'all') {
    if (!siteFilter || siteFilter === 'all' || siteFilter === 'main') {
      return [...this.data.workers];
    }
    return this.data.workers.filter(w => w.siteId === siteFilter || !w.siteId);
  }

  getWorkerById(id) {
    return this.data.workers.find(w => w.id === id) || null;
  }

  addWorker({ name, siteId, role = 'Worker', phone = '' }) {
    const id = 'wrk-' + Date.now();
    const newWorker = {
      id,
      name: name.trim(),
      siteId,
      role: role.trim(),
      phone: phone.trim()
    };
    this.data.workers.push(newWorker);
    this.save();
    tursoInsertWorker(newWorker);
    return newWorker;
  }

  updateWorker(id, { name, siteId, role, phone }) {
    const worker = this.getWorkerById(id);
    if (!worker) return null;
    if (name !== undefined) worker.name = name.trim();
    if (siteId !== undefined) worker.siteId = siteId;
    if (role !== undefined) worker.role = role.trim();
    if (phone !== undefined) worker.phone = phone.trim();

    // Also update any transaction references to workerName
    if (name !== undefined) {
      this.data.transactions.forEach(t => {
        if (t.workerId === id) {
          t.workerName = worker.name;
        }
      });
    }

    this.save();
    tursoUpdateWorker(id, worker);
    return worker;
  }

  deleteWorker(id) {
    this.data.workers = this.data.workers.filter(w => w.id !== id);
    // Note: transactions with workerId can keep workerName or clear workerId
    this.save();
    tursoDeleteWorker(id);
  }

  getWorkerPayments(workerId, monthYear = null) {
    return this.data.transactions
      .filter(t => t.type === 'expense' && t.accountHead === 'Worker' && t.workerId === workerId)
      .filter(t => !monthYear || t.date.startsWith(monthYear))
      .sort((a, b) => b.date.localeCompare(a.date));
  }

  // =========================================================================
  // 3. TRANSACTIONS CRUD (The Centralized Single Source of Truth)
  // =========================================================================
  getTransactions(filter = {}) {
    let list = [...this.data.transactions];

    if (filter.siteId && filter.siteId !== 'all') {
      if (filter.siteId === 'main') {
        list = list.filter(t => t.siteId === 'main' || t.fromSiteId === 'main');
      } else {
        list = list.filter(t => t.siteId === filter.siteId || t.toSiteId === filter.siteId);
      }
    }

    if (filter.month) {
      list = list.filter(t => (t.date || '').startsWith(filter.month));
    }

    if (filter.type && filter.type !== 'all') {
      list = list.filter(t => t.type === filter.type);
    }

    if (filter.accountHead) {
      list = list.filter(t => t.accountHead === filter.accountHead);
    }

    if (filter.workerId) {
      list = list.filter(t => t.workerId === filter.workerId);
    }

    // Sort chronologically descending by default
    list.sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return (b.id || '').localeCompare(a.id || '');
    });

    return list;
  }

  getTransactionById(id) {
    return this.data.transactions.find(t => t.id === id) || null;
  }

  addTransaction(data) {
    const id = 'tx-' + Date.now();
    const newTx = {
      id,
      date: data.date || getPakistanDate(),
      type: data.type, // 'transfer' | 'expense' | 'income'
      amount: Number(data.amount) || 0,
      particular: data.particular?.trim() || data.description?.trim() || 'Accounting entry',
      ref: data.ref?.trim() || `VOU-${Math.floor(100 + Math.random() * 900)}`
    };

    if (data.type === 'transfer') {
      newTx.fromSiteId = data.fromSiteId || 'main';
      newTx.toSiteId = data.toSiteId || data.siteId || 'main';
      newTx.siteId = data.siteId || data.toSiteId || 'main';
      newTx.fromAccount = data.fromAccount || 'Main Cash in Hand (Office Safe)';
      newTx.toAccount = data.toAccount || 'Cash in Hand';
    } else if (data.type === 'expense') {
      newTx.siteId = data.siteId || 'main';
      newTx.accountHead = data.accountHead || data.account || 'Other';
      if (data.fromAccount) newTx.fromAccount = data.fromAccount;
      if (data.workerId) {
        newTx.workerId = data.workerId;
        const w = this.getWorkerById(data.workerId);
        newTx.workerName = w ? w.name : (data.workerName || 'Worker');
      }
    } else if (data.type === 'income') {
      newTx.siteId = data.siteId || 'main';
      newTx.toAccount = data.toAccount || 'Main Cash in Hand (Office Safe)';
      newTx.revenueHead = data.revenueHead || data.account || data.particular || 'Cash Receipt';
    }

    this.data.transactions.push(newTx);
    this.save();
    tursoInsertTransaction(newTx);


    return newTx;
  }

  updateTransaction(id, updatedData) {
    const idx = this.data.transactions.findIndex(t => t.id === id);
    if (idx === -1) return null;

    const old = this.data.transactions[idx];
    const type = updatedData.type || old.type;
    const updated = {
      ...old,
      type,
      date: updatedData.date || old.date,
      amount: updatedData.amount !== undefined ? Number(updatedData.amount) : old.amount,
      particular: updatedData.particular !== undefined ? updatedData.particular.trim() : (updatedData.description || old.particular),
      ref: updatedData.ref !== undefined ? updatedData.ref.trim() : old.ref
    };

    if (type === 'transfer') {
      updated.fromSiteId = updatedData.fromSiteId || old.fromSiteId || 'main';
      updated.toSiteId = updatedData.toSiteId !== undefined ? updatedData.toSiteId : old.toSiteId;
      updated.fromAccount = updatedData.fromAccount || old.fromAccount;
      updated.toAccount = updatedData.toAccount || old.toAccount || 'Cash in Hand';
      updated.siteId = updatedData.siteId !== undefined ? updatedData.siteId : (old.siteId || 'main');
      updated.accountHead = null;
      updated.revenueHead = null;
      updated.workerId = null;
      updated.workerName = null;
    } else if (type === 'expense') {
      updated.siteId = updatedData.siteId !== undefined ? updatedData.siteId : (old.siteId || 'main');
      updated.accountHead = updatedData.accountHead || old.accountHead;
      updated.fromAccount = updatedData.fromAccount || old.fromAccount;
      if (updatedData.workerId !== undefined) {
        updated.workerId = updatedData.workerId;
        const w = this.getWorkerById(updatedData.workerId);
        updated.workerName = w ? w.name : (updatedData.workerName || null);
      }
      updated.revenueHead = null;
      updated.toAccount = null;
      updated.fromSiteId = null;
      updated.toSiteId = null;
    } else if (type === 'income') {
      updated.siteId = updatedData.siteId !== undefined ? updatedData.siteId : (old.siteId || 'main');
      updated.toAccount = updatedData.toAccount || old.toAccount;
      updated.revenueHead = updatedData.revenueHead || old.revenueHead;
      updated.fromAccount = null;
      updated.accountHead = null;
      updated.workerId = null;
      updated.workerName = null;
      updated.fromSiteId = null;
      updated.toSiteId = null;
    }

    this.data.transactions[idx] = updated;
    this.save();
    tursoUpdateTransaction(id, updated);
    return updated;
  }

  deleteTransaction(id) {
    this.data.transactions = this.data.transactions.filter(t => t.id !== id);
    this.save();
    tursoDeleteTransaction(id);
  }

  // --- Convenience helpers ---
  addWorkerPayment({ date, workerId, siteId, amount, note }) {
    const worker = this.getWorkerById(workerId);
    const workerName = worker ? worker.name : 'Worker';
    const site = this.getSiteById(siteId) || (worker ? this.getSiteById(worker.siteId) : null);
    const actualSiteId = site ? site.id : siteId;

    const particular = `Worker Wage - ${workerName}${note ? ' (' + note.trim() + ')' : ''}`;

    return this.addTransaction({
      date,
      type: 'expense',
      siteId: actualSiteId,
      accountHead: 'Worker',
      workerId,
      workerName,
      particular,
      amount: Number(amount) || 0,
      ref: `WRK-${Math.floor(100 + Math.random() * 900)}`
    });
  }

  // Backward compatibility alias for UI elements
  getEntries(siteFilter = 'all', typeFilter = 'all') {
    const txs = this.getTransactions({ siteId: siteFilter });
    let list = txs.map(t => this.transformTxForCompat(t, siteFilter));
    if (typeFilter && typeFilter !== 'all') {
      list = list.filter(e => e.type === typeFilter);
    }
    return list;
  }

  getEntryById(id) {
    const t = this.getTransactionById(id);
    return t ? this.transformTxForCompat(t, 'all') : null;
  }

  addEntry(entry) {
    if (entry.type === 'transfer') {
      return this.addTransaction(entry);
    }

    // Map legacy form fields
    if (entry.siteId === 'main' && entry.type === 'credit') {
      return this.addTransaction({
        date: entry.date,
        type: 'income',
        toAccount: entry.account || 'Meezan Bank (Current A/c #4921)',
        revenueHead: entry.account || 'Project Revenue',
        particular: entry.description,
        amount: entry.amount || entry.debit || entry.credit,
        ref: entry.ref
      });
    }

    // Otherwise expense
    return this.addTransaction({
      date: entry.date,
      type: 'expense',
      siteId: entry.siteId,
      accountHead: entry.account || entry.category || 'Other',
      particular: entry.description,
      amount: entry.amount || entry.debit || entry.credit,
      ref: entry.ref
    });
  }

  updateEntry(id, payload) {
    return this.updateTransaction(id, {
      date: payload.date,
      amount: payload.amount,
      particular: payload.description,
      accountHead: payload.account,
      siteId: payload.siteId,
      ref: payload.ref
    });
  }

  deleteEntry(id) {
    this.deleteTransaction(id);
  }

  transformTxForCompat(t, currentScope) {
    let siteName = 'Main / Head Office';
    let isAmad = false;
    let isCreditExpense = false;
    let accountName = '';

    if (t.type === 'transfer') {
      const destSite = this.getSiteById(t.toSiteId || t.siteId);
      const destSiteName = destSite ? destSite.code : (t.toSiteId || t.siteId);
      if (currentScope === 'main') {
        // In Main, money sent to site is a payment (Payment to Site)
        isCreditExpense = true;
        accountName = destSite ? destSite.name : (t.toAccount || t.fromAccount || 'Transfer');
        siteName = 'Main / Head Office';
      } else {
        // In Site, transfer received is Funds Received or custom account transfer
        isAmad = true;
        accountName = t.toAccount || t.revenueHead || t.fromAccount || (destSite ? destSite.name : 'Transfer');
        siteName = destSiteName || (this.getSiteById(t.siteId)?.code) || 'SITE';
      }
    } else if (t.type === 'expense') {
      isCreditExpense = true;
      accountName = t.accountHead;
      const s = this.getSiteById(t.siteId);
      siteName = s ? s.code : 'Main / Head Office';
    } else if (t.type === 'income') {
      isAmad = true;
      accountName = t.revenueHead || t.particular || 'Cash In';
      siteName = 'Main / Head Office';
    }

    return {
      id: t.id,
      date: t.date,
      description: t.particular,
      account: accountName,
      siteId: t.siteId || t.toSiteId,
      siteName,
      debit: isAmad ? t.amount : 0,
      credit: isCreditExpense ? t.amount : 0,
      amount: t.amount,
      type: isAmad ? 'credit' : 'debit',
      ref: t.ref,
      isTransfer: (t.type === 'transfer')
    };
  }

  // =========================================================================
  // 4. CASH BOOK CALCULATION (Exact Paper Register Model)
  // =========================================================================
  getCashBookData(siteFilter = 'all', monthYear = null) {
    // 1. Gather all transactions sorted chronologically
    const allTxs = [...this.data.transactions].sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return (a.id || '').localeCompare(b.id || '');
    });

    // Determine available months in the system (Pakistani Financial Year: July 2026 to June 2027)
    const pakFiscalYearMonths = [
      '2026-07',
      '2026-08',
      '2026-09',
      '2026-10',
      '2026-11',
      '2026-12',
      '2027-01',
      '2027-02',
      '2027-03',
      '2027-04',
      '2027-05',
      '2027-06'
    ];

    const monthSet = new Set(pakFiscalYearMonths);
    const todayMonth = getPakistanMonth();
    monthSet.add(todayMonth);

    allTxs.forEach(t => {
      if (t.date && t.date.length >= 7) {
        monthSet.add(t.date.slice(0, 7));
      }
    });

    // Start with July 2026 and continue through June 2027 chronologically as per 1-year Pakistani Financial Year
    const availableMonths = Array.from(monthSet).sort((a, b) => a.localeCompare(b));
    let defaultMonth = todayMonth;
    if (siteFilter && siteFilter !== 'all' && siteFilter !== 'main') {
      const siteTxs = allTxs
        .filter(t => (t.siteId === siteFilter || t.toSiteId === siteFilter) && t.date && t.date.length >= 7)
        .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      if (siteTxs.length > 0) {
        defaultMonth = siteTxs[0].date.slice(0, 7);
      }
    }
    const activeMonth = monthYear && availableMonths.includes(monthYear)
      ? monthYear
      : defaultMonth;

    // Calculate scope title
    let scopeName = 'All Sites Consolidated';
    if (siteFilter === 'main') {
      scopeName = 'Main / Head Office Cash Book';
    } else if (siteFilter && siteFilter !== 'all') {
      const s = this.getSiteById(siteFilter);
      scopeName = s ? `${s.name} Cash Book` : 'Site Cash Book';
    }

    // Helper: evaluate if tx is Cash In (Receipt) or Cash Out (Expense) for the requested scope
    const evalTx = (t) => {
      if (siteFilter && siteFilter !== 'all' && siteFilter !== 'main') {
        // Specific Site:
        // Cash In = transfer into this site
        // Cash Out = expense recorded for this site
        if (t.type === 'transfer') {
          if (t.toSiteId === siteFilter || (!t.toSiteId && t.siteId === siteFilter)) {
            const head = t.toAccount || t.accountHead || t.revenueHead || 'Funds Received';
            return { isAmad: true, isKharcha: false, amount: t.amount, accountHead: head, particular: t.particular };
          }
          if (t.fromSiteId === siteFilter) {
            return { isAmad: false, isKharcha: true, amount: t.amount, accountHead: t.toAccount || 'Funds Returned to Office', particular: t.particular };
          }
          return null;
        }
        if (t.type === 'income' && (t.siteId === siteFilter || t.toSiteId === siteFilter)) {
          return { isAmad: true, isKharcha: false, amount: t.amount, accountHead: t.revenueHead || t.particular || 'Cash Receipt', particular: t.particular };
        }
        if (t.type === 'expense' && t.siteId === siteFilter) {
          // Skip expenses paid from Main Office Safe — they don't reduce SITE cash
          const fa = t.fromAccount || '';
          if (fa && (fa === 'Main Cash in Hand (Office Safe)' || isMainSafeAccount(fa))) return null;
          return { isAmad: false, isKharcha: true, amount: t.amount, accountHead: t.accountHead, particular: t.particular };
        }
        return null;
      }

      if (siteFilter === 'main') {
        // Main Office (Physical Safe / Cash in Hand):
        // Cash In = Money received physically into Main Cash Safe (Cash advances, or Cheque cashed from bank into safe)
        if (t.type === 'income') {
          // If deposited directly into a bank account or site cash account, or if siteId is not main, it does NOT enter Main Safe
          if (t.toAccount && (isBankAccount(t.toAccount) || t.toAccount.toLowerCase().includes('site'))) return null;
          if (t.siteId && t.siteId !== 'main') return null;
          const head = t.revenueHead || t.particular || 'Cash Inflow';
          return { isAmad: true, isKharcha: false, amount: t.amount, accountHead: head, particular: t.particular };
        }
        if (t.type === 'transfer') {
          // Bank / Partner -> Main Safe: Cash In to Safe!
          if (isMainSafeAccount(t.toAccount) && !isMainSafeAccount(t.fromAccount)) {
            return { isAmad: true, isKharcha: false, amount: t.amount, accountHead: t.fromAccount, particular: t.particular };
          }
          // Main Safe -> Bank / Partner: Cash Out from Safe!
          if (isMainSafeAccount(t.fromAccount) && !isMainSafeAccount(t.toAccount)) {
            return { isAmad: false, isKharcha: true, amount: t.amount, accountHead: t.toAccount, particular: t.particular };
          }
          // Main Safe -> Site: Cash Out from Safe
          if (t.fromSiteId === 'main' && t.toSiteId && t.toSiteId !== 'main') {
            if (t.fromAccount && (isBankAccount(t.fromAccount) || !isMainSafeAccount(t.fromAccount))) return null;
            const s = this.getSiteById(t.toSiteId);
            return { isAmad: false, isKharcha: true, amount: t.amount, accountHead: s ? s.name : (t.toAccount || 'Site Remittance'), particular: t.particular };
          }
          return null;
        }
        if (t.type === 'expense' && t.siteId === 'main') {
          // If expense was paid directly via bank/cheque or not from safe cash
          if (t.fromAccount && (isBankAccount(t.fromAccount) || !isMainSafeAccount(t.fromAccount))) return null;
          return { isAmad: false, isKharcha: true, amount: t.amount, accountHead: t.accountHead, particular: t.particular };
        }
        return null;
      }

      // All Sites Consolidated:
      // Physical Cash In = Cash received into company safe
      // Physical Cash Out = All cash expenses from safe / sites
      if (t.type === 'income') {
        if (t.toAccount && isBankAccount(t.toAccount)) return null;
        const head = t.revenueHead || t.particular || 'Cash Inflow';
        return { isAmad: true, isKharcha: false, amount: t.amount, accountHead: head, particular: t.particular };
      }
      if (t.type === 'transfer') {
        if (isCashSafeAccount(t.toAccount) && !isCashSafeAccount(t.fromAccount)) {
          return { isAmad: true, isKharcha: false, amount: t.amount, accountHead: t.fromAccount, particular: t.particular };
        }
        if (isCashSafeAccount(t.fromAccount) && !isCashSafeAccount(t.toAccount)) {
          return { isAmad: false, isKharcha: true, amount: t.amount, accountHead: t.toAccount, particular: t.particular };
        }
        return null;
      }
      if (t.type === 'expense') {
        if (t.fromAccount && (isBankAccount(t.fromAccount) || !isCashSafeAccount(t.fromAccount))) return null;
        return { isAmad: false, isKharcha: true, amount: t.amount, accountHead: t.accountHead, particular: t.particular };
      }
      return null;
    };

    // Calculate month's Opening Cash from all transactions BEFORE activeMonth
    let runningCash = 0;
    const priorMonthTxs = allTxs.filter(t => t.date && t.date.slice(0, 7) < activeMonth);
    for (const t of priorMonthTxs) {
      const res = evalTx(t);
      if (res) {
        const items = Array.isArray(res) ? res : [res];
        for (const item of items) {
          if (item.isAmad) runningCash += item.amount;
          if (item.isKharcha) runningCash -= item.amount;
        }
      }
    }
    const monthOpeningCash = runningCash;

    // Filter transactions belonging to activeMonth
    const monthTxs = allTxs.filter(t => t.date && t.date.slice(0, 7) === activeMonth);

    // Group entries day by day chronologically
    const dailyMap = new Map();
    for (const t of monthTxs) {
      const res = evalTx(t);
      if (!res) continue;

      if (!dailyMap.has(t.date)) {
        dailyMap.set(t.date, []);
      }
      const items = Array.isArray(res) ? res : [res];
      items.forEach((item, idx) => {
        dailyMap.get(t.date).push({
          id: items.length > 1 ? `${t.id}-${idx}` : t.id,
          date: t.date,
          particular: item.particular,
          accountHead: item.accountHead,
          isAmad: item.isAmad,
          isKharcha: item.isKharcha,
          amadAmount: item.isAmad ? item.amount : 0,
          kharchaAmount: item.isKharcha ? item.amount : 0,
          ref: t.ref,
          isTransfer: (t.type === 'transfer'),
          raw: t
        });
      });
    }

    const sortedDates = Array.from(dailyMap.keys()).sort();
    const days = [];
    let currentDayOpening = monthOpeningCash;
    let hasNegative = false;
    let monthTotalAmad = 0;
    let monthTotalKharcha = 0;

    for (const date of sortedDates) {
      const entries = dailyMap.get(date);
      const totalAmad = entries.filter(e => e.isAmad).reduce((sum, e) => sum + e.amadAmount, 0);
      const totalKharcha = entries.filter(e => e.isKharcha).reduce((sum, e) => sum + e.kharchaAmount, 0);
      const closingCash = currentDayOpening + totalAmad - totalKharcha;

      if (closingCash < 0) hasNegative = true;

      days.push({
        date,
        openingCash: currentDayOpening,
        entries,
        totalAmad,
        totalKharcha,
        closingCash,
        isNegative: closingCash < 0
      });

      monthTotalAmad += totalAmad;
      monthTotalKharcha += totalKharcha;

      // Crucial client requirement:
      // Cash in Hand of one day automatically becomes Opening Cash of the next day!
      currentDayOpening = closingCash;
    }

    // Overall current cash in hand (up to latest entry ever)
    let totalAllTimeAmad = 0;
    let totalAllTimeKharcha = 0;
    allTxs.forEach(t => {
      const res = evalTx(t);
      if (res) {
        if (res.isAmad) totalAllTimeAmad += res.amount;
        if (res.isKharcha) totalAllTimeKharcha += res.amount;
      }
    });
    const currentCashInHand = totalAllTimeAmad - totalAllTimeKharcha;
    const monthClosingCash = monthOpeningCash + monthTotalAmad - monthTotalKharcha;

    return {
      scopeName,
      monthYear: activeMonth,
      availableMonths,
      monthOpeningCash,
      days,
      monthTotalAmad,
      monthTotalKharcha,
      monthClosingCash,
      currentCashInHand,
      hasNegativeBalance: hasNegative || monthClosingCash < 0,
      totalEntriesCount: monthTxs.length
    };
  }

  // =========================================================================
  // 5. LEDGER STATEMENTS (Account-Wise History)
  // =========================================================================
  getLedgerAccounts(siteFilter = 'all') {
    const accounts = this.getAccounts(siteFilter);
    if (accounts.length > 0) return accounts;

    // Fallback default heads when no transactions/accounts exist yet so Ledger is always usable
    const scopeSite = (siteFilter && siteFilter !== 'all') ? siteFilter : 'all';
    return [
      { id: `default-${scopeSite}-cash`, name: 'Cash in Hand', category: 'Asset / Liquidity', siteId: scopeSite, openingBalance: 0, debit: 0, credit: 0, balance: 0 },
      { id: `default-${scopeSite}-ho`, name: 'Head Office A/c (Funds Received)', category: 'Head Office Funding', siteId: scopeSite, openingBalance: 0, debit: 0, credit: 0, balance: 0 },
      { id: `default-${scopeSite}-material`, name: 'Material', category: 'Site Expense', siteId: scopeSite, openingBalance: 0, debit: 0, credit: 0, balance: 0 },
      { id: `default-${scopeSite}-labour`, name: 'Labour', category: 'Site Expense', siteId: scopeSite, openingBalance: 0, debit: 0, credit: 0, balance: 0 },
      { id: `default-${scopeSite}-worker`, name: 'Worker', category: 'Site Expense', siteId: scopeSite, openingBalance: 0, debit: 0, credit: 0, balance: 0 }
    ];
  }

  getLedgerData(accountIdentifier, siteFilter = 'all') {
    const accounts = this.getLedgerAccounts(siteFilter);
    let selectedAcc = accounts.find(a => a.id === accountIdentifier || a.name === accountIdentifier || isAccountMatch(a.name, accountIdentifier));
    if (!selectedAcc && accounts.length > 0) {
      selectedAcc = accounts[0];
    }
    if (!selectedAcc) return null;

    const accName = selectedAcc.name || '';
    const accCat = selectedAcc.category || '';
    const catLower = accCat.toLowerCase();
    const rows = [];
    const openBal = Number(selectedAcc.openingBalance) || 0;
    const absOpen = Math.abs(openBal);

    const isBankOrCash = catLower.includes('bank') || catLower.includes('cash') || isCashSafeAccount(accName) || isBankAccount(accName, accCat);
    const isCreditCategory = catLower.includes('partner') || catLower.includes('liability') || catLower.includes('client') || catLower.includes('revenue') || catLower.includes('income') || catLower.includes('equity') || catLower.includes('capital') || catLower.includes('vendor') || catLower.includes('supplier');
    const targetMainAcc = this.data.mainAccounts.find(m => m.id === selectedAcc.id || isAccountMatch(m.name, accName));
    const effectiveBalanceType = selectedAcc.balanceType || (targetMainAcc ? targetMainAcc.balanceType : null);
    const isDebitNature = effectiveBalanceType 
      ? (effectiveBalanceType === 'debit') 
      : (!isCreditCategory);

    // Detect if this account tracks inflows/receipts (e.g. project advances, client payments, revenue, partners, or HO funding)
    const hasRevenueInflows = (this.data.transactions || []).some(t => 
      (t.type === 'income' && isAccountMatch(t.revenueHead, accName)) ||
      (t.type === 'transfer' && (isAccountMatch(t.revenueHead, accName) || (selectedAcc.category === 'HO Funds Received' && t.toSiteId === selectedAcc.siteId)))
    );

    const isFundTracker = !isBankOrCash && (hasRevenueInflows || isCreditCategory || !isDebitNature);

    let running = absOpen;
    let totalDebit = 0;
    let totalCredit = 0;

    // If opening balance exists, include Opening Balance entry
    if (absOpen !== 0) {
      const openDesc = 'Opening Balance (ابتدائی بقایا)';
      const isDrOpen = isBankOrCash || (!isFundTracker && isDebitNature);
      rows.push({
        id: 'open-' + selectedAcc.id,
        date: 'Opening',
        particular: openDesc,
        description: openDesc,
        ref: 'OPEN',
        siteName: '-',
        debit: isDrOpen ? absOpen : 0,
        credit: isDrOpen ? 0 : absOpen,
        runningBalance: absOpen
      });
      if (isDrOpen) totalDebit += absOpen;
      else totalCredit += absOpen;
    }

    const sortedTxs = [...this.data.transactions].sort((a, b) => {
      if (a.date !== b.date) return (a.date || '').localeCompare(b.date || '');
      return (a.id || '').localeCompare(b.id || '');
    });

    sortedTxs.forEach(t => {
      // Check site scope if not 'all'
      if (siteFilter && siteFilter !== 'all') {
        if (siteFilter === 'main') {
          const affectsMain = (t.siteId === 'main' || !t.siteId) || 
                              t.fromSiteId === 'main' || 
                              t.toSiteId === 'main';
          if (!affectsMain) return;
        } else {
          if (t.siteId !== siteFilter && t.toSiteId !== siteFilter && t.fromSiteId !== siteFilter) {
            return;
          }
        }
      }

      const siteObj = this.getSiteById(t.siteId || t.toSiteId);
      const siteCode = siteObj ? siteObj.code : (t.siteId === 'main' ? 'MAIN' : 'HO');
      const txRef = t.ref || '';

      let isDr = false;
      let isCr = false;
      let desc = t.particular || '';

      const isSiteCashAcc = (selectedAcc.category === 'Asset / Liquidity' || isCashSafeAccount(accName)) && !isMainSafeAccount(accName);
      const targetSiteId = selectedAcc.siteId && selectedAcc.siteId !== 'all' ? selectedAcc.siteId : (siteFilter !== 'all' && siteFilter !== 'main' ? siteFilter : null);

      if (isSiteCashAcc && targetSiteId) {
        if (t.type === 'transfer') {
          if ((t.toSiteId === targetSiteId || (!t.toSiteId && t.siteId === targetSiteId)) && isCashSafeAccount(t.toAccount)) {
            isDr = true;
            desc = `Funds Received: ${desc}`;
          }
          if (t.fromSiteId === targetSiteId && isCashSafeAccount(t.fromAccount)) {
            isCr = true;
            desc = `Refund / Return to Office: ${desc}`;
          }
        } else if (t.type === 'expense' && t.siteId === targetSiteId) {
          const fa = t.fromAccount || '';
          if (!isMainSafeAccount(fa) && !fa.toLowerCase().includes('head office') && !isBankAccount(fa)) {
            isCr = true;
            desc = `Site Expense: ${desc}`;
          }
        }
      } else if (t.type === 'expense') {
        // Destination / Expense Head is DEBIT
        if (isAccountMatch(t.accountHead, accName)) {
          isDr = true;
          desc = `Expense / Payment: ${desc}`;
        }
        // Source / Paid From is CREDIT
        if (isAccountMatch(t.fromAccount, accName) || (!t.fromAccount && isMainSafeAccount(accName) && (t.siteId === 'main' || !t.siteId))) {
          isCr = true;
          desc = `Disbursement / Outflow: ${desc}`;
        }
        // Site-specific Head Office account: direct site expenses paid by Head Office
        if (selectedAcc.category === 'HO Funds Received' || selectedAcc.id === `acc-ho-${selectedAcc.siteId}`) {
          if (t.siteId === selectedAcc.siteId && (isAccountMatch(t.fromAccount, accName) || (t.fromAccount && t.fromAccount.toLowerCase().includes('head office')) || isMainSafeAccount(t.fromAccount) || isBankAccount(t.fromAccount))) {
            if (!isCr) {
              isCr = true;
              desc = `Paid directly by Head Office (${t.fromAccount || 'HO'}): ${t.particular || t.accountHead}`;
            }
          }
        }
      } else if (t.type === 'income') {
        // Destination / Deposited To is DEBIT (Cash/Bank received)
        if (isAccountMatch(t.toAccount, accName) || (!t.toAccount && isMainSafeAccount(accName))) {
          isDr = true;
          desc = `Deposit / Receipt: ${desc}`;
        }
        // Source / Revenue Head is CREDIT
        if (isAccountMatch(t.revenueHead, accName)) {
          isCr = true;
          desc = isBankAccount(accName, accCat) ? `Bank Withdrawal: ${desc}` : `Receipt / Inflow: ${desc}`;
        }
      } else if (t.type === 'transfer') {
        // Destination is DEBIT
        if (isAccountMatch(t.toAccount, accName)) {
          isDr = true;
          desc = `Transfer In: ${desc}`;
        }
        // Source is CREDIT
        if (isAccountMatch(t.fromAccount, accName) || (t.revenueHead && isAccountMatch(t.revenueHead, accName))) {
          isCr = true;
          desc = `Transfer Out: ${desc}`;
        }
        // Main Office remittance to Site
        if (siteFilter === 'main' && (t.fromSiteId === 'main' || !t.fromSiteId) && t.toSiteId && t.toSiteId !== 'main') {
          const targetSite = (this.data.sites || []).find(s => s.id === t.toSiteId);
          if (targetSite && (isAccountMatch(targetSite.name, accName) || isAccountMatch(`${targetSite.name} Account`, accName))) {
            isDr = true;
            desc = `Remittance to Site (${targetSite.name}): ${desc}`;
          }
        }
        // Site returning funds to Main Office
        if (siteFilter === 'main' && t.fromSiteId && t.fromSiteId !== 'main' && (t.toSiteId === 'main' || !t.toSiteId)) {
          const sourceSite = (this.data.sites || []).find(s => s.id === t.fromSiteId);
          if (sourceSite && (isAccountMatch(sourceSite.name, accName) || isAccountMatch(`${sourceSite.name} Account`, accName))) {
            isCr = true;
            desc = `Refund from Site (${sourceSite.name}): ${desc}`;
          }
        }
        // Site-specific Head Office account: funds received from Head Office
        if (selectedAcc.category === 'HO Funds Received' || selectedAcc.id === `acc-ho-${selectedAcc.siteId}`) {
          if ((t.toSiteId === selectedAcc.siteId || (!t.toSiteId && t.siteId === selectedAcc.siteId)) && (t.fromSiteId === 'main' || !t.fromSiteId)) {
            if (!isCr) {
              isCr = true;
              desc = `Funds Received from Head Office: ${t.particular || 'Transfer In'}`;
            }
          }
        }
      }

      if (isDr) {
        totalDebit += t.amount;
        if (isBankOrCash) running += t.amount;
        else if (isFundTracker) running -= t.amount;
        else running += t.amount;
        rows.push({
          id: t.id,
          date: t.date,
          particular: desc,
          description: desc,
          ref: txRef,
          siteName: siteCode,
          debit: t.amount,
          credit: 0,
          runningBalance: running,
          isTransfer: (t.type === 'transfer')
        });
      } else if (isCr) {
        totalCredit += t.amount;
        if (isBankOrCash) running -= t.amount;
        else if (isFundTracker) running += t.amount;
        else running -= t.amount;
        rows.push({
          id: t.id,
          date: t.date,
          particular: desc,
          description: desc,
          ref: txRef,
          siteName: siteCode,
          debit: 0,
          credit: t.amount,
          runningBalance: running,
          isTransfer: (t.type === 'transfer')
        });
      }
    });

    let finalBalance = 0;
    if (isBankOrCash) {
      finalBalance = totalDebit - totalCredit;
    } else if (isFundTracker) {
      finalBalance = totalCredit - totalDebit;
    } else {
      finalBalance = totalDebit - totalCredit;
    }

    return {
      account: selectedAcc,
      accountName: selectedAcc.name,
      category: selectedAcc.category,
      balanceType: effectiveBalanceType || (isDebitNature ? 'debit' : 'credit'),
      openingBalance: absOpen,
      totalDebit,
      totalCredit,
      closingBalance: finalBalance,
      isDebitNature,
      isBankOrCash,
      isFundTracker,
      rows: rows.reverse()
    };
  }

  // =========================================================================
  // 5b. UNIFIED DOUBLE-ENTRY JOURNAL ENGINE (Single Source of Accounting Truth)
  // =========================================================================
  getJournalPostings() {
    const postings = [];
    const allTxs = this.data.transactions || [];
    const sites = this.data.sites || [];
    allTxs.forEach(t => {
      const amt = Number(t.amount) || 0;
      if (amt === 0) return;

      const date = t.date;
      const particular = t.particular || '';
      const ref = t.ref || '';
      const txId = t.id;

      if (t.type === 'expense') {
        const head = t.accountHead || 'General Expense';
        const fa = t.fromAccount || '';
        const isSiteExp = t.siteId && t.siteId !== 'main';
        
        if (!isSiteExp) {
          const creditAcc = (fa && !fa.toLowerCase().includes('site office') && !fa.toLowerCase().includes('site cash')) ? fa : 'Main Cash in Hand (Office Safe)';
          postings.push({
            txId, date, ref, particular,
            scope: 'main',
            siteId: 'main',
            debitAcc: head,
            creditAcc: creditAcc,
            amount: amt
          });
        } else {
          const currentSite = sites.find(s => s.id === t.siteId) || { id: t.siteId, name: 'Site' };
          const paidByHO = (fa && (fa.toLowerCase().includes('head office') || isMainSafeAccount(fa) || isBankAccount(fa))) || !fa;
          const siteCreditAcc = (fa && fa.toLowerCase().includes('head office')) 
            ? fa 
            : `${currentSite.name} Head Office`;
          
          postings.push({
            txId, date, ref, particular,
            scope: 'site',
            siteId: t.siteId,
            debitAcc: head,
            creditAcc: paidByHO ? siteCreditAcc : (fa && fa.includes('Site Office') ? fa : 'Cash In Hand (Site Office)'),
            amount: amt,
            paidByHO: paidByHO
          });

          if (fa && (isMainSafeAccount(fa) || isBankAccount(fa))) {
            postings.push({
              txId, date, ref, particular,
              scope: 'main',
              siteId: 'main',
              debitAcc: `${currentSite.name} Account`,
              creditAcc: fa,
              amount: amt
            });
          }
        }
      } else if (t.type === 'income') {
        const revHead = t.revenueHead || 'General Income';
        const isSiteIncome = t.siteId && t.siteId !== 'main';
        const toAcc = t.toAccount || (isSiteIncome ? 'Cash In Hand (Site Office)' : 'Main Cash in Hand (Office Safe)');
        postings.push({
          txId, date, ref, particular,
          scope: isSiteIncome ? 'site' : 'main',
          siteId: isSiteIncome ? t.siteId : 'main',
          debitAcc: toAcc,
          creditAcc: revHead,
          amount: amt
        });
      } else if (t.type === 'transfer') {
        const fromSite = t.fromSiteId || 'main';
        const toSite = t.toSiteId || 'main';
        const fa = t.fromAccount || 'Main Cash in Hand (Office Safe)';
        const toAcc = t.toAccount || 'Main Cash in Hand (Office Safe)';

        if (fromSite === 'main' && toSite !== 'main') {
          const targetSite = sites.find(s => s.id === toSite) || { id: toSite, name: 'Site' };
          // Sender account in Main: cannot be Site Cash!
          const mainCreditAcc = (fa && !fa.toLowerCase().includes('site office') && !fa.toLowerCase().includes('site cash')) ? fa : 'Main Cash in Hand (Office Safe)';
          postings.push({
            txId, date, ref, particular,
            scope: 'main',
            siteId: 'main',
            debitAcc: `${targetSite.name} Account`,
            creditAcc: mainCreditAcc,
            amount: amt
          });
          postings.push({
            txId, date, ref, particular,
            scope: 'site',
            siteId: toSite,
            debitAcc: toAcc || 'Cash In Hand (Site Office)',
            creditAcc: `${targetSite.name} Head Office`,
            amount: amt
          });
        } else if (fromSite !== 'main' && toSite === 'main') {
          const sourceSite = sites.find(s => s.id === fromSite) || { id: fromSite, name: 'Site' };
          postings.push({
            txId, date, ref, particular,
            scope: 'site',
            siteId: fromSite,
            debitAcc: `${sourceSite.name} Head Office`,
            creditAcc: fa || 'Cash In Hand (Site Office)',
            amount: amt
          });
          postings.push({
            txId, date, ref, particular,
            scope: 'main',
            siteId: 'main',
            debitAcc: toAcc,
            creditAcc: `${sourceSite.name} Account`,
            amount: amt
          });
        } else if (fromSite !== 'main' && toSite !== 'main') {
          const src = sites.find(s => s.id === fromSite) || { id: fromSite, name: 'Source Site' };
          const tgt = sites.find(s => s.id === toSite) || { id: toSite, name: 'Target Site' };
          postings.push({
            txId, date, ref, particular,
            scope: 'site',
            siteId: fromSite,
            debitAcc: `${tgt.name} Remittance`,
            creditAcc: fa || 'Cash In Hand (Site Office)',
            amount: amt
          });
          postings.push({
            txId, date, ref, particular,
            scope: 'site',
            siteId: toSite,
            debitAcc: toAcc || 'Cash In Hand (Site Office)',
            creditAcc: `${src.name} Remittance`,
            amount: amt
          });
        } else {
          postings.push({
            txId, date, ref, particular,
            scope: 'main',
            siteId: 'main',
            debitAcc: toAcc,
            creditAcc: fa,
            amount: amt
          });
        }
      }
    });

    return postings;
  }

  // =========================================================================
  // 6. ACCOUNTS LIST (Derived Dynamically from Unified Postings & Manual Heads)
  // =========================================================================
  getAccounts(siteFilter = 'all') {
    const accounts = [];
    const mainAccounts = this.data.mainAccounts || [];

    // Helper to calculate activity using Unified Double-Entry Postings
    const calcAccountActivity = (a, scope) => {
      const aName = a.name || '';
      const catLower = (a.category || '').toLowerCase();
      const isBankOrCash = catLower.includes('bank') || catLower.includes('cash') || isCashSafeAccount(aName) || isBankAccount(aName, a.category);
      const isCreditCategory = !isBankOrCash && (catLower.includes('partner') || catLower.includes('liability') || catLower.includes('client') || catLower.includes('revenue') || catLower.includes('income') || catLower.includes('equity') || catLower.includes('capital') || catLower.includes('vendor') || catLower.includes('supplier') || catLower.includes('ho funds'));
      const isDebitNature = a.balanceType 
        ? (a.balanceType === 'debit') 
        : (!isCreditCategory);

      let dr = 0;
      let cr = 0;

      const postings = this.getJournalPostings();
      postings.forEach(p => {
        if (scope && scope !== 'all') {
          if (scope === 'main') {
            if (p.scope !== 'main') return;
          } else {
            if (p.scope !== 'site' || p.siteId !== scope) return;
          }
        }

        if (isAccountMatch(p.debitAcc, aName)) dr += p.amount;
        if (isAccountMatch(p.creditAcc, aName)) cr += p.amount;
      });

      const openBal = Math.abs(Number(a.openingBalance) || 0);
      let totalDr = isDebitNature ? (dr + openBal) : dr;
      let totalCr = isDebitNature ? cr : (cr + openBal);
      let bal = isDebitNature ? (totalDr - totalCr) : (totalCr - totalDr);

      return {
        debit: totalDr,
        credit: totalCr,
        balance: bal
      };
    };

    if (siteFilter && siteFilter !== 'all' && siteFilter !== 'main') {
      const siteTxs = this.data.transactions.filter(t => t.siteId === siteFilter || t.toSiteId === siteFilter);

      // 1. Manual user accounts for this site (deduplicated by name)
      const siteAccountsMap = new Map();
      mainAccounts.filter(a => a.siteId === siteFilter).forEach(a => {
        const key = normAccountName(a.name);
        if (!siteAccountsMap.has(key)) {
          siteAccountsMap.set(key, a);
        } else {
          const existing = siteAccountsMap.get(key);
          if ((!existing.openingBalance || Number(existing.openingBalance) === 0) && Number(a.openingBalance) !== 0) {
            siteAccountsMap.set(key, a);
          }
        }
      });

      Array.from(siteAccountsMap.values()).forEach(a => {
        const act = calcAccountActivity(a, siteFilter);
        accounts.push({
          id: a.id,
          name: a.name,
          category: a.category || 'Site Account',
          balanceType: a.balanceType,
          siteId: siteFilter,
          openingBalance: Number(a.openingBalance) || 0,
          debit: act.debit,
          credit: act.credit,
          balance: act.balance
        });
      });

      // Site Cash in Hand = Funds received (transfers) - Expenses paid FROM site cash
      // Expenses paid by Head Office directly (fromAccount = HO account name) do NOT reduce site cash
      // Expenses paid from Main Safe (fromAccount = Main Cash in Hand) also do NOT reduce site cash
      const hoAccObj = mainAccounts.find(a => a.siteId === siteFilter && a.category === 'HO Funds Received');
      const hoAccName = hoAccObj ? hoAccObj.name : null;

      const totalTransfers = siteTxs.filter(t => t.type === 'transfer').reduce((s, t) => s + t.amount, 0);
      const totalDirectIncome = siteTxs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
      const totalAmad = totalTransfers + totalDirectIncome;

      // Only expenses paid from site's OWN cash reduce Cash in Hand
      // Exclude: expenses paid from Main Safe, expenses paid from HO account
      const totalKharcha = siteTxs.filter(t => {
        if (t.type !== 'expense') return false;
        const fa = t.fromAccount || '';
        // If paid from Main Office safe -> NOT site cash
        if (fa && (fa === 'Main Cash in Hand (Office Safe)' || fa.toLowerCase().includes('main cash'))) return false;
        // If paid from HO account -> NOT site cash (HO funded it directly)
        if (hoAccName && fa === hoAccName) return false;
        // If paid from any bank account -> NOT site cash
        if (fa && (fa.toLowerCase().includes('bank') || fa.toLowerCase().includes('meezan') || fa.toLowerCase().includes('alfalah'))) return false;
        return true;
      }).reduce((s, t) => s + t.amount, 0);

      const cashInHand = totalAmad - totalKharcha;

      // 2. Dynamic heads only if transactions exist for this site
      if (siteTxs.length > 0) {
        const hasSiteCashInAccounts = accounts.some(a => isAccountMatch(a.name, 'Cash In Hand (Site Office)') || isAccountMatch(a.name, 'Cash in Hand'));
        if (!hasSiteCashInAccounts) {
          accounts.push({
            id: `site-${siteFilter}-cash`,
            name: 'Cash in Hand',
            category: 'Asset / Liquidity',
            siteId: siteFilter,
            openingBalance: 0,
            debit: cashInHand > 0 ? cashInHand : 0,
            credit: cashInHand < 0 ? Math.abs(cashInHand) : 0,
            balance: cashInHand
          });
        }

        const hasExistingHo = accounts.some(a => 
          a.category === 'HO Funds Received' || 
          a.id === `acc-ho-${siteFilter}` || 
          (a.name && a.name.includes('Head Office'))
        );
        if (totalTransfers > 0 && !hasExistingHo) {
          accounts.push({
            id: `site-${siteFilter}-ho`,
            name: 'Head Office A/c (Funds Received)',
            category: 'Head Office Funding',
            siteId: siteFilter,
            openingBalance: 0,
            debit: 0,
            credit: totalTransfers,
            balance: totalTransfers
          });
        }

        const incomeMap = new Map();
        siteTxs.filter(t => t.type === 'income').forEach(t => {
          const head = t.revenueHead || t.accountHead || 'Direct Income';
          incomeMap.set(head, (incomeMap.get(head) || 0) + t.amount);
        });

        incomeMap.forEach((amt, head) => {
          if (amt > 0 && !accounts.some(a => a.name.toLowerCase() === head.toLowerCase())) {
            accounts.push({
              id: `site-${siteFilter}-inc-${head.toLowerCase().replace(/\s+/g, '-')}`,
              name: head,
              category: 'Revenue',
              siteId: siteFilter,
              openingBalance: 0,
              debit: 0,
              credit: amt,
              balance: amt
            });
          }
        });

        const expenseMap = new Map();
        siteTxs.filter(t => t.type === 'expense').forEach(t => {
          const head = t.accountHead || 'Other';
          expenseMap.set(head, (expenseMap.get(head) || 0) + t.amount);
        });

        expenseMap.forEach((amt, head) => {
          if (amt > 0 && !accounts.some(a => a.name.toLowerCase() === head.toLowerCase())) {
            accounts.push({
              id: `site-${siteFilter}-exp-${head.toLowerCase().replace(/\s+/g, '-')}`,
              name: head,
              category: 'Site Expense',
              siteId: siteFilter,
              openingBalance: 0,
              debit: amt,
              credit: 0,
              balance: amt
            });
          }
        });
      }

      return accounts;
    }

    if (siteFilter === 'main') {
      // 1. Manual user accounts for main (smart deduplicated by name)
      const mainAccountsMap = new Map();
      mainAccounts.filter(a => (!a.siteId || a.siteId === 'main') && !a.name.toLowerCase().includes('site office') && !a.name.toLowerCase().includes('site cash')).forEach(a => {
        const key = normAccountName(a.name);
        if (!mainAccountsMap.has(key)) {
          mainAccountsMap.set(key, a);
        } else {
          const existing = mainAccountsMap.get(key);
          if ((!existing.openingBalance || Number(existing.openingBalance) === 0) && Number(a.openingBalance) !== 0) {
            mainAccountsMap.set(key, a);
          }
        }
      });

      Array.from(mainAccountsMap.values()).forEach(a => {
        const act = calcAccountActivity(a, 'main');
        accounts.push({
          id: a.id,
          name: a.name,
          category: a.category || 'General',
          balanceType: a.balanceType,
          siteId: 'main',
          openingBalance: Number(a.openingBalance) || 0,
          debit: act.debit,
          credit: act.credit,
          balance: act.balance
        });
      });

      // 2. Add Central Cash in Hand if not explicitly present
      if (!accounts.some(a => isCashSafeAccount(a.name))) {
        const cashAct = calcAccountActivity({ name: 'Main Cash in Hand (Office Safe)', category: 'Asset / Cash', openingBalance: 0, balanceType: 'debit' }, 'main');
        accounts.unshift({
          id: 'acc-main-cash',
          name: 'Main Cash in Hand (Office Safe)',
          category: 'Asset / Cash',
          balanceType: 'debit',
          siteId: 'main',
          openingBalance: 0,
          debit: cashAct.debit,
          credit: cashAct.credit,
          balance: cashAct.balance
        });
      }

      this.data.sites.forEach(s => {
        const sent = this.data.transactions
          .filter(t => t.type === 'transfer' && t.toSiteId === s.id && (t.fromSiteId === 'main' || !t.fromSiteId))
          .reduce((sum, t) => sum + t.amount, 0);
        const returned = this.data.transactions
          .filter(t => t.type === 'transfer' && t.fromSiteId === s.id && (t.toSiteId === 'main' || !t.toSiteId))
          .reduce((sum, t) => sum + t.amount, 0);
        const netRemittance = sent - returned;
        if (netRemittance !== 0 && !accounts.some(a => a.toSiteId === s.id || isAccountMatch(a.name, `${s.name} Account`))) {
          accounts.push({
            id: `acc-main-site-${s.id}`,
            name: `${s.name} Account`,
            category: 'Site Remittance',
            balanceType: 'debit',
            siteId: 'main',
            toSiteId: s.id,
            openingBalance: 0,
            debit: netRemittance > 0 ? netRemittance : 0,
            credit: netRemittance < 0 ? Math.abs(netRemittance) : 0,
            balance: netRemittance
          });
        }
      });

      // 3. Dynamic unlisted expense & revenue heads from transactions
      const scopeMainTxs = this.data.transactions.filter(t => 
        (t.siteId === 'main' || !t.siteId) || 
        t.fromSiteId === 'main' || 
        t.toSiteId === 'main'
      );
      const unlistedMainExp = new Set(scopeMainTxs.filter(t => t.type === 'expense' && t.accountHead).map(t => t.accountHead));
      unlistedMainExp.forEach(head => {
        if (!accounts.some(a => isAccountMatch(a.name, head))) {
          const act = calcAccountActivity({ name: head, category: 'Expense', openingBalance: 0, balanceType: 'debit' }, 'main');
          if (act.debit > 0 || act.credit > 0) {
            accounts.push({
              id: `acc-main-exp-${head.toLowerCase().replace(/\s+/g, '-')}`,
              name: head,
              category: 'Expense',
              balanceType: 'debit',
              siteId: 'main',
              openingBalance: 0,
              debit: act.debit,
              credit: act.credit,
              balance: act.balance
            });
          }
        }
      });
      const unlistedMainRev = new Set(scopeMainTxs.filter(t => t.type === 'income' && t.revenueHead).map(t => t.revenueHead));
      unlistedMainRev.forEach(head => {
        if (!accounts.some(a => isAccountMatch(a.name, head))) {
          const act = calcAccountActivity({ name: head, category: 'Revenue', openingBalance: 0, balanceType: 'credit' }, 'main');
          if (act.debit > 0 || act.credit > 0) {
            accounts.push({
              id: `acc-main-rev-${head.toLowerCase().replace(/\s+/g, '-')}`,
              name: head,
              category: 'Revenue',
              balanceType: 'credit',
              siteId: 'main',
              openingBalance: 0,
              debit: act.debit,
              credit: act.credit,
              balance: act.balance
            });
          }
        }
      });

      // 4. Ensure all accounts with journal postings in main scope are included
      const mainPostings = this.getJournalPostings().filter(p => p.scope === 'main');
      const allPostingAccs = new Set();
      mainPostings.forEach(p => {
        if (p.debitAcc) allPostingAccs.add(p.debitAcc);
        if (p.creditAcc) allPostingAccs.add(p.creditAcc);
      });
      allPostingAccs.forEach(accName => {
        if (accName.toLowerCase().includes('site office') || (accName.toLowerCase().includes('site') && accName.toLowerCase().includes('cash'))) return;
        if (!accounts.some(a => isAccountMatch(a.name, accName))) {
          const act = calcAccountActivity({ name: accName, category: 'Other', openingBalance: 0, balanceType: 'debit' }, 'main');
          if (act.debit > 0 || act.credit > 0) {
            accounts.push({
              id: `acc-main-dyn-${accName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
              name: accName,
              category: 'Other',
              balanceType: 'debit',
              siteId: 'main',
              openingBalance: 0,
              debit: act.debit,
              credit: act.credit,
              balance: act.balance
            });
          }
        }
      });

      return accounts;
    }

    // Consolidated 'all':
    // 1. Manual user accounts (main + all sites, smart deduplication by name)
    const nameMap = new Map();
    mainAccounts.forEach(a => {
      const key = normAccountName(a.name);
      if (!nameMap.has(key)) {
        nameMap.set(key, a);
      } else {
        const existing = nameMap.get(key);
        if ((!existing.openingBalance || Number(existing.openingBalance) === 0) && Number(a.openingBalance) !== 0) {
          nameMap.set(key, a);
        }
      }
    });
    const targetAccounts = Array.from(nameMap.values());
    targetAccounts.forEach(a => {
      const act = calcAccountActivity(a, 'all');
      accounts.push({
        id: a.id,
        name: a.name,
        category: a.category || 'General',
        balanceType: a.balanceType,
        siteId: a.siteId || 'all',
        openingBalance: Number(a.openingBalance) || 0,
        debit: act.debit,
        credit: act.credit,
        balance: act.balance
      });
    });

    // 2. Central Cash in Hand
    if (!accounts.some(a => isCashSafeAccount(a.name))) {
      const cashAct = calcAccountActivity({ name: 'Main Cash in Hand (Office Safe)', category: 'Asset / Cash', openingBalance: 0, balanceType: 'debit' }, 'all');
      accounts.unshift({
        id: 'acc-main-cash',
        name: 'Main Cash in Hand (Office Safe)',
        category: 'Asset / Cash',
        balanceType: 'debit',
        siteId: 'all',
        openingBalance: 0,
        debit: cashAct.debit,
        credit: cashAct.credit,
        balance: cashAct.balance
      });
    }

    // 3. Dynamic unlisted expense & revenue heads from transactions
    const unlistedAllExp = new Set(this.data.transactions.filter(t => t.type === 'expense' && t.accountHead).map(t => t.accountHead));
    unlistedAllExp.forEach(head => {
      if (!accounts.some(a => isAccountMatch(a.name, head))) {
        const act = calcAccountActivity({ name: head, category: 'Expense', openingBalance: 0, balanceType: 'debit' }, 'all');
        if (act.debit > 0 || act.credit > 0) {
          accounts.push({
            id: `acc-all-exp-${head.toLowerCase().replace(/\s+/g, '-')}`,
            name: head,
            category: 'Expense',
            balanceType: 'debit',
            siteId: 'all',
            openingBalance: 0,
            debit: act.debit,
            credit: act.credit,
            balance: act.balance
          });
        }
      }
    });
    const unlistedAllRev = new Set(this.data.transactions.filter(t => t.type === 'income' && t.revenueHead).map(t => t.revenueHead));
    unlistedAllRev.forEach(head => {
      if (!accounts.some(a => isAccountMatch(a.name, head))) {
        const act = calcAccountActivity({ name: head, category: 'Revenue', openingBalance: 0, balanceType: 'credit' }, 'all');
        if (act.debit > 0 || act.credit > 0) {
          accounts.push({
            id: `acc-all-rev-${head.toLowerCase().replace(/\s+/g, '-')}`,
            name: head,
            category: 'Revenue',
            balanceType: 'credit',
            siteId: 'all',
            openingBalance: 0,
            debit: act.debit,
            credit: act.credit,
            balance: act.balance
          });
        }
      }
    });

    // 3b. Dynamic Head Office accounts from site expenses in consolidated scope
    const unlistedAllHo = new Set(this.data.transactions.filter(t => t.fromAccount && t.fromAccount.toLowerCase().includes('head office')).map(t => t.fromAccount));
    unlistedAllHo.forEach(head => {
      if (!accounts.some(a => isAccountMatch(a.name, head))) {
        const act = calcAccountActivity({ name: head, category: 'HO Funds Received', openingBalance: 0, balanceType: 'credit' }, 'all');
        if (act.debit > 0 || act.credit > 0) {
          accounts.push({
            id: `acc-all-ho-${head.toLowerCase().replace(/\s+/g, '-')}`,
            name: head,
            category: 'HO Funds Received',
            balanceType: 'credit',
            siteId: 'all',
            openingBalance: 0,
            debit: act.debit,
            credit: act.credit,
            balance: act.balance
          });
        }
      }
    });

    // 4. (Site cash is already dynamically captured via unified postings in Step 5 below)

    // 5. Ensure all accounts with journal postings in 'all' scope are included
    const allPostings = this.getJournalPostings();
    const allPostingAccs = new Set();
    allPostings.forEach(p => {
      if (p.debitAcc) allPostingAccs.add(p.debitAcc);
      if (p.creditAcc) allPostingAccs.add(p.creditAcc);
    });
    allPostingAccs.forEach(accName => {
      if (!accounts.some(a => isAccountMatch(a.name, accName))) {
        const act = calcAccountActivity({ name: accName, category: 'Other', openingBalance: 0, balanceType: 'debit' }, 'all');
        if (act.debit > 0 || act.credit > 0) {
          accounts.push({
            id: `acc-all-dyn-${accName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
            name: accName,
            category: 'Other',
            balanceType: 'debit',
            siteId: 'all',
            openingBalance: 0,
            debit: act.debit,
            credit: act.credit,
            balance: act.balance
          });
        }
      }
    });

    return accounts;
  }

  // =========================================================================
  // 7. TRIAL BALANCE (Dynamic Double-Entry Balancing Engine)
  // =========================================================================
  getTrialBalance(siteFilter = 'all') {
    const accounts = this.getAccounts(siteFilter);
    const rows = [];
    let totalDebit = 0;
    let totalCredit = 0;

    accounts.forEach(a => {
      const dr = Number(a.debit) || 0;
      const cr = Number(a.credit) || 0;
      const diff = dr - cr;
      if (dr !== 0 || cr !== 0 || diff !== 0) {
        let netDr = 0;
        let netCr = 0;
        if (diff > 0) {
          netDr = diff;
          totalDebit += netDr;
        } else if (diff < 0) {
          netCr = Math.abs(diff);
          totalCredit += netCr;
        }
        rows.push({
          id: a.id,
          name: a.name,
          category: a.category || 'General',
          siteId: a.siteId || (siteFilter === 'all' ? 'all' : (siteFilter || 'main')),
          debit: netDr,
          credit: netCr,
          balance: Math.abs(diff),
          isMainNet: true,
          isNet: true
        });
      }
    });

    const diff = Math.abs(totalDebit - totalCredit);
    let scopeName = 'All Sites Consolidated';
    if (siteFilter === 'main') scopeName = 'Head Office / Main';
    else if (siteFilter && siteFilter !== 'all') {
      const site = this.getSiteById(siteFilter);
      scopeName = site ? site.name : 'Site';
    }

    return {
      scopeName: `${scopeName} Trial Balance`,
      rows,
      totalDebit,
      totalCredit,
      difference: diff,
      isBalanced: diff === 0,
      eliminatedAmount: 0,
      note: diff === 0 ? 'Trial Balance is verified & balanced: Total Debits = Total Credits.' : `Difference: ${formatMoney(diff)}`
    };
  }

  // =========================================================================
  // 8. FINANCIAL SUMMARY & FLOW
  // =========================================================================
  getFinancialSummary(siteFilter = 'all') {
    if (siteFilter && siteFilter !== 'all' && siteFilter !== 'main') {
      const site = this.getSiteById(siteFilter);
      const siteTxs = this.data.transactions.filter(t => t.siteId === siteFilter || t.toSiteId === siteFilter);

      const cbData = this.getCashBookData(siteFilter);
      const cashInHand = cbData.currentCashInHand;

      const transfersIn = siteTxs.filter(t => (t.type === 'transfer' && (t.toSiteId === siteFilter || (!t.toSiteId && t.siteId === siteFilter))) || (t.type === 'income' && (t.siteId === siteFilter || t.toSiteId === siteFilter))).reduce((s, t) => s + t.amount, 0);
      const transfersOut = siteTxs.filter(t => t.type === 'transfer' && t.fromSiteId === siteFilter).reduce((s, t) => s + t.amount, 0);
      const netTransfers = transfersIn - transfersOut;

      const allExpenses = siteTxs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

      return {
        scopeName: site ? site.name : 'Site View',
        siteCode: site ? site.code : 'SITE',
        isSite: true,
        // Crucial client requirement: Site has NO income/revenue!
        totalRevenue: 0,
        totalAmad: netTransfers,
        totalExpenses: allExpenses,
        totalBalance: cashInHand, // Cash in hand (unified with Cash Book)
        budget: site ? site.budget : 0,
        flowSteps: ['HEAD OFFICE', 'Funds to Site', 'Site Cash Book', 'Site Expenses', 'Cash in Hand']
      };
    }

    if (siteFilter === 'main') {
      const totalRev = this.data.transactions.filter(t => t.type === 'income' && (t.siteId === 'main' || !t.siteId)).reduce((s, t) => s + t.amount, 0);
      const sentToSites = this.data.transactions.filter(t => t.type === 'transfer' && (t.fromSiteId === 'main' || !t.fromSiteId) && t.toSiteId && t.toSiteId !== 'main').reduce((s, t) => s + t.amount, 0);
      const mainExp = this.data.transactions.filter(t => t.type === 'expense' && (t.siteId === 'main' || !t.siteId)).reduce((s, t) => s + t.amount, 0);
      const centralCash = this.getCashBookData('main').currentCashInHand;

      return {
        scopeName: 'Main / Head Office',
        siteCode: 'MAIN',
        isSite: false,
        totalRevenue: totalRev,
        sentToSites,
        totalExpenses: mainExp,
        totalBalance: centralCash,
        budget: 0,
        flowSteps: ['Project Income', 'Main Cash Book', 'Main Ledger', 'Main Trial Balance', 'Funds sent to Sites']
      };
    }

    // All Sites Consolidated
    const totalRev = this.data.transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const totalExp = this.data.transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const netCash = this.getCashBookData('all').currentCashInHand;
    const totalBudget = this.data.sites.reduce((s, st) => s + (st.budget || 0), 0);

    return {
      scopeName: 'All Sites Consolidated',
      siteCode: 'ALL',
      isSite: false,
      totalRevenue: totalRev,
      totalExpenses: totalExp,
      totalBalance: netCash,
      budget: totalBudget,
      flowSteps: ['Head Office Revenue', 'Internal Fund Transfers', 'Site Cash Books', 'Expenses & Wages', 'Net Liquidity']
    };
  }

  // =========================================================================
  // 9. HELPER BALANCE CALCULATORS
  // =========================================================================
  calculateMainCashBalance() {
    return this.getCashBookData('main').currentCashInHand;
  }

  calculateAccountBalance(accountName) {
    const allAccounts = this.getAccounts('all');
    const matched = allAccounts.find(a => isAccountMatch(a.name, accountName));
    return matched ? matched.balance : 0;
  }

  calculateConsolidatedCashInHand() {
    return this.calculateAccountBalance('Main Cash in Hand (Office Safe)');
  }

  getExpensesBreakdown(siteFilter = 'all') {
    const txs = this.getTransactions({ siteId: siteFilter, type: 'expense' });
    const headMap = new Map();
    txs.forEach(t => {
      const h = t.accountHead || 'Other';
      headMap.set(h, (headMap.get(h) || 0) + t.amount);
    });

    const total = Array.from(headMap.values()).reduce((s, a) => s + a, 0) || 1;
    return Array.from(headMap.entries()).map(([name, amt]) => ({
      name,
      amount: amt,
      percent: Math.round((amt / total) * 100),
      isUp: amt > 50000
    }));
  }

  getRevenueBreakdown(siteFilter = 'all') {
    // Only Main has revenue
    if (siteFilter && siteFilter !== 'all' && siteFilter !== 'main') {
      return [];
    }
    const txs = this.getTransactions({ siteId: 'main', type: 'income' });
    const total = txs.reduce((s, t) => s + t.amount, 0) || 1;
    return txs.map(t => ({
      name: t.particular || t.revenueHead,
      amount: t.amount,
      percent: Math.round((t.amount / total) * 100),
      date: t.date
    }));
  }

  getCashFlowData(siteFilter = 'all', period = 'monthly') {
    const evalTx = (t) => {
      if (siteFilter && siteFilter !== 'all' && siteFilter !== 'main') {
        if (t.type === 'transfer' && t.toSiteId === siteFilter) {
          return { isDr: true, isCr: false, amount: t.amount };
        }
        if (t.type === 'expense' && t.siteId === siteFilter) {
          const fa = t.fromAccount || '';
          if (fa && (fa === 'Main Cash in Hand (Office Safe)' || fa.toLowerCase().includes('main cash'))) return null;
          if (fa && fa.toLowerCase().includes('head office')) return null;
          return { isDr: false, isCr: true, amount: t.amount };
        }
        return null;
      }
      if (siteFilter === 'main') {
        if (t.type === 'income') {
          return { isDr: true, isCr: false, amount: t.amount };
        }
        if (t.type === 'transfer' && (t.fromSiteId === 'main' || !t.fromSiteId)) {
          return { isDr: false, isCr: true, amount: t.amount };
        }
        if (t.type === 'expense' && t.siteId === 'main') {
          return { isDr: false, isCr: true, amount: t.amount };
        }
        return null;
      }
      // Consolidated 'all':
      if (t.type === 'income') {
        return { isDr: true, isCr: false, amount: t.amount };
      }
      if (t.type === 'expense') {
        return { isDr: false, isCr: true, amount: t.amount };
      }
      return null;
    };

    const relevant = [];
    this.data.transactions.forEach(t => {
      const res = evalTx(t);
      if (res && t.date) {
        relevant.push({ t, res });
      }
    });

    if (relevant.length === 0) {
      return [];
    }

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    if (period === 'weekly') {
      const weekMap = new Map();

      relevant.forEach(({ t, res }) => {
        const parts = t.date.split('-');
        if (parts.length < 3) return;
        const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
        if (isNaN(d.getTime())) return;

        // Monday start of week
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1);
        const monday = new Date(d.getFullYear(), d.getMonth(), diff);
        const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
        const weekKey = `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`;

        if (!weekMap.has(weekKey)) {
          const mLabel = `${monday.getDate()} ${monthNames[monday.getMonth()]}`;
          const sLabel = `${sunday.getDate()} ${monthNames[sunday.getMonth()]}`;
          weekMap.set(weekKey, {
            weekKey,
            month: mLabel,
            label: mLabel,
            fullLabel: `Week (${mLabel} - ${sLabel})`,
            debit: 0,
            credit: 0,
            txIds: []
          });
        }

        const entry = weekMap.get(weekKey);
        if (res.isDr) entry.debit += res.amount;
        if (res.isCr) entry.credit += res.amount;
        if (t.id && !entry.txIds.includes(t.id)) entry.txIds.push(t.id);
      });

      const today = getPakistanDate();
      return Array.from(weekMap.values())
        .sort((a, b) => a.weekKey.localeCompare(b.weekKey))
        .map(w => ({
          ...w,
          isCurrent: today >= w.weekKey
        }));
    }

    // Monthly: Group ONLY by months that exist in relevant transactions
    const monthMap = new Map();

    relevant.forEach(({ t, res }) => {
      const ym = t.date.slice(0, 7);
      if (!monthMap.has(ym)) {
        const [yearStr, mStr] = ym.split('-');
        const mIdx = parseInt(mStr, 10) - 1;
        const mName = monthNames[mIdx] || ym;
        monthMap.set(ym, {
          ym,
          month: mName,
          label: mName,
          fullLabel: `${mName} ${yearStr}`,
          debit: 0,
          credit: 0,
          txIds: []
        });
      }

      const entry = monthMap.get(ym);
      if (res.isDr) entry.debit += res.amount;
      if (res.isCr) entry.credit += res.amount;
      if (t.id && !entry.txIds.includes(t.id)) entry.txIds.push(t.id);
    });

    const curYm = getPakistanMonth();
    return Array.from(monthMap.values())
      .sort((a, b) => a.ym.localeCompare(b.ym))
      .map(m => ({
        ...m,
        isCurrent: m.ym === curYm
      }));
  }
}

export const store = new Store();
