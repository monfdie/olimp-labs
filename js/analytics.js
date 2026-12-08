(() => {
  const hosts = ['olimp-labs.vercel.app', 'olimp-gveb.netlify.app', 'monfdie.github.io'];
  if (!hosts.includes(location.hostname) || navigator.doNotTrack === '1'
    || navigator.globalPrivacyControl) return;

  const page = (location.pathname.split('/').filter(Boolean).at(-1) ?? 'index')
    .replace(/\.html$/, '');
  if (page === 'contact-success') return;

  function track() {
    fetch('https://olimp-gveb.netlify.app/.netlify/functions/site-analytics', {
      method: 'POST',
      body: new URLSearchParams({ page: page === 'olimp-labs' ? 'index' : page }),
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      keepalive: true,
    }).catch(() => { /* Analytics does not affect navigation or planner availability. */ });
  }

  if (document.readyState === 'complete') track();
  else window.addEventListener('load', track, { once: true });
})();
