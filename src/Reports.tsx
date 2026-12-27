import React, { useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type TextStyle,
} from 'react-native';
import type { UI } from './ui';
import { Keyboard } from './input';
import config from './reportConfig';

type Stage = 'disabled' | 'title' | 'description' | 'review' | 'sending' | 'queued' | 'sent';
type Props = { ui: UI; onClose: () => void };

export default function Reports({ ui, onClose }: Props) {
  const { scale: s, bg, fg, muted, accent, rule } = ui;
  const [stage, setStage] = useState<Stage>(config.url.trim() ? 'title' : 'disabled');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [issue, setIssue] = useState(0);
  const [error, setError] = useState('');
  const request = useRef<AbortController | null>(null);
  const preview = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const offset = useRef(0);
  const isTitle = stage === 'title';
  const editing = isTitle || stage === 'description';
  const limit = isTitle ? 100 : 1500;
  const field = isTitle ? title : description;
  const font = (size: number, color = fg): TextStyle => ({
    fontFamily: ui.font,
    includeFontPadding: false,
    color,
    fontSize: s * size * (ui.fontId === 'vt323' ? 1.24 : 1),
  });

  function move(next: Stage) {
    setError('');
    setStage(next);
  }
  function back() {
    if (stage === 'review') move('description');
    else if (stage === 'description') move('title');
    else onClose();
  }
  // The host also listens to Android Back. Install this screen's handler last.
  useEffect(() => {
    let sub: ReturnType<typeof BackHandler.addEventListener> | undefined;
    const timer = setTimeout(() => {
      sub = BackHandler.addEventListener('hardwareBackPress', () => {
        back();
        return true;
      });
    }, 0);
    return () => {
      clearTimeout(timer);
      sub?.remove();
    };
  }, [stage, onClose]);
  useEffect(
    () => () => {
      request.current?.abort();
      request.current = null;
    },
    [],
  );

  function advance(value: string) {
    if (!value.trim()) return setError(isTitle ? 'Enter a title.' : 'Describe what happened.');
    if (value.length > limit) return setError('Use up to ' + limit + ' characters.');
    if (isTitle) setTitle(value.trim());
    else setDescription(value.trim());
    offset.current = 0;
    move(isTitle ? 'description' : 'review');
  }

  async function send() {
    if (stage !== 'review' || request.current || !config.url.trim()) return;
    const controller = new AbortController();
    request.current = controller;
    const timeout = setTimeout(() => controller.abort(), 52000);
    move('sending');
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (config.key) headers.Authorization = 'Bearer ' + config.key;
      const response = await fetch(config.url, {
        method: 'POST',
        headers,
        body: JSON.stringify({ title, description }),
        signal: controller.signal,
      });
      if (request.current !== controller) return;
      if (!response.ok) {
        setError(
          response.status === 429
            ? 'Too many reports. Try again later.'
            : 'Report rejected. Review and retry.',
        );
        setStage('review');
        return;
      }
      const result: unknown = await response.json();
      if (request.current !== controller) return;
      if (
        response.status === 202 &&
        result &&
        typeof result === 'object' &&
        'queued' in result &&
        result.queued === true
      ) {
        setStage('queued');
        return;
      }
      const n = result && typeof result === 'object' && 'number' in result ? result.number : null;
      if (typeof n !== 'number' || !Number.isSafeInteger(n) || n <= 0)
        throw new Error('Unconfirmed issue');
      setIssue(n);
      setStage('sent');
    } catch {
      if (request.current !== controller) return;
      setError('Delivery unconfirmed. Your text is still here.');
      setStage('review');
    } finally {
      clearTimeout(timeout);
      if (request.current === controller) request.current = null;
    }
  }

  function keypress(key: string) {
    const k = key.toLowerCase();
    if (k === 'escape' || k === 'backspace' || k === 'n') return back();
    if (stage === 'review') {
      if (k === 'y') void send();
      if (k === 'e') move('title');
      if (k === 'w' || k === 's') {
        preview.current?.scrollTo({
          y: Math.max(0, offset.current + (k === 's' ? 1 : -1) * 55 * s),
          animated: false,
        });
      }
    } else if (k === 'enter' && stage !== 'sending') onClose();
  }

  function button(label: string, press: () => void) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={press}
        style={({ pressed }) => ({
          justifyContent: 'center',
          height: '100%',
          opacity: pressed ? 0.6 : 1,
        })}
      >
        <Text allowFontScaling={false} numberOfLines={1} style={font(13, ui.legend)}>
          {label}
        </Text>
      </Pressable>
    );
  }

  return (
    <View
      style={{
        width: ui.width * s,
        height: ui.height * s,
        backgroundColor: bg,
        paddingHorizontal: 12 * s,
        paddingTop: 7 * s,
      }}
    >
      <Keyboard enabled={!editing} onKey={keypress} />
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: 35 * s,
          borderBottomWidth: s,
          borderColor: rule,
        }}
      >
        <Pressable
          accessibilityRole="button"
          onPress={back}
          style={{ justifyContent: 'center', height: '100%' }}
        >
          <Text allowFontScaling={false} style={font(14)}>
            &lt; Back
          </Text>
        </Pressable>
        <Text allowFontScaling={false} style={font(16)}>
          REPORT AN ISSUE
        </Text>
      </View>
      <View style={{ flex: 1, paddingVertical: 9 * s, gap: 7 * s }}>
        {stage === 'disabled' ? (
          <Text allowFontScaling={false} style={font(15)}>
            Reports are disabled in this build.
          </Text>
        ) : stage === 'queued' ? (
          <>
            <Text
              accessibilityLiveRegion="polite"
              allowFontScaling={false}
              style={font(18, accent)}
            >
              Report received
            </Text>
            <Text allowFontScaling={false} style={font(13)}>
              Your report is queued for publication on gmirabella/logbook. You can close this
              screen.
            </Text>
          </>
        ) : stage === 'sent' ? (
          <>
            <Text allowFontScaling={false} style={font(20, accent)}>
              Issue #{issue} published
            </Text>
            <Text allowFontScaling={false} selectable style={font(13)}>
              github.com/gmirabella/logbook/issues/{issue}
            </Text>
          </>
        ) : stage === 'sending' ? (
          <Text accessibilityLiveRegion="polite" allowFontScaling={false} style={font(16)}>
            Sending report...
          </Text>
        ) : (
          <>
            <Text allowFontScaling={false} style={font(13, accent)}>
              Public issue · gmirabella/logbook
            </Text>
            <Text allowFontScaling={false} style={font(12, muted)}>
              Anyone on GitHub can read your title and description. Leave out personal details.
            </Text>
            {editing ? (
              <>
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <Text allowFontScaling={false} style={font(15)}>
                    {isTitle ? '1 / 2   Title' : '2 / 2   Description'}
                  </Text>
                  <Text allowFontScaling={false} style={font(12, muted)}>
                    {field.length}/{limit}
                  </Text>
                </View>
                <TextInput
                  key={stage}
                  autoFocus
                  autoCorrect={false}
                  autoComplete="off"
                  allowFontScaling={false}
                  accessibilityLabel={isTitle ? 'Issue title' : 'Issue description'}
                  placeholder={
                    isTitle ? 'What went wrong?' : 'What happened? How can we reproduce it?'
                  }
                  multiline={!isTitle}
                  maxLength={limit}
                  value={field}
                  onChangeText={(value) => {
                    if (value === field + '\n' || value === field + '\r') return advance(field);
                    setError('');
                    if (isTitle) setTitle(value);
                    else setDescription(value);
                  }}
                  onSubmitEditing={(e) => advance(e.nativeEvent.text)}
                  submitBehavior="submit"
                  returnKeyType={isTitle ? 'next' : 'done'}
                  cursorColor={accent}
                  placeholderTextColor={muted}
                  underlineColorAndroid="transparent"
                  style={[
                    font(15),
                    {
                      borderColor: rule,
                      borderWidth: s,
                      padding: 8 * s,
                      minHeight: 44 * s,
                      flex: isTitle ? 0 : 1,
                      textAlignVertical: isTitle ? 'center' : 'top',
                    },
                  ]}
                />
              </>
            ) : (
              <ScrollView
                ref={preview}
                style={{ flex: 1, borderTopColor: rule, borderTopWidth: s }}
                scrollEventThrottle={16}
                onScroll={(e) => {
                  offset.current = e.nativeEvent.contentOffset.y;
                }}
              >
                <Text allowFontScaling={false} style={[font(15), { marginVertical: 5 * s }]}>
                  {title}
                </Text>
                <Text allowFontScaling={false} style={font(13, muted)}>
                  {description}
                </Text>
              </ScrollView>
            )}
            {!!error && (
              <Text
                accessibilityLiveRegion="polite"
                allowFontScaling={false}
                style={font(12, ui.audio)}
              >
                {error}
              </Text>
            )}
          </>
        )}
      </View>
      <View
        style={{
          height: 38 * s,
          marginHorizontal: -12 * s,
          paddingHorizontal: 12 * s,
          backgroundColor: ui.rail,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        {editing ? (
          <>
            {button('Cancel', onClose)}
            {button(isTitle ? 'Enter Next' : 'Enter Review', () => advance(field))}
          </>
        ) : stage === 'review' ? (
          <>
            {button('E Edit', () => move('title'))}
            {button('W S Read', () => keypress('s'))}
            {button(error ? 'Y Retry' : 'Y Publish', () => void send())}
          </>
        ) : stage === 'sending' ? null : (
          button('Enter Close', onClose)
        )}
      </View>
    </View>
  );
}
