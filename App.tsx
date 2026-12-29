// @refresh reset
// The console holds a Journal instance. Reload it when its methods change in development.
import React, { useEffect, useReducer, useState, type ReactNode } from 'react';
import {
  AppState,
  BackHandler,
  Linking,
  Pressable,
  Text,
  View,
  useWindowDimensions,
  type TextStyle,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ShortcutView } from './src/shortcutView';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { fonts, styleFor, themes, typefaces } from './src/ui';
import { Journal, goalNames, states, shelves } from './src/journal';
import { emptyDB, rollPeriods, type Title } from './src/data';
import Library from './src/Library';
import { Editor, Keyboard } from './src/input';
import { Banner, Artwork } from './src/Banner';
import Cover from './src/Cover';
import Reports from './src/Reports';
import reportConfig from './src/reportConfig';
import Effect from './src/Effect';

type Run = () => void;
type Choice = {
  key: string;
  label: string;
  run: Run;
  sub?: string;
  colors?: string[];
  progress?: number;
  hint?: string;
  face?: string;
};
type Hint = [string, string];
type Field = Omit<React.ComponentProps<typeof Editor>, 'ui'>;

export default function App() {
  return (
    <SafeAreaProvider>
      {ShortcutView ? (
        <Console />
      ) : (
        <KeyboardProvider preload={false}>
          <Console />
        </KeyboardProvider>
      )}
    </SafeAreaProvider>
  );
}

export function Console() {
  const [j] = useState(() => new Journal());
  const [loaded, fontError] = useFonts(typefaces);
  const [, refresh] = useReducer((x) => x + 1, 0);
  const { width, height } = useWindowDimensions(),
    insets = useSafeAreaInsets();
  const { state, db, screen } = j;
  const ui = styleFor(
    state.theme,
    state.font,
    width - insets.left - insets.right,
    height - insets.top - insets.bottom,
    loaded,
  );
  const { scale: s, fg, bg, rule, accent, muted, focus, selected } = ui;
  const compact = ui.height < 360;
  useEffect(() => {
    j.update = refresh;
    void j.init();
    const back = BackHandler.addEventListener('hardwareBackPress', () =>
      j.screen === 'report' ? false : j.back(),
    );
    let wasAway = false;
    const sub = AppState.addEventListener('change', (value) => {
      if (!j.db.name || j.screen === 'samples') return;
      if (value === 'active') {
        rollPeriods(j.db);
        if (wasAway) j.rotateScenes();
        wasAway = false;
        j.update();
      } else {
        // Android file pickers also put the activity in the background.
        if (value === 'background') wasAway = !j.busy;
        j.save();
      }
    });
    return () => {
      j.update = () => {};
      j.destroy();
      sub.remove();
      back.remove();
    };
  }, [j]);
  const text = (size = 14, color = fg, font = ui.font): TextStyle => ({
    fontFamily: font,
    color,
    fontSize: s * size * (font === 'vt323' ? 1.26 : 1),
    includeFontPadding: false,
  });
  const line = {
    allowFontScaling: false,
    numberOfLines: 1,
    adjustsFontSizeToFit: true,
    minimumFontScale: 0.78,
  } as const;
  let heading = '',
    description = '',
    body: ReactNode = null,
    field: Field | undefined;
  let hints: Hint[] = [
    ['W S', 'Move'],
    ['Enter', 'Choose'],
  ];
  const actions: Record<string, Run> = {};
  const rows: Choice[] = [];
  const option = (key: string, label: string, run: Run, extra: Partial<Choice> = {}) => {
    rows.push({ key, label, run, ...extra });
    if (key) actions[key.toLowerCase()] = run;
  };
  const input = (
    placeholder: string,
    initial: string,
    maxLength: number,
    onSubmit: (v: string) => void,
    other: Partial<Field> = {},
  ) => {
    field = { placeholder, initial, maxLength, onSubmit, ...other };
    hints = [['Enter', 'Confirm']];
  };
  const mast = (i: number, h: number) => (
    <Banner index={i} width={336 * s} height={h * s} theme={ui.theme} />
  );
  const profile = () => {
    rollPeriods(db);
    j.panel('profile');
  };
  const titleScreen = (t: Title) => {
    j.item = t;
    j.go('detail');
  };
  const provider = ['Open Library', 'Open Library', 'Wikidata', 'TVmaze'][j.type];
  const main = screen === 'library' || screen === 'home';
  if (main) {
    Object.assign(actions, {
      z: () => j.open(0),
      x: () => j.open(state.video),
      c: () => j.open(2),
      v: () => j.open(3),
      h: () => j.home(),
      p: profile,
      r: () => j.panel('query'),
      n: () => j.add(screen === 'home' ? (j.cursor === 1 ? state.video : 0) : Math.max(0, j.shelf)),
      t: () => j.panel('themes', state.theme),
      k: () => j.panel('fonts', state.font),
      '/': () => j.panel('command'),
      '?': () => j.panel('help'),
    });
  }
  let mainScreen: ReactNode = null;
  switch (screen) {
    case 'loading':
      heading = 'Logbook';
      break;
    case 'recover':
      heading = 'Local save unavailable';
      description = 'Your files have been kept. Try reading them again.';
      option('R', 'Retry', () => void j.init());
      break;
    case 'intro':
      heading = 'LOGBOOK';
      body = mast(j.bannerFor(0), 76);
      input('Your name', db.name, 12, (value) => {
        if (!value.trim()) return j.notify('Enter your name');
        db.name = value.trim();
        j.go('samples');
      });
      break;
    case 'samples': {
      heading = db.name;
      body = mast(j.bannerFor(0), 76);
      const start = (sample: boolean) => {
        state.db = emptyDB(db.name, sample);
        j.home();
        j.save();
      };
      option('1', 'Sample titles', () => start(true));
      option('2', 'Empty logbook', () => start(false));
      break;
    }
    case 'home':
      heading = 'LOGBOOK';
      body = mast(j.bannerFor('home'), compact ? 55 : 78);
      option('Z', 'Books', actions.z);
      option('X', 'Films & TV', actions.x);
      option('B', 'Import / Export', () => j.panel('transfer'));
      if (reportConfig.url) option('G', 'Give feedback', () => j.panel('report'));
      hints = [
        ['N', 'New'],
        ['R', 'Find'],
        ['P', 'Profile'],
        ['/', 'Commands'],
        ['?', 'Keys'],
      ];
      break;
    case 'library': {
      const titles = j.titles,
        idx = j.index,
        current = titles[idx];
      const move = (d: number) => {
        if (titles.length) j.choose((idx + d + titles.length) % titles.length);
      };
      actions.w = () => move(-1);
      actions.s = () => move(1);
      actions.a = () => j.tabTo((j.tab + 4) % 5);
      actions.d = () => j.tabTo((j.tab + 1) % 5);
      actions.enter = current ? () => titleScreen(current) : j.shelf < 0 ? actions.r : actions.n;
      if (current?.status === 1 || current?.status === 2) actions.i = () => j.status(current, 0);
      if (current && current.status < 3) actions.f = () => j.status(current, 3);
      mainScreen = (
        <Library
          ui={ui}
          titles={titles}
          shelf={j.shelf}
          tab={j.tab}
          index={idx}
          onIndex={(i) => j.choose(i)}
          onTab={(i) => j.tabTo(i)}
          onOpen={(t) => {
            j.choose(titles.indexOf(t));
            titleScreen(t);
          }}
          onKey={(key) => dispatch(key)}
          art={j.bannerFor()}
        />
      );
      break;
    }
    case 'query':
      heading = 'Find in Logbook';
      body = mast(j.bannerFor(-1), 76);
      input('Title, author or note', j.search || '', 100, (v) => {
        if (v.trim()) j.command('find ' + v);
      });
      hints = [['Enter', 'Find in Logbook']];
      break;
    case 'new':
      heading = 'New ' + ['book', 'audiobook', 'film', 'TV series'][j.type];
      body = mast(j.bannerFor(j.type), 72);
      input('Title', j.term, 120, (v) => j.manual(v), {
        onAlt: (v) => void j.catalog(v),
      });
      description = 'Type a title to search ' + provider + '.';
      hints = [
        ['Tab', 'Search online'],
        ['Enter', 'Manual'],
      ];
      break;
    case 'editTitle': {
      const { title, by } = j.draft;
      const split = !by && title.includes(',');
      heading = 'Edit title';
      input(
        'Title',
        title,
        Math.max(120, title.length),
        (value) => j.reviewTitle(value),
        split ? { altLabel: 'SPLIT', onAlt: (value) => j.reviewTitle(value, true) } : {},
      );
      hints = [['Enter', 'Next']];
      if (split) hints.unshift(['Tab', 'Split at last comma']);
      break;
    }
    case 'credit':
    case 'editCredit': {
      const editing = screen === 'editCredit';
      const type = editing ? j.item.type : j.type;
      const label = type < 2 ? 'Author' : type === 2 ? 'Director' : 'Creator';
      const by = editing ? j.draft.by : (j.manualBy ?? '');
      heading = label + ' (optional)';
      description = editing ? j.draft.title : j.term;
      input(label, by, Math.max(120, by.length), (value) =>
        editing ? j.saveTitle(value) : j.configure(j.term, value),
      );
      hints = [['Enter', editing ? 'Save changes' : 'Continue']];
      break;
    }
    case 'searching':
      heading = 'Searching…';
      hints = [['Esc', 'Back']];
      break;
    case 'matches': {
      heading = provider;
      description = !j.matches.length
        ? 'No results'
        : j.type < 2
          ? 'Pick a title, then choose Book or Audio.'
          : 'Pick a title, then choose a list.';
      j.matches.forEach((r) =>
        option('', r.title, () => j.configure(r.title, r.by, r.art), { sub: r.by }),
      );
      option('M', 'Use typed title', () => j.manual(j.term));
      option('R', 'Edit search', () => j.go('new'));
      if (j.type === 3)
        body = (
          <Pressable
            onPress={() => void Linking.openURL('https://www.tvmaze.com/').catch(() => {})}
          >
            <Text {...line} style={text(12, accent)}>
              TVmaze · CC BY-SA
            </Text>
          </Pressable>
        );
      hints = [
        ['W S', 'Move'],
        ['R', 'Edit'],
        ['M', 'Manual'],
        ['Enter', 'Choose'],
      ];
      break;
    }
    case 'config': {
      const t = j.draft;
      heading = j.editing ? 'Move' : shelves[t.type];
      description = [t.title, t.by].filter(Boolean).join('\n');
      const set = (key: 'type' | 'status', value: number) => () => {
        t[key] = value;
        j.update();
      };
      const group = (entries: [string, string, number][], prop: 'type' | 'status') => (
        <View style={{ flexDirection: 'row', borderWidth: 1, borderColor: rule }}>
          {entries.map(([key, label, id]) => {
            const active = t[prop] === id;
            const run = (actions[key.toLowerCase()] = set(prop, id));
            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={run}
                style={{
                  flex: 1,
                  height: 45 * s,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: active ? focus : bg,
                }}
              >
                <Text {...line} style={text(14, active ? selected : fg)}>
                  {key} {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      );
      body = (
        <View style={{ gap: 14 * s, marginTop: s * 5 }}>
          {group(
            [
              ['L', 'Fast lane', 1],
              ['G', 'General', 2],
            ],
            'status',
          )}
          {t.type < 2 &&
            group(
              [
                ['B', 'Book', 0],
                ['A', 'Audio', 1],
              ],
              'type',
            )}
        </View>
      );
      actions.enter = () => j.commit();
      hints = [
        ['Esc', 'Back'],
        ['Enter', 'Save'],
      ];
      if (!j.editing) {
        actions.i = () => j.commit(true);
        hints.splice(1, 0, ['I', 'Start now']);
      }
      break;
    }
    case 'detail':
    case 'remove': {
      const t = j.item,
        tv = t.type === 3,
        removing = screen === 'remove',
        kind = ['book', 'audiobook', 'film', 'TV series'][t.type];
      heading = removing ? 'Remove ' + kind : shelves[t.type];
      body = (
        <View style={{ gap: 6 * s }}>
          <View style={{ minHeight: 60 * s, flexDirection: 'row', alignItems: 'center' }}>
            <Cover theme={ui.theme} key={t.id} item={t} s={s} />
            <View style={{ flex: 1 }}>
              <Text allowFontScaling={false} numberOfLines={2} style={text(17)}>
                {t.title}
              </Text>
              {!!t.by && (
                <Text {...line} style={text(12, muted)}>
                  {t.by}
                </Text>
              )}
            </View>
          </View>
          {removing ? (
            <View style={{ borderTopWidth: 1, borderColor: rule, paddingTop: 12 * s, gap: 6 * s }}>
              <Text allowFontScaling={false} style={text(15)}>
                Delete this {kind}
                {t.note ? ' and its note' : ''}?
              </Text>
              <Text allowFontScaling={false} style={text(13, muted)}>
                {tv ? 'All seasons and bookmarks will be removed. ' : ''}
                This action can’t be undone.
              </Text>
            </View>
          ) : (
            <Text {...line} style={text(13, accent)}>
              {states[t.status]}
              {tv ? '   S' + t.season + ' E' + t.episode : ''}
            </Text>
          )}
        </View>
      );
      if (removing) {
        option('N', 'Keep ' + kind, () => j.back());
        option('Y', 'Delete permanently', () => j.confirmRemoval(t));
        actions.back = () => j.back();
        hints = [
          ['Back', 'Cancel'],
          ['Y', 'Delete'],
        ];
        break;
      }
      const next = () => {
        if (t.status === 3) {
          t.season++;
          t.episode = 0;
        }
        t.episode++;
        t.status = t.done.includes(t.season) ? 3 : 0;
        j.save();
        j.update();
      };
      if (t.type < 2 || t.status >= 3) {
        option('N', t.note ? 'Read note' : 'Add note', () => j.go(t.note ? 'read' : 'note'));
      }
      if (t.status >= 3) {
        if (tv && t.status === 3) option('E', 'Next season', next);
        option('U', 'Reopen', () => j.status(t, t.previousStatus ?? 0));
      } else {
        if (t.status !== 0) option('I', 'Start now', () => j.status(t, 0));
        if (tv && t.status === 0) {
          option('E', 'Next episode', next);
          option('B', 'Bookmark', () => j.go('bookmark'));
        }
        option('F', tv ? 'Finish season' : 'Finish', () => j.status(t, 3));
        option('X', 'Drop', () => j.status(t, 4));
        if (t.status !== 0)
          option('M', 'Move', () => {
            j.editing = true;
            j.draft = { ...t };
            j.go('config');
          });
      }
      option(
        'T',
        t.type < 2 ? 'Edit title & author' : tv ? 'Edit title & creator' : 'Edit title & director',
        () => j.editTitle(),
      );
      option('R', 'Remove ' + kind, () => j.go('remove'));
      break;
    }
    case 'bookmark': {
      const t = j.item;
      heading = 'TV bookmark';
      description = 'Season.Episode';
      input('Season.Episode', t.season + '.' + t.episode, 8, (v) => {
        const m = v.trim().match(/^([1-9]\d{0,2})[., ](\d{1,4})$/);
        if (!m) return j.notify('Use season.episode');
        t.season = +m[1];
        t.episode = +m[2];
        t.status = t.done.includes(t.season) ? 3 : 0;
        j.select(t, true);
      });
      break;
    }
    case 'note':
      heading = 'Note';
      description = j.item.title;
      input(
        'Note',
        j.item.note,
        Math.max(320, j.item.note.length),
        (v) => {
          j.item.note = v.trim();
          j.item.noteUpdatedAt = new Date().toISOString();
          j.save();
          j.go('detail');
        },
        { multiline: true },
      );
      hints = [['Enter', 'Save note']];
      break;
    case 'read': {
      heading = 'Note';
      const pages = j.item.note.match(/[\s\S]{1,140}/g) || [''];
      const flip = (i: number) => {
        j.cursor = (j.cursor + pages.length + i) % pages.length;
        j.update();
      };
      description = j.item.title;
      body = (
        <Text allowFontScaling={false} numberOfLines={7} style={text(14)}>
          {pages[j.cursor]}
        </Text>
      );
      actions.a = () => flip(-1);
      actions.d = () => flip(1);
      actions.enter = () => j.go('note');
      hints = [
        ['A D', 'Page'],
        ['Enter', 'Edit'],
      ];
      break;
    }
    case 'profile': {
      const period = j.period;
      heading = new Date().toLocaleDateString(
        'en-US',
        period ? { year: 'numeric' } : { month: 'long', year: 'numeric' },
      );
      body = (
        <View style={{ flexDirection: 'row', gap: 12 * s }}>
          {['Month', 'Year'].map((v, i) => (
            <Pressable
              key={v}
              onPress={() => {
                j.period = i;
                j.update();
              }}
            >
              <Text
                {...line}
                style={{
                  ...text(14, period === i ? fg : muted),
                  textDecorationLine: i === period ? 'underline' : 'none',
                }}
              >
                {v}
              </Text>
            </Pressable>
          ))}
        </View>
      );
      actions.a = actions.d = () => {
        j.period = 1 - j.period;
        j.update();
      };
      goalNames.forEach((v, i) => {
        const count = db.counts[period][i],
          goal = db.goals[period][i];
        option(
          '',
          v,
          () => {
            j.goal = i;
            j.go('target');
          },
          { hint: count + ' / ' + (goal || 'Off'), progress: goal ? Math.min(1, count / goal) : 0 },
        );
      });
      hints = [
        ['A D', 'Period'],
        ['W S', 'Move'],
        ['Enter', 'Edit'],
      ];
      break;
    }
    case 'target':
      heading = goalNames[j.goal];
      description = (j.period ? 'Annual' : 'Monthly') + ' target · 0 = off';
      input(
        'Target',
        String(db.goals[j.period][j.goal]),
        3,
        (v) => {
          if (!/^\d{1,3}$/.test(v)) return j.notify('Use a number from 0 to 999');
          db.goals[j.period][j.goal] = Number(v);
          j.save();
          j.go('profile', j.goal);
        },
        { numberOnly: true },
      );
      break;
    case 'themes':
    case 'fonts': {
      const color = screen === 'themes';
      heading = color ? 'Theme' : 'Font';
      (color ? themes : fonts).forEach(([id, label], i) =>
        option(
          String(i + 1),
          label,
          () => {
            state[color ? 'theme' : 'font'] = i;
            j.save();
            j.go(j.parent);
          },
          {
            hint: (color ? state.theme : state.font) === i ? '*' : '',
            colors: color ? [themes[i][2], themes[i][3], themes[i][12]] : undefined,
            face: color || !loaded ? undefined : id,
          },
        ),
      );
      break;
    }
    case 'transfer':
      heading = 'Import / Export';
      option('I', 'Import CSV', () => j.go('import'), { sub: 'Goodreads or Logbook' });
      option('E', 'Export CSV', () => j.go('export'), { sub: 'All lists and notes' });
      break;
    case 'import':
    case 'export': {
      const importing = screen === 'import';
      heading = importing ? 'Import CSV' : 'Export CSV';
      description = importing
        ? 'Goodreads or Logbook · UTF-8 CSV\nTitle and Author · up to 5 MB'
        : db.titles.length + ' titles, notes and TV bookmarks.\nSave in a private folder.';
      option('', importing ? 'Choose file' : 'Save CSV', () => void j.transfer(importing));
      break;
    }
    case 'preview':
      heading = 'Import CSV';
      description = j.incoming.length + ' new · ' + j.skipped + ' skipped';
      option('', 'Import titles', () => {
        db.titles.push(...j.incoming);
        j.select(j.incoming[0]);
        j.incoming = [];
        j.notify('Titles imported');
      });
      option('', 'Cancel', () => j.back());
      break;
    case 'report':
      mainScreen = <Reports ui={ui} onClose={() => j.back()} />;
      break;
    case 'command':
      heading = 'Commands';
      description =
        '/add    /find    /profile    /home\n/import    /export    /report\n/theme    /font    /help';
      input('Command', '/', 150, (v) => j.command(v));
      hints = [['Enter', 'Run command']];
      break;
    case 'help':
      heading = 'Keys';
      description =
        'W S   Up/down    A D   Tabs\nZ Books   C Films   V TV   H Home\nN     New title  R     Find saved\nI     Start now  F     Finish\nEnter Details    X     Drop in details\nT     Theme      K     Font\n/     Commands   P     Goals';
      actions.enter = () => j.back();
      hints = [
        ['Esc', 'Back'],
        ['Enter', 'Close'],
      ];
      break;
  }
  const perPage = screen === 'matches' ? 4 : screen === 'detail' ? 7 : 6;
  const first = Math.floor(j.cursor / perPage) * perPage;
  if (rows.length) {
    actions.w = () => {
      j.cursor = (j.cursor + rows.length - 1) % rows.length;
      j.update();
    };
    actions.s = () => {
      j.cursor = (j.cursor + 1) % rows.length;
      j.update();
    };
    actions.enter = () => rows[j.cursor]?.run();
  }
  function dispatch(raw: string) {
    const k = raw.toLowerCase();
    if (['backspace', 'escape', 'esc'].includes(k)) {
      j.back();
      return;
    }
    if (j.screen !== screen) return;
    actions[k]?.();
  }
  const hintButton = ([key, label]: Hint, footer = false) => (
    <Pressable
      accessibilityRole="button"
      key={key}
      onPress={() => dispatch(key === 'W S' ? 's' : key === 'A D' ? 'd' : key)}
      style={{ justifyContent: 'center', height: '100%', flexShrink: 1 }}
    >
      <Text {...line} style={text(12, footer ? ui.legend : accent)}>
        <Text style={{ textDecorationLine: 'underline' }}>{key}</Text> {label}
      </Text>
    </Pressable>
  );
  const brand = screen === 'home' || screen === 'intro';
  const header = (
    <View
      style={{
        height: 36 * s,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 9 * s,
        paddingRight: brand ? 30 * s : 0,
      }}
    >
      {!brand && screen !== 'loading' && (
        <Pressable onPress={() => j.back()} style={{ height: '100%', justifyContent: 'center' }}>
          <Text {...line} style={text(13, accent)}>
            {'< Back'}
          </Text>
        </Pressable>
      )}
      <Text {...line} style={{ ...text(brand ? 23 : 16), flex: 1 }}>
        {heading}
      </Text>
      {brand && (
        <Artwork
          theme={ui.theme}
          source={require('./assets/icon.png')}
          width={32 * s}
          height={32 * s}
        />
      )}
    </View>
  );
  const menu = !!rows.length && (
    <View style={{ flex: 1, justifyContent: screen === 'profile' ? 'space-around' : 'center' }}>
      {rows
        .slice(first, first + perPage)
        .map(({ key, label, run, hint, sub, progress, colors, face }, i) => {
          const active = i + first === j.cursor,
            ink = active ? selected : fg;
          return (
            <Pressable
              key={i + first}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={run}
              style={{
                flex: 1,
                maxHeight: (screen === 'home' ? 39 : screen === 'profile' ? 61 : sub ? 54 : 45) * s,
                paddingHorizontal: 7 * s,
                justifyContent: 'center',
                backgroundColor: active ? focus : bg,
              }}
            >
              <View style={{ flexDirection: 'row', gap: 7 * s, alignItems: 'center' }}>
                <Text {...line} style={text(13, active ? ui.pointer : muted)}>
                  {active ? '>' : ' '}
                </Text>
                {!!key && (
                  <Text {...line} style={text(13, active ? selected : accent)}>
                    {key}
                  </Text>
                )}
                <View style={{ flex: 1 }}>
                  <Text {...line} style={text(14, ink, face)}>
                    {label}
                  </Text>
                  {!!sub && (
                    <Text {...line} style={text(11, active ? selected : muted)}>
                      {sub}
                    </Text>
                  )}
                </View>
                {colors?.map((color, n) => (
                  <View
                    key={n}
                    style={{
                      backgroundColor: color,
                      width: 14 * s,
                      height: 14 * s,
                      borderColor: rule,
                      borderWidth: 1,
                    }}
                  />
                ))}
                {!!hint && (
                  <Text {...line} style={text(12, ink)}>
                    {hint}
                  </Text>
                )}
              </View>
              {progress !== undefined && (
                <View style={{ marginTop: 8 * s, height: 5 * s, backgroundColor: rule }}>
                  <View
                    style={{
                      height: '100%',
                      backgroundColor: active ? selected : accent,
                      width: (progress * 100 + '%') as '100%',
                    }}
                  />
                </View>
              )}
            </Pressable>
          );
        })}
    </View>
  );
  const form = (
    <View style={{ flex: 1, paddingTop: 6 * s, paddingHorizontal: 12 * s, gap: 6 * s }}>
      {header}
      {!!description && (
        <Text
          allowFontScaling={false}
          numberOfLines={screen === 'help' ? 8 : 4}
          style={{
            ...text(screen === 'help' ? 12 : 13),
            lineHeight: (screen === 'help' ? 24 : 18) * s,
            flexShrink: 1,
          }}
        >
          {description}
        </Text>
      )}
      {body}
      {field && (
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <Editor key={screen} ui={ui} {...field} />
        </View>
      )}
      {menu}
      {!field && !rows.length && <View style={{ flex: 1 }} />}
      {screen === 'home' && (
        <View
          style={{
            height: 31 * s,
            borderTopWidth: 1,
            borderColor: rule,
            flexDirection: 'row',
            justifyContent: 'space-between',
          }}
        >
          {hintButton(['T', themes[state.theme][1]])}
          {hintButton(['K', fonts[state.font][1]])}
        </View>
      )}
      <View
        style={{
          flexDirection: 'row',
          height: 36 * s,
          paddingHorizontal: 12 * s,
          marginHorizontal: -12 * s,
          justifyContent: 'space-between',
          gap: 6 * s,
          backgroundColor: ui.rail,
        }}
      >
        {hints.map(([key, label]) =>
          field ? (
            <Text
              key={key}
              {...line}
              style={{ ...text(12, ui.legend), alignSelf: 'center', flexShrink: 1 }}
            >
              <Text style={{ textDecorationLine: 'underline' }}>{key}</Text> {label}
            </Text>
          ) : (
            hintButton([key, label], true)
          ),
        )}
      </View>
    </View>
  );
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: bg,
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
        paddingLeft: insets.left,
        paddingRight: insets.right,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <StatusBar style={ui.light ? 'dark' : 'light'} />
      <View
        style={{
          width: s * ui.width,
          height: s * ui.height,
          backgroundColor: bg,
          overflow: 'hidden',
        }}
      >
        {(loaded || fontError) && (mainScreen || form)}
        <Keyboard
          enabled={!field && screen !== 'report' && screen !== 'loading'}
          onKey={dispatch}
        />
        {j.event && <Effect key={j.event.id} kind={j.event.kind} ui={ui} />}
        {!!j.message && (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              bottom: 43 * s,
              alignSelf: 'center',
              backgroundColor: focus,
              borderColor: rule,
              borderWidth: 1,
              padding: 8 * s,
            }}
          >
            <Text {...line} accessibilityLiveRegion="polite" style={text(13, selected)}>
              {j.message}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}
