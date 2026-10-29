/**
 * @file turso.js
 * Cloud Database Service for Summit Estate & Builders (Turso / LibSQL)
 */

import { createClient } from '@libsql/client/web';
import { TURSO_CONFIG } from './config.js';

export const turso = createClient({
  url: TURSO_CONFIG.url,
  authToken: TURSO_CONFIG.token
});

/**
 * Fetch all records from Turso Cloud
 */
export async function fetchCloudData() {
  try {
    const [sitesRes, workersRes, txsRes, accsRes] = await Promise.all([
      turso.execute('SELECT * FROM sites ORDER BY id ASC'),
      turso.execute('SELECT * FROM workers ORDER BY id ASC'),
      turso.execute('SELECT * FROM transactions ORDER BY date DESC, id DESC'),
      turso.execute('SELECT * FROM main_accounts ORDER BY id ASC')
    ]);

    const sites = sitesRes.rows.map(row => ({
      id: String(row.id),
      code: String(row.code || ''),
      name: String(row.name || ''),
      location: String(row.location || ''),
      client: String(row.client || ''),
      budget: Number(row.budget) || 0,
      createdDate: String(row.createdDate || '')
    }));

    const workers = workersRes.rows.map(row => ({
      id: String(row.id),
      name: String(row.name || ''),
      siteId: String(row.siteId || ''),
      role: String(row.role || 'Worker'),
      phone: String(row.phone || '')
    }));

    const transactions = txsRes.rows.map(row => ({
      id: String(row.id),
      date: String(row.date || ''),
      type: String(row.type || 'expense'),
      amount: Number(row.amount) || 0,
      particular: String(row.particular || ''),
      ref: String(row.ref || ''),
      siteId: row.siteId ? String(row.siteId) : null,
      toSiteId: row.toSiteId ? String(row.toSiteId) : null,
      fromSiteId: row.fromSiteId ? String(row.fromSiteId) : null,
      fromAccount: row.fromAccount ? String(row.fromAccount) : null,
      toAccount: row.toAccount ? String(row.toAccount) : null,
      accountHead: row.accountHead ? String(row.accountHead) : null,
      revenueHead: row.revenueHead ? String(row.revenueHead) : null,
      workerId: row.workerId ? String(row.workerId) : null,
      workerName: row.workerName ? String(row.workerName) : null
    }));

    const mainAccounts = accsRes.rows.map(row => ({
      id: String(row.id),
      name: String(row.name || ''),
      category: String(row.category || ''),
      openingBalance: Math.abs(Number(row.openingBalance) || 0),
      balanceType: String(row.balanceType || (Number(row.openingBalance) < 0 ? 'debit' : 'credit')),
      siteId: row.siteId ? String(row.siteId) : null
    }));

    return {
      sites,
      workers,
      transactions,
      mainAccounts
    };
  } catch (error) {
    console.error('Error fetching data from Turso Cloud:', error);
    throw error;
  }
}

/**
 * Site Operations
 */
export async function tursoInsertSite(site) {
  try {
    await turso.execute({
      sql: 'INSERT INTO sites (id, code, name, location, client, budget, createdDate) VALUES (?, ?, ?, ?, ?, ?, ?)',
      args: [site.id, site.code, site.name, site.location || '', site.client || '', site.budget || 0, site.createdDate || '']
    });
  } catch (e) {
    console.error('Turso insert site failed:', e);
  }
}

export async function tursoUpdateSite(id, site) {
  try {
    await turso.execute({
      sql: 'UPDATE sites SET code = ?, name = ?, location = ?, client = ?, budget = ? WHERE id = ?',
      args: [site.code, site.name, site.location || '', site.client || '', site.budget || 0, id]
    });
  } catch (e) {
    console.error('Turso update site failed:', e);
  }
}

export async function tursoDeleteSite(id) {
  try {
    await turso.batch([
      { sql: 'DELETE FROM sites WHERE id = ?', args: [id] },
      { sql: "UPDATE workers SET siteId = '' WHERE siteId = ?", args: [id] },
      { sql: 'DELETE FROM transactions WHERE siteId = ? OR toSiteId = ? OR fromSiteId = ?', args: [id, id, id] }
    ]);
  } catch (e) {
    console.error('Turso delete site failed:', e);
  }
}

/**
 * Worker Operations
 */
export async function tursoInsertWorker(worker) {
  try {
    await turso.execute({
      sql: 'INSERT INTO workers (id, name, siteId, role, phone) VALUES (?, ?, ?, ?, ?)',
      args: [worker.id, worker.name, worker.siteId || '', worker.role || 'Worker', worker.phone || '']
    });
  } catch (e) {
    console.error('Turso insert worker failed:', e);
  }
}

export async function tursoUpdateWorker(id, worker) {
  try {
    await turso.execute({
      sql: 'UPDATE workers SET name = ?, siteId = ?, role = ?, phone = ? WHERE id = ?',
      args: [worker.name, worker.siteId || '', worker.role || 'Worker', worker.phone || '', id]
    });
  } catch (e) {
    console.error('Turso update worker failed:', e);
  }
}

export async function tursoDeleteWorker(id) {
  try {
    await turso.execute({
      sql: 'DELETE FROM workers WHERE id = ?',
      args: [id]
    });
  } catch (e) {
    console.error('Turso delete worker failed:', e);
  }
}

/**
 * Transaction Operations
 */
export async function tursoInsertTransaction(tx) {
  try {
    await turso.execute({
      sql: `INSERT INTO transactions (
        id, date, type, amount, particular, ref,
        siteId, toSiteId, fromSiteId, fromAccount, toAccount,
        accountHead, revenueHead, workerId, workerName
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        tx.id,
        tx.date,
        tx.type,
        tx.amount || 0,
        tx.particular || '',
        tx.ref || '',
        tx.siteId || null,
        tx.toSiteId || null,
        tx.fromSiteId || null,
        tx.fromAccount || null,
        tx.toAccount || null,
        tx.accountHead || null,
        tx.revenueHead || null,
        tx.workerId || null,
        tx.workerName || null
      ]
    });
  } catch (e) {
    console.error('Turso insert transaction failed:', e);
  }
}

export async function tursoUpdateTransaction(id, tx) {
  try {
    await turso.execute({
      sql: `UPDATE transactions SET
        date = ?, type = ?, amount = ?, particular = ?, ref = ?,
        siteId = ?, toSiteId = ?, fromSiteId = ?, fromAccount = ?, toAccount = ?,
        accountHead = ?, revenueHead = ?, workerId = ?, workerName = ?
      WHERE id = ?`,
      args: [
        tx.date,
        tx.type || 'expense',
        tx.amount || 0,
        tx.particular || '',
        tx.ref || '',
        tx.siteId || null,
        tx.toSiteId || null,
        tx.fromSiteId || null,
        tx.fromAccount || null,
        tx.toAccount || null,
        tx.accountHead || null,
        tx.revenueHead || null,
        tx.workerId || null,
        tx.workerName || null,
        id
      ]
    });
  } catch (e) {
    console.error('Turso update transaction failed:', e);
  }
}

export async function tursoDeleteTransaction(id) {
  try {
    await turso.execute({
      sql: 'DELETE FROM transactions WHERE id = ?',
      args: [id]
    });
  } catch (e) {
    console.error('Turso delete transaction failed:', e);
  }
}

/**
 * Account Operations
 */
export async function tursoInsertAccount(acc) {
  try {
    await turso.execute({
      sql: 'INSERT INTO main_accounts (id, name, category, openingBalance, balanceType, siteId) VALUES (?, ?, ?, ?, ?, ?)',
      args: [acc.id, acc.name, acc.category || 'General', Math.abs(Number(acc.openingBalance) || 0), acc.balanceType || 'debit', acc.siteId || null]
    });
  } catch (e) {
    console.error('Turso insert account failed:', e);
  }
}

export async function tursoUpdateAccount(id, acc) {
  try {
    await turso.execute({
      sql: 'UPDATE main_accounts SET name = ?, category = ?, openingBalance = ?, balanceType = ?, siteId = ? WHERE id = ?',
      args: [acc.name, acc.category || 'General', Math.abs(Number(acc.openingBalance) || 0), acc.balanceType || 'debit', acc.siteId || null, id]
    });
  } catch (e) {
    console.error('Turso update account failed:', e);
  }
}

export async function tursoDeleteAccount(id) {
  try {
    await turso.execute({
      sql: 'DELETE FROM main_accounts WHERE id = ?',
      args: [id]
    });
  } catch (e) {
    console.error('Turso delete account failed:', e);
  }
}

