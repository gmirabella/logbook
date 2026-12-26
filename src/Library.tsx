import React, { useEffect, useRef } from 'react';
import { FlatList, Image, PanResponder, Pressable, Text, View, type TextStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { Title } from './data';
import type { UI } from './ui';

type Props = {
  titles: Title[];
  shelf: number;
  tab: number;
  index: number;
  onIndex: (i: number) => void;
  onTab: (i: number) => void;
  onOpen: (t: Title) => void;
  onKey: (key: string) => void;
  art: number;
  ui: UI;
};

const tiles: Record<string, string[]> = {
  play: [
    '..........###...',
    '.######..######.',
    '########.#######',
    '##....###.###.##',
    '##.....##.###.##',
    '##.....##.###.##',
    '##.....##.#.#.##',
    '##.....##.....##',
    '##.....##.....##',
    '##.....##.....##',
    '################',
    '################',
    '......####......',
    '.......##.......',
  ],
  fast: [
    '................',
    '.##.....##......',
    '.###....###.....',
    '..###....###....',
    '...###....###...',
    '....###....###..',
    '.....###....###.',
    '.....###....###.',
    '....###....###..',
    '...###....###...',
    '..###....###....',
    '.###....###.....',
    '.##.....##......',
    '................',
  ],
  watch: [
    '...##...........',
    '...####.........',
    '...######.......',
    '...########.....',
    '...##########...',
    '...############.',
    '...#############',
    '...#############',
    '...############.',
    '...##########...',
    '...########.....',
    '...######.......',
    '...####.........',
    '...##...........',
  ],
  list: [
    '................',
    '###..###########',
    '###..###########',
    '................',
    '................',
    '................',
    '###..###########',
    '###..###########',
    '................',
    '................',
    '................',
    '###..###########',
    '###..###########',
    '................',
  ],
  done: [
    '................',
    '.............##.',
    '............####',
    '...........####.',
    '..........####..',
    '.........####...',
    '.##.....####....',
    '####...####.....',
    '.####.####......',
    '..#######.......',
    '...#####........',
    '....###.........',
    '.....#..........',
    '................',
  ],
  drop: [
    '................',
    '..##........##..',
    '.####......####.',
    '..####....####..',
    '...####..####...',
    '....########....',
    '.....######.....',
    '.....######.....',
    '....########....',
    '...####..####...',
    '..####....####..',
    '.####......####.',
    '..##........##..',
    '................',
  ],
};

const icons: Record<string, string> = {};
for (const [id, rows] of Object.entries(tiles)) {
  let d = '';
  rows.forEach((row, y) => {
    for (const match of row.matchAll(/#+/g)) {
      d +=
        'M' +
        (match.index! + 1) +
        ' ' +
        (y + 2) +
        'h' +
        match[0].length +
        'v1h-' +
        match[0].length +
        'Z';
    }
  });
  icons[id] = d;
}

const two = (n: number) => String(n).padStart(2, '0');

function badge(t: Title, search: boolean) {
  if (search) return ['BOOK', 'AUDIOBOOK', 'FILM', 'TV SERIES'][t.type];
  if (t.type === 3) return 'S' + two(t.season) + ' E' + two(t.episode);
  if (t.type === 2) return '';
  if (t.status === 3) return t.type ? 'LISTENED' : 'READ';
  return t.type ? 'AUDIO' : 'BOOK';
}

export default function Library({
  titles,
  shelf,
  tab,
  index,
  onIndex,
  onTab,
  onOpen,
  onKey,
  art,
  ui,
}: Props) {
  const { scale: s, height: h, light, fg, bg, muted, accent, selected, focus } = ui;
  const compact = h < 360;
  const search = shelf === -1;
  const books = shelf < 2;
  const header = light ? (compact ? 82 : 105) : compact ? 60 : 69;
  const bar = light ? (compact ? 32 : 35) : compact ? 26 : 30;
  const strip = search ? 0 : compact ? 34 : 40;
  const footer = compact ? 34 : 38;
  const cap = light ? (compact ? 3 : h < 410 ? 4 : 5) : h < 371 ? 4 : h < 416 ? 5 : 6;
  const pageHeight = (h - 7 - header - strip - 8 - 5 - footer) * s;
  const rowHeight = pageHeight / cap;
  const pages = Array.from({ length: Math.ceil(titles.length / cap) }, (_, i) => i * cap);
  const pos = Math.max(0, Math.min(index, titles.length - 1));
  const page = Math.floor(pos / cap);
  const current = titles[pos];
  const list = useRef<FlatList<number>>(null);
  const touching = useRef(false);
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearPending = () => {
    if (pending.current) clearTimeout(pending.current);
  };

  useEffect(() => {
    if (current) list.current?.scrollToOffset({ offset: page * pageHeight, animated: false });
    touching.current = false;
    return clearPending;
  }, [page, pageHeight, shelf, tab, titles.length]);

  function settle(y: number, wheel = false) {
    clearPending();
    const distance = y - page * pageHeight;
    const nearest =
      wheel && Math.abs(distance) >= rowHeight / 3 && Math.abs(distance) < pageHeight / 2
        ? page + Math.sign(distance)
        : Math.round(y / pageHeight);
    const target = Math.min(pages.length - 1, Math.max(0, nearest));
    if (target !== page) onIndex(target * cap);
    list.current?.scrollToOffset({ offset: target * pageHeight, animated: false });
  }
  const swipe = PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, g) =>
      !search && Math.abs(g.dx) > 10 * s && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
    onPanResponderRelease: (_, g) => {
      if (Math.abs(g.dx) > 22 * s) onTab((tab + (g.dx < 0 ? 1 : 4)) % 5);
    },
  });

  const text = (size: number, color = fg, title = false): TextStyle => ({
    fontFamily: title ? ui.titleFont : ui.font,
    fontSize: size * s * (ui.fontId === 'vt323' ? 1.2 : 1),
    color,
    includeFontPadding: false,
  });
  const one = { allowFontScaling: false, numberOfLines: 1 } as const;
  const name = search ? 'Search' : ['Books', 'Books', 'Films', 'TV series'][shelf];
  const [shortcut, trail] = shelf === 2 ? ['V', 'TV'] : shelf === 3 ? ['C', 'Films'] : ['R', 'Find'];
  const labels = [
    books ? 'In progress' : 'Watching',
    'Fast lane',
    'General',
    books ? 'Finished' : 'Watched',
    'Dropped',
  ];
  const glyphs = [books ? 'play' : 'watch', 'fast', 'list', 'done', 'drop'];
  const heading = (
    <Text {...one} adjustsFontSizeToFit style={[text(light ? 18 : 24), { flex: 1 }]}>
      {light ? name.toUpperCase() : name.toLowerCase()}
    </Text>
  );
  const count = titles.length > 99 ? 11 : 13;
  const primary = !current
    ? ['Enter', search ? 'find' : 'add']
    : current.status === 0
      ? ['F', 'finish']
      : current.status < 3
        ? ['I', 'in progress']
        : ['Enter', 'open'];
  const commands = [
    search ? ['Esc', 'back'] : ['A D', 'tabs'],
    ['W S', 'move'],
    primary,
    ['N', 'new'],
    ['/', 'menu'],
  ];
  const keys: Record<string, string> = { 'A D': 'd', 'W S': 's', Esc: 'escape' };

  function row(t: Title, i: number) {
    const active = pos === i;
    const label = badge(t, search);
    const info = t.by || t.genre;
    const tagColor =
      active && light
        ? selected
        : t.type === 1
          ? ui.audio
          : t.type === 3
            ? accent
            : active
              ? selected
              : muted;
    return (
      <View key={t.id} style={{ height: rowHeight }}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: active }}
          onPress={() => {
            onIndex(i);
            onOpen(t);
          }}
          style={{
            height: Math.min(46 * s, rowHeight),
            backgroundColor: active ? focus : bg,
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 6 * s,
            gap: 9 * s,
          }}
        >
          {i % cap !== 0 && !active && pos !== i - 1 && (
            <View
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: s,
                backgroundColor: ui.rule,
                opacity: 0.43,
              }}
            />
          )}
          <View style={{ width: 8 * s }}>
            {active && (
              <Svg width={8 * s} height={12 * s} viewBox="0 0 8 12">
                <Path d="M0 0L8 6L0 12Z" fill={ui.pointer} />
              </Svg>
            )}
          </View>
          <View style={{ flex: 1, gap: s }}>
            <Text {...one} style={[text(14, active ? selected : fg, true), { lineHeight: 17 * s }]}>
              {t.title}
            </Text>
            {!!info && (
              <Text {...one} style={[text(12, active ? selected : muted), { lineHeight: 15 * s }]}>
                {info}
              </Text>
            )}
          </View>
          {!!label && (
            <Text {...one} style={text(11, tagColor)}>
              {label}
            </Text>
          )}
        </Pressable>
      </View>
    );
  }

  return (
    <View
      {...swipe.panHandlers}
      style={{
        width: ui.width * s,
        height: h * s,
        backgroundColor: bg,
        paddingTop: 7 * s,
        paddingHorizontal: 12 * s,
      }}
    >
      <View
        style={{
          height: header * s,
          flexDirection: light ? 'column' : 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <View style={{ width: light ? '100%' : 188 * s, height: light ? bar * s : header * s }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              height: bar * s,
              paddingRight: light ? 34 * s : 0,
            }}
          >
            <Pressable
              accessibilityRole="button"
              onPress={() => onKey('escape')}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                height: '100%',
                width: (light ? 62 : 58) * s,
                gap: 3 * s,
              }}
            >
              <Svg width={13 * s} height={13 * s} viewBox="0 0 16 16">
                <Path fill={fg} d="M7 1h2v2H7v2H5v2h10v2H5v2h2v2h2v2H7v-2H5v-2H3V9H1V7h2V5h2V3h2Z" />
              </Svg>
              <Text {...one} style={text(13)}>
                Back
              </Text>
            </Pressable>
            {light && heading}
            <Pressable
              accessibilityRole="button"
              onPress={() => onKey(shortcut.toLowerCase())}
              style={{
                width: (light ? 57 : 62) * s,
                height: '100%',
                alignItems: light ? 'center' : 'flex-start',
                justifyContent: 'center',
              }}
            >
              <Text {...one} style={text(12)}>
                <Text style={{ color: accent, textDecorationLine: 'underline' }}>{shortcut}</Text>{' '}
                {trail}
              </Text>
            </Pressable>
            <Text
              {...one}
              adjustsFontSizeToFit
              style={[text(count), { textAlign: 'right', width: (light ? 69 : 68) * s }]}
            >
              {two(current ? pos + 1 : 0)}
              <Text style={{ color: light ? fg : muted }}> / {two(titles.length)}</Text>
            </Text>
          </View>
          {!light && (
            <View style={{ flex: 1, alignItems: 'center', flexDirection: 'row' }}>{heading}</View>
          )}
        </View>
        <Image
          source={art}
          resizeMode="cover"
          fadeDuration={0}
          style={{ width: light ? '100%' : 136 * s, height: (light ? header - bar : 52) * s }}
        />
      </View>
      {!search && (
        <View
          style={{
            height: strip * s,
            borderBottomWidth: s,
            borderBottomColor: ui.rule,
            flexDirection: 'row',
            alignItems: 'center',
          }}
        >
          <Text {...one} adjustsFontSizeToFit style={[text(12, light ? fg : accent), { flex: 1 }]}>
            {labels[tab]}
          </Text>
          {glyphs.map((id, i) => (
            <Pressable
              key={id}
              accessibilityRole="tab"
              accessibilityLabel={labels[i]}
              accessibilityState={{ selected: tab === i }}
              onPress={() => onTab(i)}
              style={{
                width: 48 * s,
                height: '100%',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: i === tab ? focus : bg,
              }}
            >
              <Svg width={18 * s} height={18 * s} viewBox="0 0 18 18">
                <Path d={icons[id]} fill={i === tab ? (light ? selected : accent) : muted} />
              </Svg>
              {i === tab && (
                <View
                  style={{
                    position: 'absolute',
                    bottom: 0,
                    width: '100%',
                    height: 2 * s,
                    backgroundColor: accent,
                  }}
                />
              )}
            </Pressable>
          ))}
        </View>
      )}
      <View style={{ height: pageHeight, marginVertical: 4 * s }}>
        {current ? (
          <FlatList
            ref={list}
            data={pages}
            extraData={pos}
            keyExtractor={String}
            initialScrollIndex={page}
            snapToInterval={pageHeight}
            decelerationRate="fast"
            showsVerticalScrollIndicator={false}
            bounces={false}
            overScrollMode="never"
            getItemLayout={(_, i) => ({ index: i, length: pageHeight, offset: i * pageHeight })}
            onScrollBeginDrag={() => {
              touching.current = true;
              clearPending();
            }}
            onMomentumScrollBegin={() => {
              touching.current = true;
              clearPending();
            }}
            scrollEventThrottle={32}
            onScroll={(e) => {
              // A hardware wheel can deliver offsets without a drag or momentum event.
              if (touching.current) return;
              const y = e.nativeEvent.contentOffset.y;
              clearPending();
              if (Math.abs(y - page * pageHeight) > 1)
                pending.current = setTimeout(() => settle(y, true), 160);
            }}
            onScrollEndDrag={(e) => {
              touching.current = false;
              const y = e.nativeEvent.contentOffset.y;
              clearPending();
              pending.current = setTimeout(() => settle(y), 130);
            }}
            onMomentumScrollEnd={(e) => {
              touching.current = false;
              settle(e.nativeEvent.contentOffset.y);
            }}
            renderItem={({ item: start }) => (
              <View style={{ height: pageHeight }}>
                {titles.slice(start, start + cap).map((t, i) => row(t, start + i))}
              </View>
            )}
          />
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={() => onKey(search ? 'r' : 'n')}
            style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
          >
            <Text {...one} style={text(15)}>
              {search ? 'R New search' : 'N New title'}
            </Text>
          </Pressable>
        )}
      </View>
      <View
        style={{
          marginTop: 5 * s,
          marginHorizontal: -12 * s,
          paddingHorizontal: 12 * s,
          height: footer * s,
          backgroundColor: ui.rail,
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'space-between',
          gap: 5 * s,
        }}
      >
        {commands.map(([k, label]) => (
          <Pressable
            key={k}
            accessibilityRole="button"
            onPress={() => onKey(keys[k] || k.toLowerCase())}
            style={{ height: '100%', flexShrink: 1, justifyContent: 'center' }}
          >
            <Text {...one} adjustsFontSizeToFit style={text(11, ui.legend)}>
              <Text style={[text(12, light ? selected : bg), { textDecorationLine: 'underline' }]}>
                {k}
              </Text>{' '}
              {label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
