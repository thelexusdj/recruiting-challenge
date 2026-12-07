import { Router } from 'express';
import { ordersDal } from '../dal/orders-dal.js';
import { parseIsoUtc, toIsoUtc } from '../lib/time.js';
import { withTenant } from '../lib/tenant.js';

export const revenueRouter = Router();

/**
 * GET /api/revenue?from=<ISO>&to=<ISO>
 *
 * Returns net revenue for the authenticated merchant in the closed range `[from, to]`:
 * sales minus refunds. It can be negative when refunds outweigh sales in the window
 * (ADR-0014). Bounds are canonical ISO 8601 UTC; responses echo the normalized bounds
 * that were applied.
 */
revenueRouter.get(
  '/',
  withTenant((req, res, tenant) => {
    const from = typeof req.query.from === 'string' ? parseIsoUtc(req.query.from) : undefined;
    const to = typeof req.query.to === 'string' ? parseIsoUtc(req.query.to) : undefined;

    if (from === undefined || to === undefined) {
      res.status(400).json({
        error: 'invalid_date_range',
        detail:
          'from and to are required as canonical ISO 8601 UTC timestamps, e.g. 2026-12-01T00:00:00.000Z',
      });
      return;
    }
    if (from > to) {
      res.status(400).json({
        error: 'invalid_date_range',
        detail: 'from must be earlier than or equal to to',
      });
      return;
    }

    const revenueCents = ordersDal.sumAmountByMerchant(tenant.merchantId, from, to);
    res.json({
      merchant_id: tenant.merchantId,
      from: toIsoUtc(from),
      to: toIsoUtc(to),
      revenue_cents: revenueCents,
      // Deprecated compatibility field: major units, may be fractional. Prefer
      // `revenue_cents`. Kept on purpose, see ADR-0015.
      revenue: revenueCents / 100,
    });
  }),
);
