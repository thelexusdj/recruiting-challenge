/**
 * Canonical timestamp helpers.
 *
 * Storage is Unix epoch milliseconds in UTC (ADR-0006). The HTTP boundary speaks the
 * canonical ISO 8601 UTC form `YYYY-MM-DDTHH:mm:ss.sssZ` (ADR-0007). These two
 * functions are the only place that translates between them.
 */

/** Canonical form only: UTC, fixed width, milliseconds, explicit `Z`. */
const CANONICAL_ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

/** Serialize epoch milliseconds to the canonical ISO 8601 UTC form. */
export function toIsoUtc(epochMs: number): string {
  return new Date(epochMs).toISOString();
}

/**
 * Parse a canonical ISO 8601 UTC timestamp.
 *
 * Returns `undefined` for anything that is not exactly the canonical form. The
 * round-trip comparison is what rejects inputs that `Date.parse` would otherwise accept
 * loosely, such as invalid calendar dates.
 */
export function parseIsoUtc(value: string): number | undefined {
  if (!CANONICAL_ISO_UTC.test(value)) return undefined;

  const epochMs = Date.parse(value);
  if (!Number.isFinite(epochMs)) return undefined;

  // Guards against values that parse but do not round-trip, and against Date
  // normalizing something the client did not write.
  if (toIsoUtc(epochMs) !== value) return undefined;

  return epochMs;
}
