// Two independent stories share the engine but nothing else: each has its own
// save slots, chapter progress and checkpoints in localStorage.
import type { GameStateData } from './GameState';

export type StoryId = 'call' | 'conv';

export interface ChapterInfo { n: number; title: string; }
export interface StoryDef {
  id: StoryId;
  title: string;
  savePrefix: string;
  progressKey: string;
  titleScene: string;   // the story's own menu scene
  startScene: string;   // where «Новая игра» begins
  chapters: ChapterInfo[];
}

export const STORIES: Record<StoryId, StoryDef> = {
  call: {
    id: 'call', title: 'Последний звонок',
    savePrefix: 'lastcall.save.v1.',           // unchanged: old saves keep working
    progressKey: 'lastcall.progress.call.v1',
    titleScene: 'title', startScene: 'intro',
    chapters: [{ n: 1, title: 'Тот, кто позвонил' }],
  },
  conv: {
    id: 'conv', title: 'Дело о потерянной конверсии',
    savePrefix: 'lastcall.conv.save.v1.',
    progressKey: 'lastcall.progress.conv.v1',
    titleScene: 'convtitle', startScene: 'location',
    chapters: [
      { n: 1, title: 'Труп воронки' },
      { n: 2, title: 'Последний экран' },
      { n: 3, title: 'Люди не читают инструкции' },
      { n: 4, title: 'Свидетель под наблюдением' },
      { n: 5, title: 'Версия аналитика' },
      { n: 6, title: 'Все лгут. Даже данные' },
      { n: 7, title: 'Причина отказа' },
      { n: 8, title: 'Дизайн преступления' },
      { n: 9, title: 'После релиза' },
    ],
  },
};

interface ProgressData { unlocked: number[]; checkpoints: Record<number, GameStateData>; finished?: string[]; }

export const Progress = {
  read(story: StoryId): ProgressData {
    try {
      const raw = localStorage.getItem(STORIES[story].progressKey);
      if (raw) {
        const d: ProgressData = { unlocked: [], checkpoints: {}, ...JSON.parse(raw) };
        if (!d.unlocked.includes(1)) d.unlocked.unshift(1);
        return d;
      }
    } catch { /* storage unavailable */ }
    return { unlocked: [1], checkpoints: {} };
  },
  write(story: StoryId, d: ProgressData) {
    try { localStorage.setItem(STORIES[story].progressKey, JSON.stringify(d)); } catch { /* ignore */ }
  },
  /** Called at the start of a chapter: unlocks it and stores a checkpoint to replay from. */
  reach(story: StoryId, n: number, snapshot: GameStateData) {
    const d = Progress.read(story);
    if (!d.unlocked.includes(n)) d.unlocked.push(n);
    d.unlocked.sort((a, b) => a - b);
    d.checkpoints[n] = JSON.parse(JSON.stringify(snapshot));
    Progress.write(story, d);
  },
  finish(story: StoryId, ending: string) {
    const d = Progress.read(story);
    d.finished = Array.from(new Set([...(d.finished ?? []), ending]));
    Progress.write(story, d);
  },
};
