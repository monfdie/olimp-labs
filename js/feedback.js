const EMAIL_PATTERN = /^[a-z0-9_%+-]+(?:\.[a-z0-9_%+-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i;
const PHONE_PATTERN = /^\+380\d{9}$/;

const form = document.querySelector('#feedback-form');
const fields = form.querySelector('fieldset');
const submitButton = form.querySelector('button[type="submit"]');
const dialog = document.querySelector('#feedback-dialog');
const status = document.querySelector('#feedback-status');
const reviewed = new Set();

const rules = {
  name: field => [...field.value.trim()].length >= 2,
  email: field => EMAIL_PATTERN.test(field.value.trim()),
  phone: field => PHONE_PATTERN.test(field.value.trim()),
  consent: field => field.checked,
};

const requiredFields = Array.from(fields.querySelectorAll('[required]'));
const hints = new Map(requiredFields.map(field => [field, field.getAttribute('aria-describedby')]));

function showFieldError(field, invalid) {
  const errorId = `${field.id}-error`;
  const description = [hints.get(field), invalid && errorId].filter(Boolean).join(' ');
  if (description) {
    field.setAttribute('aria-describedby', description);
  } else {
    field.removeAttribute('aria-describedby');
  }
  document.getElementById(errorId).setAttribute('aria-hidden', String(!invalid));
}

function validateField(field) {
  const valid = rules[field.name](field);

  reviewed.add(field);
  field.dataset.state = valid ? 'valid' : 'invalid';
  field.setAttribute('aria-invalid', String(!valid));
  showFieldError(field, !valid);
  return valid;
}

for (const field of requiredFields) {
  field.addEventListener('blur', () => validateField(field));
  field.addEventListener('input', () => {
    if (reviewed.has(field) || field.type === 'checkbox') validateField(field);
  });
}

function submissionEndpoint() {
  switch (window.location.hostname) {
    case 'olimp-gveb.netlify.app':
      return '/';
    case 'monfdie.github.io':
      return 'https://olimp-labs.vercel.app/api/contact';
    default:
      return '/api/contact';
  }
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (fields.disabled || dialog.open) return;

  const invalidFields = requiredFields.filter(field => !validateField(field));
  if (invalidFields.length > 0) {
    invalidFields[0].focus();
    return;
  }

  const data = new URLSearchParams(new FormData(form));
  data.set('form-name', 'olimp-contact');
  for (const name of ['name', 'email', 'phone']) {
    data.set(name, data.get(name).trim());
  }

  fields.disabled = true;
  status.textContent = 'Надсилаємо заявку…';
  try {
    const response = await fetch(submissionEndpoint(), {
      method: 'POST',
      body: data,
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) throw new Error(`Contact submission failed: ${response.status}`);
  } catch {
    status.textContent = 'Не вдалося підтвердити надсилання. Спробуйте ще раз.';
    return;
  } finally {
    fields.disabled = false;
    submitButton.focus();
  }

  status.textContent = '';
  form.reset();
  reviewed.clear();
  for (const field of requiredFields) {
    delete field.dataset.state;
    field.removeAttribute('aria-invalid');
    showFieldError(field, false);
  }
  dialog.showModal();
});

dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener('close', () => submitButton.focus());

// Enable the form after the validation and submission handlers are ready.
fields.disabled = false;
document.querySelector('#feedback-unavailable').hidden = true;

if (form.hasAttribute('data-scroll-on-load') && !window.location.hash && window.scrollY === 0) {
  form.scrollIntoView({ behavior: 'instant' });
}
