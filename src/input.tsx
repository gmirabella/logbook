import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AppState, Pressable, Text, TextInput, View } from 'react-native';
import { KeyboardController, KeyboardEvents } from 'react-native-keyboard-controller';
import { ShortcutView } from './shortcutView';
import type { UI } from './ui';

type KeyboardProps = { enabled: boolean; onKey: (key: string) => void };

export function Keyboard({ enabled, onKey }: KeyboardProps) {
  if (!enabled) return null;
  if (ShortcutView)
    return (
      <ShortcutView
        testID="physical-navigation"
        collapsable={false}
        style={{ position: 'absolute', top: 0, left: 0, width: 1, height: 1 }}
        onShortcut={({ nativeEvent }) => onKey(nativeEvent.key)}
      />
    );
  return <KeyProxy onKey={onKey} />;
}

// A prefix lets Android report Backspace as a text change, even on first use.
const prefix = ' '.repeat(16);

function KeyProxy({ onKey }: Pick<KeyboardProps, 'onKey'>) {
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);
  const buffer = useRef(prefix);
  const [generation, reset] = useState(0);
  const idle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const listener = useRef(onKey);
  useLayoutEffect(() => {
    listener.current = onKey;
  }, [onKey]);

  // Some physical keyboard IMEs open a candidates-only strip even when
  // showSoftInputOnFocus is false. Do not blur the proxy or affect editors.
  async function hideSuggestions() {
    if (!input.current?.isFocused?.() || !KeyboardController.isVisible()) return;
    try {
      await KeyboardController.dismiss({ keepFocus: true });
    } catch {
      // The IME may already be detached when leaving a search field.
      // Keep navigation working with showSoftInputOnFocus disabled.
    }
  }

  function focus() {
    requestAnimationFrame(() => {
      if (AppState.currentState === 'active' && !input.current?.isFocused?.()) {
        input.current?.focus();
      }
    });
  }

  useEffect(() => {
    const active = AppState.addEventListener('change', (state) => {
      if (state === 'active') focus();
    });
    const resume = AppState.addEventListener('focus', focus);
    const keyboard = KeyboardEvents.addListener('keyboardDidShow', hideSuggestions);
    return () => {
      active.remove();
      resume.remove();
      keyboard.remove();
      clearTimeout(idle.current);
    };
  }, []);

  // Android's hardware keyboard bypasses onKeyPress. Keep the native field
  // uncontrolled so successive identical keypresses cannot race a JS clear.
  function changed(text: string) {
    void hideSuggestions();
    const old = buffer.current;
    buffer.current = text;
    let start = 0;
    while (start < old.length && old[start] === text[start]) start++;
    let end = text.length,
      tail = old.length;
    while (end > start && tail > start && text[end - 1] === old[tail - 1]) {
      end--;
      tail--;
    }
    if (start === end && tail > start) listener.current('Backspace');
    for (const char of text.slice(start, end).replace(/\r\n?/g, '\n')) {
      listener.current(char === '\n' ? 'Enter' : char === '\t' ? 'Tab' : char.toLowerCase());
    }

    clearTimeout(idle.current);
    if (text.length > 128 || text.length < 8) {
      idle.current = setTimeout(
        () => {
          buffer.current = prefix;
          reset((n) => n + 1);
        },
        text.length ? 700 : 0,
      );
    }
  }

  return (
    <TextInput
      key={generation}
      ref={input}
      defaultValue={prefix}
      autoFocus
      onLayout={focus}
      onFocus={hideSuggestions}
      secureTextEntry
      inputMode="none"
      disableFullscreenUI
      onBlur={focus}
      onChangeText={changed}
      onSubmitEditing={() => listener.current('Enter')}
      submitBehavior="submit"
      showSoftInputOnFocus={false}
      autoCapitalize="none"
      autoCorrect={false}
      spellCheck={false}
      autoComplete="off"
      importantForAutofill="no"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      caretHidden
      contextMenuHidden
      underlineColorAndroid="transparent"
      style={{ position: 'absolute', top: 0, left: 0, width: 1, height: 1, opacity: 0, padding: 0 }}
    />
  );
}

type EditorProps = {
  initial: string;
  placeholder: string;
  multiline?: boolean;
  onSubmit: (value: string) => void;
  ui: UI;
  maxLength: number;
  numberOnly?: boolean;
  onAlt?: (value: string) => void;
  altLabel?: string;
};

export function Editor({
  initial,
  placeholder,
  multiline,
  onSubmit,
  ui,
  maxLength,
  numberOnly,
  onAlt,
  altLabel = 'SEARCH',
}: EditorProps) {
  const [value, setValue] = useState(initial);
  const s = ui.scale;
  const clean = (text: string) => (numberOnly ? text.replace(/\D/g, '') : text);
  useEffect(() => {
    setValue(initial);
  }, [initial, placeholder]);

  function change(text: string) {
    // Some physical keyboards insert control characters instead of IME actions.
    if (text.length === value.length + 1) {
      let i = 0;
      while (i < value.length && text[i] === value[i]) i++;
      if (text.slice(i + 1) === value.slice(i)) {
        if (text[i] === '\n' || text[i] === '\r') return onSubmit(value);
        if (text[i] === '\t' && onAlt) return onAlt(value);
      }
    }
    setValue(clean(text));
  }

  return (
    <View
      style={{
        flexDirection: 'row',
        height: (multiline ? 124 : 44) * s,
        flexShrink: multiline ? 1 : 0,
        minHeight: 44 * s,
        borderColor: ui.rule,
        borderWidth: 1,
        backgroundColor: ui.bg,
      }}
    >
      <TextInput
        autoFocus
        accessibilityLabel={placeholder}
        value={value}
        placeholder={placeholder}
        placeholderTextColor={ui.muted}
        cursorColor={ui.accent}
        underlineColorAndroid="transparent"
        allowFontScaling={false}
        maxLength={maxLength}
        multiline={multiline}
        keyboardType={numberOnly ? 'number-pad' : 'default'}
        autoCapitalize="none"
        autoComplete="off"
        autoCorrect={false}
        submitBehavior="submit"
        returnKeyType="done"
        onChangeText={change}
        onKeyPress={(e) => {
          if (e.nativeEvent.key === 'Tab') onAlt?.(value);
        }}
        onSubmitEditing={(e) => onSubmit(clean(e.nativeEvent.text))}
        style={{
          flex: 1,
          fontFamily: ui.font,
          color: ui.fg,
          fontSize: (ui.fontId === 'vt323' ? 22 : 15) * s,
          textAlignVertical: multiline ? 'top' : 'center',
          padding: 8 * s,
        }}
      />
      {onAlt && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={altLabel}
          onPress={() => onAlt(value)}
          style={({ pressed }) => ({
            justifyContent: 'center',
            alignItems: 'center',
            paddingHorizontal: 7 * s,
            borderLeftWidth: 1,
            borderLeftColor: ui.rule,
            opacity: pressed ? 0.75 : 1,
          })}
        >
          <Text
            allowFontScaling={false}
            numberOfLines={1}
            style={{
              fontFamily: ui.font,
              color: ui.fg,
              fontSize: (ui.fontId === 'vt323' ? 19 : 13) * s,
            }}
          >
            {altLabel}
          </Text>
        </Pressable>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={onAlt && altLabel === 'SEARCH' ? 'Use typed title' : 'Submit'}
        onPress={() => onSubmit(value)}
        style={({ pressed }) => ({
          justifyContent: 'center',
          alignItems: 'center',
          width: 64 * s,
          backgroundColor: ui.focus,
          opacity: pressed ? 0.75 : 1,
        })}
      >
        <Text
          allowFontScaling={false}
          style={{
            fontFamily: ui.font,
            color: ui.selected,
            fontSize: (ui.fontId === 'vt323' ? 20 : 14) * s,
          }}
        >
          {onAlt && altLabel === 'SEARCH' ? 'MANUAL' : 'Enter'}
        </Text>
      </Pressable>
    </View>
  );
}
