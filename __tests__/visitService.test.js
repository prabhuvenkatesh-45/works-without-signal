jest.mock('../src/database/visitRepository', () => ({
  visitRepository: {
    insertVisit: jest.fn(),
    updateVisit: jest.fn(),
    deleteVisit: jest.fn(),
    getTodayVisits: jest.fn(),
    getPendingOrFailedVisits: jest.fn(),
    updateVisitSyncStatus: jest.fn(),
  },
}));

import { visitRepository } from '../src/database/visitRepository';
import {
  createVisit,
  deleteVisit,
  getTodayVisits,
  updateVisit,
} from '../src/services/visitService';

describe('visitService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('saves a valid visit locally with pending status and zero retries', async () => {
    visitRepository.insertVisit.mockResolvedValueOnce({});

    const result = await createVisit(
      {
        shopName: '  Balaji Kirana  ',
        outcome: 'Order Placed',
        notes: '  Restock 20 cases  ',
      },
      visitRepository,
    );

    expect(result.success).toBe(true);
    expect(result.errors).toEqual({});
    expect(result.visit).toMatchObject({
      shopName: 'Balaji Kirana',
      outcome: 'Order Placed',
      notes: 'Restock 20 cases',
      syncStatus: 'pending',
      retryCount: 0,
      lastSyncAttempt: null,
    });
    expect(visitRepository.insertVisit).toHaveBeenCalledTimes(1);
    expect(visitRepository.insertVisit).toHaveBeenCalledWith(result.visit);
  });

  test('returns validation errors and skips DB insert for invalid input', async () => {
    const result = await createVisit(
      {
        shopName: '   ',
        outcome: 'Unknown',
        notes: '',
      },
      visitRepository,
    );

    expect(result.success).toBe(false);
    expect(result.errors.shopName).toBeDefined();
    expect(result.errors.outcome).toBeDefined();
    expect(visitRepository.insertVisit).not.toHaveBeenCalled();
  });

  test('handles SQLite insert errors without crashing', async () => {
    visitRepository.insertVisit.mockRejectedValueOnce(new Error('SQLITE_FULL'));

    const result = await createVisit(
      {
        shopName: 'Shanti Stores',
        outcome: 'Interested',
        notes: '',
      },
      visitRepository,
    );

    expect(result.success).toBe(false);
    expect(result.error).toBe('SQLITE_FULL');
    expect(result.visit).toBeNull();
  });

  test('retrieves today visits from repository', async () => {
    const mockVisits = [
      { id: 'v1', shopName: 'A1 Mart', outcome: 'Interested', syncStatus: 'pending' },
    ];
    visitRepository.getTodayVisits.mockResolvedValueOnce(mockVisits);

    const response = await getTodayVisits(new Date('2026-12-18T12:00:00Z'), visitRepository);

    expect(response.ok).toBe(true);
    expect(response.visits).toEqual(mockVisits);
  });

  test('updates an existing visit locally and resets syncStatus to pending', async () => {
    visitRepository.updateVisit.mockResolvedValueOnce({});

    const result = await updateVisit(
      'v1',
      {
        shopName: '  Updated Kirana  ',
        outcome: 'Interested',
        notes: '  Follow up next week  ',
      },
      visitRepository,
    );

    expect(result.success).toBe(true);
    expect(result.visit).toEqual({
      id: 'v1',
      shopName: 'Updated Kirana',
      outcome: 'Interested',
      notes: 'Follow up next week',
      syncStatus: 'pending',
      retryCount: 0,
      lastSyncAttempt: null,
    });
    expect(visitRepository.updateVisit).toHaveBeenCalledWith(result.visit);
  });

  test('returns validation errors and skips DB update for invalid edit input', async () => {
    const result = await updateVisit(
      'v1',
      { shopName: 'A', outcome: '', notes: '' },
      visitRepository,
    );

    expect(result.success).toBe(false);
    expect(result.errors.shopName).toBeDefined();
    expect(result.errors.outcome).toBeDefined();
    expect(visitRepository.updateVisit).not.toHaveBeenCalled();
  });

  test('deletes a visit locally via repository', async () => {
    visitRepository.deleteVisit.mockResolvedValueOnce();

    const result = await deleteVisit('v1', visitRepository);

    expect(result).toEqual({ success: true, error: null });
    expect(visitRepository.deleteVisit).toHaveBeenCalledWith('v1');
  });
});
