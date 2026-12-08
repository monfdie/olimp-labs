import { readFile } from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadCatalog, validateCatalog, restorePlan, summarizePlan } from '../js/move-plan.mjs';

const catalog = validateCatalog(JSON.parse(await readFile(new URL('../data/move.json', import.meta.url), 'utf8')));

test('loads the published catalog with fetch and renders the default plan data', async () => {
  const url = new URL('https://example.test/data/move.json');
  const result = await loadCatalog(url, async requested => {
    assert.equal(requested, url);
    return new Response(JSON.stringify(catalog));
  });
  const plan = restorePlan(result, null);
  assert.deepEqual(plan, { level: 'beginner', duration: 30, activity: 'walking', days: [0, 3] });
  assert.deepEqual(summarizePlan(plan.days, plan.duration), { count: 2, minutes: 60 });
});

test('rejects an HTTP error and a catalog with invalid days', async () => {
  await assert.rejects(loadCatalog('/data/move.json', async () => new Response(null, { status: 404 })), /404/);
  const malformed = structuredClone(catalog);
  malformed.levels[0].days.push(7);
  await assert.rejects(loadCatalog('/data/move.json', async () => Response.json(malformed)), /Invalid/);
});

test('selects a different schedule and calculates the weekly total', () => {
  const plan = restorePlan(catalog, { level: 'advanced', duration: '45', activity: 'strength' });
  assert.deepEqual(plan.days, [0, 2, 4, 6]);
  assert.deepEqual(summarizePlan(plan.days, plan.duration), { count: 4, minutes: 180 });
});

test('restores saved empty and customized plans with the previous storage value format', () => {
  const saved = { level: 'regular', duration: '15', activity: 'yoga', days: [] };
  assert.deepEqual(restorePlan(catalog, saved), { ...saved, duration: 15 });
  assert.deepEqual(summarizePlan(saved.days, 15), { count: 0, minutes: 0 });
  const custom = restorePlan(catalog, { ...saved, days: [5, 1, 5] });
  assert.deepEqual(custom.days, [5, 1]);
  assert.deepEqual(summarizePlan(custom.days, custom.duration), { count: 2, minutes: 30 });
});

test('recovers when saved choices do not match the catalog', () => {
  const plan = restorePlan(catalog, { level: 'unknown', duration: '-15', activity: 'unknown', days: [-1, 7] });
  assert.deepEqual(plan, restorePlan(catalog, undefined));
});
