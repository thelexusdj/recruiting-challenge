import type { NextFunction, Request, Response } from 'express';
import { merchantsDal } from './dal/merchants-dal.js';
import { asMerchantId } from './lib/tenant.js';

/**
 * Identity layer.
 *
 * Today the client asserts who it is with `X-Merchant-Id`. This is the only file that
 * reads the header, so replacing it with a signed token later does not touch the routes
 * (ADR-0010).
 */
export function authMiddleware(req: Request, res: Response, next: NextFunction): void {
  const header = req.header('X-Merchant-Id');
  if (!header) {
    res.status(401).json({ error: 'missing_merchant_id' });
    return;
  }

  if (!merchantsDal.exists(header)) {
    res.status(401).json({ error: 'unknown_merchant' });
    return;
  }

  req.tenant = { merchantId: asMerchantId(header) };
  next();
}
