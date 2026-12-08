import { loadCatalog, restorePlan, summarizePlan } from './move-plan.mjs';

const planner = document.querySelector('#move-planner');
const loadMessage = document.querySelector('#plan-loading');
const retry = document.querySelector('#plan-retry');
const storageKey = 'olimp-weekly-plan';
const controls = {
  level: planner.querySelector('#level'),
  duration: planner.querySelector('#duration'),
  activity: planner.querySelector('#activity'),
};

function initialize(catalog) {
  const week = planner.querySelector('#week-days');
  const totalCount = planner.querySelector('#plan-count');
  const totalMinutes = planner.querySelector('#plan-minutes');
  const summary = planner.querySelector('#plan-total');
  const emptyMessage = planner.querySelector('#plan-empty');

  for (const { id, label } of catalog.levels) controls.level.add(new Option(label, id));
  for (const duration of catalog.durations) controls.duration.add(new Option(`${duration} хв`, duration));
  for (const { id, label } of catalog.activities) controls.activity.add(new Option(label, id));

  const rows = catalog.weekdays.map((day, index) => {
    const item = document.createElement('li');
    const label = document.createElement('label');
    const check = document.createElement('input');
    const name = document.createElement('span');
    const detail = document.createElement('span');

    label.className = 'move-day';
    check.type = 'checkbox';
    name.className = 'move-day-name';
    name.id = `move-day-${index}`;
    name.textContent = day;
    detail.className = 'move-day-detail';
    detail.id = `move-detail-${index}`;
    check.setAttribute('aria-labelledby', name.id);
    check.setAttribute('aria-describedby', detail.id);
    label.append(check, name, detail);
    item.append(label);
    week.append(item);
    return { check, detail };
  });

  function setDays(days) {
    rows.forEach(({ check }, index) => { check.checked = days.includes(index); });
  }

  function renderPlan() {
    const activity = controls.activity.selectedOptions[0].textContent;
    const duration = Number(controls.duration.value);
    const days = [];

    rows.forEach(({ check, detail }, index) => {
      if (check.checked) days.push(index);
      detail.textContent = check.checked ? `${activity} · ${duration} хв` : 'Відпочинок';
    });

    const { count, minutes } = summarizePlan(days, duration);
    totalCount.textContent = count;
    totalMinutes.textContent = minutes;
    summary.textContent = `Занять за тиждень: ${count}. Загалом: ${minutes} хв.`;
    emptyMessage.hidden = count > 0;
    return days;
  }

  function updatePlan() {
    const days = renderPlan();
    try {
      localStorage.setItem(storageKey, JSON.stringify({
        level: controls.level.value,
        duration: controls.duration.value,
        activity: controls.activity.value,
        days,
      }));
    } catch {
      // The current plan remains usable without browser storage.
    }
  }

  function restoreSuggestedDays() {
    setDays(catalog.levels.find(level => level.id === controls.level.value).days);
    updatePlan();
  }

  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(storageKey));
  } catch {
    // With unavailable storage or an invalid record, apply the catalog defaults.
  }

  const restored = restorePlan(catalog, saved);
  for (const [name, control] of Object.entries(controls)) control.value = String(restored[name]);
  setDays(restored.days);
  controls.level.addEventListener('change', restoreSuggestedDays);
  planner.querySelector('#reset-days').addEventListener('click', restoreSuggestedDays);
  planner.addEventListener('change', event => {
    if (event.target !== controls.level) updatePlan();
  });
  renderPlan();
  planner.hidden = false;
}

async function start() {
  retry.hidden = true;
  loadMessage.textContent = 'Завантажуємо налаштування плану…';
  let catalog;
  try {
    catalog = await loadCatalog(new URL('../data/move.json', import.meta.url));
  } catch {
    loadMessage.textContent = 'Не вдалося завантажити налаштування плану.';
    retry.hidden = false;
    return;
  }
  initialize(catalog);
  loadMessage.textContent = '';
}

retry.addEventListener('click', start);
start();
