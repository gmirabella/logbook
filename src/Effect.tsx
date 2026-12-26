import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import type { UI } from './ui';

type Props = { kind: 'new' | 'finish' | 'drop'; ui: UI };

// Draw on a 56×30 grid. The one-pixel keyline keeps sprites legible over selected rows.
const ship =
  'M27 5h1v15h-1z M26 9v10h-6v-2h1v-2h1v-2h2v-2h1V9z M29 8v11h7v-2h-1v-2h-1v-2h-2v-2h-1V9h-1V8z M18 20h20v1h-1v1h-1v1h-2v1H22v-1h-2v-1h-1v-1h-1z';
const flag = 'M22 5h5v3h-5V7h1V6h-1z';
const portholes = 'M23 21h2v1h-2z M27 21h2v1h-2z M31 21h2v1h-2z';
const anchor =
  'M26 3h4v1h1v4h-1v1h-1v2h4v2h-4v7h2v-1h2v-2h-1v-1h4v4h-1v-1h-1v2h-2v1h-2v1h-1v1h-2v-1h-1v-1h-2v-1h-2v-2h-1v1h-1v-4h4v1h-1v2h2v1h2v-7h-4v-2h4V9h-1V8h-1V4h1z M27 5h2v2h-2z';
const stars =
  'M14 9h1v2h1v1h2v1h-2v1h-1v2h-1v-2h-1v-1h-2v-1h2v-1h1z M38 4h1v2h1v1h2v1h-2v1h-1v2h-1V9h-1V8h-2V7h2V6h1z M44 14h1v1h1v1h-1v1h-1v-1h-1v-1h1z';
const waves =
  'M7 25h5v1H7z M14 24h6v1h-6z M22 25h8v1h-8z M32 24h8v1h-8z M42 25h7v1h-7z M17 27h6v1h-6z M35 27h4v1h-4z';
const wake = 'M9 22h7v1H9z M14 20h2v1h-2z M7 21h1v1H7z';

export default function Effect({ kind, ui }: Props) {
  const reduced = useReducedMotion();
  const clock = useSharedValue(reduced ? 0.52 : 0);
  const unit = Math.min(120 / 56, 2 * ui.scale);
  const width = 56 * unit;
  const height = 30 * unit;

  useEffect(() => {
    if (reduced) return;
    clock.set(0);
    clock.set(
      withTiming(1, { duration: 860, easing: Easing.linear, reduceMotion: ReduceMotion.System }),
    );
    return () => cancelAnimation(clock);
  }, [clock, reduced, kind]);

  const fade = useAnimatedStyle(() => ({
    opacity: interpolate(clock.get(), [0, 0.13, 0.82, 1], [0, 1, 1, 0]),
  }));
  const motion = useAnimatedStyle(() => {
    const t = clock.get();
    const x = kind === 'new' ? (t - 0.5) * 21 : 0;
    const y =
      kind === 'drop'
        ? interpolate(t, [0, 0.2, 0.52, 1], [-2, -2, 5, 5])
        : interpolate(t, [0, 0.25, 0.5, 0.75, 1], [0, -1, 0, -1, 0]);
    return { transform: [{ translateX: x * unit }, { translateY: y * unit }] };
  });
  const sparkle = useAnimatedStyle(() => ({
    opacity: interpolate(clock.get(), [0, 0.15, 0.37, 0.7, 1], [0, 0, 1, 1, 0]),
    transform: [{ translateY: interpolate(clock.get(), [0, 0.18, 0.5, 1], [6, 6, 0, -2]) * unit }],
  }));

  const frame = { width, height, viewBox: '0 0 56 30' };
  const flash = ui.theme === 'mono' ? ui.fg : ui.pointer;
  const sprite = kind === 'drop' ? anchor : ship;
  const water = kind === 'drop' ? 'translate(0 -5)' : undefined;
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          position: 'absolute',
          left: '50%',
          marginLeft: -width / 2,
          bottom: 46 * ui.scale,
          width,
          height,
          zIndex: 100,
        },
        fade,
      ]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, motion]}>
        <Svg {...frame}>
          <Path d={sprite} fill={ui.bg} stroke={ui.bg} strokeWidth={2} fillRule="evenodd" />
          <Path d={sprite} fill={ui.fg} fillRule="evenodd" />
          {kind !== 'drop' && <Path d={flag} fill={flash} />}
          {kind !== 'drop' && <Path d={portholes} fill={ui.bg} />}
          {kind === 'new' && <Path d={wake} fill={ui.accent} />}
        </Svg>
      </Animated.View>
      <Svg {...frame} style={StyleSheet.absoluteFill}>
        <Path d={waves} transform={water} stroke={ui.bg} strokeWidth={1} fill={ui.bg} />
        <Path d={waves} transform={water} fill={ui.accent} />
      </Svg>
      {kind === 'finish' && (
        <Animated.View style={[StyleSheet.absoluteFill, sparkle]}>
          <Svg {...frame}>
            <Path d={stars} fill={ui.bg} stroke={ui.bg} strokeWidth={2} />
            <Path d={stars} fill={flash} />
          </Svg>
        </Animated.View>
      )}
    </Animated.View>
  );
}
