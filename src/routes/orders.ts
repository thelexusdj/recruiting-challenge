import { Router } from 'express';
import { ordersDal } from '../dal/orders-dal.js';
import { toOrderDto } from '../lib/order-dto.js';
import { parseOrderSearch } from '../lib/search-query.js';
import { withTenant } from '../lib/tenant.js';
import { randomUUID } from 'node:crypto';

export const ordersRouter = Router();

ordersRouter.get(
  '/',
  withTenant((req, res, tenant) => {
    const parsed = parseOrderSearch(req.query);
    if (!parsed.ok) {
      res.status(400).json(parsed.failure);
      return;
    }

    const { search } = parsed;
    // Search and count are two statements on purpose: one snapshot for the page, one for the
    // pager total. Both share the same filters, so they cannot drift semantically.
    const orders = ordersDal.searchByMerchant(tenant.merchantId, search);
    const total = ordersDal.countByMerchant(tenant.merchantId, search);

    res.json({
      orders: orders.map(toOrderDto),
      total,
      limit: search.limit,
      offset: search.offset,
    });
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
