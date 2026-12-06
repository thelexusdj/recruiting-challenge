import { db } from '../db.js';

export const merchantsDal = {
  /**
   * True when the merchant row exists.
   *
   * Used by the identity layer to reject fabricated ids (ADR-0010). One primary-key
   * lookup per authenticated request.
   */
  exists(id: string): boolean {
    const row = db.prepare(`SELECT 1 AS present FROM merchants WHERE id = ?`).get(id) as
      | { present: number }
      | undefined;
    return row !== undefined;
  },
};
