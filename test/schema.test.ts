// Set DB_PATH before importing the db module — the connection is created on import.
if (!process.env.DB_PATH) process.env.DB_PATH = ':memory:';

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCHEMA_VERSION, checkSchemaCompatibility } from '../src/db.js';

test('current schema version is accepted', () => {
  assert.doesNotThrow(() => checkSchemaCompatibility(SCHEMA_VERSION, true));
});

test('a fresh database is accepted', () => {
  assert.doesNotThrow(() => checkSchemaCompatibility(0, false));
});

test('a legacy TEXT database is refused', () => {
  assert.throws(
    () => checkSchemaCompatibility(0, true),
    /legacy schema detected/,
    'a database created before the integer timestamp schema must not be reused',
  );
});

test('an unknown schema version is refused', () => {
  assert.throws(
    () => checkSchemaCompatibility(SCHEMA_VERSION + 1, true),
    /unsupported schema version/,
  );
});
