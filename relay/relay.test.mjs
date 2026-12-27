import test from 'node:test';
import assert from 'node:assert/strict';
import { handle } from './inbox.mjs';
import { publish } from './publish.mjs';

const key = 'a'.repeat(64);
const inbox = 'https://logbook-example.netlify.app/inbox';
const data = { title: 'Book display', description: 'Second line of a title' };
function setup() {
  let row = null;
  let revision = 0;
  const store = {
    getWithMetadata: async () => structuredClone(row),
    get: async () => structuredClone(row?.data),
    async setJSON(_, value, condition) {
      if (row ? condition.onlyIfMatch !== row.etag : !condition.onlyIfNew)
        return { modified: false };
      row = { data: structuredClone(value), etag: String(++revision) };
      return { modified: true };
    },
  };
  const submit = (body = data, headers = {}) =>
    handle(
      new Request('https://example.test/report', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify(body),
      }),
      store,
      key,
    );
  return { store, submit };
}

test('rejects invalid reports, unauthenticated reads and abuse', async () => {
  const { store, submit } = setup();
  assert.equal((await handle(new Request(inbox), store, key)).status, 401);
  assert.equal((await submit({ ...data, note: 'private' })).status, 422);
  assert.equal((await submit(data, { origin: 'https://example.test' })).status, 403);
  for (let i = 0; i < 4; i++)
    assert.equal((await submit({ ...data, title: 'title ' + i })).status, 202);
  assert.equal((await submit()).status, 429);
});

test('one submission per report even when a duplicate races and the first acknowledgement fails', async () => {
  const { store, submit } = setup();
  const results = await Promise.all([submit(), submit(), submit()]);
  for (const response of results) assert.deepEqual(await response.json(), { queued: true });
  assert.equal((await store.get()).length, 1);
  const created = [];
  let fail = true;
  async function fetcher(url, init) {
    if (url === inbox) {
      assert.equal(init.headers.authorization, 'Bearer ' + key);
      if (init.method === 'POST' && fail) {
        fail = false;
        return Response.json({}, { status: 503 });
      }
      return handle(new Request(url, init), store, key);
    }
    assert.equal(url.split('?')[0], 'https://api.github.com/repos/gmirabella/logbook/issues');
    assert.equal(init.headers.authorization, 'Bearer mock-github');
    if (!init.body) return Response.json(created);
    created.push({ ...JSON.parse(init.body), number: 73 });
    return Response.json({ number: 73 });
  }
  const opts = { inbox, key, token: 'mock-github', fetcher };
  await assert.rejects(publish(opts), /503/);
  await publish(opts);
  await publish(opts);
  assert.equal(created.length, 1);
  assert.equal(created[0].title, data.title);
  assert.ok(created[0].body.includes(data.description));
  assert.deepEqual(await (await submit()).json(), { number: 73 });
  assert.equal((await store.get())[0].report, undefined);
});
