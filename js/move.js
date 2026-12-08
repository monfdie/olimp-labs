import { loadCatalog, restorePlan, matchingExercises, exampleExercises, summarizePlan } from './move-plan.mjs';

const planner = document.querySelector('#move-planner');
const loadMessage = document.querySelector('#plan-loading');
const retry = document.querySelector('#plan-retry');
const storageKey = 'olimp-weekly-plan';

function initialize(catalog) {
  const level = planner.querySelector('#level');
  const activity = planner.querySelector('#activity');
  const duration = planner.querySelector('#duration');
  const equipment = planner.querySelector('#equipment');
  const choices = planner.querySelector('#week-days');
  const dayLinks = planner.querySelector('#workout-days');
  const dayTitle = planner.querySelector('#workout-title');
  const editor = planner.querySelector('#workout-editor');
  const emptyPlan = planner.querySelector('#plan-empty');
  const example = planner.querySelector('#workout-example');
  const exerciseSelect = planner.querySelector('#exercise-option');
  const add = planner.querySelector('#exercise-add');
  const exerciseList = planner.querySelector('#workout-exercises');
  const emptyExercises = planner.querySelector('#exercises-empty');
  const exerciseStatus = planner.querySelector('#exercise-status');
  const totalCount = planner.querySelector('#plan-count');
  const totalMinutes = planner.querySelector('#plan-minutes');
  const summary = planner.querySelector('#plan-total');
  const activityNames = new Map(catalog.activities.map(item => [item.id, item.label]));
  const exerciseNames = new Map(catalog.exercises.map(item => [item.id, item.label]));

  for (const item of catalog.levels) level.add(new Option(item.label, item.id));
  for (const item of catalog.activities) activity.add(new Option(item.label, item.id));
  for (const value of catalog.durations) duration.add(new Option(`${value} хв`, value));
  for (const item of catalog.equipment) equipment.add(new Option(item.label, item.id));

  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(storageKey));
  } catch {
    // Apply defaults if the browser cannot read the saved plan.
  }

  const plan = restorePlan(catalog, saved);
  let activeDay = plan.days[0];
  level.value = plan.level;

  const days = catalog.weekdays.map((day, index) => {
    const shortcut = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'][index];
    const label = document.createElement('label');
    const check = document.createElement('input');
    const caption = document.createElement('span');
    check.type = 'checkbox';
    check.setAttribute('aria-label', day);
    caption.textContent = shortcut;
    label.className = 'move-day-choice';
    label.append(check, caption);
    choices.append(label);

    const link = document.createElement('button');
    link.type = 'button';
    link.className = 'move-day-link';
    const name = document.createElement('span');
    const detail = document.createElement('small');
    name.textContent = day;
    link.append(name, detail);
    dayLinks.append(link);

    check.addEventListener('change', () => {
      plan.days = days.flatMap(({ check: item }, dayIndex) => item.checked ? [dayIndex] : []);
      if (check.checked) activeDay = index;
      updateSchedule();
      save();
    });
    link.addEventListener('click', () => {
      activeDay = index;
      updateSchedule();
    });
    return { check, link, detail };
  });

  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(plan));
    } catch {
      // The plan remains editable when browser storage is unavailable.
    }
  }

  function currentWorkout() {
    return plan.workouts[activeDay];
  }

  function updateTotals() {
    const { count, minutes } = summarizePlan(plan);
    totalCount.textContent = count;
    totalMinutes.textContent = minutes;
    summary.textContent = `Занять за тиждень: ${count}. Загалом: ${minutes} хв.`;
  }

  function updateDayButtons() {
    days.forEach(({ check, link, detail }, index) => {
      const selected = plan.days.includes(index);
      check.checked = selected;
      link.hidden = !selected;
      link.setAttribute('aria-pressed', String(index === activeDay));
      const workout = plan.workouts[index];
      detail.textContent = `${activityNames.get(workout.activity)} · ${workout.duration} хв`;
    });
  }

  function updateExerciseOptions() {
    const workout = currentWorkout();
    const matches = matchingExercises(catalog, workout.activity, equipment.value);
    const available = matches.filter(item => !workout.exercises.includes(item.id));
    const placeholder = available.length ? 'Обери вправу'
      : matches.length ? 'Усі вправи додано' : 'Вправ за цим фільтром немає';
    exerciseSelect.replaceChildren(new Option(placeholder, ''));
    for (const item of available) exerciseSelect.add(new Option(item.label, item.id));
    exerciseSelect.disabled = available.length === 0;
    add.disabled = true;
    example.disabled = matches.length === 0;
  }

  function updateExerciseList() {
    const workout = currentWorkout();
    const items = workout.exercises.map(id => {
      const item = document.createElement('li');
      const name = document.createElement('span');
      const remove = document.createElement('button');
      name.textContent = exerciseNames.get(id);
      remove.type = 'button';
      remove.className = 'move-remove';
      remove.dataset.exercise = id;
      remove.textContent = '×';
      remove.setAttribute('aria-label', `Прибрати «${name.textContent}»`);
      item.append(name, remove);
      return item;
    });
    exerciseList.replaceChildren(...items);
    emptyExercises.hidden = items.length > 0;
    updateExerciseOptions();
  }

  function updateSchedule() {
    if (!plan.days.includes(activeDay)) activeDay = plan.days[0];
    updateDayButtons();
    const hasDay = activeDay !== undefined;
    editor.hidden = !hasDay;
    dayLinks.hidden = !hasDay;
    emptyPlan.hidden = hasDay;
    updateTotals();
    if (!hasDay) return;

    const workout = currentWorkout();
    dayTitle.textContent = catalog.weekdays[activeDay];
    activity.value = workout.activity;
    duration.value = String(workout.duration);
    updateExerciseList();
  }

  level.addEventListener('change', () => {
    plan.level = level.value;
    save();
  });
  planner.querySelector('#reset-days').addEventListener('click', () => {
    plan.days = [...new Set(catalog.levels.find(item => item.id === plan.level).days)];
    updateSchedule();
    save();
  });
  activity.addEventListener('change', () => {
    currentWorkout().activity = activity.value;
    updateDayButtons();
    updateExerciseOptions();
    save();
  });
  duration.addEventListener('change', () => {
    currentWorkout().duration = Number(duration.value);
    updateDayButtons();
    updateTotals();
    save();
  });
  equipment.addEventListener('change', updateExerciseOptions);
  exerciseSelect.addEventListener('change', () => { add.disabled = !exerciseSelect.value; });
  add.addEventListener('click', () => {
    const id = exerciseSelect.value;
    if (!id) return;
    currentWorkout().exercises.push(id);
    updateExerciseList();
    (exerciseSelect.disabled ? example : exerciseSelect).focus();
    exerciseStatus.textContent = `Додано «${exerciseNames.get(id)}».`;
    save();
  });
  example.addEventListener('click', () => {
    const workout = currentWorkout();
    const sample = exampleExercises(catalog, workout.activity, plan.level, equipment.value);
    const missing = sample.filter(id => !workout.exercises.includes(id));
    if (!missing.length) {
      exerciseStatus.textContent = 'Вправи з цього прикладу вже є у занятті.';
      return;
    }
    workout.exercises.push(...missing);
    updateExerciseList();
    exerciseStatus.textContent = 'Приклад вправ додано до заняття.';
    save();
  });
  exerciseList.addEventListener('click', event => {
    const remove = event.target.closest('[data-exercise]');
    if (!remove) return;
    const buttons = [...exerciseList.querySelectorAll('button')];
    const index = buttons.indexOf(remove);
    const id = remove.dataset.exercise;
    const workout = currentWorkout();
    workout.exercises = workout.exercises.filter(value => value !== id);
    updateExerciseList();
    const remaining = exerciseList.querySelectorAll('button');
    const next = remaining[Math.min(index, remaining.length - 1)];
    (next ?? (exerciseSelect.disabled ? equipment : exerciseSelect)).focus();
    exerciseStatus.textContent = `Прибрано «${exerciseNames.get(id)}».`;
    save();
  });

  updateSchedule();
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
