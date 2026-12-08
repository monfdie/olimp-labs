import { buildPlan, loadCatalog, trainingFormats, validSelection } from './move-plan.mjs';

const planner = document.querySelector('#move-planner');
const loading = document.querySelector('#plan-loading');
const retry = document.querySelector('#plan-retry');
const storageKey = 'olimp-generated-workout';

function initialize(catalog) {
  const form = planner.querySelector('#workout-generator');
  const mode = form.elements.mode;
  const count = form.elements.days;
  const help = planner.querySelector('#format-help');
  const results = planner.querySelector('#workout-results');
  const title = planner.querySelector('#workout-results-title');
  const schedule = planner.querySelector('#workout-days');
  const status = planner.querySelector('#plan-status');

  function updateOptions(preferredDays) {
    const { minDays, maxDays } = trainingFormats[mode.value];
    const options = Array.from({ length: maxDays - minDays + 1 }, (_, index) => {
      const days = minDays + index;
      return new Option(String(days), String(days));
    });
    count.replaceChildren(...options);
    count.value = String(Math.min(maxDays, Math.max(minDays, preferredDays)));
    help.textContent = mode.value === 'split'
      ? 'Груди й трицепс, спина й біцепс, ноги й плечі. Після третього дня цикл повторюється.'
      : 'По одній вправі на кожну групу м’язів у кожному занятті.';
  }

  function render() {
    const days = Number(count.value);
    const plan = buildPlan(catalog, mode.value, days);
    title.textContent = `${trainingFormats[mode.value].label} · ${days} ${days === 1 ? 'день' : days < 5 ? 'дні' : 'днів'}`;
    const cards = plan.map((groups, day) => {
      const card = document.createElement('li');
      card.className = 'move-workout';
      const heading = document.createElement('h4');
      heading.textContent = `День ${day + 1}`;
      card.append(heading);
      for (const group of groups) {
        const groupTitle = document.createElement('h5');
        const source = document.createElement('a');
        source.href = group.source;
        source.target = '_blank';
        source.rel = 'noopener';
        source.textContent = group.label;
        groupTitle.append(source);
        const exercises = document.createElement('ul');
        for (const name of group.exercises) {
          const item = document.createElement('li');
          item.textContent = name;
          exercises.append(item);
        }
        card.append(groupTitle, exercises);
      }
      return card;
    });
    schedule.replaceChildren(...cards);
    results.hidden = false;
    return days;
  }

  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(storageKey));
  } catch {
    // The generator works without storage.
  }

  const hasSavedPlan = validSelection(saved?.mode, saved?.days);
  if (hasSavedPlan) mode.value = saved.mode;
  updateOptions(hasSavedPlan ? saved.days : 3);
  if (hasSavedPlan) render();

  mode.addEventListener('change', () => updateOptions(Number(count.value)));
  form.addEventListener('submit', event => {
    event.preventDefault();
    const days = render();
    status.textContent = `План готовий. ${title.textContent}.`;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ mode: mode.value, days }));
    } catch {
      // The result stays available for the current visit.
    }
  });
  planner.hidden = false;
}

async function start() {
  retry.hidden = true;
  loading.textContent = 'Завантажуємо каталог вправ…';
  try {
    initialize(await loadCatalog(new URL('../data/move.json', import.meta.url)));
    loading.textContent = '';
  } catch {
    loading.textContent = 'Не вдалося завантажити каталог вправ.';
    retry.hidden = false;
  }
}

retry.addEventListener('click', start);
start();
