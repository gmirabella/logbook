import { readState, writeState } from '../src/storage';

const mockFiles = new Map<string, string>();
jest.mock('expo-document-picker', () => ({}));
jest.mock('expo-file-system/legacy', () => ({
  documentDirectory: 'test/',
  getInfoAsync: async (uri: string) => ({ exists: mockFiles.has(uri) }),
  writeAsStringAsync: async (uri: string, value: string) => {
    mockFiles.set(uri, value);
  },
  readAsStringAsync: async (uri: string) => mockFiles.get(uri),
  deleteAsync: async (uri: string) => mockFiles.delete(uri),
  moveAsync: async ({ from, to }: { from: string; to: string }) => {
    mockFiles.set(to, mockFiles.get(from)!);
    mockFiles.delete(from);
  },
}));

test('recovery cannot bring back a removed book, including after queued saves', async () => {
  await writeState('original');
  await writeState('with a note');
  expect(mockFiles.get('test/logbook.json.bak')).toBe('original');
  await Promise.all([writeState('queued'), writeState('removed', true)]);
  expect(await readState()).toBe('removed');
  mockFiles.delete('test/logbook.json');
  expect(await readState()).toBe('removed');
});
