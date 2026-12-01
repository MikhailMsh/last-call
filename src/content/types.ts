import type { TrackId, AmbId } from '../game/audio/AudioSystem';

export type Cond = string | string[];

export interface ChoiceOpt {
  text: string;
  if?: Cond;
  once?: string;          // flag set when chosen; option hidden afterwards
  tag?: 'ask' | 'press' | 'doubt' | 'evidence' | 'accuse' | 'leave';
  do: Action[];
}

export type Action =
  | { t: 'say'; who: string; emo?: string; text: string }
  | { t: 'choice'; prompt?: string; options: ChoiceOpt[]; timeout?: { ms: number; do: Action[] } }
  | { t: 'label'; id: string }
  | { t: 'jump'; to: string }
  | { t: 'if'; cond: Cond; then: Action[]; else?: Action[] }
  | { t: 'flag'; k: string; v?: boolean | number | string }
  | { t: 'give'; ev: string }
  | { t: 'inc'; k: string }
  | { t: 'rel'; who: string; d: number }
  | { t: 'objective'; text: string }
  | { t: 'clock'; v: string }
  | { t: 'sfx'; id: string }
  | { t: 'music'; id: TrackId }
  | { t: 'amb'; ids: AmbId[] }
  | { t: 'wait'; ms: number }
  | { t: 'shake'; i?: number }
  | { t: 'flash'; color?: string }
  | { t: 'goto'; loc: string; data?: any }
  | { t: 'scene'; key: string; data?: any }
  | { t: 'run'; id: string }
  | { t: 'deduce'; id: string }
  | { t: 'caption'; text: string; sub?: string }
  | { t: 'cg'; key: string | null }
  | { t: 'hide'; id: string }
  | { t: 'save' }
  | { t: 'end' }
  // chapter transition card; also unlocks the chapter and stores a checkpoint
  | { t: 'chapter'; n: number; title: string; sub?: string }
  // short contextual explanation; mistake=true counts a research mistake
  | { t: 'lesson'; id: string; title: string; text: string; mistake?: boolean };

export type EvidenceKind = 'photo' | 'document' | 'record' | 'audio' | 'object' | 'testimony';

export interface EvidenceDef {
  id: string;
  name: string;
  kind: EvidenceKind;
  icon: string;
  desc: string;
  where: string;        // location found
  context: string;      // discovery context
  relevance: string;    // what it might mean
  story?: 'conv';       // absent = «Последний звонок»
}

export interface CharacterDef {
  id: string;
  name: string;
  role: string;
  age: string;
  bio: string;
  traits: string;
  notes: { if?: Cond; text: string }[]; // case notes revealed as the story progresses
  story?: 'conv';
  met?: Cond;           // when the dossier entry appears (story 2)
}

export interface Hotspot {
  id: string;
  name: string;
  x: number; y: number; w: number; h: number;
  cursor: 'look' | 'take' | 'talk' | 'exit';
  if?: Cond;            // visible/active only when
  sprite?: string;      // texture drawn at x,y (hidden when hotspot hidden)
  script: string;       // script id
}

export interface LocationDef {
  id: string;
  name: string;         // shown in HUD
  place: string;        // subtitle e.g. address
  bg: string;           // background texture key
  layers?: { key: string; depth: number; x?: number; y?: number }[];
  music: TrackId;
  amb: AmbId[];
  onEnter?: string;     // script run on every entry
  hotspots: Hotspot[];
  rain?: { x: number; y: number; w: number; h: number; floor: [number, number]; count: number; alpha?: number };
  fx?: string[];        // named animated effects set up by the art module
  npcs?: { id: string; tex: string; x: number; y: number; if?: Cond }[];
  fg?: [number, number, number, number]; // crop of bg drawn above NPCs
  afterScript?: string; // run after each finished script (story triggers)
}

export interface Statement {
  id: string;
  text: string;
  emo?: string;
  lie: boolean;
  note: string;              // short summary shown in the statement list
  press: Action[];           // Уточнить
  pressReveals?: boolean;    // pressing is required before evidence can expose it
  doubt: Action[];           // Усомниться (result depends on lie/true + state)
  doubtWorks?: boolean;      // the lie can be broken by doubt alone
  proof?: string[];          // evidence ids that expose the lie
  expose?: Action[];         // on successful contradiction
  after?: string;            // statement only appears after flag
}

export interface Topic { id: string; text: string; if?: Cond; do: Action[]; }

export interface Accusation { id: string; text: string; if?: Cond; correct: Cond; fatal?: boolean; success: Action[]; fail: Action[]; }

export interface InterrogationDef {
  id: string;
  who: string;
  name: string;
  bg: string;
  patience: number;
  intro: Action[];
  topics: Topic[];
  statements: Statement[];
  accusations: Accusation[];
  wrongEvidence: Action[];
  wrongDoubt: Action[];
  doneWhen: Cond;            // interrogation resolved when
  outroBroke: Action[];
  outroWalked: Action[];
}

export interface DeductionDef {
  id: string;
  title: string;
  text: string;
  pairs: [string, string][];  // any of these evidence pairs creates the link
  key?: boolean;              // required for progress
  story?: 'conv';
  onDeduce?: Action[];
}
