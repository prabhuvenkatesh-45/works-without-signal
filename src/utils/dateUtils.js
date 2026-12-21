/**
 * Returns UTC ISO-8601 bounds [startIso, endIso) representing the local calendar day
 * for the given referenceDate.
 *
 * Using local Date(year, month, day) converts local midnight accurately into UTC
 * regardless of the device's timezone (e.g. Asia/Kolkata UTC+05:30).
 */
export function getTodayDateRange(referenceDate = new Date()) {
  const date = referenceDate instanceof Date ? referenceDate : new Date(referenceDate);
  const startOfDay = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    0,
    0,
    0,
    0,
  );
  const startOfNextDay = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + 1,
    0,
    0,
    0,
    0,
  );

  return {
    startIso: startOfDay.toISOString(),
    endIso: startOfNextDay.toISOString(),
  };
}

export function formatHeaderDate(date = new Date()) {
  try {
    return date.toLocaleDateString(undefined, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return date.toDateString();
  }
}

export function formatVisitDateTime(isoString) {
  if (!isoString) {
    return '';
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  try {
    const datePart = date.toLocaleDateString(undefined, {
      day: 'numeric',
      month: 'short',
    });
    const timePart = date.toLocaleTimeString(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    });
    return `${datePart}, ${timePart}`;
  } catch {
    return isoString;
  }
}
