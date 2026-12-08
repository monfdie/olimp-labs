export const trainingFormats = {
  fullbody: { label: 'Новачок (фулл)', minDays: 1, maxDays: 7 },
  split: { label: 'Досвідчений (спліт)', minDays: 3, maxDays: 7 },
};

const splitOrder = [['chest', 'triceps'], ['back', 'biceps'], ['legs', 'shoulders']];

export function validateCatalog(catalog) {
  const groups = catalog?.groups;
  if (!Array.isArray(groups) || groups.length !== splitOrder.flat().length
    || !splitOrder.flat().every(id => groups.some(group => group?.id === id))
    || !groups.every(group => typeof group.label === 'string' && group.label.trim()
      && typeof group.source === 'string' && group.source.startsWith('https://www.muscleandstrength.com/exercises/')
      && Array.isArray(group.exercises) && group.exercises.length >= 3
      && group.exercises.every(exercise => typeof exercise === 'string' && exercise.trim())
      && new Set(group.exercises).size === group.exercises.length)) {
    throw new Error('Invalid exercise catalog');
  }
  return catalog;
}

export async function loadCatalog(url, fetcher = fetch) {
  const response = await fetcher(url);
  if (!response.ok) throw new Error(`Exercise catalog returned HTTP ${response.status}`);
  return validateCatalog(await response.json());
}

export function validSelection(mode, days) {
  if (!Object.hasOwn(trainingFormats, mode) || !Number.isInteger(days)) return false;
  const { minDays, maxDays } = trainingFormats[mode];
  return days >= minDays && days <= maxDays;
}

export function buildPlan(catalog, mode, days) {
  if (!validSelection(mode, days)) throw new RangeError('Invalid training format or day count');
  const byId = new Map(catalog.groups.map(group => [group.id, group]));
  const fullbodyOrder = ['chest', 'back', 'legs', 'shoulders', 'biceps', 'triceps'];

  const split = mode === 'split';
  const exerciseCount = split ? 3 : 1;
  return Array.from({ length: days }, (_, day) => {
    const groups = split ? splitOrder[day % splitOrder.length] : fullbodyOrder;
    const rotation = split ? Math.floor(day / splitOrder.length) : day;

    return groups.map(id => {
      const group = byId.get(id);
      const exercises = Array.from({ length: exerciseCount }, (_, offset) =>
        group.exercises[(rotation + offset) % group.exercises.length]);
      return { label: group.label, source: group.source, exercises };
    });
  });
}
