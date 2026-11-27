/**
 * Local attendance storage helpers for Evently check-in
 * Persists checked-in participant IDs per event into localStorage.
 */

const STORAGE_PREFIX = 'evently_checkin_event_';

/**
 * Returns the Set of checked-in IDs (registration_id or participant id) for a given event from localStorage.
 */
export function getEventCheckedInIds(eventId: number): Set<number> {
  if (!eventId) return new Set();
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${eventId}`);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(
        parsed
          .map((id) => Number(id))
          .filter((id) => !isNaN(id) && id > 0)
      );
    }
  } catch (err) {
    console.error('Failed to parse check-in attendance from localStorage:', err);
  }
  return new Set();
}

/**
 * Saves a Set or Array of checked-in IDs for a given event into localStorage.
 */
export function saveEventCheckedInIds(eventId: number, ids: Set<number> | number[]): void {
  if (!eventId) return;
  try {
    const arr = Array.from(ids).filter((id) => typeof id === 'number' && !isNaN(id) && id > 0);
    localStorage.setItem(`${STORAGE_PREFIX}${eventId}`, JSON.stringify(arr));
  } catch (err) {
    console.error('Failed to save check-in attendance to localStorage:', err);
  }
}

/**
 * Adds one or more participant IDs to the event's check-in set in localStorage.
 */
export function addCheckInId(eventId: number, ...ids: (number | undefined | null)[]): Set<number> {
  const current = getEventCheckedInIds(eventId);
  ids.forEach((id) => {
    if (typeof id === 'number' && !isNaN(id) && id > 0) {
      current.add(id);
    }
  });
  saveEventCheckedInIds(eventId, current);
  return current;
}

/**
 * Removes one or more participant IDs from the event's check-in set in localStorage.
 */
export function removeCheckInId(eventId: number, ...ids: (number | undefined | null)[]): Set<number> {
  const current = getEventCheckedInIds(eventId);
  ids.forEach((id) => {
    if (typeof id === 'number' && !isNaN(id)) {
      current.delete(id);
    }
  });
  saveEventCheckedInIds(eventId, current);
  return current;
}

/**
 * Clears all check-in attendance for a specific event from localStorage.
 */
export function clearEventAttendance(eventId: number): void {
  if (!eventId) return;
  try {
    localStorage.removeItem(`${STORAGE_PREFIX}${eventId}`);
  } catch (err) {
    console.error('Failed to clear check-in attendance from localStorage:', err);
  }
}

/**
 * Helper to test whether a participant is marked as checked in.
 */
export function isAttendeeCheckedIn(
  attendee: { id: number; registration_id?: number; user_id?: number },
  checkedInIds: Set<number>
): boolean {
  if (!attendee || !checkedInIds) return false;
  if (checkedInIds.has(attendee.id)) return true;
  if (attendee.registration_id && checkedInIds.has(attendee.registration_id)) return true;
  return false;
}
