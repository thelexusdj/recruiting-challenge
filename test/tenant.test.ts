// Set DB_PATH before importing the db module — the connection is created on import.
if (!process.env.DB_PATH) process.env.DB_PATH = ':memory:';

import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { NextFunction, Request, Response } from 'express';
import { authMiddleware } from '../src/auth.js';
import { initSchema, db } from '../src/db.js';
import { asMerchantId, withTenant } from '../src/lib/tenant.js';

function fakeResponse() {
  const res = {
    statusCode: 200,
    body: undefined as unknown,
    status(code: number) {
      res.statusCode = code;
      return res;
    },
    json(payload: unknown) {
      res.body = payload;
      return res;
    },
  };
  return res;
}

const noopNext = (() => {
  /* not called */
}) as NextFunction;

test('withTenant: a handler without a resolved tenant answers 401', () => {
  let handlerRan = false;
  const handler = withTenant(() => {
    handlerRan = true;
  });
  const res = fakeResponse();

  handler({} as Request, res as unknown as Response, noopNext);

  assert.equal(res.statusCode, 401);
  assert.deepEqual(res.body, { error: 'missing_merchant_id' });
  assert.equal(handlerRan, false, 'the handler must not run without a tenant');
});

test('withTenant: passes the resolved tenant to the handler', () => {
  let received: string | undefined;
  const handler = withTenant((_req, _res, tenant) => {
    received = tenant.merchantId;
  });
  const tenant = { merchantId: asMerchantId('m_contract_test') };

  handler({ tenant } as Request, fakeResponse() as unknown as Response, noopNext);

  assert.equal(received, 'm_contract_test');
});

test('auth: rejects an unknown merchant', () => {
  initSchema();
  const req = { header: () => 'm_does_not_exist' } as unknown as Request;
  const res = fakeResponse();
  let nextCalled = false;

  authMiddleware(req, res as unknown as Response, () => {
    nextCalled = true;
  });

  assert.equal(res.statusCode, 401);
  assert.deepEqual(res.body, { error: 'unknown_merchant' });
  assert.equal(nextCalled, false);
});

test('auth: resolves a known merchant into a tenant', () => {
  initSchema();
  db.prepare(`INSERT OR IGNORE INTO merchants (id, name, created_at) VALUES (?, ?, ?)`).run(
    'm_known',
    'Known',
    Date.now(),
  );

  const req = { header: () => 'm_known' } as unknown as Request;
  const res = fakeResponse();
  let nextCalled = false;

  authMiddleware(req, res as unknown as Response, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.equal(req.tenant?.merchantId, 'm_known');
});
