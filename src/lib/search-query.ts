import type { OrderSearch } from '../dal/orders-dal.js';
import { parseIsoUtc } from './time.js';

/**
 * Parses and validates the query string of `GET /api/orders` (ADR-0017).
 *
 * Rules that matter:
 * - an absent value is not a filter; an empty string is treated as absent, because the UI
 *   sends `email=` when the field is cleared;
 * - a present but malformed value is always an error, never silently ignored;
 * - integers are matched with `^\d+$`, so `1e3`, `1.5` and `-1` are rejected instead of
 *   being coerced by `Number`.
 */

export const MAX_LIMIT = 300;
export const DEFAULT_LIMIT = 100;
const MAX_STATUS_LENGTH = 32;
const MAX_EMAIL_LENGTH = 254;

export interface SearchQueryFailure {
  error: string;
  detail: string;
}

export type SearchQueryResult =
  | { ok: true; search: OrderSearch }
  | { ok: false; failure: SearchQueryFailure };

const fail = (error: string, detail: string): SearchQueryResult => ({
  ok: false,
  failure: { error, detail },
});

/** `undefined` when absent or blank, `null` when the value cannot be a scalar string. */
function readString(query: Record<string, unknown>, key: string): string | undefined | null {
  const raw = query[key];
  if (raw === undefined) return undefined;
  if (typeof raw !== 'string') return null;

  const trimmed = raw.trim();
  return trimmed === '' ? undefined : trimmed;
}

function readInteger(query: Record<string, unknown>, key: string): number | undefined | null {
  const raw = readString(query, key);
  if (raw === undefined || raw === null) return raw;
  if (!/^\d+$/.test(raw)) return null;

  const value = Number(raw);
  return Number.isSafeInteger(value) ? value : null;
}

export function parseOrderSearch(query: Record<string, unknown>): SearchQueryResult {
  const fromRaw = readString(query, 'from');
  const toRaw = readString(query, 'to');

  if (fromRaw === null) {
    return fail('invalid_from', 'from must be a single canonical ISO 8601 UTC timestamp');
  }
  if (toRaw === null) {
    return fail('invalid_to', 'to must be a single canonical ISO 8601 UTC timestamp');
  }

  if ((fromRaw === undefined) !== (toRaw === undefined)) {
    return fail('incomplete_date_range', 'from and to must be provided together');
  }

  const from = fromRaw === undefined ? undefined : parseIsoUtc(fromRaw);
  const to = toRaw === undefined ? undefined : parseIsoUtc(toRaw);

  if (fromRaw !== undefined && from === undefined) {
    return fail(
      'invalid_from',
      'from must be canonical ISO 8601 UTC with milliseconds, e.g. 2026-12-01T00:00:00.000Z',
    );
  }
  if (toRaw !== undefined && to === undefined) {
    return fail(
      'invalid_to',
      'to must be canonical ISO 8601 UTC with milliseconds, e.g. 2026-12-01T00:00:00.000Z',
    );
  }
  if (from !== undefined && to !== undefined && from > to) {
    return fail('invalid_date_range', 'from must be earlier than or equal to to');
  }

  const status = readString(query, 'status');
  if (status === null) {
    return fail('invalid_status', 'status must be a single string');
  }
  if (status !== undefined && status.length > MAX_STATUS_LENGTH) {
    return fail('invalid_status', `status must be at most ${MAX_STATUS_LENGTH} characters`);
  }

  const typeRaw = readString(query, 'type');
  if (typeRaw === null) {
    return fail('invalid_type', 'type must be "sale" or "refund"');
  }

  let type: 'sale' | 'refund' | undefined;
  if (typeRaw === undefined || typeRaw === 'sale' || typeRaw === 'refund') {
    type = typeRaw;
  } else {
    return fail('invalid_type', 'type must be "sale" or "refund"');
  }

  const email = readString(query, 'email');
  if (email === null) {
    return fail('invalid_email', 'email must be a single string');
  }
  if (email !== undefined) {
    if (email.length > MAX_EMAIL_LENGTH) {
      return fail('invalid_email', `email must be at most ${MAX_EMAIL_LENGTH} characters`);
    }
    if (!email.includes('@')) {
      return fail('invalid_email', 'email must contain an @');
    }
  }

  const minAmountCents = readInteger(query, 'min_amount_cents');
  if (minAmountCents === null) {
    return fail('invalid_min_amount', 'min_amount_cents must be a non-negative integer');
  }

  const maxAmountCents = readInteger(query, 'max_amount_cents');
  if (maxAmountCents === null) {
    return fail('invalid_max_amount', 'max_amount_cents must be a non-negative integer');
  }

  if (
    minAmountCents !== undefined &&
    maxAmountCents !== undefined &&
    minAmountCents > maxAmountCents
  ) {
    return fail(
      'invalid_amount_range',
      'min_amount_cents must be lower than or equal to max_amount_cents',
    );
  }

  const limit = readInteger(query, 'limit');
  if (limit === null) {
    return fail('invalid_limit', 'limit must be an integer');
  }
  if (limit !== undefined && (limit < 1 || limit > MAX_LIMIT)) {
    return fail('invalid_limit', `limit must be between 1 and ${MAX_LIMIT}`);
  }

  const offset = readInteger(query, 'offset');
  if (offset === null) {
    return fail('invalid_offset', 'offset must be an integer');
  }

  return {
    ok: true,
    search: {
      from,
      to,
      status: status ?? undefined,
      type: type ?? undefined,
      email: email ?? undefined,
      minAmountCents: minAmountCents ?? undefined,
      maxAmountCents: maxAmountCents ?? undefined,
      limit: limit ?? DEFAULT_LIMIT,
      offset: offset ?? 0,
    },
  };
}
