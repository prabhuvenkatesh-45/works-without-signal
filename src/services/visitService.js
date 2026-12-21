import { visitRepository } from '../database/visitRepository';

export const VISIT_OUTCOMES = [
  'Interested',
  'Not Interested',
  'Order Placed',
  'Shop Closed',
  'Follow-up Required',
];

function generateVisitId() {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).slice(2, 8);
  return `visit_${timestamp}_${randomPart}`;
}

export function validateVisitInput({ shopName, outcome, notes }) {
  const errors = {};
  const trimmedShopName = typeof shopName === 'string' ? shopName.trim() : '';
  const trimmedNotes = typeof notes === 'string' ? notes.trim() : '';

  if (!trimmedShopName) {
    errors.shopName = 'Shop name is required.';
  } else if (trimmedShopName.length < 2) {
    errors.shopName = 'Shop name must be at least 2 characters.';
  }

  if (!outcome || !VISIT_OUTCOMES.includes(outcome)) {
    errors.outcome = 'Please select a visit outcome.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    cleaned: {
      shopName: trimmedShopName,
      outcome,
      notes: trimmedNotes,
    },
  };
}

/**
 * Validates and saves a new visit locally as 'pending'.
 * Saving never depends on network connectivity.
 */
export async function createVisit(input, repository = visitRepository) {
  const validation = validateVisitInput(input || {});
  if (!validation.valid) {
    return {
      success: false,
      errors: validation.errors,
      error: null,
      visit: null,
    };
  }

  const visit = {
    id: generateVisitId(),
    shopName: validation.cleaned.shopName,
    outcome: validation.cleaned.outcome,
    notes: validation.cleaned.notes,
    createdAt: new Date().toISOString(),
    syncStatus: 'pending',
    retryCount: 0,
    lastSyncAttempt: null,
  };

  try {
    await repository.insertVisit(visit);
    return {
      success: true,
      errors: {},
      error: null,
      visit,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to save visit locally.';
    console.error('[visitService] Insert failed:', err);
    return {
      success: false,
      errors: {},
      error: message,
      visit: null,
    };
  }
}

/**
 * Validates and updates an existing visit locally, resetting syncStatus to
 * 'pending' so the updated details are uploaded on the next sync.
 */
export async function updateVisit(id, input, repository = visitRepository) {
  if (!id) {
    return {
      success: false,
      errors: {},
      error: 'Visit ID is required.',
      visit: null,
    };
  }

  const validation = validateVisitInput(input || {});
  if (!validation.valid) {
    return {
      success: false,
      errors: validation.errors,
      error: null,
      visit: null,
    };
  }

  const updatedFields = {
    id,
    shopName: validation.cleaned.shopName,
    outcome: validation.cleaned.outcome,
    notes: validation.cleaned.notes,
    syncStatus: 'pending',
    retryCount: 0,
    lastSyncAttempt: null,
  };

  try {
    await repository.updateVisit(updatedFields);
    return {
      success: true,
      errors: {},
      error: null,
      visit: updatedFields,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to update visit locally.';
    console.error('[visitService] Update failed:', err);
    return {
      success: false,
      errors: {},
      error: message,
      visit: null,
    };
  }
}

/**
 * Deletes a visit locally from SQLite.
 */
export async function deleteVisit(id, repository = visitRepository) {
  if (!id) {
    return {
      success: false,
      error: 'Visit ID is required.',
    };
  }

  try {
    await repository.deleteVisit(id);
    return {
      success: true,
      error: null,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to delete visit locally.';
    console.error('[visitService] Delete failed:', err);
    return {
      success: false,
      error: message,
    };
  }
}

export async function getTodayVisits(referenceDate = new Date(), repository = visitRepository) {
  try {
    const visits = await repository.getTodayVisits(referenceDate);
    return {
      ok: true,
      visits,
      error: null,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to load visits from database.';
    console.error('[visitService] Fetch failed:', err);
    return {
      ok: false,
      visits: [],
      error: message,
    };
  }
}
