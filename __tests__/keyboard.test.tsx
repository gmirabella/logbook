import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { Keyboard } from '../src/input';

jest.mock('../src/shortcutView', () => ({ ShortcutView: require('react-native').View }));
jest.mock('react-native-keyboard-controller', () => require('react-native-keyboard-controller/jest'));

test('Android navigation has no editor and forwards hardware keys only while enabled', async () => {
  const onKey = jest.fn();
  const result = await render(<Keyboard enabled onKey={onKey} />);
  expect(screen.queryByDisplayValue(/.*/, { includeHiddenElements: true })).toBeNull();
  for (const key of ['w', 'a', 's', 'd', 'Enter']) {
    await fireEvent(screen.getByTestId('physical-navigation'), 'shortcut', { nativeEvent: { key } });
  }
  expect(onKey.mock.calls).toEqual([['w'], ['a'], ['s'], ['d'], ['Enter']]);
  await result.rerender(<Keyboard enabled={false} onKey={onKey} />);
  expect(screen.queryByTestId('physical-navigation')).toBeNull();
});
