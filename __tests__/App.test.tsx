import { styleFor } from '../src/ui';
jest.mock('react-native-keyboard-controller', () => require('react-native-keyboard-controller/jest'));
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
jest.mock('../src/Reports', () => () => null);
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
    await fireEvent(proxy, 'submitEditing', { nativeEvent: { text: previous } });
    return;
  }
  const next = keyName === 'Backspace' ? previous.slice(0, -1) : previous + keyName;
  buffers.set(proxy, next);
  await fireEvent.changeText(proxy, next);
}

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
  await key('a');
  await key('i');
  expect(screen.getByText(title)).toBeTruthy();
  expect(saved().db.titles.find((t) => t.title === title)).toMatchObject({ type: 1, status: 0 });

  await key('f');
  expect(saved().db.counts.map((period) => period[0])).toEqual(booksBefore.map((n) => n + 1));
  await key('Enter');
  const note = 'I could hear the foghorn in the final chapter.';
  await submit(/note/i, note);
  expect(saved().db.titles.find((t) => t.title === title)).toMatchObject({ status: 3, note });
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

test('fresh journals use LCD Day and VCR. Only the preview shortcut input suppresses text suggestions', async () => {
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
  expect(saved()).toMatchObject({ theme: 0, font: 0 });
  expect(styleFor(0, 0, 360, 368, true)).toMatchObject({ theme: 'day', font: 'vcr', bg: '#bacd81' });
  await key('n');
  expect(screen.getByLabelText('Title').props.secureTextEntry).toBeFalsy();
});

test('keyboard gallery keeps the scene through theme changes and applies it to just one list', async () => {
  await render(<App />);
  await submit('Your name', 'Nova');
  await key('Enter');
  await key('z');
  await key('t');
  await key('6');
  expect(saved().theme).toBe(5);
  await key('/');
  await submit('Command', '/art');
  expect(screen.getByText('Soundings')).toBeTruthy();
  await key('d');
  await key('t');
  expect(saved().theme).toBe(0);
  expect(screen.getByText('The Empty Swing')).toBeTruthy();
  await key('Enter');
  expect(saved().banners).toEqual({ 0: 'The Empty Swing' });
  await key('c');
  await key('/');
  await submit('Command', '/art');
  await key('a');
  expect(screen.getByText('The Hidden Falls')).toBeTruthy();
  await key('Backspace');
  expect(saved().banners).toEqual({ 0: 'The Empty Swing' });
});

test('SEARCH opens a result and saves a book with author and cover only after confirmation', async () => {
  const { lookup } = jest.requireMock('../src/catalog');
  lookup.mockResolvedValueOnce([{ title: 'Piranesi', by: 'Susanna Clarke', art: 1234 }]);
  await render(<App />);
  await submit('Your name', 'Nova');
  await key('2');
  await key('z');
  await key('n');
  await fireEvent.changeText(screen.getByLabelText('Title'), 'Piran');
  await fireEvent.press(screen.getByLabelText('SEARCH'));
  expect(await screen.findByText('Susanna Clarke')).toBeTruthy();
  expect(saved().db.titles).toHaveLength(0);
  await key('Enter');
  expect(screen.getByText('Piranesi')).toBeTruthy();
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
  await key('Enter');
  expect(saved().db.titles[0].title).toBe('Still offline');
});
