(() => {
  const planner = document.querySelector('#move-planner');
  const weekdays = ['Понеділок', 'Вівторок', 'Середа', 'Четвер', 'П’ятниця', 'Субота', 'Неділя'];
  const schedules = {
    beginner: [0, 3],
    regular: [0, 2, 4],
    advanced: [0, 2, 4, 6],
  };
  const storageKey = 'olimp-weekly-plan';
  const controls = {
    level: planner.querySelector('#level'),
    duration: planner.querySelector('#duration'),
    activity: planner.querySelector('#activity'),
  };
  const week = planner.querySelector('#week-days');
  const totalCount = planner.querySelector('#plan-count');
  const totalMinutes = planner.querySelector('#plan-minutes');
  const summary = planner.querySelector('#plan-total');
  const emptyMessage = planner.querySelector('#plan-empty');
  const resetDays = planner.querySelector('#reset-days');
  const rows = weekdays.map((day, index) => {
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
    rows.forEach(({ check }, index) => {
      check.checked = days.includes(index);
    });
  }

  function restorePlan() {
    let saved;
    try {
      saved = JSON.parse(localStorage.getItem(storageKey));
    } catch {
      // The planner is usable when browser storage is unavailable.
    }

    for (const [name, control] of Object.entries(controls)) {
      if ([...control.options].some(option => option.value === saved?.[name])) {
        control.value = saved[name];
      }
    }

    const savedDays = saved?.days;
    const validDays = Array.isArray(savedDays) &&
      savedDays.every(day => Number.isInteger(day) && day >= 0 && day < weekdays.length);
    setDays(validDays ? savedDays : schedules[controls.level.value]);
  }

  function renderPlan() {
    const activity = controls.activity.selectedOptions[0].textContent;
    const duration = Number(controls.duration.value);
    const days = [];

    rows.forEach(({ check, detail }, index) => {
      if (check.checked) days.push(index);
      detail.textContent = check.checked ? `${activity} · ${duration} хв` : 'Відпочинок';
    });

    const minutes = days.length * duration;
    totalCount.textContent = days.length;
    totalMinutes.textContent = minutes;
    summary.textContent = `Занять за тиждень: ${days.length}. Загалом: ${minutes} хв.`;
    emptyMessage.hidden = days.length > 0;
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
      // Keep the current plan available for this visit.
    }
  }

  function restoreSuggestedDays() {
    setDays(schedules[controls.level.value]);
    updatePlan();
  }

  controls.level.addEventListener('change', restoreSuggestedDays);
  resetDays.addEventListener('click', restoreSuggestedDays);
  planner.addEventListener('change', event => {
    if (event.target !== controls.level) updatePlan();
  });

  restorePlan();
  renderPlan();
  planner.hidden = false;
})();
