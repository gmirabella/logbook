import { createHash, timingSafeEqual } from 'node:crypto';
import { prepareIssue } from './issue.cjs';

const hour = 3600_000;
const maxBytes = 24 * 1024;

function reply(status, body = {}) {
  return Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
}

// A single conditional write reserves a slot and deduplicates concurrent retries.
async function update(store, change) {
  for (let i = 0; i < 5; i++) {
    const row = await store.getWithMetadata('inbox', { type: 'json' });
    const data = row?.data ?? [];
    const result = change(data);
    if (result instanceof Response) return result;
    const condition = row ? { onlyIfMatch: row.etag } : { onlyIfNew: true };
    if ((await store.setJSON('inbox', result.data, condition)).modified) return result.response;
  }
  return reply(503);
}

export async function handle(request, store, key, now = Date.now()) {
  if (!key || !/^[a-f0-9]{64}$/.test(key)) return reply(503);
  const headers = request.headers;
  if (headers.has('origin') || headers.has('sec-fetch-site')) return reply(403);
  const path = new URL(request.url).pathname;
  if (path === '/inbox') {
    const actual = Buffer.from(headers.get('authorization') || '');
    const expected = Buffer.from('Bearer ' + key);
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return reply(401);
    if (request.method === 'GET') {
      const data = (await store.get('inbox', { type: 'json' })) ?? [];
      return reply(
        200,
        data.filter((r) => !r.number),
      );
    }
    if (request.method !== 'POST') return reply(405);
    const { id, number } = (await request.json().catch(() => null)) || {};
    if (!Number.isSafeInteger(number) || number < 1 || typeof id !== 'string') return reply(400);
    return update(store, (data) => {
      const row = data.find((r) => r.id === id);
      if (!row) return reply(404);
      // Once GitHub confirms the issue, discard the title and description.
      delete row.report;
      row.number = number;
      return { data, response: reply(200) };
    });
  }
  if (path !== '/report') return reply(404);
  if (request.method !== 'POST') return reply(405);
  if (!/^application\/json(?:\s*;\s*charset="?utf-8"?)?$/i.test(headers.get('content-type') || ''))
    return reply(415);
  if (Number(headers.get('content-length')) > maxBytes) return reply(413);
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength > maxBytes) return reply(413);
  let report;
  try {
    report = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    return reply(400);
  }
  const issue = prepareIssue(report);
  if (!issue) return reply(422);
  const digest = createHash('sha256').update(JSON.stringify(issue)).digest('hex');
  return update(store, (entries) => {
    const data = entries.filter((r) => !r.number || now - r.at < 24 * hour);
    const match = data.find((r) => r.digest === digest);
    if (match?.number) return reply(200, { number: match.number });
    if (match) return reply(202, { queued: true });
    const count = (ms) => data.filter((r) => now - r.at < ms).length;
    if (count(60000) >= 4 || count(hour) >= 12 || data.length >= 40) return reply(429);
    data.push({ digest, id: crypto.randomUUID(), at: now, report });
    return { data, response: reply(202, { queued: true }) };
  });
}
