import { shelfOf, type DB, type Title } from './data';

const singular = ['Book', 'Audiobook', 'Film', 'TV series'];
const states = ['In progress', 'Fast lane', 'General', 'Finished', 'Dropped'];

function csvRows(text: string): string[][] {
  if (text.length > 5000000) throw Error('Please use a CSV under 5 MB');
  text = text.replace(/^\uFEFF/, '');
  let sep = ',';
  const hint = /^sep=([,;])(?:\r\n|\n|\r)/i.exec(text);
  if (hint) {
    sep = hint[1];
    text = text.slice(hint[0].length);
  } else {
    // Only inspect the first record. A review may contain either delimiter.
    let quoted = false;
    for (const ch of text.trimStart()) {
      if (ch === '"') quoted = !quoted;
      if (!quoted && ',;'.includes(ch)) {
        sep = ch;
        break;
      }
      if (!quoted && '\r\n'.includes(ch)) break;
    }
  }
  const rows: string[][] = [];
  let row: string[] = [],
    value = '',
    quoted = false,
    closed = false;
  function cell() {
    if (row.length >= 512) throw Error('Too many columns');
    row.push(value);
    value = '';
    closed = false;
  }
  function finish() {
    cell();
    if (row.some((v) => v.trim())) rows.push(row);
    row = [];
  }
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') value += c;
      else if (text[i + 1] === '"') {
        value += '"';
        i++;
      } else {
        quoted = false;
        closed = true;
      }
    } else if (c === sep) cell();
    else if (c === '\n' || c === '\r') {
      finish();
      if (c === '\r' && text[i + 1] === '\n') i++;
    } else if (closed) {
      if (!/\s/.test(c)) throw Error('Unexpected text after quote');
    } else if (c === '"' && !value.trim()) {
      quoted = true;
      value = '';
    } else value += c;
  }
  if (quoted) throw Error('Unclosed quote');
  if (value || row.length || closed) finish();
  return rows;
}

// Prefix risky spreadsheet cells and literal apostrophes. Only undo this for
// marked Logbook rows, never for a Goodreads review that starts with a quote.
const csvRisk = /^(?:['\t\r\n]|[\s\u0000-\u001f\u200b-\u200f]*[=+@\-＝＋＠－])/u;
export function exportCSV(db: DB): string {
  const header = [
    'Title',
    'Author',
    'Type',
    'Status',
    'ISBN',
    'Genre',
    'Note',
    'Season',
    'Episode',
    'Done',
    'Previous Status',
    'Art ID',
    'Logbook Version',
    'Created At',
    'Started At',
    'Finished At',
    'Note Updated At',
  ];
  const quote = (v: unknown) => {
    const s = String(v ?? '');
    return '"' + (csvRisk.test(s) ? "'" : '') + s.replace(/"/g, '""') + '"';
  };
  const lines = [header.join(',')];
  for (const t of db.titles) {
    lines.push(
      [
        t.title,
        t.by,
        singular[t.type],
        states[t.status],
        t.isbn,
        t.genre,
        t.note,
        t.season ?? 1,
        t.episode ?? 0,
        (t.done || []).join('|'),
        t.previousStatus,
        t.art,
        1,
        t.createdAt,
        t.startedAt,
        t.finishedAt,
        t.noteUpdatedAt,
      ]
        .map(quote)
        .join(','),
    );
  }
  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}

export function csvTitles(text: string, db: DB): { added: Title[]; skipped: number } {
  const rows = csvRows(text),
    head = (rows.shift() || []).map((h) => h.trim().toLowerCase());
  if (!head.includes('title') || !head.includes('author')) throw Error('Missing Title or Author');
  const normalize = (v: string) =>
    String(v || '')
      .trim()
      .normalize('NFC')
      .replace(/\s+/g, ' ')
      .toLowerCase();
  const keyFor = (t: Pick<Title, 'type' | 'title' | 'by'>) =>
    JSON.stringify([shelfOf(t.type), normalize(t.title), normalize(t.by)]);
  const seen = new Set(db.titles.map(keyFor));
  const ids = new Set(db.titles.map((t) => t.id));
  let next = db.titles.length;
  const added: Title[] = [];
  const typesByName = new Map([
    ['0', 0],
    ['book', 0],
    ['books', 0],
    ['ebook', 0],
    ['1', 1],
    ['audio', 1],
    ['audiobook', 1],
    ['audio book', 1],
    ['2', 2],
    ['film', 2],
    ['films', 2],
    ['movie', 2],
    ['3', 3],
    ['tv', 3],
    ['tv series', 3],
    ['series', 3],
    ['tv show', 3],
  ]);
  const statuses = new Map([
    ['0', 0],
    ['in progress', 0],
    ['watching', 0],
    ['currently reading', 0],
    ['reading', 0],
    ['active', 0],
    ['1', 1],
    ['fast lane', 1],
    ['main', 1],
    ['available', 2],
    ['failed', 4],
    ['2', 2],
    ['to read', 2],
    ['general', 2],
    ['later', 2],
    ['3', 3],
    ['read', 3],
    ['watched', 3],
    ['listened', 3],
    ['finished', 3],
    ['completed', 3],
    ['4', 4],
    ['dropped', 4],
    ['did not finish', 4],
    ['dnf', 4],
  ]);
  const integer = (s: string, min: number, max: number, base: number) =>
    !s ? base : /^\d+$/.test(s) && Number(s) >= min && Number(s) <= max ? Number(s) : NaN;
  for (const row of rows) {
    const own = row[head.indexOf('logbook version')] === '1';
    const raw = (name: string) => {
      const s = row[head.indexOf(name)] ?? '';
      return own && s.startsWith("'") && csvRisk.test(s.slice(1)) ? s.slice(1) : s;
    };
    const get = (name: string) => raw(name).trim();
    const title = get('title'),
      by = get('author');
    if (!title) continue;
    const kind = normalize(get('type') || get('media type') || get('media'));
    let type = kind ? typesByName.get(kind) : 0;
    if (type === undefined) continue;
    if (type === 0 && /audio/i.test(get('binding') + ' ' + get('format'))) type = 1;
    const key = keyFor({ type, title, by });
    if (seen.has(key)) continue;
    const statusText = normalize(get('status') || get('exclusive shelf')).replace(/[-_]+/g, ' ');
    const status = statuses.get(statusText) ?? 2;
    const season = type === 3 ? integer(get('season'), 1, 999, 1) : 1;
    const episode = type === 3 ? integer(get('episode'), 0, 9999, 0) : 0;
    if (!Number.isFinite(season) || !Number.isFinite(episode)) continue;
    const done = new Set<number>();
    if (type === 3) {
      for (const v of get('done')
        .replace(/[\[\]]/g, '')
        .split(/[|,;\s]+/)) {
        const n = integer(v, 1, 999, 0);
        if (n && n !== season) done.add(n);
      }
    }
    if (status === 3) done.add(season);
    const isbn =
      type < 2
        ? [get('isbn13'), get('isbn')]
            .map((v) => v.toUpperCase().replace(/[="'\s-]/g, ''))
            .find((v) => /^(?:\d{13}|\d{9}[\dX])$/.test(v))
        : undefined;
    const note = raw('note') || raw('my review') || raw('notes');
    while (ids.has(next)) next++;
    const t: Title = {
      id: next++,
      title,
      by,
      type,
      status,
      note,
      genre: get('genre'),
      season,
      episode,
      done: [...done],
    };
    if (isbn) t.isbn = isbn;
    // Preserve source dates for future exports. Historical imports never count as a new finish.
    if (get('created at')) t.createdAt = get('created at');
    if (get('started at')) t.startedAt = get('started at');
    const finished = get('finished at') || get('date read');
    if (finished) t.finishedAt = finished;
    if (get('note updated at')) t.noteUpdatedAt = get('note updated at');
    const previous = integer(get('previous status'), 0, 2, NaN);
    if (Number.isFinite(previous)) t.previousStatus = previous;
    const art = get('art id');
    if (type < 2 && /^[1-9]\d*$/.test(art) && Number.isSafeInteger(+art)) t.art = +art;
    if (type === 2 && /^Q[1-9]\d*$/.test(art)) t.art = art;
    seen.add(key);
    added.push(t);
  }
  return { added, skipped: rows.length - added.length };
}
