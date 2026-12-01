// Story-aware views over the shared content tables. Both stories register
// into the same maps (ids never collide); scenes ask here for the active one.
import { EVIDENCE } from './evidence';
import { DEDUCTIONS } from './chapter1/board';
import { CHARACTERS } from './characters';
import { State, check } from '../game/state/GameState';
import type { Cond } from './types';
import { CONV_BOARD_PEOPLE } from './conversion';

const cur = () => State.s.story ?? 'call';
export const storyDeductions = () => DEDUCTIONS.filter((d) => (d.story ?? 'call') === cur());
export const storyCharacters = () => CHARACTERS.filter((c) => (c.story ?? 'call') === cur());
export const storyEvidenceTotal = () => Object.values(EVIDENCE).filter((e) => (e.story ?? 'call') === cur()).length;

export interface BoardPerson { id: string; name: string; note: string; known: Cond }
export function boardPeople(): BoardPerson[] | null {
  return cur() === 'conv' ? CONV_BOARD_PEOPLE : null;
}
export { check };
