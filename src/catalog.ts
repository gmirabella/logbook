import type { Title } from './data';

type Result = Pick<Title, 'title' | 'by' | 'art'>;
type Artwork = { url: string; credit: string };
const cache = new Map<string, { time: number; items: Result[] }>();
const wikidata = 'https://www.wikidata.org/w/api.php?format=json&origin=*&';
const covers = 'https://covers.openlibrary.org/b/';
const filmId = /^Q[1-9]\d*$/;

function checkAbort(signal: AbortSignal) {
  if (signal.aborted) {
    const error = new Error('Cancelled');
    error.name = 'AbortError';
    throw error;
  }
}

async function request(url: string, signal: AbortSignal): Promise<unknown> {
  checkAbort(signal);
  const response = await fetch(url, { signal, credentials: 'omit' });
  if (!response.ok) throw new Error('Catalogue unavailable');
  const data: unknown = await response.json();
  checkAbort(signal);
  return data;
}

function record(item: unknown): item is Record<string, unknown> {
  return typeof item === 'object' && item !== null;
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function result(type: number, row: unknown): Result | null {
  if (!record(row)) return null;
  if (type < 2) {
    const title = text(row.title);
    if (!title) return null;
    const authors = Array.isArray(row.author_name)
      ? row.author_name.map(text).filter(Boolean).join(', ')
      : '';
    const year = typeof row.first_publish_year === 'number' ? String(row.first_publish_year) : '';
    const item: Result = { title, by: authors || year };
    const id = row.cover_i;
    if (typeof id === 'number' && Number.isSafeInteger(id) && id > 0) item.art = id;
    return item;
  }
  if (type === 2) {
    const title = text(row.label),
      by = text(row.description),
      art = text(row.id);
    // Wikidata also indexes cast, studios, festivals and franchises.
    if (
      !title ||
      !filmId.test(art) ||
      !/\b(film|movie|documentary)\b/i.test(by) ||
      /\b(actor|director|company|series|festival|score|producer)\b/i.test(by)
    )
      return null;
    return { title, by, art };
  }
  const show = row.show;
  if (!record(show) || !text(show.name)) return null;
  const genre = Array.isArray(show.genres) ? text(show.genres[0]) : '';
  return {
    title: text(show.name),
    by: [text(show.premiered).slice(0, 4), genre].filter(Boolean).join(' · '),
  };
}

export async function lookup(type: number, term: string, signal: AbortSignal): Promise<Result[]> {
  checkAbort(signal);
  term = term.trim();
  if (!term) return [];
  const key = String(type < 2 ? 0 : type) + ':' + term.toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.time < 300000) return hit.items;
  const q = encodeURIComponent(term);
  const url =
    type < 2
      ? 'https://openlibrary.org/search.json?q=' +
        q +
        '&fields=key,title,author_name,first_publish_year,cover_i&limit=12'
      : type === 2
        ? wikidata + 'action=wbsearchentities&language=en&limit=50&search=' + q
        : 'https://api.tvmaze.com/search/shows?q=' + q;
  const data = await request(url, signal);
  const rows = type === 3 ? data : record(data) ? data[type < 2 ? 'docs' : 'search'] : null;
  if (!Array.isArray(rows)) throw new Error('Unexpected catalogue response');
  const items: Result[] = [];
  for (const row of rows) {
    const item = result(type, row);
    if (item) items.push(item);
    if (items.length >= 12) break;
  }
  if (cache.size >= 50) cache.delete(cache.keys().next().value ?? '');
  cache.set(key, { items, time: Date.now() });
  return items;
}

function normalized(value: string) {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function posterFile(data: unknown): string | null {
  if (!record(data) || !record(data.claims) || !Array.isArray(data.claims.P3383)) return null;
  for (const claim of data.claims.P3383) {
    if (!record(claim) || claim.rank === 'deprecated' || !record(claim.mainsnak)) continue;
    const value = claim.mainsnak.datavalue;
    const name = record(value) ? text(value.value) : '';
    if (name && !/[\\/\x00-\x1f]/.test(name) && name !== '.' && name !== '..') return name;
  }
  return null;
}

// Artwork is optional. Only send a title (or one public identifier), never a note or profile.
export async function cover(t: Title, signal: AbortSignal): Promise<Artwork | null> {
  if (signal.aborted || t.type === 3) return null;
  if (t.type < 2 && t.isbn && /^(\d{13}|\d{9}[\dX])$/.test(t.isbn)) {
    return {
      url: covers + 'isbn/' + t.isbn + '-M.jpg?default=false',
      credit: 'https://openlibrary.org/isbn/' + t.isbn,
    };
  }
  try {
    let id = t.art;
    if (!id) {
      const title = normalized(t.title),
        by = normalized(t.by);
      if (!title) return null;
      const results = await lookup(t.type, t.title, signal);
      const matches = results.filter((item) => {
        if (normalized(item.title) !== title) return false;
        const author = normalized(item.by);
        return !by || author === by || (t.type === 2 && author.endsWith(' by ' + by));
      });
      if (matches.length !== 1 || signal.aborted) return null;
      id = matches[0].art;
    }
    if (t.type < 2) {
      if (typeof id !== 'number' || !Number.isSafeInteger(id) || id < 1) return null;
      return {
        url: covers + 'id/' + id + '-M.jpg?default=false',
        credit: 'https://openlibrary.org/search?q=' + encodeURIComponent(t.title),
      };
    }
    if (typeof id !== 'string' || !filmId.test(id)) return null;
    const data = await request(wikidata + 'action=wbgetclaims&entity=' + id + '&property=P3383', signal);
    const file = posterFile(data);
    if (!file || signal.aborted) return null;
    const name = encodeURIComponent(file);
    return {
      url: 'https://commons.wikimedia.org/wiki/Special:FilePath/' + name + '?width=180',
      credit: 'https://commons.wikimedia.org/wiki/File:' + name,
    };
  } catch {
    return null;
  }
}
