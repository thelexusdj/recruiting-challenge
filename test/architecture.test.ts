import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const SRC = new URL('../src/', import.meta.url);

/**
 * ADR-0011: exactly one SQLite handle exists and it is created in `db.ts`.
 *
 * A second handle would mean a second schema to keep in sync, a second place where
 * tenancy could be forgotten, and — with `:memory:` — a second, empty database.
 */
const PUBLIC_DIR = new URL('../public/', import.meta.url);

/**
 * U11/U12: the dashboard renders user data, so one injected string is one script.
 * Building HTML from strings is banned outright rather than reviewed case by case.
 */
test('architecture: the dashboard does not build HTML from strings', () => {
  const files = (readdirSync(PUBLIC_DIR, { recursive: true }) as string[])
    .map((name) => name.split('\\').join('/'))
    .filter((name) => name.endsWith('.js'));

  const offenders = files.filter((file) => {
    const source = readFileSync(new URL(file, PUBLIC_DIR), 'utf8');
    return /\b(?:innerHTML|outerHTML|insertAdjacentHTML)\b/.test(source);
  });

  assert.deepEqual(offenders, [], 'render with DOM APIs, never with HTML strings');
});

test('architecture: only db.ts depends on better-sqlite3', () => {
  const files = (readdirSync(SRC, { recursive: true }) as string[])
    .map((name) => name.split('\\').join('/'))
    .filter((name) => name.endsWith('.ts'));

  const offenders = files.filter((file) => {
    if (file === 'db.ts') return false;
    return /from\s+['"]better-sqlite3['"]/.test(readFileSync(new URL(file, SRC), 'utf8'));
  });

  assert.deepEqual(offenders, [], 'open SQLite connections only from src/db.ts');
});
