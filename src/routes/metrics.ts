import { Router } from 'express';
import { ordersDal } from '../dal/orders-dal.js';
import { withTenant } from '../lib/tenant.js';

export const metricsRouter = Router();

/**
 * GET /api/metrics/summary
 *
 * Returns dashboard summary stats for the current merchant.
 */
metricsRouter.get(
  '/summary',
  withTenant((_req, res, tenant) => {
    res.json({
      merchant_id: tenant.merchantId,
      ...ordersDal.summaryByMerchant(tenant.merchantId),
    });
  }),
);

/**
 * GET /api/metrics/top-customers
 */
metricsRouter.get(
  '/top-customers',
  withTenant((req, res, tenant) => {
    const limit = Number(req.query.limit ?? 5);
    res.json({ customers: ordersDal.topCustomersByMerchant(tenant.merchantId, limit) });
  }),
);
