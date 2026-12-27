import { getStore } from '@netlify/blobs';
import { handle } from '../inbox.mjs';

export const config = {
  path: ['/report', '/inbox'],
  rateLimit: { windowLimit: 6, windowSize: 60, aggregateBy: ['ip'] },
};

export default async function feedback(request) {
  try {
    const store = getStore({ name: 'reports', consistency: 'strong' });
    return await handle(request, store, process.env.LOGBOOK_QUEUE_KEY);
  } catch {
    return Response.json({}, { status: 503 });
  }
}
