import { getStore } from '@netlify/blobs';

const origins = new Set([
  'https://olimp-labs.vercel.app',
  'https://olimp-gveb.netlify.app',
  'https://monfdie.github.io',
]);
const pages = new Set(['index', 'about', 'clubs', 'contact', 'memberships', 'move', 'trainer', 'trainers']);

export default async function analytics(request) {
  const origin = request.headers.get('origin');
  const headers = { 'Cache-Control': 'no-store', 'Vary': 'Origin' };
  const reply = status => new Response(null, { status, headers });
  if (!origins.has(origin)) return reply(403);
  headers['Access-Control-Allow-Origin'] = origin;
  if (request.method !== 'POST') return reply(405);

  const body = await request.text();
  const page = new URLSearchParams(body).get('page');
  if (body.length > 64 || !pages.has(page)) return reply(400);

  const key = new Date().toISOString().slice(0, 10) + '/' + page;
  try {
    const store = getStore({ name: 'olimp-pageviews', consistency: 'strong' });
    for (let attempt = 0; attempt < 5; attempt++) {
      const current = await store.getWithMetadata(key, { type: 'json' });
      const condition = current ? { onlyIfMatch: current.etag } : { onlyIfNew: true };
      const views = (current?.data?.views ?? 0) + 1;
      const result = await store.setJSON(key, { views }, condition);
      if (result.modified) return reply(204);
    }
  } catch (error) {
    console.error('Olimp pageview counter failed:', error.message);
  }
  return reply(503);
}
