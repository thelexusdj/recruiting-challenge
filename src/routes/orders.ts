import { Router } from 'express';
import { ordersDal } from '../dal/orders-dal.js';
import { toOrderDto } from '../lib/order-dto.js';
import { parseIsoUtc } from '../lib/time.js';
import { withTenant } from '../lib/tenant.js';
import { randomUUID } from 'node:crypto';

export const ordersRouter = Router();

const TIMESTAMP_HINT =
  'expected canonical ISO 8601 UTC with milliseconds, e.g. 2026-12-01T00:00:00.000Z';

/**
 * `undefined`: absent. `null`: present but invalid. `number`: parsed bounds.
 */
function parseOptionalTimestamp(value: unknown): number | undefined | null {
  if (value === undefined) return undefined;
  if (typeof value !== 'string') return null;
  return parseIsoUtc(value) ?? null;
}

ordersRouter.get(
  '/',
  withTenant((req, res, tenant) => {
    const from = parseOptionalTimestamp(req.query.from);
    const to = parseOptionalTimestamp(req.query.to);

    if (from === null) {
      res.status(400).json({ error: 'invalid_from', detail: TIMESTAMP_HINT });
      return;
    }
    if (to === null) {
      res.status(400).json({ error: 'invalid_to', detail: TIMESTAMP_HINT });
      return;
    }
    if ((from === undefined) !== (to === undefined)) {
      res.status(400).json({
        error: 'incomplete_date_range',
        detail: 'from and to must be provided together',
      });
      return;
    }
    if (from !== undefined && to !== undefined && from > to) {
      res.status(400).json({
        error: 'invalid_date_range',
        detail: 'from must be earlier than or equal to to',
      });
      return;
    }

    const orders = ordersDal.listByMerchant(tenant.merchantId, {
      from,
      to,
      limit: typeof req.query.limit === 'string' ? Number(req.query.limit) : undefined,
    });
    res.json({ orders: orders.map(toOrderDto) });
  }),
);

ordersRouter.get(
  '/:id',
  withTenant((req, res, tenant) => {
    const id = req.params.id;
    if (typeof id !== 'string') {
      // `withTenant` erases Express's route-parameter inference (`RouteParameters<Route>`),
      // so the param comes back as possibly absent under `noUncheckedIndexedAccess`.
      // A missing param cannot match `/:id`; answer exactly like a miss.
      res.status(404).json({ error: 'not_found' });
      return;
    }

    // A foreign order and a missing order are the same response on purpose: distinguishing
    // them would confirm that an id exists in another merchant's account (ADR-0008).
    const order = ordersDal.getById(tenant.merchantId, id);
    if (!order) {
      res.status(404).json({ error: 'not_found' });
      return;
    }
    res.json({ order: toOrderDto(order) });
  }),
);

ordersRouter.post(
  '/',
  withTenant((req, res, tenant) => {
    const body = req.body as {
      customer_email?: string;
      total_amount?: number;
      type?: 'sale' | 'refund';
    };
    if (!body.customer_email || typeof body.total_amount !== 'number') {
      res.status(400).json({ error: 'invalid_body' });
      return;
    }
    const order = ordersDal.create({
      id: randomUUID(),
      merchant_id: tenant.merchantId,
      customer_email: body.customer_email,
      total_amount: body.total_amount,
      type: body.type ?? 'sale',
      status: 'completed',
    });
    res.status(201).json({ order: toOrderDto(order) });
  }),
);
