import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseIsoUtc, toIsoUtc } from '../src/lib/time.js';

test('toIsoUtc always emits canonical UTC with milliseconds', () => {
  assert.equal(toIsoUtc(0), '1970-01-01T00:00:00.000Z');
  assert.match(toIsoUtc(1759771234567), /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
});

test('epoch milliseconds survive a round trip', () => {
  for (const epochMs of [0, 1, 1_759_771_234_567, Date.now()]) {
    assert.equal(parseIsoUtc(toIsoUtc(epochMs)), epochMs);
  }
});

test('parseIsoUtc rejects ambiguous or non-canonical input', () => {
  const rejected = [
    '2026-12-01', // date only: JavaScript reads this as UTC midnight
    '2026-12-01T00:00:00', // no designator: JavaScript reads this as local time
    '2026-12-01T00:00:00.000+00:00', // same instant, not the canonical form
    '2026-12-01T00:00:00Z', // no milliseconds
    'December 1, 2026', // not ISO
    '2026-02-30T00:00:00.000Z', // not a real date
    '2026-12-01T00:00:00.0000Z', // more than three fractional digits
  ];

  for (const value of rejected) {
    assert.equal(parseIsoUtc(value), undefined, `expected ${value} to be rejected`);
  }
});
