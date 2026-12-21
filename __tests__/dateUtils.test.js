jest.mock('../src/database/database', () => ({
  getDatabase: jest.fn(),
  initDatabase: jest.fn(),
}));

import { getDatabase } from '../src/database/database';
import { visitRepository } from '../src/database/visitRepository';
import { getTodayDateRange } from '../src/utils/dateUtils';

describe('dateUtils & today query range (Asia/Kolkata)', () => {
  const originalTz = process.env.TZ;

  beforeAll(() => {
    process.env.TZ = 'Asia/Kolkata';
  });

  afterAll(() => {
    if (originalTz === undefined) {
      delete process.env.TZ;
    } else {
      process.env.TZ = originalTz;
    }
  });

  test('computes UTC bounds for Asia/Kolkata local midnight-to-midnight', () => {
    const reference = new Date('2026-12-18T10:00:00+05:30');
    const { startIso, endIso } = getTodayDateRange(reference);

    expect(startIso).toBe('2026-12-17T18:30:00.000Z');
    expect(endIso).toBe('2026-12-18T18:30:00.000Z');
  });

  test('includes visits just after local midnight and excludes visits just before it', async () => {
    const justBeforeLocalMidnight = '2026-12-17T18:29:59.999Z'; // 2026-12-17 23:59:59.999 +05:30
    const justAfterLocalMidnight = '2026-12-17T18:30:00.001Z'; // 2026-12-18 00:00:00.001 +05:30
    const justBeforeNextMidnight = '2026-12-18T18:29:59.999Z'; // 2026-12-18 23:59:59.999 +05:30
    const atNextLocalMidnight = '2026-12-18T18:30:00.000Z'; // 2026-12-19 00:00:00.000 +05:30

    const storedRows = [
      { id: 'v1', shopName: 'Yesterday Shop', outcome: 'Interested', createdAt: justBeforeLocalMidnight, syncStatus: 'synced', retryCount: 0 },
      { id: 'v2', shopName: 'Early Bird Shop', outcome: 'Order Placed', createdAt: justAfterLocalMidnight, syncStatus: 'pending', retryCount: 0 },
      { id: 'v3', shopName: 'Late Night Shop', outcome: 'Shop Closed', createdAt: justBeforeNextMidnight, syncStatus: 'pending', retryCount: 0 },
      { id: 'v4', shopName: 'Tomorrow Shop', outcome: 'Interested', createdAt: atNextLocalMidnight, syncStatus: 'pending', retryCount: 0 },
    ];

    const mockExecute = jest.fn(async (_sql, [startIso, endIso]) => ({
      rows: storedRows.filter(
        row => row.createdAt >= startIso && row.createdAt < endIso,
      ),
    }));

    getDatabase.mockResolvedValue({ execute: mockExecute });

    const reference = new Date('2026-12-18T15:00:00+05:30');
    const results = await visitRepository.getTodayVisits(reference);

    expect(mockExecute).toHaveBeenCalledWith(
      expect.stringContaining('createdAt >= ? AND createdAt < ?'),
      ['2026-12-17T18:30:00.000Z', '2026-12-18T18:30:00.000Z'],
    );
    expect(results.map(v => v.id)).toEqual(['v2', 'v3']);
  });
});
