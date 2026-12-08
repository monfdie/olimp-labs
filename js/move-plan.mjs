const legacyExercises = new Map([
  ['walking', 'brisk-walk'],
  ['cycling', 'stationary-bike'],
  ['yoga', 'easy-yoga'],
]);

function validDays(days, count) {
  return Array.isArray(days) && days.every(day => Number.isInteger(day) && day >= 0 && day < count);
}

function validOptions(list) {
  return Array.isArray(list) && list.length > 0
    && list.every(option => typeof option?.id === 'string' && option.id.trim()
      && typeof option.label === 'string' && option.label.trim())
    && new Set(list.map(option => option.id)).size === list.length;
}

export function validateCatalog(catalog) {
  if (!Array.isArray(catalog?.weekdays) || catalog.weekdays.length !== 7
    || !catalog.weekdays.every(day => typeof day === 'string' && day.trim())
    || !validOptions(catalog.levels) || !validOptions(catalog.activities)
    || !validOptions(catalog.equipment) || !validOptions(catalog.exercises)
    || !catalog.levels.every(level => validDays(level.days, catalog.weekdays.length)
      && Number.isInteger(level.exampleSize) && level.exampleSize > 0)
    || !catalog.exercises.every(exercise => catalog.activities.some(item => item.id === exercise.activity)
      && catalog.equipment.some(item => item.id === exercise.equipment))
    || !Array.isArray(catalog.durations) || !catalog.durations.length
    || !catalog.durations.every(item => Number.isInteger(item) && item > 0)
    || !catalog.levels.some(level => level.id === catalog.defaults?.level)
    || !catalog.activities.some(activity => activity.id === catalog.defaults?.activity)
    || !catalog.durations.includes(catalog.defaults?.duration)) {
    throw new Error('Invalid weekly workout catalog');
  }
  return catalog;
}

export async function loadCatalog(url, fetcher = fetch) {
  const response = await fetcher(url);
  if (!response.ok) throw new Error(`Workout catalog returned HTTP ${response.status}`);
  return validateCatalog(await response.json());
}

function restoreWorkout(catalog, saved) {
  const legacyExercise = catalog.exercises.find(item => item.id === legacyExercises.get(saved?.activity));
  const storedActivity = legacyExercise?.activity ?? saved?.activity;
  const activity = catalog.activities.some(item => item.id === storedActivity)
    ? storedActivity
    : catalog.defaults.activity;
  const duration = catalog.durations.find(item => String(item) === String(saved?.duration))
    ?? catalog.defaults.duration;
  const savedExercises = Array.isArray(saved?.exercises) ? saved.exercises : [];
  const exercises = [...new Set(savedExercises)].filter(id => catalog.exercises.some(item => item.id === id));
  if (legacyExercise && !Array.isArray(saved?.exercises)) exercises.push(legacyExercise.id);
  return { activity, duration, exercises };
}

export function restorePlan(catalog, saved) {
  const level = catalog.levels.find(item => item.id === saved?.level)
    ?? catalog.levels.find(item => item.id === catalog.defaults.level);
  const days = validDays(saved?.days, catalog.weekdays.length) ? saved.days : level.days;
  const workouts = catalog.weekdays.map((_, day) => restoreWorkout(
    catalog, Array.isArray(saved?.workouts) ? saved.workouts[day] : saved,
  ));
  return { level: level.id, days: [...new Set(days)].sort((a, b) => a - b), workouts };
}

export function matchingExercises(catalog, activity, equipment) {
  return catalog.exercises.filter(exercise => exercise.activity === activity
    && (!equipment || exercise.equipment === equipment));
}

export function exampleExercises(catalog, activity, level, equipment) {
  const count = catalog.levels.find(item => item.id === level).exampleSize;
  return matchingExercises(catalog, activity, equipment).slice(0, count).map(exercise => exercise.id);
}

export function summarizePlan({ days, workouts }) {
  return {
    count: days.length,
    minutes: days.reduce((total, day) => total + workouts[day].duration, 0),
  };
}
