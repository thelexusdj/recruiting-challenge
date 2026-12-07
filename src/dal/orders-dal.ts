import { db } from '../db.js';
import type { MerchantId } from '../lib/tenant.js';

/**
 * The single place that decides which connection a read uses.
 *
 * Today reads and writes share one handle. If a read replica or a dedicated read-only
 * handle ever exists, this function is the only thing that changes (ADR-0011).
 *
 * Only stale-tolerant aggregates use it. Anything a user reads right after writing — the
 * order list, an order by id — deliberately stays on the writer.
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

/** Search filters. Every field is optional; an absent field is not a filter. */
export interface OrderFilters {
  /** Inclusive lower bound, epoch milliseconds. */
  from?: number;
  /** Inclusive upper bound, epoch milliseconds. */
  to?: number;
  status?: string;
  type?: 'sale' | 'refund';
  /** Exact match, case-insensitive. */
  email?: string;
  /** Inclusive lower bound, integer cents. */
  minAmountCents?: number;
  /** Inclusive upper bound, integer cents. */
  maxAmountCents?: number;
}

export interface OrderSearch extends OrderFilters {
  limit?: number;
  offset?: number;
}

/**
 * Builds the `AND ...` suffix for a filter set.
 *
 * The tenant predicate is deliberately **not** built here: it stays hardcoded in each
 * statement so a bug in this function cannot remove it (ADR-0009, ADR-0017). This function
 * only ever appends conditions.
 */
function filterSuffix(filters: OrderFilters): {
  suffix: string;
  params: Array<string | number>;
} {
  const conditions: string[] = [];
  const params: Array<string | number> = [];

  if (filters.from !== undefined) {
    conditions.push('created_at >= ?');
    params.push(filters.from);
  }
  if (filters.to !== undefined) {
    conditions.push('created_at <= ?');
    params.push(filters.to);
  }
  if (filters.status !== undefined) {
    conditions.push('status = ?');
    params.push(filters.status);
  }
  if (filters.type !== undefined) {
    conditions.push('type = ?');
    params.push(filters.type);
  }
  if (filters.email !== undefined) {
    conditions.push('customer_email = ? COLLATE NOCASE');
    params.push(filters.email);
  }
  if (filters.minAmountCents !== undefined) {
    conditions.push('total_amount >= ?');
    params.push(filters.minAmountCents);
  }
  if (filters.maxAmountCents !== undefined) {
    conditions.push('total_amount <= ?');
    params.push(filters.maxAmountCents);
  }

  return {
    suffix: conditions.length === 0 ? '' : `AND ${conditions.join(' AND ')}`,
    params,
  };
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
   * Kept for existing callers: the recent-orders list is a search without filters.
   */
  listByMerchant(
    merchantId: MerchantId,
    opts: { from?: number; to?: number; limit?: number } = {},
  ): OrderRow[] {
    return this.searchByMerchant(merchantId, opts);
  },

  /**
   * Filtered, paginated search.
   *
   * The ordering is `created_at DESC, id DESC` on purpose: timestamps have millisecond
   * resolution, so ties are possible and a non-deterministic order makes pagination repeat
   * or skip rows (ADR-0017).
   */
  searchByMerchant(merchantId: MerchantId, search: OrderSearch = {}): OrderRow[] {
    const { suffix, params } = filterSuffix(search);
    const limit = search.limit ?? 100;
    const offset = search.offset ?? 0;

    return db
      .prepare(
        `SELECT * FROM orders
         WHERE merchant_id = ? ${suffix}
         ORDER BY created_at DESC, id DESC
         LIMIT ? OFFSET ?`,
      )
      .all(merchantId, ...params, limit, offset) as OrderRow[];
  },

  /** Number of rows matching the same filters, ignoring pagination. */
  countByMerchant(merchantId: MerchantId, filters: OrderFilters = {}): number {
    const { suffix, params } = filterSuffix(filters);
    const row = db
      .prepare(`SELECT COUNT(*) AS n FROM orders WHERE merchant_id = ? ${suffix}`)
      .get(merchantId, ...params) as { n: number };
    return row.n;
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
   * Net revenue over a closed range `[from, to]` for a merchant: sales minus refunds.
   *
   * A refund row stores a positive amount and `type = 'refund'`, so it is subtracted here.
   * The result can be negative when a window contains more refunds than sales (ADR-0014).
   */
  sumAmountByMerchant(merchantId: MerchantId, from: number, to: number): number {
    const row = readConnection()
      .prepare(
        `SELECT COALESCE(SUM(CASE WHEN type = 'refund' THEN -total_amount ELSE total_amount END), 0)
           AS total
         FROM orders
         WHERE merchant_id = ? AND created_at >= ? AND created_at <= ?`,
      )
      .get(merchantId, from, to) as { total: number };
    return row.total;
  },

  /**
   * Dashboard aggregates for one merchant.
   *
   * Everything here counts sales only: a refund is not an order, so it must not inflate the
   * order count, the customer count or the average ticket (ADR-0014). The average is rounded
   * here because "integer cents" is the contract of the number, not of the HTTP layer.
   *
   * One statement, one snapshot: three separate queries could disagree under concurrent
   * writes.
   */
  summaryByMerchant(merchantId: MerchantId): {
    total_orders: number;
    unique_customers: number;
    avg_order_value_cents: number;
  } {
    const row = readConnection()
      .prepare(
        `SELECT
           COUNT(CASE WHEN type = 'sale' THEN 1 END) AS total_orders,
           COUNT(DISTINCT CASE WHEN type = 'sale' THEN customer_email END) AS unique_customers,
           COALESCE(AVG(CASE WHEN type = 'sale' THEN total_amount END), 0) AS avg_amount
         FROM orders
         WHERE merchant_id = ?`,
      )
      .get(merchantId) as {
      total_orders: number;
      unique_customers: number;
      avg_amount: number;
    };

    return {
      total_orders: row.total_orders,
      unique_customers: row.unique_customers,
      avg_order_value_cents: Math.round(row.avg_amount),
    };
  },

  /**
   * Customers ranked by net spend, highest first.
   *
   * `total_spent` is sales minus refunds for the same email, so a customer with only refunds
   * appears with a negative total and `order_count` 0 (ADR-0014).
   */
  topCustomersByMerchant(
    merchantId: MerchantId,
    limit: number,
  ): Array<{ customer_email: string; order_count: number; total_spent: number }> {
    return readConnection()
      .prepare(
        `SELECT customer_email,
                COUNT(CASE WHEN type = 'sale' THEN 1 END) AS order_count,
                COALESCE(SUM(CASE WHEN type = 'refund' THEN -total_amount ELSE total_amount END), 0)
                  AS total_spent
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
