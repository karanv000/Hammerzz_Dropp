import assert from 'node:assert/strict';
import test from 'node:test';
import type { EventRecord } from '../lib/contracts';
import {
  eventGraph, events, eventState, findEvent, formatEventDate, partitionEvents, validateEvent,
} from '../lib/content';

const fixture: EventRecord = {
  slug: 'overnight-test',
  title: 'Overnight test',
  description: 'A sample event for testing archive boundaries.',
  category: 'Electronic',
  artwork: 'madmen',
  status: 'scheduled',
  startDate: '2028-02-29T22:00:00+05:30',
  endDate: '2028-03-01T02:00:00+05:30',
  sample: true,
};

test('an overnight event stays current until its explicit end', () => {
  const overnight = validateEvent(fixture);
  assert.equal(eventState(overnight, new Date('2028-03-01T01:59:59+05:30')), 'scheduled');
  assert.equal(eventState(overnight, new Date('2028-03-01T02:00:00+05:30')), 'past');
  assert.equal(eventGraph(overnight), null);
});

test('a published event without an end archives at India midnight', () => {
  const event = findEvent('madmen-live-2026-12-06');
  assert.ok(event);
  const before = new Date('2026-12-06T23:59:59+05:30');
  const after = new Date('2026-12-07T00:00:00+05:30');
  assert.equal(eventState(event, before), 'scheduled');
  assert.equal(eventState(event, after), 'past');
  assert.ok(partitionEvents(before).upcoming.some(item => item.slug === event.slug));
  assert.ok(partitionEvents(after).past.some(item => item.slug === event.slug));
  assert.ok(!partitionEvents(after).upcoming.some(item => item.slug === event.slug));
  assert.equal(formatEventDate(after, { day: 'numeric' }), '7');
});

test('calendar-only dates keep their precision and malformed dates fail validation', () => {
  const event = validateEvent({ ...fixture, startDate: '2028-02-29', endDate: undefined });
  assert.equal(event.startDate, '2028-02-29');
  assert.equal(eventState(event, new Date('2028-02-29T23:59:59+05:30')), 'scheduled');
  assert.equal(eventState(event, new Date('2028-03-01T00:00:00+05:30')), 'past');
  for (const startDate of ['2027-02-29', '2028-02-30', '2028-02-29T22:00:00']) {
    assert.throws(() => validateEvent({ ...fixture, startDate }));
  }
  assert.throws(() => validateEvent({ ...fixture, endDate: '2028-02-29T20:00:00+05:30' }));
});

test('cancelled, postponed and rescheduled events preserve their published status', () => {
  const before = new Date('2028-02-28T12:00:00+05:30');
  for (const status of ['cancelled', 'postponed', 'rescheduled'] as const) {
    const event = validateEvent({
      ...fixture, status,
      ...(status === 'rescheduled' ? { previousStartDate: '2028-02-28T22:00:00+05:30' } : {}),
    });
    assert.equal(eventState(event, before), status);
  }
});

test('each published event resolves through its unique slug', () => {
  assert.ok(events.length > 0);
  assert.equal(new Set(events.map(event => event.slug)).size, events.length);
  for (const event of events) {
    assert.equal(findEvent(event.slug)?.title, event.title);
    validateEvent(event);
  }
  assert.equal(findEvent('fixture-does-not-exist') == null, true);
});
