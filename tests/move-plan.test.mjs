import { readFile } from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  loadCatalog, validateCatalog, restorePlan, matchingExercises, exampleExercises, summarizePlan,
} from '../js/move-plan.mjs';

const catalog = validateCatalog(JSON.parse(await readFile(new URL('../data/move.json', import.meta.url), 'utf8')));

test('loads the catalog with fetch and prepares a two-day plan', async () => {
  const url = new URL('https://example.test/data/move.json');
  const result = await loadCatalog(url, async requested => {
    assert.equal(requested, url);
    return Response.json(catalog);
  });
  const plan = restorePlan(result, null);
  assert.equal(plan.level, 'beginner');
  assert.deepEqual(plan.days, [0, 3]);
  assert.deepEqual(plan.workouts[0], { activity: 'cardio', duration: 30, exercises: [] });
  assert.deepEqual(summarizePlan(plan), { count: 2, minutes: 60 });
});

test('rejects failed loads and malformed references in the exercise catalog', async () => {
  await assert.rejects(loadCatalog('/data/move.json', async () => new Response(null, { status: 404 })), /404/);
  const malformed = structuredClone(catalog);
  malformed.exercises[0].equipment = 'unknown';
  await assert.rejects(loadCatalog('/data/move.json', async () => Response.json(malformed)), /Invalid/);
  const wrongDay = structuredClone(catalog);
  wrongDay.levels[0].days.push(7);
  assert.throws(() => validateCatalog(wrongDay), /Invalid/);
});

test('totals distinct workout durations and excludes days removed from the schedule', () => {
  const plan = restorePlan(catalog, { days: [0, 2, 4, 0] });
  plan.workouts[0].duration = 25;
  plan.workouts[2].duration = 20;
  plan.workouts[4].duration = 15;
  assert.deepEqual(summarizePlan(plan), { count: 3, minutes: 60 });
  plan.days = [0, 4];
  assert.deepEqual(summarizePlan(plan), { count: 2, minutes: 40 });
  plan.days = [];
  assert.deepEqual(summarizePlan(plan), { count: 0, minutes: 0 });
});

test('migrates the saved single-activity plan and preserves manually chosen days', () => {
  const old = { level: 'regular', duration: '15', activity: 'yoga', days: [5, 1, 5] };
  const migrated = restorePlan(catalog, old);
  assert.deepEqual(migrated.days, [1, 5]);
  assert.deepEqual(migrated.workouts[5], { activity: 'mobility', duration: 15, exercises: ['easy-yoga'] });
  assert.deepEqual(summarizePlan(migrated), { count: 2, minutes: 30 });
  const walking = restorePlan(catalog, { ...old, duration: '25', activity: 'walking', days: [] });
  assert.equal(walking.days.length, 0);
  assert.deepEqual(walking.workouts[0], { activity: 'cardio', duration: 25, exercises: ['brisk-walk'] });
});

test('restores exercises and individual durations even for unselected days', () => {
  const plan = restorePlan(catalog, { days: [4] });
  plan.workouts[0] = { activity: 'strength', duration: 20, exercises: ['squats'] };
  plan.workouts[4] = { activity: 'cardio', duration: 25, exercises: ['stationary-bike', 'unknown', 'stationary-bike'] };
  const restored = restorePlan(catalog, JSON.parse(JSON.stringify(plan)));
  assert.deepEqual(restored.workouts[0], plan.workouts[0]);
  assert.deepEqual(restored.workouts[4], { activity: 'cardio', duration: 25, exercises: ['stationary-bike'] });
  assert.deepEqual(summarizePlan(restored), { count: 1, minutes: 25 });
});

test('filters the catalog by type and equipment and sizes examples for the selected level', () => {
  const matches = matchingExercises(catalog, 'strength', 'dumbbells');
  assert.deepEqual(matches.map(item => item.id), ['goblet-squat', 'dumbbell-row', 'dumbbell-press']);
  assert.deepEqual(exampleExercises(catalog, 'strength', 'beginner', 'dumbbells'), ['goblet-squat', 'dumbbell-row']);
  assert.equal(exampleExercises(catalog, 'strength', 'advanced', 'none').length, 4);
  assert.deepEqual(exampleExercises(catalog, 'cardio', 'regular', 'dumbbells'), []);
});

test('replaces invalid saved preferences with current defaults', () => {
  const plan = restorePlan(catalog, { level: 'unknown', duration: '-15', activity: 'unknown', days: [-1, 7] });
  assert.deepEqual(plan, restorePlan(catalog, null));
});
