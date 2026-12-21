import {
  buildSampleVisits,
  CURRENT_SEED_VERSION,
  migrateAndSeedDatabase,
  seedInitialVisitsIfEmpty,
} from '../src/database/seedData';
import { getTodayDateRange } from '../src/utils/dateUtils';

describe('seedData', () => {
  test('builds one sample visit for each sync status within today range even just after midnight', () => {
    const justAfterMidnight = new Date('2026-12-21T00:05:00+05:30');
    const { startIso, endIso } = getTodayDateRange(justAfterMidnight);
    const samples = buildSampleVisits(justAfterMidnight);

    expect(samples).toHaveLength(3);
    expect(samples.map(v => v.syncStatus).sort()).toEqual(['failed', 'pending', 'synced']);

    for (const visit of samples) {
      expect(visit.createdAt >= startIso && visit.createdAt < endIso).toBe(true);
    }
  });

  test('seeds database when visits table is empty', async () => {
    const execute = jest
      .fn()
      .mockResolvedValueOnce({ rows: [{ count: 0 }] })
      .mockResolvedValue({ rows: [] });

    const seeded = await seedInitialVisitsIfEmpty({ execute });

    expect(seeded).toBe(true);
    expect(execute).toHaveBeenCalledTimes(4);
    expect(execute).toHaveBeenNthCalledWith(1, 'SELECT COUNT(*) AS count FROM visits');
  });

  test('skips seeding when database already contains visits', async () => {
    const execute = jest.fn().mockResolvedValueOnce({ rows: [{ count: 2 }] });

    const seeded = await seedInitialVisitsIfEmpty({ execute });

    expect(seeded).toBe(false);
    expect(execute).toHaveBeenCalledTimes(1);
  });

  test('removes previous visits once and seeds fresh samples when seed_version differs', async () => {
    const execute = jest
      .fn()
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValue({ rows: [] });

    const migrated = await migrateAndSeedDatabase({ execute });

    expect(migrated).toBe(true);
    expect(execute).toHaveBeenNthCalledWith(2, 'DELETE FROM visits');
    expect(execute).toHaveBeenLastCalledWith(
      "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('seed_version', ?)",
      [CURRENT_SEED_VERSION],
    );
  });

  test('preserves visits across restarts once CURRENT_SEED_VERSION is recorded', async () => {
    const execute = jest
      .fn()
      .mockResolvedValueOnce({ rows: [{ value: CURRENT_SEED_VERSION }] });

    const migrated = await migrateAndSeedDatabase({ execute });

    expect(migrated).toBe(false);
    expect(execute).toHaveBeenCalledTimes(1);
  });
});
