'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Readable } = require('node:stream');
const { createHandler, prepareIssue, submitIssue } = require('./feedback.cjs');

const key = 'x'.repeat(48);
const valid = { title: 'Book entry', description: 'How to reproduce' };
const options = { key, submit: async () => 37 };

async function send(handle, data = valid, headers = {}, props = {}) {
  const request = Object.assign(Readable.from([Buffer.from(
    typeof data === 'string' ? data : JSON.stringify(data)
  )]), {
    url: '/report', method: 'POST',
    headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json', ...headers },
  }, props);
  const result = {};
  await handle(request, {
    writeHead(status, responseHeaders) {
      assert(!Object.keys(responseHeaders).some(k => k.toLowerCase().startsWith('access-control-')));
      result.status = status;
    },
    end(s) { result.data = JSON.parse(s); },
  });
  return result;
}

test('missing or malformed report keys prevent startup', () => {
  for (const bad of [null, '', 'short', ' '.repeat(64), 'a'.repeat(129)])
    assert.throws(() => createHandler({ key: bad }), /LOGBOOK_REPORT_KEY/);
});

test('reject browser, unauthorized, non-JSON, oversize and unexpected routes without calling GitHub', async () => {
  let calls = 0;
  const handle = createHandler({ key, submit: () => { calls++; } });
  for (const [status, payload, headers, props] of [
    [403, valid, { origin: 'null' }], [403, valid, { origin: '' }],
    [403, valid, { 'sec-fetch-site': 'same-origin' }],
    [401, valid, { authorization: '' }], [401, valid, { authorization: 'Bearer ' + 'y'.repeat(48) }],
    [415, valid, { 'content-type': 'text/plain' }],
    [404, valid, {}, { url: '/report?unexpected=1' }], [405, valid, {}, { method: 'OPTIONS' }],
    [400, '{'], [413, 'a'.repeat(25000)], [413, valid, { 'content-length': '50000' }],
    [422, null], [422, { ...valid, title: '  ' }], [422, { ...valid, description: '' }],
    [422, { ...valid, title: 'a'.repeat(101) }], [422, { ...valid, description: 'b'.repeat(1501) }],
    [422, { ...valid, repo: 'other' }], [422, { ...valid, title: 100 }],
  ]) {
    const response = await send(handle, payload, headers, props);
    assert.equal(response.status, status);
    assert.deepEqual(Object.keys(response.data), ['error']);
  }
  assert.equal(calls, 0);
});

test('trims Unicode text, blocks mentions and keeps markdown inside one literal block', async () => {
  const response = await send(createHandler(options), {
    title: ' 🌊'.trim().repeat(100) + ' ', description: '  ' + 'b'.repeat(1500),
  }, { 'content-type': 'application/json; charset=UTF-8' });
  assert.deepEqual(response, { status: 201, data: { number: 37 } });
  const result = prepareIssue({
    title: '  @org/team\r\nfixes #4 ![photo](url)  ',
    description: ' @repo\n```\n![embed](https://bad.example)\n@all ',
  });
  assert.doesNotMatch(result.title, /[@\n#!\[]/);
  assert.doesNotMatch(result.body, /@/);
  assert.equal(result.body.split('```').length, 3);
});

test('only the pinned personal account can submit, with the payload passed via stdin', async () => {
  const issue = prepareIssue({ title: 'A title', description: '$(ignored)\n--repo other/repo' });
  const calls = [];
  const run = async (args, env, input) => {
    calls.push({ args, env, input });
    return ['fake-test-token', 'gmirabella', '42'][calls.length - 1];
  };
  assert.equal(await submitIssue(issue, run), 42);
  assert.deepEqual(calls[0].args, ['auth', 'token', '--hostname', 'github.com', '--user', 'gmirabella']);
  assert.deepEqual(calls[1].args, ['api', '--hostname', 'github.com', 'user', '--jq', '.login']);
  assert.deepEqual(calls[2].args, ['api', '--hostname', 'github.com', 'repos/gmirabella/logbook/issues',
    '--method', 'POST', '--input', '-', '--jq', '.number']);
  for (const call of calls) assert.equal(call.env.LOGBOOK_REPORT_KEY, undefined);
  for (const call of calls.slice(1)) assert.equal(call.env.GH_TOKEN, 'fake-test-token');
  assert.deepEqual(JSON.parse(calls[2].input), issue);
  let count = 0;
  await assert.rejects(submitIssue(issue, async () => ++count === 1 ? 'token' : 'different-person'));
  assert.equal(count, 2);
});

test('coalesces concurrent and trimmed duplicates, expires after one day', async () => {
  let count = 0, time = 0;
  let finish;
  const wait = new Promise(resolve => { finish = resolve; });
  const handle = createHandler({ key, now: () => time, submit: async () => { count++; await wait; return 42; } });
  const pending = Promise.all([send(handle), send(handle, { ...valid, title: ' Book entry ' })]);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(count, 1);
  finish();
  const results = await pending;
  assert.deepEqual(results.map(r => r.status).sort(), [200, 201]);
  assert.equal((await send(handle)).status, 200);
  time += 86400000;
  assert.equal((await send(handle)).status, 201);
  assert.equal(count, 2);
});

test('failures are generic and retryable; rate budgets apply to each distinct attempt', async () => {
  let time = 0, count = 0;
  const handle = createHandler({ key, now: () => time,
    submit: async () => { if (!count++) throw Error('private text'); return count; } });
  const failure = await send(handle);
  assert.equal(failure.status, 502);
  assert.doesNotMatch(failure.data.error, /private text/);
  assert.equal((await send(handle)).status, 201);
  const next = () => send(handle, { ...valid, title: 'issue ' + count });
  for (let i=0; i<5; i++) {
    while (count < (i+1)*4) assert.equal((await next()).status, 201);
    assert.equal((await next()).status, 429);
    time += 60000;
  }
  assert.equal((await next()).status, 429);
  time = 3600000;
  assert.equal((await next()).status, 201);
});
