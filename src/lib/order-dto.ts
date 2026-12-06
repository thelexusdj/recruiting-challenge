import type { OrderRow } from '../dal/orders-dal.js';
import { toIsoUtc } from './time.js';

/**
 * Wire representation of an order.
 *
 * The persistence row and the HTTP resource are different shapes on purpose: storage is
 * epoch milliseconds, the API is canonical ISO 8601 UTC (ADR-0007). Routes must map rows
 * through here instead of returning them directly.
 */
export interface OrderDto {
  id: string;
  merchant_id: string;
  customer_email: string;
  total_amount: number;
  type: 'sale' | 'refund';
  status: string;
  created_at: string;
}

export function toOrderDto(row: OrderRow): OrderDto {
  return {
    id: row.id,
    merchant_id: row.merchant_id,
    customer_email: row.customer_email,
    total_amount: row.total_amount,
    type: row.type,
    status: row.status,
    created_at: toIsoUtc(row.created_at),
  };
}
