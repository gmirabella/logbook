import { plates } from './plates';
import { DB, Title, emptyDB, changeStatus, removeTitle, shelfOf, rollPeriods } from './data';
import { lookup } from './catalog';
import { readState, writeState, chooseCSV, saveCSV } from './storage';
import { exportCSV, csvTitles } from './csv';
import { defaultFont, defaultTheme, fonts, themes } from './ui';

export type Screen =
  | 'loading'
  | 'samples'
  | 'recover'
  | 'intro'
  | 'home'
  | 'library'
  | 'new'
  | 'credit'
  | 'editTitle'
  | 'editCredit'
  | 'config'
  | 'profile'
  | 'target'
  | 'detail'
  | 'remove'
  | 'note'
  | 'read'
  | 'bookmark'
  | 'query'
  | 'fonts'
  | 'themes'
  | 'transfer'
  | 'import'
  | 'preview'
  | 'export'
  | 'report'
  | 'help'
  | 'command'
  | 'searching'
  | 'matches';
export const shelves = ['Books', 'Audiobooks', 'Films', 'TV series'];
export const states = ['In progress', 'Fast lane', 'General', 'Finished', 'Dropped'];
export const goalNames = ['Books', 'Films', 'TV seasons'];
const defaults = () => ({
  db: emptyDB('', false),
  appearanceVersion: 1,
  theme: defaultTheme,
  scenes: {
    home: 'The Long Way Home',
    search: 'The Empty Swing',
    0: 'Soundings',
    2: 'Two Seats',
    3: 'First Coffee',
  } as Record<string, string>,
  font: defaultFont,
  last: 0,
  video: 2,
  tabs: [0, 0, 0, 0],
  indices: {} as Record<string, number>,
});
export class Journal {
  state = defaults();
  screen: Screen = 'loading';
  samples = true;
  cursor = 0;
  period = 0;
  goal = 0;
  search: string | null = null;
  item!: Title;
  draft!: Title;
  editing = false;
  term = '';
  manualBy?: string;
  type = 0;
  matches: Awaited<ReturnType<typeof lookup>> = [];
  incoming: Title[] = [];
  skipped = 0;
  pending?: AbortController;
  busy = false;
  message = '';
  private toast?: ReturnType<typeof setTimeout>;
  event?: { kind: 'new' | 'finish' | 'drop'; id: number };
  private timer?: ReturnType<typeof setTimeout>;
  update = () => {};
  get db() {
    return this.state.db;
  }
  // Draw without replacement, excluding every scene from the previous visit.
  rotateScenes() {
    const { scenes } = this.state;
    const excluded = new Set(Object.values(scenes));
    const pool = plates.filter((plate) => !excluded.has(plate.name));
    for (const section of Object.keys(scenes)) {
      if (!pool.length) break;
      const [next] = pool.splice(Math.floor(Math.random() * pool.length), 1);
      scenes[section] = next.name;
    }
    this.save();
  }
  bannerFor(type: number | 'home' = this.shelf) {
    const section = type === 'home' ? 'home' : type < 0 ? 'search' : shelfOf(type);
    const index = plates.findIndex((plate) => plate.name === this.state.scenes[section]);
    return index < 0 ? 0 : index;
  }
  get shelf() {
    return this.search === null ? this.state.last : -1;
  }
  get tab() {
    return this.state.tabs[this.state.last];
  }
  get slot() {
    return this.shelf + ':' + this.tab;
  }
  get titles() {
    const q = this.search?.toLowerCase();
    return this.db.titles.filter((t) =>
      q
        ? [t.title, t.by, t.status >= 3 ? t.note : ''].join(' ').toLowerCase().includes(q)
        : shelfOf(t.type) === this.shelf && t.status === this.tab,
    );
  }
  get index() {
    return Math.max(0, Math.min(this.state.indices[this.slot] || 0, this.titles.length - 1));
  }
  private persistTimer?: ReturnType<typeof setTimeout>;
  async init() {
    try {
      const raw = await readState();
      if (raw) {
        const value = JSON.parse(raw);
        if (!value?.db?.name || !Array.isArray(value.db.titles)) throw Error('Invalid save');
        const { banners, scenes, appearanceVersion, ...persisted } = value;
        const initial = defaults();
        this.state = { ...initial, ...persisted, scenes: initial.scenes };
        for (const section of Object.keys(this.state.scenes)) {
          const previous = scenes?.[section] ?? banners?.[section];
          if (previous) this.state.scenes[section] = previous;
        }
        // 0.1.0 stored Day + VCR even when the user never opened either picker.
        // Migrate only that pair once. Choosing it again must survive a restart.
        const oldDefaults = appearanceVersion == null && value.theme === 0 && value.font === 0;
        if (oldDefaults || !themes[this.state.theme]) this.state.theme = defaultTheme;
        if (oldDefaults || !fonts[this.state.font]) this.state.font = defaultFont;
        rollPeriods(this.db);
        this.rotateScenes();
        this.go('library');
      } else this.go('intro');
    } catch {
      this.go('recover');
    }
  }
  save(replaceBackup = false) {
    clearTimeout(this.persistTimer);
    this.persistTimer = undefined;
    if (this.db.name)
      void writeState(JSON.stringify(this.state), replaceBackup).catch(() =>
        this.notify('Could not save locally'),
      );
  }
  position() {
    clearTimeout(this.persistTimer);
    this.persistTimer = setTimeout(() => this.save(), 280);
    this.update();
  }
  destroy() {
    clearTimeout(this.toast);
    clearTimeout(this.timer);
    this.pending?.abort();
    this.pending = undefined;
    if (this.persistTimer) this.save();
  }
  go(screen: Screen, cursor = 0) {
    if (this.screen === 'searching') {
      this.pending?.abort();
      this.pending = undefined;
    }
    this.screen = screen;
    this.cursor = cursor;
    this.message = '';
    this.update();
  }
  notify(s: string) {
    this.message = s;
    clearTimeout(this.toast);
    this.toast = setTimeout(() => {
      this.message = '';
      this.update();
    }, 2300);
    this.update();
  }
  effect(kind: 'new' | 'finish' | 'drop') {
    clearTimeout(this.timer);
    this.event = { kind, id: Date.now() };
    this.timer = setTimeout(() => {
      this.event = undefined;
      this.update();
    }, 900);
    this.update();
  }
  home() {
    this.search = null;
    this.go('home', this.state.last >= 2 ? 1 : 0);
  }
  open(n = this.state.last) {
    this.search = null;
    this.state.last = n;
    if (n >= 2) this.state.video = n;
    this.go('library');
    this.position();
  }
  select(t: Title, details = false) {
    this.search = null;
    this.item = t;
    this.state.last = shelfOf(t.type);
    if (t.type >= 2) this.state.video = t.type;
    this.state.tabs[this.shelf] = t.status;
    this.state.indices[this.slot] = Math.max(0, this.titles.indexOf(t));
    this.go(details ? 'detail' : 'library');
    this.save();
  }
  choose(i: number) {
    this.state.indices[this.slot] = Math.max(0, i);
    this.position();
  }
  tabTo(i: number) {
    if (this.shelf !== -1) {
      this.state.tabs[this.shelf] = i;
      this.position();
    }
  }
  parent: Screen = 'home';
  panel(s: Screen, i = 0) {
    if (this.screen === 'home' || this.screen === 'library') this.parent = this.screen;
    this.go(s, i);
  }
  back() {
    switch (this.screen) {
      case 'intro':
      case 'home':
      case 'recover':
      case 'loading':
        return false;
      case 'samples':
        this.go('intro');
        break;
      case 'library':
        if (this.search !== null) this.open();
        else this.home();
        break;
      case 'remove':
      case 'bookmark':
      case 'read':
        this.go('detail');
        break;
      case 'note':
        this.go(this.item.note ? 'read' : 'detail');
        break;
      case 'target':
        this.go('profile', this.goal);
        break;
      case 'detail':
        this.go('library');
        break;
      case 'editTitle':
        this.go('detail');
        break;
      case 'editCredit':
        this.go('editTitle');
        break;
      case 'credit':
        this.go('new');
        break;
      case 'config':
        this.go(this.editing ? 'detail' : this.manualBy !== undefined ? 'credit' : 'new');
        break;
      case 'matches':
      case 'searching':
        this.go('new');
        break;
      case 'preview':
        this.go('import');
        break;
      case 'import':
      case 'export':
        this.go('transfer');
        break;
      default:
        this.go(this.parent);
    }
    return true;
  }
  add(type = this.shelf < 0 ? 0 : this.shelf, title = '') {
    this.type = type;
    this.term = title;
    this.manualBy = undefined;
    this.panel('new');
    if (title) this.manual(title);
  }
  manual(title: string) {
    const name = title.trim();
    if (!name) return this.notify('Enter a title');
    if (name !== this.term) this.manualBy = undefined;
    this.term = name;
    this.go('credit');
  }
  private duplicate(type: number, title: string, by: string, except?: Title) {
    const normalize = (v: string) => v.trim().normalize('NFC').replace(/\s+/g, ' ').toLowerCase();
    const name = normalize(title),
      credit = normalize(by);
    return this.db.titles.find(
      (t) =>
        t !== except &&
        shelfOf(t.type) === shelfOf(type) &&
        normalize(t.title) === name &&
        (!credit || normalize(t.by) === credit),
    );
  }
  editTitle() {
    this.draft = { ...this.item };
    this.go('editTitle');
  }
  reviewTitle(value: string, split = false) {
    let title = value.trim();
    if (split) {
      const comma = title.lastIndexOf(',');
      const by = title.slice(comma + 1).trim();
      if (comma < 1 || !by || !title.slice(0, comma).trim()) return this.notify('Use Title, Name');
      this.draft.by = by;
      title = title.slice(0, comma).trim();
    }
    if (!title) return this.notify('Enter a title');
    this.draft.title = title;
    this.go('editCredit');
  }
  saveTitle(value: string) {
    const title = this.draft.title,
      by = value.trim();
    if (
      (title !== this.item.title || by !== this.item.by) &&
      this.duplicate(this.item.type, title, by, this.item)
    )
      return this.notify('Already saved');
    this.item.title = title;
    this.item.by = by;
    this.select(this.item, true);
  }
  configure(title: string, by = '', art?: Title['art']) {
    const name = title.trim();
    if (!name) return this.notify('Enter a title');
    by = by.trim();
    const found = this.duplicate(this.type, name, by);
    if (found) {
      this.select(found);
      return this.notify('Already saved');
    }
    this.term = name;
    this.manualBy = this.screen === 'credit' ? by : undefined;
    this.editing = false;
    this.draft = {
      id: this.db.titles.reduce((id, t) => Math.max(id, t.id + 1), 0),
      title: name,
      by,
      art,
      type: this.type,
      status: this.state.tabs[shelfOf(this.type)] === 1 ? 1 : 2,
      genre: '',
      note: '',
      done: [],
      season: 1,
      episode: 0,
      createdAt: new Date().toISOString(),
    };
    this.go('config');
  }
  commit(start = false) {
    const t = this.draft;
    if (start) {
      t.status = 0;
      t.startedAt = new Date().toISOString();
    }
    if (this.editing) Object.assign(this.item, t);
    else this.db.titles.unshift(t);
    this.select(this.editing ? this.item : t);
    if (!this.editing) this.effect('new');
  }
  confirmRemoval(t: Title) {
    if (this.screen !== 'remove' || t !== this.item) return;
    const shelf = shelfOf(t.type);
    const slot = shelf + ':' + t.status;
    const siblings = this.db.titles.filter(
      (entry) => shelfOf(entry.type) === shelf && entry.status === t.status,
    );
    const position = siblings.indexOf(t);
    if (!removeTitle(this.db, t)) return;
    // Search has its own cursor. Preserve the underlying tab's selection too.
    const selected = this.state.indices[slot] ?? 0;
    this.state.indices[slot] = Math.max(
      0,
      Math.min(selected > position ? selected - 1 : selected, siblings.length - 2),
    );
    this.state.indices[this.slot] = this.index;
    this.go('library');
    this.save(true);
  }
  status(t: Title, n: number) {
    if (t.status === n || (t.status >= 3 && n >= 3)) return;
    changeStatus(this.db, t, n);
    if (n === 0) t.startedAt ??= new Date().toISOString();
    t.finishedAt = n === 3 ? new Date().toISOString() : undefined;
    this.select(t, n >= 3);
    if (n >= 3) this.effect(n === 3 ? 'finish' : 'drop');
  }
  async catalog(text: string) {
    if (this.screen === 'searching') return;
    this.term = text.trim();
    if (!this.term) return this.notify('Enter a title');
    this.go('searching');
    const ctrl = (this.pending = new AbortController());
    const timer = setTimeout(() => ctrl.abort(), 9000);
    try {
      const rows = await lookup(this.type, this.term, ctrl.signal);
      if (this.pending === ctrl) {
        this.pending = undefined;
        this.matches = rows;
        this.go('matches');
      }
    } catch {
      if (this.pending === ctrl) {
        this.pending = undefined;
        this.go('new');
        this.notify(ctrl.signal.aborted ? 'Search timed out' : 'Search unavailable');
      }
    } finally {
      clearTimeout(timer);
    }
  }
  async transfer(importing: boolean) {
    if (this.busy) return;
    this.busy = true;
    try {
      if (importing) {
        const text = await chooseCSV();
        if (text === null || this.screen !== 'import') return;
        const { added, skipped } = csvTitles(text, this.db);
        if (!added.length) return this.notify('No new titles');
        this.incoming = added;
        this.skipped = skipped;
        this.go('preview');
      } else {
        if (!this.db.titles.length) return this.notify('No titles to export');
        this.notify((await saveCSV(exportCSV(this.db))) ? 'CSV saved' : 'Save cancelled');
      }
    } catch {
      this.notify(importing ? 'Check CSV format and size' : 'Could not save file');
    } finally {
      this.busy = false;
      this.update();
    }
  }
  command(value: string) {
    const [cmd, ...args] = value.trim().replace(/^\//, '').split(/\s+/);
    const arg = args.join(' ').trim(),
      lower = arg.toLowerCase();
    const screens: Record<string, Screen> = {
      report: 'report',
      import: 'import',
      export: 'export',
      profile: 'profile',
      help: 'help',
    };
    switch (cmd.toLowerCase()) {
      case 'books':
        return this.open(0);
      case 'films':
        return this.open(2);
      case 'tv':
        return this.open(3);
      case 'home':
        return this.home();
      case 'add': {
        const i = ['book', 'audio', 'film', 'tv'].indexOf(args[0]?.toLowerCase());
        return i === -1 ? this.add(this.state.last, arg) : this.add(i, args.slice(1).join(' '));
      }
      case 'find':
        if (arg) {
          this.search = arg;
          this.choose(0);
          this.go('library');
        } else this.go('query');
        return;
      case 'theme':
      case 'font': {
        const color = cmd.toLowerCase() === 'theme',
          list = color ? themes : fonts;
        const i = list.findIndex(
          ([id, name], num) =>
            id === lower ||
            name.toLowerCase() === lower ||
            String(num + 1) === lower ||
            (id === 'mocha' && lower === 'catppuccin'),
        );
        if (i < 0) {
          this.go(color ? 'themes' : 'fonts', color ? this.state.theme : this.state.font);
          return;
        }
        this.state[color ? 'theme' : 'font'] = i;
        this.save();
        this.go(this.parent);
        return;
      }
      default:
        if (Object.hasOwn(screens, cmd.toLowerCase())) this.go(screens[cmd.toLowerCase()]);
        else this.notify('Unknown command · /help');
    }
  }
}
