import { requireNativeView, requireOptionalNativeModule } from 'expo';
import { Platform, type ViewProps } from 'react-native';

type ShortcutViewProps = ViewProps & {
  onShortcut: (event: { nativeEvent: { key: string } }) => void;
};

// Expo Go ships a fixed set of native modules. Resolve ours only in builds
// that include it, so the preview never asks for an unavailable view.
export const ShortcutView =
  Platform.OS === 'android' && requireOptionalNativeModule('LogbookKeys')
    ? requireNativeView<ShortcutViewProps>('LogbookKeys')
    : null;
