export type Title = {
  id: number;
  type: number; // Book, audiobook, film, TV
  title: string;
  by: string;
  status: number; // In progress, fast lane, general, finished, dropped
  note: string;
  genre: string;
  season: number;
  episode: number;
  done: number[];
  art?: number | string;
  isbn?: string;
  previousStatus?: number;
  finishedIn?: Record<number, string[]>;
  createdAt?: string;
  startedAt?: string;
  finishedAt?: string;
  noteUpdatedAt?: string;
};

export type DB = {
  name: string;
  titles: Title[];
  counts: number[][];
  goals: number[][];
  periods: string[];
};

export function shelfOf(type: number): number {
  return type < 2 ? 0 : type;
}

const seed: [number, string, string, string, number, string?, number?, number?][] = [
  [0, 'Piranesi', 'Susanna Clarke', 'Fantasy', 0, 'Why does the house feel like home?'],
  [1, 'Dune', 'Frank Herbert', 'Sci-fi', 0, 'Listen again to the first chapter.'],
  [3, 'Severance', 'Dan Erickson', 'Sci-fi', 0, 'Elevator scene · S01 E01', 2, 4],
  [2, 'Perfect Days', 'Wim Wenders', 'Drama', 0],
  [1, 'Solaris', 'Stanisław Lem', 'Sci-fi', 0],
  [0, 'The Left Hand of Darkness', 'Ursula K. Le Guin', 'Sci-fi', 1],
  [0, 'The Name of the Rose', 'Umberto Eco', 'Mystery', 2],
  [0, 'The Remains of the Day', 'Kazuo Ishiguro', 'Literary', 3, 'Stevens and Miss Kenton · day three'],
  [0, 'A Room of One’s Own', 'Virginia Woolf', 'Essay', 3],
  [0, 'The Odyssey', 'Homer', 'Epic', 1],
  [0, 'The Waves', 'Virginia Woolf', 'Literary', 4],
  [0, 'The Bell Jar', 'Sylvia Plath', 'Literary', 2],
  [0, 'The Hobbit', 'J. R. R. Tolkien', 'Fantasy', 3],
  [0, 'The City & the City', 'China Miéville', 'Fantasy', 2],
  [1, 'The Story of a New Name', 'Elena Ferrante', 'Literary', 3],
  [1, 'Kitchen', 'Banana Yoshimoto', 'Literary', 2],
  [2, 'Arrival', 'Denis Villeneuve', 'Sci-fi', 3, 'Hannah’s drawings · 00:58'],
  [2, 'Past Lives', 'Celine Song', 'Drama', 1],
  [2, 'The Quiet Girl', 'Colm Bairéad', 'Drama', 2],
  [3, 'The Bear', 'Christopher Storer', 'Drama', 1, '', 3, 0],
  [3, 'Fleabag', 'Phoebe Waller-Bridge', 'Comedy', 3, '', 2, 6],
];

function periods(): string[] {
  const now = new Date();
  const year = String(now.getFullYear());
  return [year + '-' + String(now.getMonth() + 1).padStart(2, '0'), year];
}

export function emptyDB(name: string, samples: boolean): DB {
  const current = periods();
  const titles = (samples ? seed : []).map(
    ([type, title, by, genre, status, note = '', season = 1, episode = 0], id): Title => ({
      id,
      type,
      title,
      by,
      genre,
      status,
      note,
      season,
      episode,
      done: status === 3 ? [season] : [],
      finishedIn: status === 3 ? { [season]: current.slice() } : {},
    }),
  );
  return {
    name,
    titles,
    periods: current,
    counts: samples
      ? [
          [2, 3, 1],
          [14, 18, 6],
        ]
      : [
          [0, 0, 0],
          [0, 0, 0],
        ],
    goals: [
      [3, 4, 2],
      [20, 24, 8],
    ],
  };
}

export function rollPeriods(db: DB): void {
  const current = periods();
  if (!db.periods?.length) {
    // Migrate old saves without clearing the totals already visible to the reader.
    for (const t of db.titles) {
      if (t.done.length && !t.finishedIn) {
        t.finishedIn = Object.fromEntries(t.done.map((s) => [s, current.slice()]));
      }
    }
  } else {
    current.forEach((value, i) => {
      if (value !== db.periods[i]) db.counts[i] = [0, 0, 0];
    });
  }
  db.periods = current;
}

function revokeCredit(db: DB, t: Title, season: number) {
  // Imported completions have no local goal credit.
  const unit = Math.max(0, t.type - 1);
  db.periods.forEach((value, i) => {
    if (t.finishedIn?.[season]?.[i] === value) {
      db.counts[i][unit] = Math.max(0, db.counts[i][unit] - 1);
    }
  });
}

export function removeTitle(db: DB, t: Title) {
  const index = db.titles.indexOf(t);
  if (index < 0) return false;
  rollPeriods(db);
  for (const season of t.done) revokeCredit(db, t, season);
  db.titles.splice(index, 1);
  return true;
}

export function changeStatus(db: DB, t: Title, status: number): void {
  rollPeriods(db);
  const unit = Math.max(0, t.type - 1);
  const season = t.season;
  if (status >= 3 && t.status < 3) t.previousStatus = t.status;
  if (status === 3 && !t.done.includes(season)) {
    t.done.push(season);
    t.finishedIn ??= {};
    t.finishedIn[season] = db.periods.slice();
    for (const counts of db.counts) counts[unit]++;
  } else if (t.status === 3 && status !== 3 && t.done.includes(season)) {
    t.done = t.done.filter((s) => s !== season);
    revokeCredit(db, t, season);
    if (t.finishedIn) delete t.finishedIn[season];
  }
  t.status = status;
}
