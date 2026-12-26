'use strict';

const http = require('node:http');
const { isIPv4 } = require('node:net');
const { execFile } = require('node:child_process');
const { createHash, timingSafeEqual } = require('node:crypto');

const ACCOUNT = 'gmirabella';
const ISSUES = 'repos/gmirabella/logbook/issues';
const MAX_BYTES = 24 * 1024;
const HOUR = 3600000;
const MINUTE = 60000;

function runGh(args, env, input = '') {
  return new Promise((resolve, reject) => {
    const child = execFile('gh', args, {
      env, shell: false, timeout: 15000, maxBuffer: 128 * 1024,
    }, (error, stdout) => {
      if (error) reject(new Error('GitHub CLI failed.'));
      else resolve(stdout.trim());
    });
    child.stdin.on('error', () => reject(new Error('GitHub CLI input failed.')));
    child.stdin.end(input);
  });
}

async function submitIssue(issue, run = runGh) {
  // Pin both API calls to the named credential, even if the active account changes.
  const env = { GH_PROMPT_DISABLED: '1', GH_NO_UPDATE_NOTIFIER: '1' };
  for (const name of ['PATH', 'HOME', 'XDG_CONFIG_HOME', 'GH_CONFIG_DIR', 'SystemRoot', 'USERPROFILE', 'AppData']) {
    if (process.env[name]) env[name] = process.env[name];
  }
  const token = await run(['auth', 'token', '--hostname', 'github.com', '--user', ACCOUNT], env);
  if (!token || /\s/.test(token)) throw new Error('Personal credential unavailable.');
  const pinned = { ...env, GH_TOKEN: token };
  const api = ['api', '--hostname', 'github.com'];
  const login = await run([...api, 'user', '--jq', '.login'], pinned);
  if (login !== ACCOUNT) throw new Error('Unexpected GitHub account.');
  const result = await run([...api, ISSUES, '--method', 'POST', '--input', '-', '--jq', '.number'],
    pinned, JSON.stringify(issue));
  const number = Number(result);
  if (!Number.isSafeInteger(number) || number <= 0) throw new Error('Invalid issue number.');
  return number;
}

function prepareIssue(value) {
  if (!value || typeof value !== 'object' || Object.keys(value).length !== 2 ||
      typeof value.title !== 'string' || typeof value.description !== 'string') return null;
  const title = value.title.trim();
  const description = value.description.trim();
  if ([...title].length > 100 || [...description].length > 1500) return null;
  const clean = text => text.normalize('NFC')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '')
    .replace(/@/g, '＠').trim();
  // Keep the body literal: no mention notifications, links, images or closing the fence.
  const safeTitle = clean(title).replace(/\s+/gu, ' ')
    .replace(/[!#$%&()*+.:;<=>?[\]\\^_`{|}~]/g, ch => String.fromCharCode(ch.charCodeAt(0) + 0xfee0));
  const literal = clean(description).replace(/\r\n?/g, '\n').replace(/`/g, 'ˋ');
  if (!safeTitle || !literal) return null;
  return { title: safeTitle, body: 'Submitted from Logbook.\n\n```text\n' + literal + '\n```' };
}

function createHandler({ key = process.env.LOGBOOK_REPORT_KEY, submit = submitIssue, now = Date.now } = {}) {
  if (typeof key !== 'string' || !/^[A-Za-z0-9_-]{32,128}$/.test(key))
    throw new Error('LOGBOOK_REPORT_KEY must contain 32–128 random base64url characters.');
  const expected = Buffer.from('Bearer ' + key);
  const recent = new Map();
  const attempts = [];
  let active = 0;
  return async function handle(req, res) {
    const send = (status, data) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff', Connection: 'close' });
      res.end(JSON.stringify(data));
    };
    const fail = (status, error) => send(status, { error });
    if ('origin' in req.headers || 'sec-fetch-site' in req.headers) return fail(403, 'Browser requests are disabled.');
    if (req.url !== '/report') return fail(404, 'Not found.');
    if (req.method !== 'POST') return fail(405, 'POST required.');
    const supplied = Buffer.from(req.headers.authorization || '');
    if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected))
      return fail(401, 'Unauthorized.');
    if (!/^application\/json(?:\s*;\s*charset="?utf-8"?)?$/i.test(req.headers['content-type'] || ''))
      return fail(415, 'JSON required.');
    if (Number(req.headers['content-length']) > MAX_BYTES) return fail(413, 'Report too large.');
    let issue;
    try {
      const chunks = [];
      let size = 0;
      for await (const chunk of req.iterator({ destroyOnReturn: false })) {
        size += chunk.length;
        if (size > MAX_BYTES) return fail(413, 'Report too large.');
        chunks.push(chunk);
      }
      const text = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks));
      issue = prepareIssue(JSON.parse(text));
    } catch { return fail(400, 'Invalid JSON.'); }
    if (!issue) return fail(422, 'Enter a title (1–100 characters) and description (1–1500 characters).');

    // One shared LAN key: apply a single budget across callers, including failed writes.
    const time = now();
    while (attempts.length && time - attempts[0] >= HOUR) attempts.shift();
    for (const [hash, entry] of recent) if (entry.until <= time) recent.delete(hash);
    const digest = createHash('sha256').update(JSON.stringify(issue)).digest('hex');
    let entry = recent.get(digest);
    const duplicate = !!entry;
    if (!entry) {
      if (active >= 2 || attempts.length >= 20 || attempts.filter(t => time - t < MINUTE).length >= 4)
        return fail(429, 'Too many reports. Try again later.');
      attempts.push(time);
      active++;
      entry = { until: Infinity };
      recent.set(digest, entry);
      entry.result = Promise.resolve().then(() => submit(issue)).then(number => {
        if (!Number.isSafeInteger(number) || number < 1) throw new Error();
        entry.until = now() + 24 * HOUR;
        return number;
      }).catch(() => {
        recent.delete(digest);
        throw new Error('Submission failed.');
      }).finally(() => { active--; });
    }
    try { send(duplicate ? 200 : 201, { number: await entry.result }); }
    catch { fail(502, 'Could not confirm submission. Check GitHub before retrying.'); }
  };
}

function start(host, port = '8097') {
  if (!isIPv4(host || '') || !/^(?:127\.|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(host) ||
      !/^\d{1,5}$/.test(port) || +port < 1 || +port > 65535)
    throw new Error('Usage: node feedback.cjs <private IPv4 address> [port]');
  const server = http.createServer({ requestTimeout: 10000, headersTimeout: 5000 }, createHandler());
  server.maxConnections = 16;
  server.setTimeout(55000, socket => socket.destroy());
  server.on('error', () => { console.error('Could not start feedback server.'); process.exitCode = 1; });
  server.listen(+port, host, () => console.log('Logbook feedback ready.'));
}

module.exports = { createHandler, prepareIssue, submitIssue };
if (require.main === module) {
  try { start(process.argv[2], process.argv[3]); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
