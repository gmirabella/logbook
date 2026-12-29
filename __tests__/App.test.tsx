import { styleFor } from '../src/ui';
jest.mock('react-native-keyboard-controller', () =>
  require('react-native-keyboard-controller/jest'),
);
jest.mock('../src/shortcutView', () => ({ ShortcutView: null }));
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import App from '../App';
import { writeState } from '../src/storage';
import type { Journal } from '../src/journal';

jest.mock('../src/storage', () => ({
  readState: jest.fn(async () => null),
  writeState: jest.fn(async () => {}),
  chooseCSV: jest.fn(),
  saveCSV: jest.fn(),
}));
jest.mock('expo-font', () => ({ useFonts: () => [true, null] }));
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);
jest.mock('../src/reportConfig', () => ({ url: 'https://reports.example.test/report' }));
jest.mock('../src/Effect', () => () => null);
jest.mock('../src/Cover', () => () => null);
jest.mock('../src/catalog', () => ({ lookup: jest.fn(), cover: jest.fn() }));

function saved(): Journal['state'] {
  const calls = jest.mocked(writeState).mock.calls;
  expect(calls.length).toBeGreaterThan(0);
  return JSON.parse(calls[calls.length - 1][0]);
}

async function submit(label: string | RegExp, text: string) {
  const field = await screen.findByLabelText(label);
  await fireEvent.changeText(field, text);
  await fireEvent(field, 'submitEditing', { nativeEvent: { text } });
}

// Android sends the entire uncontrolled buffer, including the proxy's prefix.
// A newly mounted input gets a fresh buffer after each visible editor.
const buffers = new WeakMap<object, string>();
async function key(keyName: string) {
  const proxy = screen.getByDisplayValue(/^ {8,}/, {
    includeHiddenElements: true,
    normalizer: (value) => value,
  });
  const previous = buffers.get(proxy) ?? ' '.repeat(16);
  if (keyName === 'Enter') {
    await fireEvent(proxy, 'submitEditing', {
      nativeEvent: { text: previous },
    });
    return;
  }
  const next = keyName === 'Backspace' ? previous.slice(0, -1) : previous + keyName;
  buffers.set(proxy, next);
  await fireEvent.changeText(proxy, next);
}

test('a book note is optional and only accessible inside details, before and during reading', async () => {
  await render(<App />);
  await submit('Your name', 'Nova');
  await key('2');
  await key('n');
  await submit('Title', 'Low Tide');
  await submit('Author', '');
  expect(screen.queryByText('Add note')).toBeNull();
  await key('l');
  await key('Enter');
  const before = saved().db;
  expect(screen.queryByText('Add note')).toBeNull();
  await fireEvent.press(screen.getByText('Low Tide'));
  await fireEvent.press(screen.getByText('Add note'));
  await submit('Note', 'Try chapter two.');
  expect(saved().db.titles[0]).toEqual({
    ...before.titles[0],
    note: 'Try chapter two.',
    noteUpdatedAt: expect.any(String),
  });
  await key('i');
  expect(screen.queryByText('Read note')).toBeNull();
  expect(screen.queryByText('Try chapter two.')).toBeNull();
  await key('Enter');
  await key('n');
  expect(screen.getByText('Try chapter two.')).toBeTruthy();
  await key('Enter');
  expect(screen.getByDisplayValue('Try chapter two.')).toBeTruthy();
  await submit('Note', 'Page 23');
  expect(saved().db.titles[0]).toMatchObject({ status: 0, note: 'Page 23' });
  expect(saved().db.counts).toEqual(before.counts);
  await key('x');
  await key('n');
  expect(screen.getByText('Page 23')).toBeTruthy();
});

test('logs an audiobook, saves a note and changes the theme and font using the keyboard', async () => {
  await render(<App />);
  await submit('Your name', 'Nova');
  expect(screen.getByText(/sample/i)).toBeTruthy();
  expect(screen.getByText(/empty/i)).toBeTruthy();
  await key('Enter');
  expect(saved().db.name).toBe('Nova');
  expect(saved().db.titles.length).toBeGreaterThan(0);
  const booksBefore = saved().db.counts.map((period) => period[0]);

  await key('z');
  expect(screen.getByText('Piranesi')).toBeTruthy();
  await key('n');
  const title = 'The Lighthouse Keeper';
  await submit('Title', title);
  await submit('Author', 'A. Writer');
  await key('a');
  await key('i');
  expect(screen.getByText(title)).toBeTruthy();
  expect(saved().db.titles.find((t) => t.title === title)).toMatchObject({
    type: 1,
    status: 0,
  });

  await key('f');
  expect(saved().db.counts.map((period) => period[0])).toEqual(booksBefore.map((n) => n + 1));
  await key('Enter');
  const note = 'I could hear the foghorn in the final chapter.';
  await submit(/note/i, note);
  expect(saved().db.titles.find((t) => t.title === title)).toMatchObject({
    status: 3,
    note,
  });
  await key('Backspace');
  expect(screen.getAllByText('LISTENED').length).toBeGreaterThan(0);

  await key('P');
  expect(screen.getByText(/TV seasons/i)).toBeTruthy();
  await key('Backspace');
  await key('T');
  expect(screen.getByText(/Catppuccin Mocha/i)).toBeTruthy();
  await key('3');
  await key('K');
  expect(screen.getByText(/Victor Mono Italic/i)).toBeTruthy();
  await key('5');
  expect(saved()).toMatchObject({ theme: 2, font: 4 });
  expect(screen.getByText(title)).toBeTruthy();
});

test('fresh journals use Monochrome and JetBrains Mono. Only the preview shortcut input suppresses text suggestions', async () => {
  await render(<App />);
  const editor = await screen.findByLabelText('Your name');
  expect(editor.props.secureTextEntry).toBeFalsy();
  expect(editor.props.showSoftInputOnFocus).not.toBe(false);
  await submit('Your name', 'Nova');
  const proxy = screen.getByDisplayValue(/^ {8,}/, {
    includeHiddenElements: true,
    normalizer: (value) => value,
  });
  expect(proxy.props.showSoftInputOnFocus).toBe(false);
  expect(proxy.props.secureTextEntry).toBe(true);
  await key('s');
  await key('Enter');
  expect(saved().db.titles).toHaveLength(0);
  expect(saved()).toMatchObject({ theme: 4, font: 2 });
  expect(styleFor(saved().theme, saved().font, 360, 368, true)).toMatchObject({
    theme: 'mono',
    font: 'jetbrains',
    titleFont: 'jetbrains',
    bg: '#ffffff',
    fg: '#000000',
  });
  expect(screen.getByText('LOGBOOK')).toHaveStyle({ fontFamily: 'jetbrains' });
  await key('n');
  expect(screen.getByLabelText('Title').props.secureTextEntry).toBeFalsy();
});

test('a visit keeps its scenes through tabs, theme selection and Home, without an art control', async () => {
  await render(<App />);
  await submit('Your name', 'Nova');
  await key('2');
  const first = saved().scenes;
  for (const k of ['z', 'd', 'c', 'v', 'h', 't', '6']) await key(k);
  expect(saved().theme).toBe(5);
  expect(saved().scenes).toEqual(first);
  await key('/');
  expect(screen.queryByText(/\/art/)).toBeNull();
});

test('film lookup explains search and manual entry, then shows the list choices', async () => {
  const { lookup } = jest.requireMock('../src/catalog');
  lookup.mockResolvedValueOnce([{ title: 'Arrival', by: '2016 film', art: 'Q123' }]);
  await render(<App />);
  await submit('Your name', 'Nova');
  await key('2');
  await key('c');
  await key('n');
  expect(screen.getByText('Type a title to search Wikidata.')).toBeTruthy();
  expect(screen.getByText('MANUAL')).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('Title'), 'Arrival');
  await fireEvent.press(screen.getByLabelText('SEARCH'));
  expect(await screen.findByText('Pick a title, then choose a list.')).toBeTruthy();
  await key('Enter');
  await key('l');
  await key('Enter');
  expect(saved().db.titles[0]).toMatchObject({
    title: 'Arrival',
    type: 2,
    status: 1,
  });
});

test('SEARCH opens a result and saves a book with author and cover only after confirmation', async () => {
  const { lookup } = jest.requireMock('../src/catalog');
  lookup.mockResolvedValueOnce([{ title: 'Piranesi', by: 'Susanna Clarke', art: 1234 }]);
  await render(<App />);
  await submit('Your name', 'Nova');
  await key('2');
  await key('z');
  await key('n');
  expect(screen.getByText('Type a title to search Open Library.')).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('Title'), 'Piran');
  await fireEvent.press(screen.getByLabelText('SEARCH'));
  expect(await screen.findByText('Susanna Clarke')).toBeTruthy();
  expect(screen.getByText('Pick a title, then choose Book or Audio.')).toBeTruthy();
  expect(saved().db.titles).toHaveLength(0);
  await key('Enter');
  expect(screen.getByText(/Piranesi.*Susanna Clarke/s)).toBeTruthy();
  expect(saved().db.titles).toHaveLength(0);
  await key('i');
  expect(saved().db.titles[0]).toMatchObject({
    title: 'Piranesi',
    by: 'Susanna Clarke',
    art: 1234,
    type: 0,
    status: 0,
  });
});
test('Tab search can be edited after zero matches and still permits manual entry offline', async () => {
  const { lookup } = jest.requireMock('../src/catalog');
  lookup.mockResolvedValueOnce([]).mockRejectedValueOnce(new Error('offline'));
  await render(<App />);
  await submit('Your name', 'Nova');
  await key('2');
  await key('n');
  const field = screen.getByLabelText('Title');
  await fireEvent.changeText(field, 'Missing');
  await fireEvent(field, 'keyPress', { nativeEvent: { key: 'Tab' } });
  expect(await screen.findByText('No results')).toBeTruthy();
  await key('r');
  expect(screen.getByDisplayValue('Missing')).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('SEARCH'));
  expect(await screen.findByText('Search unavailable')).toBeTruthy();
  expect(screen.getByDisplayValue('Missing')).toBeTruthy();
  await submit('Title', 'Still offline');
  await submit('Author', '');
  await key('Enter');
  expect(saved().db.titles[0].title).toBe('Still offline');
});

test('manual book keeps commas in the title, shows the author on a separate line and finds it', async () => {
  await render(<App />);
  await submit('Your name', 'Nova');
  await key('2');
  await key('z');
  await key('n');
  await fireEvent.changeText(screen.getByLabelText('Title'), '  One, Two  ');
  await fireEvent.press(screen.getByLabelText('Use typed title'));
  expect(screen.getByDisplayValue('')).toBeTruthy();
  await submit('Author', '  A. Writer  ');
  expect(saved().db.titles).toHaveLength(0);
  await key('i');
  expect(screen.getByText('One, Two')).toBeTruthy();
  expect(screen.getByText('A. Writer')).toBeTruthy();
  expect(saved().db.titles[0]).toMatchObject({ title: 'One, Two', by: 'A. Writer', status: 0 });
  await key('r');
  await submit('Title, author or note', 'writer');
  expect(screen.getByText('One, Two')).toBeTruthy();
});

test('split is opt-in and only saves the corrected fields on confirmation', async () => {
  await render(<App />);
  await submit('Your name', 'Nova');
  await key('2');
  await key('n');
  await submit('Title', 'One, Two, A. Writer');
  await submit('Author', '');
  await key('i');
  const before = saved().db.titles[0];
  await key('Enter');
  await key('t');
  await fireEvent.press(screen.getByLabelText('SPLIT'));
  expect(screen.getByText('One, Two')).toBeTruthy();
  expect(screen.getByDisplayValue('A. Writer')).toBeTruthy();
  expect(saved().db.titles[0]).toEqual(before);
  await fireEvent.press(screen.getByLabelText('Submit'));
  expect(saved().db.titles).toEqual([{ ...before, title: 'One, Two', by: 'A. Writer' }]);
  await key('Backspace');
  expect(screen.getByText('A. Writer')).toBeTruthy();
});

test.each([
  ['c', 'Director'],
  ['v', 'Creator'],
])('M after search asks for a separate %s credit', async (section, label) => {
  const { lookup } = jest.requireMock('../src/catalog');
  lookup.mockResolvedValueOnce([]);
  await render(<App />);
  await submit('Your name', 'Nova');
  await key('2');
  await key(section);
  await key('n');
  await fireEvent.changeText(screen.getByLabelText('Title'), 'Lighthouse');
  await fireEvent.press(screen.getByLabelText('SEARCH'));
  await screen.findByText('No results');
  await key('m');
  await submit(label, 'Lee North');
  await key('Enter');
  expect(saved().db.titles[0]).toMatchObject({ title: 'Lighthouse', by: 'Lee North' });
});

test('slash command asks for the author before starting audio', async () => {
  await render(<App />);
  await submit('Your name', 'Nova');
  await key('2');
  await key('/');
  await submit('Command', '/add audio Dune');
  await submit('Author', 'Frank Herbert');
  await key('i');
  expect(saved().db.titles[0]).toMatchObject({
    type: 1,
    title: 'Dune',
    by: 'Frank Herbert',
    status: 0,
  });
});

test('reports only send the reviewed fields on explicit confirmation and stay in the app', async () => {
  const post = jest.spyOn(global, 'fetch').mockResolvedValue({
    ok: true,
    status: 201,
    json: async () => ({ number: 73 }),
  } as Response);
  try {
    await render(<App />);
    await submit('Your name', 'Private reader');
    await key('2');
    await key('g');
    expect(screen.getByText(/Public issue/)).toBeTruthy();
    await submit('Issue title', 'Book display');
    await submit('Issue description', 'Original draft');
    await key('Backspace');
    await submit('Issue description', 'Second line is clipped');
    await key('Enter');
    expect(post).not.toHaveBeenCalled();
    await key('y');
    expect(await screen.findByText('Issue #73 published')).toBeTruthy();
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith(
      'https://reports.example.test/report',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ title: 'Book display', description: 'Second line is clipped' }),
      }),
    );
    await key('Enter');
    expect(screen.getByText('Give feedback')).toBeTruthy();
  } finally {
    post.mockRestore();
  }
});

test('a queued report is acknowledged without claiming GitHub has published it', async () => {
  const post = jest.spyOn(global, 'fetch').mockResolvedValue({
    ok: true,
    status: 202,
    json: async () => ({ queued: true }),
  } as Response);
  try {
    await render(<App />);
    await submit('Your name', 'Nova');
    await key('2');
    await key('z');
    await key('/');
    await submit('Command', '/report');
    await submit('Issue title', 'Book display');
    await submit('Issue description', 'Missing text');
    await fireEvent.press(screen.getByText('Y Publish'));
    expect(await screen.findByText('Report received')).toBeTruthy();
    expect(screen.queryByText(/published/i)).toBeNull();
    await key('Enter');
    expect(screen.getByText('BOOKS')).toBeTruthy();
  } finally {
    post.mockRestore();
  }
});

test('R only requests removal in details, defaults to Keep, and Y removes just that book', async () => {
  await render(<App />);
  await submit('Your name', 'Nova');
  await key('1');
  await key('z');
  const before = saved().db;
  await key('r');
  await submit('Title, author or note', 'Piranesi');
  expect(screen.queryByText('Remove book')).toBeNull();
  await key('Enter');
  await key('r');
  expect(screen.getByText('Piranesi')).toBeTruthy();
  expect(screen.getByText('Susanna Clarke')).toBeTruthy();
  expect(screen.getByText('Delete this book and its note?')).toBeTruthy();
  expect(screen.getByRole('button', { selected: true })).toHaveTextContent(/Keep book$/);
  await key('Enter');
  expect(screen.getByText('Read note')).toBeTruthy();
  await key('r');
  await key('n');
  expect(screen.getByText('Read note')).toBeTruthy();
  await fireEvent.press(screen.getByText('Remove book'));
  await key('Backspace');
  expect(screen.getByText('Read note')).toBeTruthy();
  expect(saved().db).toEqual(before);
  await key('r');
  await key('y');
  expect(screen.getByText('R New search')).toBeTruthy();
  expect(saved().db.titles).toEqual(before.titles.filter((t) => t.title !== 'Piranesi'));
  expect(saved().db.counts).toEqual(before.counts);
  await key('Backspace');
  expect(screen.getByText('Dune')).toBeTruthy();
});

test.each([
  ['z', 'book', 'The Left Hand of Darkness'],
  ['c', 'film', 'Past Lives'],
  ['v', 'TV series', 'The Bear'],
])(
  'removal is visible on the first detail page for a queued %s title',
  async (section, kind, title) => {
    await render(<App />);
    await submit('Your name', 'Nova');
    await key('1');
    await key(section);
    await key('d');
    await fireEvent.press(screen.getByText(title));
    await fireEvent.press(screen.getByText('Remove ' + kind));
    expect(screen.getByText('Keep ' + kind)).toBeTruthy();
    if (section === 'v') expect(screen.getByText(/All seasons and bookmarks/)).toBeTruthy();
    await fireEvent.press(screen.getByText('Delete permanently'));
    expect(saved().db.titles.some((t) => t.title === title)).toBe(false);
    expect(screen.queryByText(title)).toBeNull();
  },
);

test('dropping an audiobook keeps it available for later removal', async () => {
  await render(<App />);
  await submit('Your name', 'Nova');
  await key('1');
  await key('z');
  await key('s');
  await key('Enter');
  await key('x');
  expect(saved().db.titles.find((t) => t.title === 'Dune')?.status).toBe(4);
  await key('r');
  expect(screen.getByText('Keep audiobook')).toBeTruthy();
  await key('y');
  expect(saved().db.titles.some((t) => t.title === 'Dune')).toBe(false);
});
