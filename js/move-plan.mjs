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
    || !catalog.levels.every(level => validDays(level.days, catalog.weekdays.length))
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

export function restorePlan(catalog, saved) {
  const level = catalog.levels.find(item => item.id === saved?.level)
    ?? catalog.levels.find(item => item.id === catalog.defaults.level);
  const activity = catalog.activities.some(item => item.id === saved?.activity)
    ? saved.activity
    : catalog.defaults.activity;
  const duration = catalog.durations.find(item => String(item) === String(saved?.duration))
    ?? catalog.defaults.duration;
  const days = validDays(saved?.days, catalog.weekdays.length) ? saved.days : level.days;
  return { level: level.id, activity, duration, days: [...new Set(days)] };
}

export function summarizePlan(days, duration) {
  const count = new Set(days).size;
  return { count, minutes: count * duration };
}
