import type { NextFunction, Request, Response } from 'express';

declare const merchantBrand: unique symbol;

/**
 * A merchant identifier that came from the identity layer.
 *
 * The brand is what stops a request-supplied string from being passed where an
 * authenticated merchant is expected: `asMerchantId` is the only producer and it is
 * called from `auth.ts` only (ADR-0009).
 */
export type MerchantId = string & { readonly [merchantBrand]: 'MerchantId' };

export interface TenantContext {
  readonly merchantId: MerchantId;
}

/** The only conversion point. Do not call it outside the identity layer. */
export function asMerchantId(value: string): MerchantId {
  return value as MerchantId;
}

declare global {
  namespace Express {
    interface Request {
      tenant?: TenantContext;
    }
  }
}

export type TenantHandler = (req: Request, res: Response, tenant: TenantContext) => void;

/**
 * Runs `handler` only when a tenant was resolved.
 *
 * A router mounted without the auth middleware cannot silently run unscoped: the wrapper
 * answers 401 and the handler never executes.
 */
export function withTenant(handler: TenantHandler) {
  return (req: Request, res: Response, _next: NextFunction): void => {
    const tenant = req.tenant;
    if (!tenant) {
      res.status(401).json({ error: 'missing_merchant_id' });
      return;
    }
    handler(req, res, tenant);
  };
}
