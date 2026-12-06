import { db } from '../db.js';
import type { MerchantId } from '../lib/tenant.js';

/**
 * The single place that decides which connection a read uses.
 *
 * Today reads and writes share one handle. If a read replica or a dedicated read-only
 * handle ever exists, this function is the only thing that changes (ADR-0011).
 */
function readConnection() {
  return db;
}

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
  /**
   * Reads that must reflect the caller's own writes (a create followed by a list) go to
   * the writer directly. Only stale-tolerant aggregates use `readConnection()`.
   */
  listByMerchant(
    merchantId: MerchantId,
    opts: { from?: number; to?: number; limit?: number } = {},
  ): OrderRow[] {
    const limit = opts.limit ?? 100;
    if (opts.from !== undefined && opts.to !== undefined) {
      return db
        .prepare(
          `SELECT * FROM orders
           WHERE merchant_id = ? AND created_at >= ? AND created_at <= ?
           ORDER BY created_at DESC
           LIMIT ?`,
        )
        .all(merchantId, opts.from, opts.to, limit) as OrderRow[];
    }
    return db
      .prepare(`SELECT * FROM orders WHERE merchant_id = ? ORDER BY created_at DESC LIMIT ?`)
      .all(merchantId, limit) as OrderRow[];
  },

  /** Read-your-own-writes: `create()` resolves through this, so it must hit the writer. */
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
   * Sum total_amount over a closed range `[from, to]` for a merchant.
   * Bounds are epoch milliseconds, UTC and both are inclusive (ADR-0013).
   */
  sumAmountByMerchant(merchantId: MerchantId, from: number, to: number): number {
    const row = readConnection()
      .prepare(
        `SELECT COALESCE(SUM(total_amount), 0) AS total
         FROM orders
         WHERE merchant_id = ? AND created_at >= ? AND created_at <= ?`,
      )
      .get(merchantId, from, to) as { total: number };
    return row.total;
  },

  /**
   * Dashboard aggregates for one merchant.
   *
   * The average is rounded here because "integer cents" is the contract of the number,
   * not of the HTTP layer. Whether refunds should reduce these aggregates is open
   * (ADR-level decision pending, tracked as U5).
   */
  summaryByMerchant(merchantId: MerchantId): {
    total_orders: number;
    unique_customers: number;
    avg_order_value_cents: number;
  } {
    const conn = readConnection();

    const totalOrdersRow = conn
      .prepare(`SELECT COUNT(*) AS n FROM orders WHERE merchant_id = ?`)
      .get(merchantId) as { n: number };

    const totalCustomersRow = conn
      .prepare(`SELECT COUNT(DISTINCT customer_email) AS n FROM orders WHERE merchant_id = ?`)
      .get(merchantId) as { n: number };

    const avgOrderRow = conn
      .prepare(`SELECT COALESCE(AVG(total_amount), 0) AS avg FROM orders WHERE merchant_id = ?`)
      .get(merchantId) as { avg: number };

    return {
      total_orders: totalOrdersRow.n,
      unique_customers: totalCustomersRow.n,
      avg_order_value_cents: Math.round(avgOrderRow.avg),
    };
  },

  /** Customers ranked by total spend, highest first. */
  topCustomersByMerchant(
    merchantId: MerchantId,
    limit: number,
  ): Array<{ customer_email: string; order_count: number; total_spent: number }> {
    return readConnection()
      .prepare(
        `SELECT customer_email, COUNT(*) AS order_count, SUM(total_amount) AS total_spent
         FROM orders
         WHERE merchant_id = ?
         GROUP BY customer_email
         ORDER BY total_spent DESC
         LIMIT ?`,
      )
      .all(merchantId, limit) as Array<{
      customer_email: string;
      order_count: number;
      total_spent: number;
    }>;
  },
};
