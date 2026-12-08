import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import test from 'node:test';
import { buildPlan, loadCatalog, validSelection, validateCatalog } from '../js/move-plan.mjs';

const catalog = validateCatalog(JSON.parse(await readFile(new URL('../data/move.json', import.meta.url), 'utf8')));
const expectedPairs = [['Груди', 'Трицепс'], ['Спина', 'Біцепс'], ['Ноги', 'Плечі']];

test('loads the published JSON catalog with its exercise sources', async () => {
  const url = new URL('https://example.test/data/move.json');
  const result = await loadCatalog(url, async requested => {
    assert.equal(requested, url);
    return Response.json(catalog);
  });
  assert.equal(result.groups.length, 6);
  assert.ok(result.groups.every(group => group.source.startsWith('https://')));
});

test('rejects failed loads and an incomplete or repeated exercise list', async () => {
  await assert.rejects(loadCatalog('/data/move.json', async () => new Response(null, { status: 404 })), /404/);
  const incomplete = structuredClone(catalog);
  incomplete.groups.pop();
  assert.throws(() => validateCatalog(incomplete), /Invalid/);
  const repeated = structuredClone(catalog);
  repeated.groups[0].exercises.fill('duplicate');
  assert.throws(() => validateCatalog(repeated), /Invalid/);
});

test('full-body sessions cover all six groups with one exercise each', () => {
  for (let days = 1; days <= 7; days++) {
    const plan = buildPlan(catalog, 'fullbody', days);
    assert.equal(plan.length, days);
    for (const session of plan) {
      assert.deepEqual(session.map(group => group.label), ['Груди', 'Спина', 'Ноги', 'Плечі', 'Біцепс', 'Трицепс']);
      assert.ok(session.every(group => group.exercises.length === 1));
    }
    if (days > 1) assert.notDeepEqual(plan[0], plan[1]);
  }
});

test('split repeats the three pairs with three distinct exercises per group', () => {
  for (let days = 3; days <= 7; days++) {
    const plan = buildPlan(catalog, 'split', days);
    assert.equal(plan.length, days);
    plan.forEach((session, day) => {
      assert.deepEqual(session.map(group => group.label), expectedPairs[day % 3]);
      assert.ok(session.every(group => new Set(group.exercises).size === 3));
    });
    if (days > 3) assert.notDeepEqual(plan[0], plan[3]);
  }
});

test('rejects invalid modes and day counts', () => {
  for (const [mode, days] of [['split', 2], ['fullbody', 0], ['fullbody', 8], ['fullbody', 2.5], ['constructor', 3], ['split', '3']]) {
    assert.equal(validSelection(mode, days), false);
    assert.throws(() => buildPlan(catalog, mode, days), RangeError);
  }
});
