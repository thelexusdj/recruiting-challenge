import { db } from '../db.js';
import type { MerchantId } from '../lib/tenant.js';

export interface OrderRow {
  id: string;
  merchant_id: string;
  customer_email: string;
  total_amount: number;
  type: 'sale' | 'refund';
  status: string;
  /** Unix epoch milliseconds, UTC. */
  created_at: number;
}

/**
 * Data-access layer for orders. All order queries should go through here.
 *
 * - centralized place for query patterns
 * - the place to add auditing, caching, tenancy filters
 * - the seam for swapping the underlying store
 *
 * Timestamps are integers in UTC (ADR-0006). This layer never formats them.
 */
export const ordersDal = {
  listByMerchant(
    merchantId: MerchantId,
    opts: { from?: number; to?: number; limit?: number } = {},
  ): OrderRow[] {
    const limit = opts.limit ?? 100;
    if (opts.from !== undefined && opts.to !== undefined) {
      return db
        .prepare(
          `SELECT * FROM orders
           WHERE merchant_id = ? AND created_at >= ? AND created_at < ?
           ORDER BY created_at DESC
           LIMIT ?`,
        )
        .all(merchantId, opts.from, opts.to, limit) as OrderRow[];
    }
    return db
      .prepare(`SELECT * FROM orders WHERE merchant_id = ? ORDER BY created_at DESC LIMIT ?`)
      .all(merchantId, limit) as OrderRow[];
  },

  getById(merchantId: MerchantId, id: string): OrderRow | undefined {
    return db
      .prepare(`SELECT * FROM orders WHERE merchant_id = ? AND id = ?`)
      .get(merchantId, id) as OrderRow | undefined;
  },

  create(
    order: Omit<OrderRow, 'created_at' | 'merchant_id'> & { merchant_id: MerchantId },
    createdAt: number = Date.now(),
  ): OrderRow {
    db.prepare(
      `INSERT INTO orders (id, merchant_id, customer_email, total_amount, type, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      order.id,
      order.merchant_id,
      order.customer_email,
      order.total_amount,
      order.type,
      order.status,
      createdAt,
    );
    return this.getById(order.merchant_id, order.id)!;
  },

  /**
   * Sum total_amount over a half-open range `[from, to)` for a merchant.
   * Bounds are epoch milliseconds, UTC. Used by the revenue endpoint.
   */
  sumAmountByMerchant(merchantId: MerchantId, from: number, to: number): number {
    const row = db
      .prepare(
        `SELECT COALESCE(SUM(total_amount), 0) AS total
         FROM orders
         WHERE merchant_id = ? AND created_at >= ? AND created_at < ?`,
      )
      .get(merchantId, from, to) as { total: number };
    return row.total;
  },
};
