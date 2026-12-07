import { appendFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';

const formName = 'olimp-contact';
const netlifyApi = 'https://api.netlify.com/api/v1';
const sitePath = '/sites/' + encodeURIComponent(process.env.NETLIFY_SITE_ID);
const auth = process.env.NETLIFY_AUTH_TOKEN;
const vercelUrl = 'https://olimp-labs.vercel.app';

async function netlify(path, options = {}) {
  const response = await fetch(netlifyApi + path, {
    ...options,
    headers: { Authorization: 'Bearer ' + auth, ...options.headers },
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) {
    throw new Error('Netlify API returned HTTP ' + response.status);
  }
  return response.json();
}

async function findContactForm() {
  const forms = await netlify(sitePath + '/forms');
  return forms.find(form => form.name === formName);
}

async function waitFor(check, message) {
  for (let attempt = 0; attempt < 18; attempt += 1) {
    const result = await check();
    if (result) return result;
    if (attempt < 17) await delay(5000);
  }
  throw new Error(message);
}

async function prepare() {
  const site = await netlify(sitePath);
  if (site.name !== 'olimp-gveb') {
    throw new Error('The configured Netlify deployment is not the Olimp site.');
  }

  const processing = site.processing_settings ?? {};
  if (processing.ignore_html_forms !== false) {
    const updated = await netlify(sitePath, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        processing_settings: { ...processing, ignore_html_forms: false },
      }),
    });
    if (updated.processing_settings?.ignore_html_forms !== false) {
      throw new Error('Netlify did not confirm that form detection was enabled.');
    }
  }

  const isNewForm = !(await findContactForm());
  await appendFile(process.env.GITHUB_OUTPUT, 'test_new_form=' + isNewForm + '\n');
  console.log('Netlify form detection is enabled.');
}

async function verify() {
  const form = await waitFor(findContactForm, 'Netlify did not register the Olimp contact form.');
  console.log('Olimp contact form is registered in Netlify.');
  if (process.env.TEST_NEW_CONTACT_FORM !== 'true') return;

  await waitFor(async () => {
    const response = await fetch(vercelUrl + '/contact.html', {
      signal: AbortSignal.timeout(12000),
    });
    return response.ok && (await response.text()).includes('id="feedback-status"');
  }, 'The updated contact page did not reach Vercel.');

  const email = 'olimp-check-' + process.env.GITHUB_RUN_ID + '@example.org';
  const response = await fetch(vercelUrl + '/api/contact', {
    method: 'POST',
    body: new URLSearchParams({
      'form-name': formName,
      name: 'Перевірка форми Olimp',
      email,
      phone: '+380000000000',
      topic: 'Інше запитання',
      consent: 'on',
      website: '',
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    throw new Error('The Vercel contact endpoint returned HTTP ' + response.status);
  }

  await waitFor(async () => {
    const submissions = await netlify('/forms/' + encodeURIComponent(form.id) + '/submissions');
    return submissions.some(submission => (submission.data?.email ?? submission.email) === email);
  }, 'The test submission was not found in Netlify Forms.');
  console.log('A test submission sent through Vercel was saved in Netlify Forms.');
}

if (!auth || !process.env.NETLIFY_SITE_ID) {
  throw new Error('Missing Netlify credentials for the configured deployment.');
}

switch (process.argv[2]) {
  case 'prepare':
    await prepare();
    break;
  case 'verify':
    await verify();
    break;
  default:
    throw new Error('Specify prepare or verify.');
}
