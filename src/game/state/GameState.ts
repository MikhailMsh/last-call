import { STORIES, type StoryId } from './Story';
// Persistent game state. Everything the story can branch on lives here and
// is serialised to localStorage by save slots.

export interface InterrogationProgress {
  statements: string[];   // statements the suspect has made
  exposed: string[];      // statements proven false
  pressed: string[];      // statements already clarified
  patience: number;
  done: boolean;
  outcome?: 'broke' | 'walked' | 'accused_wrong';
}

export interface GameStateData {
  version: number;
  story: StoryId;
  chapter: number;
  location: string;
  clock: string;           // in-game time shown in HUD, e.g. "03:24"
  flags: Record<string, boolean | number | string>;
  evidence: string[];      // collected evidence ids (in order)
  newEvidence: string[];   // not yet viewed
  deductions: string[];
  rel: Record<string, number>; // relationships with characters, -3..3
  interrogations: Record<string, InterrogationProgress>;
  objective: string;
  playMs: number;
  savedAt?: number;
}

export type SlotId = 'auto' | '1' | '2' | '3';

function fresh(story: StoryId = 'call'): GameStateData {
  const conv = story === 'conv';
  return {
    version: 1,
    story,
    chapter: 1,
    location: conv ? 'b_open' : 'office',
    clock: conv ? '23:40' : '03:12',
    flags: {},
    evidence: [],
    newEvidence: [],
    deductions: [],
    rel: conv ? { dina: 0, lev: 0, margo: 0, taras: 0, belsky: 0 } : { brice: 0, frank: 0, evelyn: 0, cole: 0, ida: 0 },
    interrogations: {},
    objective: '',
    playMs: 0,
  };
}

type Listener = (key: string) => void;

class GameStateStore {
  s: GameStateData = fresh();
  /** The story whose menu/saves are active (also set while browsing a story menu). */
  story: StoryId = 'call';
  get prefix() { return STORIES[this.story].savePrefix; }
  setStory(id: StoryId) { this.story = id; if (this.s.story !== id) this.s = fresh(id); }
  listeners: Listener[] = [];
  sessionStart = Date.now();

  newGame() { this.s = fresh(this.story); this.sessionStart = Date.now(); this.emit('reset'); }

  on(fn: Listener) { this.listeners.push(fn); return () => { this.listeners = this.listeners.filter((l) => l !== fn); }; }
  emit(key: string) { this.listeners.forEach((l) => l(key)); }

  flag(k: string) { return this.s.flags[k]; }
  setFlag(k: string, v: boolean | number | string = true) { this.s.flags[k] = v; this.emit('flag:' + k); }
  has(ev: string) { return this.s.evidence.includes(ev); }

  give(ev: string): boolean {
    if (this.has(ev)) return false;
    this.s.evidence.push(ev);
    this.s.newEvidence.push(ev);
    this.emit('evidence');
    return true;
  }

  rel(who: string, d: number) {
    this.s.rel[who] = Math.max(-3, Math.min(3, (this.s.rel[who] ?? 0) + d));
    this.emit('rel');
  }

  deduce(id: string) {
    if (this.s.deductions.includes(id)) return false;
    this.s.deductions.push(id);
    this.emit('deduction');
    return true;
  }

  setObjective(o: string) { this.s.objective = o; this.emit('objective'); }
  setClock(c: string) { this.s.clock = c; this.emit('clock'); }

  interrogation(id: string, patience: number): InterrogationProgress {
    if (!this.s.interrogations[id]) this.s.interrogations[id] = { statements: [], exposed: [], pressed: [], patience, done: false };
    return this.s.interrogations[id];
  }

  // ---- persistence ----
  save(slot: SlotId): boolean {
    try {
      this.s.playMs += Date.now() - this.sessionStart;
      this.sessionStart = Date.now();
      this.s.savedAt = Date.now();
      if (this.s.story !== this.story) return false;
      localStorage.setItem(this.prefix + slot, JSON.stringify(this.s));
      this.emit('saved');
      return true;
    } catch { return false; }
  }

  peek(slot: SlotId): GameStateData | null {
    try {
      const raw = localStorage.getItem(this.prefix + slot);
      if (!raw) return null;
      const d = JSON.parse(raw) as GameStateData;
      if (d.version !== 1) return null;
      d.story = d.story ?? 'call';
      return d.story === this.story ? d : null;
    } catch { return null; }
  }

  load(slot: SlotId): boolean {
    const d = this.peek(slot);
    if (!d) return false;
    this.s = { ...fresh(this.story), ...d };
    this.sessionStart = Date.now();
    this.emit('loaded');
    return true;
  }

  latestSlot(): SlotId | null {
    let best: SlotId | null = null, t = 0;
    for (const sl of ['auto', '1', '2', '3'] as SlotId[]) {
      const d = this.peek(sl);
      if (d?.savedAt && d.savedAt > t) { t = d.savedAt; best = sl; }
    }
    return best;
  }

  /** Replace the state with a chapter checkpoint (chapter select). */
  restore(snapshot: GameStateData) {
    this.s = { ...fresh(this.story), ...JSON.parse(JSON.stringify(snapshot)) };
    this.sessionStart = Date.now();
    this.emit('loaded');
  }

  erase(slot: SlotId) { try { localStorage.removeItem(this.prefix + slot); } catch { /* */ } }
}

export const State = new GameStateStore();

/**
 * Condition strings used by content files:
 *   "flag:x"  "!flag:x"  "ev:id"  "!ev:id"  "ded:id"  "rel:brice>=1"  "int:frank:done"
 * An array means all conditions must hold.
 */
export function check(cond?: string | string[]): boolean {
  if (!cond) return true;
  if (Array.isArray(cond)) return cond.every(check);
  let neg = false;
  let c = cond.trim();
  if (c.startsWith('!')) { neg = true; c = c.slice(1); }
  let r = false;
  const [kind, ...rest] = c.split(':');
  const arg = rest.join(':');
  switch (kind) {
    case 'flag': r = !!State.s.flags[arg]; break;
    case 'ev': r = State.has(arg); break;
    case 'ded': r = State.s.deductions.includes(arg); break;
    case 'rel': {
      const m = arg.match(/^(\w+)(>=|<=|>|<|=)(-?\d+)$/);
      if (m) {
        const v = State.s.rel[m[1]] ?? 0, n = +m[3];
        r = m[2] === '>=' ? v >= n : m[2] === '<=' ? v <= n : m[2] === '>' ? v > n : m[2] === '<' ? v < n : v === n;
      }
      break;
    }
    case 'count': {
      const m = arg.match(/^(\w+)>=(\d+)$/);
      r = !!m && (Number(State.s.flags[m[1]]) || 0) >= +m[2];
      break;
    }
    case 'int': {
      const [id, what] = arg.split(':');
      const p = State.s.interrogations[id];
      r = !!p && (what === 'done' ? p.done : what === 'broke' ? p.outcome === 'broke' : p.exposed.includes(what));
      break;
    }
  }
  return neg ? !r : r;
}
