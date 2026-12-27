import { prepareIssue } from './issue.cjs';
import { pathToFileURL } from 'node:url';

const repository = 'gmirabella/logbook';
const issues = 'https://api.github.com/repos/' + repository + '/issues';

export async function publish({ inbox, key, token, fetcher = fetch }) {
  if (!/^https:\/\/[a-z0-9-]+\.netlify\.app\/inbox$/.test(inbox) || !key || !token)
    throw Error('Missing Logbook report configuration');
  async function call(url, auth, body) {
    const response = await fetcher(url, {
      method: body ? 'POST' : 'GET',
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
      headers: { authorization: 'Bearer ' + auth, 'content-type': 'application/json' },
      body: body && JSON.stringify(body),
    });
    if (!response.ok) throw Error('Report delivery failed (' + response.status + ')');
    return response.json();
  }

  const pending = await call(inbox, key);
  if (!pending.length) return;
  // A retry after an interrupted acknowledgement must not create another issue.
  const markers = new Map();
  for (let page = 1; ; page++) {
    const list = await call(
      issues + '?state=all&creator=github-actions%5Bbot%5D&per_page=100&page=' + page,
      token,
    );
    for (const item of list) {
      const match = item.body?.match(/<!-- logbook:([a-f0-9-]{36}) -->$/);
      if (match) markers.set(match[1], item.number);
    }
    if (list.length < 100) break;
  }
  for (const { id, report } of pending.slice(0, 4)) {
    const issue = prepareIssue(report);
    if (!issue || !/^[a-f0-9-]{36}$/.test(id)) throw Error('Invalid report');
    let number = markers.get(id);
    if (!number) {
      issue.body += '\n\n<!-- logbook:' + id + ' -->';
      ({ number } = await call(issues, token, issue));
    }
    if (!Number.isSafeInteger(number) || number <= 0) throw Error('Unconfirmed issue');
    await call(inbox, key, { id, number });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { GITHUB_REPOSITORY, GITHUB_TOKEN, LOGBOOK_QUEUE_KEY, LOGBOOK_INBOX } = process.env;
  if (GITHUB_REPOSITORY !== repository) throw Error('Unexpected repository');
  await publish({ inbox: LOGBOOK_INBOX, key: LOGBOOK_QUEUE_KEY, token: GITHUB_TOKEN });
}
