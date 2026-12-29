import { plates } from '../src/plates';
import { Journal } from '../src/journal';
import { changeStatus, emptyDB, rollPeriods } from '../src/data';
import { csvTitles, exportCSV } from '../src/csv';
import { chooseCSV, readState, saveCSV, writeState } from '../src/storage';
import { fonts, themes } from '../src/ui';

jest.mock('../src/storage', () => ({
  readState: jest.fn(),
  writeState: jest.fn(),
  chooseCSV: jest.fn(),
  saveCSV: jest.fn(),
}));

let journal: Journal;
let saved: string | null;

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date(2026, 5, 15, 12));
  jest.resetAllMocks();
  saved = null;
  jest.mocked(readState).mockImplementation(async () => saved);
  jest.mocked(writeState).mockImplementation(async (value) => {
    saved = value;
  });
  journal = new Journal();
  journal.db.name = 'Nova';
  journal.open(0);
});

afterEach(() => {
  journal.destroy();
  jest.useRealTimers();
});

test('new audio entry waits for consent, then I starts, F finishes and U reopens it once', () => {
  journal.add();
  journal.configure('  Night Crossing  ', 'A. Writer');
  expect(journal.screen).toBe('config');
  expect(journal.db.titles).toHaveLength(0);
  journal.draft.type = 1;
  journal.draft.status = 1;
  journal.commit();
  const t = journal.titles[journal.index];
  expect(t).toMatchObject({ title: 'Night Crossing', type: 1, status: 1 });
  expect(journal.event?.kind).toBe('new');
  expect(journal.shelf).toBe(0);
  expect(journal.tab).toBe(1);

  journal.status(t, 0); // I
  expect(t.startedAt).toBeDefined();
  expect(journal.titles[journal.index]).toBe(t);
  journal.status(t, 3); // F
  journal.status(t, 3);
  expect(journal.screen).toBe('detail');
  expect(journal.event?.kind).toBe('finish');
  expect(t.finishedAt).toBeDefined();
  expect(t.previousStatus).toBe(0);
  expect(journal.db.counts).toEqual([
    [1, 0, 0],
    [1, 0, 0],
  ]);
  jest.advanceTimersByTime(900);
  expect(journal.event).toBeUndefined();

  journal.status(t, t.previousStatus!); // U
  expect(journal.screen).toBe('library');
  expect(t.finishedAt).toBeUndefined();
  expect(journal.titles[journal.index]).toBe(t);
  expect(journal.db.counts).toEqual([
    [0, 0, 0],
    [0, 0, 0],
  ]);
});

test('dropping from General and reopening restores the original shelf without goal credit', () => {
  journal.command('/add film Quiet Water');
  journal.configure(journal.term);
  journal.commit();
  const t = journal.item;
  journal.status(t, 4);
  expect(journal.event?.kind).toBe('drop');
  expect(t.previousStatus).toBe(2);
  journal.status(t, t.previousStatus!);
  expect([journal.shelf, journal.tab]).toEqual([2, 2]);
  expect(journal.db.counts).toEqual([
    [0, 0, 0],
    [0, 0, 0],
  ]);
});

test('TV completions are per season, and reopening touches only the selected season', () => {
  journal.command('/add tv North');
  journal.configure(journal.term);
  journal.commit(true);
  const t = journal.item;
  t.episode = 8;
  journal.status(t, 3);
  expect(t.done).toEqual([1]);
  // Moving the bookmark is distinct from reopening season one.
  Object.assign(t, { season: 2, episode: 1, status: 0 });
  journal.select(t, true);
  expect(journal.db.counts[0][2]).toBe(1);
  journal.status(t, 3);
  expect(t.done).toEqual([1, 2]);
  expect(journal.db.counts[1][2]).toBe(2);
  journal.status(t, 0);
  expect(t.done).toEqual([1]);
  expect(journal.db.counts).toEqual([
    [0, 0, 1],
    [0, 0, 1],
  ]);
});

test('rollover keeps yearly credit until January and preserves disabled targets', () => {
  const db = emptyDB('Nova', false);
  db.goals[0][0] = 0;
  const [book, audio] = csvTitles('Title,Author,Type\nSea,A,Book\nBay,B,Audiobook', db).added;
  db.titles.push(book, audio);
  changeStatus(db, book, 3);
  jest.setSystemTime(new Date(2026, 6, 1, 12));
  changeStatus(db, audio, 3);
  expect(db.counts).toEqual([
    [1, 0, 0],
    [2, 0, 0],
  ]);
  changeStatus(db, book, 0);
  expect(db.counts).toEqual([
    [1, 0, 0],
    [1, 0, 0],
  ]);
  jest.setSystemTime(new Date(2027, 0, 1, 12));
  rollPeriods(db);
  expect(db.counts).toEqual([
    [0, 0, 0],
    [0, 0, 0],
  ]);
  expect(db.goals[0][0]).toBe(0);
});

test('import previews unique records, deduplicates on the shelf, and allows cancellation', async () => {
  journal.command('/add audio Sea');
  journal.configure(journal.term);
  journal.commit();
  const csv =
    '\uFEFFsep=;\r\nTitle;Author;Type;Binding;Exclusive Shelf;My Review;ISBN13\r\n' +
    'sea;;Audiobook;;read;;\r\nSea;;Film;;watched;;\r\n SEA ;;film;;watched;;\r\n' +
    'Night;Author;;Audio CD;read;"A; ""quote""\nB";="9781234567890"\r\n';
  jest.mocked(chooseCSV).mockResolvedValue(csv);
  journal.command('/import');
  await journal.transfer(true);
  expect(journal.screen).toBe('preview');
  expect(journal.skipped).toBe(2);
  expect(journal.incoming).toHaveLength(2);
  expect(journal.incoming[0].type).toBe(2);
  expect(journal.incoming[1]).toMatchObject({
    type: 1,
    status: 3,
    note: 'A; "quote"\nB',
    isbn: '9781234567890',
  });
  journal.back();
  expect(journal.db.titles).toHaveLength(1);
  expect(journal.db.counts[0]).toEqual([0, 0, 0]);
});

test('CSV export protects formulas and round-trips dates, notes, artwork and bookmarks', async () => {
  journal.command('/add tv North');
  journal.configure(journal.term);
  journal.commit(true);
  Object.assign(journal.item, {
    season: 3,
    episode: 4,
    done: [1, 2],
    note: '=1+2\n"quoted", é',
  });
  journal.command('/add film West');
  journal.configure(journal.term);
  journal.draft.art = 'Q123';
  journal.commit();
  jest.mocked(saveCSV).mockResolvedValue(true);
  journal.command('/export');
  await journal.transfer(false);
  const csv = jest.mocked(saveCSV).mock.calls[0][0];
  expect(csv).toContain('"\'=1+2');
  const db = emptyDB('New', false);
  db.titles = csvTitles(csv, db).added;
  expect(db.titles[0].art).toBe('Q123');
  expect(db.titles[1]).toMatchObject({
    note: '=1+2\n"quoted", é',
    done: [1, 2],
    season: 3,
    episode: 4,
  });
  expect(exportCSV(db)).toBe(csv);
  expect(csvTitles(csv, db).skipped).toBe(2);
  expect(() => csvTitles('Title,Author\n"broken,A', db)).toThrow();
});

test('commands switch shelves, filter titles and return without exposing unfinished notes', () => {
  journal.command('/add book Bright Water');
  journal.configure(journal.term);
  journal.commit(true);
  journal.item.note = 'secret';
  journal.command('/films');
  expect(journal.shelf).toBe(2);
  journal.command('/tv');
  expect(journal.shelf).toBe(3);
  journal.command('/find SECRET');
  expect(journal.titles).toHaveLength(0);
  journal.command('/find bright water');
  expect(journal.titles.map((t) => t.title)).toEqual(['Bright Water']);
  journal.back();
  expect(journal.shelf).toBe(3);
  journal.command('/books');
  expect(journal.shelf).toBe(0);
  journal.command('/help');
  expect(journal.screen).toBe('help');
});

test('a fresh journal restores theme, font, selected title and last shelf', async () => {
  journal.panel('command');
  journal.command('/theme night');
  journal.panel('command');
  journal.command('/font JetBrains Mono');
  for (const title of ['East', 'West']) {
    journal.command('/add film ' + title);
    journal.configure(journal.term);
    journal.commit();
  }
  journal.choose(1);
  jest.advanceTimersByTime(300);
  const restored = new Journal();
  await restored.init();
  expect(restored.screen).toBe('library');
  expect(themes[restored.state.theme][0]).toBe('night');
  expect(fonts[restored.state.font][0]).toBe('jetbrains');
  expect([restored.shelf, restored.tab, restored.index]).toEqual([2, 2, 1]);
  expect(restored.titles[restored.index].title).toBe('East');
  restored.destroy();
});

test('first launch and invalid data route to different screens without overwriting storage', async () => {
  const fresh = new Journal();
  await fresh.init();
  expect(fresh.screen).toBe('intro');
  saved = '{broken';
  await fresh.init();
  expect(fresh.screen).toBe('recover');
  expect(writeState).not.toHaveBeenCalled();
  fresh.destroy();
});

test('the 0.1.0 default pair changes once, preserving the journal and later choices', async () => {
  journal.command('/add book Dune');
  journal.configure(journal.term);
  journal.commit();
  const { appearanceVersion, ...legacy } = journal.state;
  saved = JSON.stringify({
    ...legacy,
    theme: 0,
    font: 0,
    scenes: { home: 'Port of Dawn' },
  });
  const updated = new Journal();
  await updated.init();
  expect(updated.state).toMatchObject({ theme: 4, font: 2 });
  expect(updated.db).toEqual(journal.db);
  const allowed = new Set(plates.map(({ name }) => name));
  expect(Object.values(updated.state.scenes)).toHaveLength(5);
  expect(Object.values(updated.state.scenes).every((name) => allowed.has(name))).toBe(true);
  updated.command('/theme day');
  updated.command('/font vcr');
  updated.destroy();
  const reopened = new Journal();
  await reopened.init();
  expect(reopened.state).toMatchObject({ theme: 0, font: 0 });
  reopened.destroy();
});

test.each([
  [0, 3],
  [2, 0],
  [1, 5],
])('preserves custom 0.1.0 theme %i and font %i', async (theme, font) => {
  const { appearanceVersion, ...legacy } = journal.state;
  saved = JSON.stringify({ ...legacy, theme, font });
  const updated = new Journal();
  await updated.init();
  expect(updated.state).toMatchObject({ theme, font });
  updated.destroy();
});

test('five different scenes stay fixed across tabs and change on every reopening', async () => {
  const view = (j: Journal) => [
    j.bannerFor('home'),
    j.bannerFor(0),
    j.bannerFor(2),
    j.bannerFor(3),
    j.bannerFor(-1),
  ];
  const before = view(journal);
  expect(new Set(before).size).toBe(5);
  journal.tabTo(1);
  journal.open(2);
  journal.home();
  journal.open(0);
  journal.command('/theme mono');
  expect(view(journal)).toEqual(before);
  expect(journal.bannerFor(1)).toBe(journal.bannerFor(0));
  const restored = new Journal();
  await restored.init();
  expect(restored.state.theme).toBe(4);
  expect(restored.tab).toBe(1);
  let previous = before;
  for (let n = 0; n < 20; n++) {
    const current = view(restored);
    expect(new Set(current).size).toBe(5);
    expect(current.every((id) => plates[id] && !previous.includes(id))).toBe(true);
    previous = current;
    restored.rotateScenes();
  }
  restored.destroy();
});

test('older journals rotate their previously fixed picture and retain titles', async () => {
  journal.command('/add book Dune');
  journal.configure(journal.term);
  journal.commit();
  const { scenes, ...old } = journal.state;
  saved = JSON.stringify({ ...old, banners: { 0: 'Port of Dawn' } });
  const restored = new Journal();
  await restored.init();
  expect(restored.db.titles[0].title).toBe('Dune');
  expect(plates[restored.bannerFor()].name).not.toBe('Port of Dawn');
  expect(restored.state).not.toHaveProperty('banners');
  restored.command('/art');
  expect(restored.screen).toBe('library');
  expect(restored.message).toMatch(/Unknown command/);
  restored.destroy();
});

test('one search per keypress, cancelled requests cannot replace a later result', async () => {
  const api = require('../src/catalog') as typeof import('../src/catalog');
  let done!: (items: Awaited<ReturnType<typeof api.lookup>>) => void;
  const first = new Promise<Awaited<ReturnType<typeof api.lookup>>>((resolve) => {
    done = resolve;
  });
  const spy = jest
    .spyOn(api, 'lookup')
    .mockReturnValueOnce(first)
    .mockResolvedValueOnce([{ title: 'Piranesi', by: 'Susanna Clarke' }]);
  try {
    journal.add(0);
    const stale = journal.catalog('First');
    await journal.catalog('First');
    expect(spy).toHaveBeenCalledTimes(1);
    journal.back();
    expect(spy.mock.calls[0][2].aborted).toBe(true);
    await journal.catalog('Piranesi');
    done([]);
    await stale;
    expect(journal.screen).toBe('matches');
    expect(journal.matches[0].title).toBe('Piranesi');
    expect(spy.mock.calls[1][2].aborted).toBe(false);
  } finally {
    spy.mockRestore();
  }
});

test('manual titles can share a name with different authors, edits preserve notes and statistics', () => {
  for (const by of ['Ada', 'Bob']) {
    journal.add(0);
    journal.manual('River');
    journal.configure(journal.term, by);
    journal.commit(true);
  }
  expect(journal.db.titles).toHaveLength(2);
  const t = journal.item;
  journal.status(t, 3);
  t.note = 'Keep this.';
  const before = { ...t },
    counts = JSON.stringify(journal.db.counts);
  journal.editTitle();
  journal.reviewTitle('River');
  journal.saveTitle(' ADA ');
  expect(journal.message).toBe('Already saved');
  expect(t).toEqual(before);
  journal.back();
  journal.reviewTitle('River, revised');
  journal.saveTitle('Ben');
  expect(t).toEqual({ ...before, title: 'River, revised', by: 'Ben' });
  expect(JSON.stringify(journal.db.counts)).toBe(counts);
  expect(csvTitles(exportCSV(journal.db), emptyDB('', false)).added[0]).toMatchObject({
    title: 'River, revised',
    by: 'Ben',
    note: 'Keep this.',
    status: 3,
  });
});

test('back from manual configuration restores fields and cancelling an edit leaves the record intact', () => {
  journal.add(0);
  journal.manual('River, North');
  journal.configure(journal.term, 'J. Doe');
  journal.back();
  expect([journal.screen, journal.manualBy]).toEqual(['credit', 'J. Doe']);
  journal.back();
  expect([journal.screen, journal.term]).toEqual(['new', 'River, North']);
  journal.manual(journal.term);
  journal.configure(journal.term);
  journal.commit();
  journal.editTitle();
  journal.reviewTitle('River, North', true);
  journal.back();
  journal.back();
  expect(journal.screen).toBe('detail');
  expect(journal.item).toMatchObject({ title: 'River, North', by: '' });
});

test('deletion removes credits only in the periods that earned them, across all seasons', () => {
  journal.add(3);
  journal.configure('Quiet Water');
  journal.commit(true);
  const t = journal.item;
  journal.status(t, 3);
  jest.setSystemTime(new Date(2026, 6, 20, 12));
  Object.assign(t, { season: 2, episode: 6, status: 0 });
  journal.status(t, 3);
  Object.assign(t, { season: 3, episode: 1, status: 0 });
  journal.db.counts.forEach((c) => c[2]++);
  expect(journal.db.counts.map((c) => c[2])).toEqual([2, 3]);
  journal.confirmRemoval(t);
  expect(journal.db.titles).toContain(t);
  journal.go('remove');
  journal.confirmRemoval(t);
  journal.confirmRemoval(t);
  expect(journal.db.counts.map((c) => c[2])).toEqual([1, 1]);
  expect(journal.db.titles).toHaveLength(0);
});

test('historical imports have no goal credit to revoke', () => {
  const { added } = csvTitles('Title,Author,Exclusive Shelf\nImported,Test Author,read', journal.db);
  const t = added[0];
  expect(t.status).toBe(3);
  journal.db.titles.push(t);
  journal.db.counts.forEach((c) => (c[0] = 3));
  journal.select(t, true);
  journal.go('remove');
  journal.confirmRemoval(t);
  expect(journal.db.counts.map((c) => c[0])).toEqual([3, 3]);
  expect(journal.index).toBe(0);
});

test('removing a search match preserves the selected sibling after restart and omits the note from CSV', async () => {
  for (const by of ['West', 'East']) {
    journal.add(0);
    journal.configure('North', by);
    journal.commit(true);
  }
  journal.choose(1);
  journal.command('/find East');
  const t = journal.titles[0];
  t.note = 'Only this note';
  journal.item = t;
  journal.go('remove');
  journal.confirmRemoval(t);
  expect(journal.titles).toHaveLength(0);
  expect(journal.search).toBe('East');
  expect(exportCSV(journal.db)).not.toContain('Only this note');
  expect(writeState).toHaveBeenLastCalledWith(expect.any(String), true);
  const restored = new Journal();
  await restored.init();
  expect(restored.titles[restored.index].by).toBe('West');
  expect(restored.db.titles).toHaveLength(1);
  restored.destroy();
});
