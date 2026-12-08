import type { EventRecord } from '../contracts';
import { archiveAt, instant } from './dates';

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function filled(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function validDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?\+05:30)?$/.test(value)) return false;
  const calendarDay = value.slice(0, 10);
  const midnight = new Date(calendarDay + 'T00:00:00Z');
  return Number.isFinite(midnight.getTime()) && midnight.toISOString().slice(0, 10) === calendarDay;
}

function validSource(value: unknown) {
  if (!record(value) || !validDate(value.verifiedOn) || value.verifiedOn.length !== 10 || !filled(value.url)) return false;
  try {
    const url = new URL(value.url);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function validateEvent(value: unknown): EventRecord {
  if (!record(value)) throw new Error('An event must be an object.');
  if (!filled(value.slug) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.slug)) throw new Error('Invalid event slug.');
  for (const key of ['title', 'description', 'category']) {
    if (!filled(value[key])) throw new Error('Missing event ' + key + ' for ' + value.slug);
  }
  if (typeof value.status !== 'string' || !['scheduled', 'cancelled', 'rescheduled', 'postponed'].includes(value.status)) throw new Error('Invalid event status.');
  if (typeof value.artwork !== 'string' || !['madmen', 'carnival', 'nye'].includes(value.artwork)) throw new Error('Unknown event artwork.');
  if (!validDate(value.startDate)) throw new Error('Invalid startDate. Use a real ISO date or local time with +05:30.');
  if (value.endDate !== undefined) {
    if (!validDate(value.endDate)) throw new Error('Invalid endDate.');
    if (archiveAt({ startDate: value.startDate, endDate: value.endDate }) <= instant(value.startDate)) {
      throw new Error('Event end must follow its start.');
    }
  }
  if (value.status === 'rescheduled') {
    if (!validDate(value.previousStartDate) || instant(value.previousStartDate) === instant(value.startDate)) {
      throw new Error('A rescheduled event needs a distinct previousStartDate.');
    }
  } else if (value.previousStartDate !== undefined) {
    throw new Error('Only rescheduled events have a previousStartDate.');
  }
  if (value.minimumAge !== undefined && (typeof value.minimumAge !== 'number' || !Number.isSafeInteger(value.minimumAge) || value.minimumAge < 0)) {
    throw new Error('Invalid event minimumAge.');
  }
  if (value.entry !== undefined) {
    if (!record(value.entry)) throw new Error('Invalid entry details.');
    const { ticketRequired, acceptedId } = value.entry;
    if (ticketRequired === undefined && acceptedId === undefined) throw new Error('Provide a published entry detail.');
    if (ticketRequired !== undefined && typeof ticketRequired !== 'boolean') throw new Error('Invalid ticket requirement.');
    if (acceptedId !== undefined && (!Array.isArray(acceptedId) || !acceptedId.length || !acceptedId.every(filled))) {
      throw new Error('Accepted IDs must be a nonempty list of names.');
    }
  }
  if (value.performer !== undefined && !filled(value.performer)) throw new Error('Invalid performer.');
  if (value.sample !== undefined && value.sample !== true) throw new Error('Invalid event sample flag.');
  if ((value.source !== undefined || value.sample !== true) && !validSource(value.source)) {
    throw new Error('Provide a dated HTTPS source for the event, or explicitly mark it as a sample.');
  }
  return value as EventRecord;
}
