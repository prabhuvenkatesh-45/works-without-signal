import { getDatabase } from './database';
import { getTodayDateRange } from '../utils/dateUtils';

function mapRowToVisit(row) {
  return {
    id: String(row.id),
    shopName: String(row.shopName || ''),
    outcome: String(row.outcome || ''),
    notes: row.notes != null ? String(row.notes) : '',
    createdAt: String(row.createdAt || ''),
    syncStatus: String(row.syncStatus || 'pending'),
    retryCount: Number(row.retryCount || 0),
    lastSyncAttempt: row.lastSyncAttempt != null ? String(row.lastSyncAttempt) : null,
  };
}

export const visitRepository = {
  async insertVisit(visit) {
    const db = await getDatabase();
    await db.execute(
      `INSERT INTO visits (
        id, shopName, outcome, notes, createdAt, syncStatus, retryCount, lastSyncAttempt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        visit.id,
        visit.shopName,
        visit.outcome,
        visit.notes || '',
        visit.createdAt,
        visit.syncStatus,
        visit.retryCount || 0,
        visit.lastSyncAttempt || null,
      ],
    );
    return visit;
  },

  async getTodayVisits(referenceDate = new Date()) {
    const db = await getDatabase();
    const { startIso, endIso } = getTodayDateRange(referenceDate);
    const result = await db.execute(
      `SELECT id, shopName, outcome, notes, createdAt, syncStatus, retryCount, lastSyncAttempt
       FROM visits
       WHERE createdAt >= ? AND createdAt < ?
       ORDER BY createdAt DESC`,
      [startIso, endIso],
    );
    const rows = Array.isArray(result?.rows) ? result.rows : [];
    return rows.map(mapRowToVisit);
  },

  async getPendingOrFailedVisits() {
    const db = await getDatabase();
    const result = await db.execute(
      `SELECT id, shopName, outcome, notes, createdAt, syncStatus, retryCount, lastSyncAttempt
       FROM visits
       WHERE syncStatus IN ('pending', 'failed')
       ORDER BY createdAt ASC`,
    );
    const rows = Array.isArray(result?.rows) ? result.rows : [];
    return rows.map(mapRowToVisit);
  },

  async updateVisit({ id, shopName, outcome, notes, syncStatus, retryCount, lastSyncAttempt }) {
    const db = await getDatabase();
    await db.execute(
      `UPDATE visits
       SET shopName = ?, outcome = ?, notes = ?, syncStatus = ?, retryCount = ?, lastSyncAttempt = ?
       WHERE id = ?`,
      [
        shopName,
        outcome,
        notes || '',
        syncStatus,
        retryCount || 0,
        lastSyncAttempt || null,
        id,
      ],
    );
  },

  async deleteVisit(id) {
    const db = await getDatabase();
    await db.execute('DELETE FROM visits WHERE id = ?', [id]);
  },

  async updateVisitSyncStatus({ id, syncStatus, retryCount, lastSyncAttempt }) {
    const db = await getDatabase();
    await db.execute(
      `UPDATE visits
       SET syncStatus = ?, retryCount = ?, lastSyncAttempt = ?
       WHERE id = ?`,
      [syncStatus, retryCount, lastSyncAttempt, id],
    );
  },
};
