(() => {
  const widget = document.querySelector('#bmi-calculator');
  if (!widget) return;

  const height = widget.querySelector('#bmi-height');
  const weight = widget.querySelector('#bmi-weight');
  const change = widget.querySelector('#bmi-change');
  const heightError = widget.querySelector('#bmi-height-error');
  const weightError = widget.querySelector('#bmi-weight-error');
  const changeError = widget.querySelector('#bmi-change-error');
  const current = widget.querySelector('#bmi-current');
  const projected = widget.querySelector('#bmi-projected');
  const fields = [height, weight, change];
  if ([...fields, heightError, weightError, changeError, current, projected].some(element => !element)) return;

  const touched = new Set();
  const numberFormat = new Intl.NumberFormat('uk-UA', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

  function validate(field, unit, missingMessage) {
    if (field.validity.badInput) return 'Введи число.';
    if (field.value === '') return missingMessage;

    const value = field.valueAsNumber;
    if (!Number.isFinite(value)) return 'Введи число.';
    if (value < Number(field.min) || value > Number(field.max)) {
      const min = field.min.replace('-', '−');
      return `Введи значення від ${min} до ${field.max} ${unit}.`;
    }
    return '';
  }

  function showError(field, messageElement, message) {
    const visible = touched.has(field) && Boolean(message);
    messageElement.textContent = visible ? message : '';
    messageElement.hidden = !visible;
    if (visible) {
      field.setAttribute('aria-invalid', 'true');
    } else {
      field.removeAttribute('aria-invalid');
    }
  }

  function render() {
    const heightMessage = validate(height, 'см', 'Введи зріст.');
    const weightMessage = validate(weight, 'кг', 'Введи поточну вагу.');
    let changeMessage = validate(change, 'кг', '');
    const difference = change.value === '' ? 0 : change.valueAsNumber;
    const projectedWeight = weight.valueAsNumber + difference;

    if (!weightMessage && !changeMessage && (projectedWeight < Number(weight.min) || projectedWeight > Number(weight.max))) {
      changeMessage = `Після зміни вага має бути від ${weight.min} до ${weight.max} кг.`;
    }

    showError(height, heightError, heightMessage);
    showError(weight, weightError, weightMessage);
    showError(change, changeError, changeMessage);

    const hasCurrent = !heightMessage && !weightMessage;
    const heightMetres = height.valueAsNumber / 100;
    const heightSquared = heightMetres ** 2;
    const currentText = hasCurrent ? numberFormat.format(weight.valueAsNumber / heightSquared) : '—';
    const projectedText = hasCurrent && !changeMessage ? numberFormat.format(projectedWeight / heightSquared) : '—';
    if (current.textContent !== currentText) current.textContent = currentText;
    if (projected.textContent !== projectedText) projected.textContent = projectedText;
  }

  for (const field of fields) {
    field.addEventListener('input', () => {
      touched.add(field);
      render();
    });
  }
  render();
})();
