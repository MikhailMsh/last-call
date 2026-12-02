import Phaser from 'phaser';
import { Menu, txt, panelImg } from '../ui/Ui';
import { C, tint } from '../art/palette';
import { Audio } from '../audio/AudioSystem';
import { Rain } from '../systems/Rain';
import { State } from '../state/GameState';
import { STORIES, Progress, type StoryId } from '../state/Story';
import { go, fadeIn } from '../systems/Flow';
import { confirmBox, overlayBase, GAMEPLAY_SCENES } from './MenuScenes';
import { wrap } from '../art/fonts';
import { LOCATIONS } from '../../content/chapter1/locations';
import { CONV_CHAPTER_START } from '../../content/conversion';

// ------------------------------------------------------------ STORY SELECT
const CARDS: { id: StoryId; art: string; tag: string; title: string; desc: string }[] = [
  { id: 'call', art: 'mini_call', tag: 'КЛАССИКА', title: 'ПОСЛЕДНИЙ ЗВОНОК', desc: 'Сан-Меридиан, 1996. В 03:17 детективу звонит человек, умерший три дня назад.' },
  { id: 'conv', art: 'mini_conv', tag: 'ДЕТЕКТИВ', title: 'ДЕЛО О ПОТЕРЯННОЙ КОНВЕРСИИ', desc: 'Кэпитал Сити, 2011. Банк «Кэпиталос» запустил новое приложение, и клиенты бесследно исчезают из воронки.' },
];

export class StorySelectScene extends Phaser.Scene {
  sel = 0;
  cards: { c: Phaser.GameObjects.Container; frame: Phaser.GameObjects.Graphics; x: number; y: number }[] = [];
  constructor() { super('storyselect'); }

  create() {
    (this as any)._leaving = false;
    this.cards = [];
    fadeIn(this, 700);
    this.cameras.main.setBackgroundColor('#05060c');
    this.add.image(0, 0, 'select_bg').setOrigin(0, 0);
    new Rain(this, 70, { floor: [200, 214], depth: 1, alpha: 0.35 });
    const h = txt(this, 0, 12, 'ВЫБЕРИТЕ ИСТОРИЮ', C.amber3, 'head');
    h.setX(Math.round(192 - h.width / 2));
    Audio.music('title');
    Audio.ambience(['rain_loud']);

    const S = 150;
    CARDS.forEach((cd, i) => {
      const x = i === 0 ? 34 : 200, y = 30;
      const c = this.add.container(x, y).setDepth(5);
      c.add(panelImg(this, 0, 0, S, S + 16, C.amber));
      c.add(this.add.image(6, 6, cd.art).setOrigin(0, 0));
      c.add(this.add.rectangle(9, 9, cd.tag.length * 6 + 8, 11, tint(C.ink)).setOrigin(0, 0).setAlpha(0.85));
      c.add(txt(this, 13, 10, cd.tag, C.amber3, 'sm'));
      const tlines = wrap(cd.title, S - 14, 'bodyB');
      tlines.forEach((l, k) => c.add(txt(this, 8, 92 + k * 11, l, C.amber3, 'bodyB')));
      const dy = 92 + tlines.length * 11 + 3;
      wrap(cd.desc, S - 14, 'sm').forEach((l, k) => c.add(txt(this, 8, dy + k * 10, l, C.beige3, 'sm')));
      const st = STORIES[cd.id];
      const pr = Progress.read(cd.id);
      const has = this.hasSave(cd.id);
      c.add(txt(this, 8, S + 3, `Глав: ${st.chapters.length}   ${has ? 'есть сохранение' : 'новая'}${pr.finished?.length ? '   пройдена' : ''}`, has ? C.teal4 : C.grey2, 'sm'));
      const frame = this.add.graphics().setDepth(6);
      const zone = this.add.zone(x, y, S, S + 16).setOrigin(0, 0).setInteractive();
      zone.on('pointerover', () => this.select(i));
      zone.on('pointerdown', () => { this.select(i); this.open(); });
      this.cards.push({ c, frame, x, y });
    });
    const hint = txt(this, 0, 202, 'СТРЕЛКИ — выбор   ENTER — открыть   F — полный экран', C.grey2, 'sm');
    hint.setX(Math.round(192 - hint.width / 2));
    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.select(0);
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') this.select(1);
      else if (e.code === 'Enter' || e.code === 'Space') this.open();
    });
    this.sel = State.story === 'conv' ? 1 : 0;
    this.select(this.sel, true);
  }

  hasSave(id: StoryId) {
    const prev = State.story; State.story = id;
    const r = !!State.latestSlot(); State.story = prev; return r;
  }

  select(i: number, silent = false) {
    if (!silent && i !== this.sel) Audio.sfx('tick');
    this.sel = i;
    this.cards.forEach((k, j) => {
      const on = j === i;
      this.tweens.killTweensOf(k.c);
      this.tweens.add({ targets: k.c, y: on ? k.y - 3 : k.y, duration: 180, ease: 'Cubic.Out' });
      k.frame.clear();
      if (on) {
        k.frame.lineStyle(1, tint(C.amber3), 1).strokeRect(k.x - 2.5, k.y - 5.5, 155, 171);
        k.frame.lineStyle(1, tint(C.amber1), 0.6).strokeRect(k.x - 4.5, k.y - 7.5, 159, 175);
      }
      k.c.setAlpha(on ? 1 : 0.72);
    });
  }

  open() {
    const id = CARDS[this.sel].id;
    Audio.sfx('select');
    State.setStory(id);
    go(this, STORIES[id].titleScene, id === 'call' ? { intro: true } : {}, 600);
  }
}

// --------------------------------------------------- shared story menu
export function storyMenu(scene: Phaser.Scene, story: StoryId, x: number, y: number, onNew: () => void) {
  State.setStory(story);
  const hasSave = !!State.latestSlot();
  const pr = Progress.read(story);
  const open = (key: string, data: object) => {
    m.setActive(false);
    scene.scene.launch(key, { ...data, from: scene.scene.key });
    scene.scene.bringToTop(key);
    scene.scene.get(key).events.once('shutdown', () => m.setActive(true));
  };
  const m: Menu = new Menu(scene, x, y, [
    { label: 'Новая игра', action: () => {
      if (!hasSave) { onNew(); return; }
      m.setActive(false);
      confirmBox(scene, 'Начать заново? Автосохранение этой истории будет заменено. Ручные ячейки и другая история не пострадают.', (ok) => { if (ok) onNew(); else m.setActive(true); });
    } },
    { label: 'Продолжить', enabled: hasSave, action: () => {
      const slot = State.latestSlot();
      if (slot && State.load(slot)) go(scene, 'location', { id: State.s.location, resumed: true }, 800);
    } },
    { label: 'Выбрать главу', enabled: pr.unlocked.length > 0, action: () => open('chapters', { story }) },
    { label: 'Настройки', action: () => open('settings', {}) },
    { label: 'Назад к выбору истории', action: () => go(scene, 'storyselect', {}, 500) },
  ], { gap: 12, width: 120 });
  return m;
}

// ------------------------------------------------------- CHAPTER SELECT
export class ChaptersScene extends Phaser.Scene {
  from = '';
  m!: Menu;
  constructor() { super('chapters'); }
  create(data: { from: string; story: StoryId }) {
    this.from = data.from;
    const story = data.story;
    const def = STORIES[story];
    const pr = Progress.read(story);
    const H = Math.min(200, 44 + def.chapters.length * 14 + 14);
    const { x, y } = overlayBase(this, 280, H, 'ВЫБОР ГЛАВЫ');
    const items = def.chapters.map((ch) => ({
      label: `Глава ${ch.n}. ${ch.title}`,
      enabled: pr.unlocked.includes(ch.n),
      action: () => this.start(story, ch.n),
    }));
    items.push({ label: 'Назад', enabled: true, action: () => this.close() });
    const m = new Menu(this, x + 24, y + 28, items, { gap: 14, width: 230 });
    this.m = m;
    txt(this, x + 24, y + H - 12, 'Недоступные главы откроются по мере прохождения.', C.grey2, 'sm');
    this.input.keyboard!.on('keydown-ESC', () => { if (m.active) this.close(); });
  }
  close() { this.scene.stop(); this.scene.get(this.from)?.events.emit('resume'); }
  start(story: StoryId, n: number) {
    const pr = Progress.read(story);
    this.m.setActive(false);
    confirmBox(this, `Начать с главы ${n}? Текущее автосохранение этой истории будет заменено.`, (ok) => {
      if (!ok) { this.m.setActive(true); return; }
      State.setStory(story);
      if (story === 'call' || !pr.checkpoints[n]) {
        State.newGame();
        this.leave(STORIES[story].startScene, story === 'call' ? {} : { id: 'b_open' });
        return;
      }
      State.restore(pr.checkpoints[n]);
      const st = CONV_CHAPTER_START[n];
      this.leave('location', { id: st?.loc ?? State.s.location, run: st?.script });
    });
  }
  leave(key: string, data: object) {
    for (const k of [...GAMEPLAY_SCENES, 'title', 'convtitle']) if (k !== this.scene.key && (this.scene.isActive(k) || this.scene.isPaused(k))) this.scene.stop(k);
    this.scene.start(key, data);
  }
}

// ------------------------------------------- STORY 2 TITLE / MENU
export class ConvTitleScene extends Phaser.Scene {
  menu?: Menu;
  constructor() { super('convtitle'); }
  create() {
    (this as any)._leaving = false;
    fadeIn(this, 900);
    this.cameras.main.setBackgroundColor('#05060c');
    const far = this.add.image(0, 0, 'conv_title').setOrigin(0, 0);
    void far;
    const win = this.add.sprite(0, 0, 'conv_title_win', 0).setOrigin(0, 0);
    this.time.addEvent({ delay: 140, loop: true, callback: () => win.setFrame(Math.random() < 0.07 ? 1 : 0) });
    new Rain(this, 120, { floor: [180, 214], depth: 10 });
    const a = txt(this, 0, 12, 'ДЕЛО О ПОТЕРЯННОЙ', C.amber3, 'head').setDepth(20);
    a.setX(Math.round(192 - a.width / 2));
    const b = txt(this, 0, 24, 'КОНВЕРСИИ', C.red2, 'head').setDepth(20);
    b.setX(Math.round(192 - b.width / 2));
    const s = txt(this, 0, 37, 'Кэпитал Сити, 2011. Корпоративный нуар', C.beige2, 'sm').setDepth(20);
    s.setX(Math.round(192 - s.width / 2));
    this.add.image(118, 118, 'conv_menu_box').setOrigin(0, 0).setDepth(19);
    Audio.music('title');
    Audio.ambience(['rain_loud', 'traffic']);
    this.menu = storyMenu(this, 'conv', 140, 128, () => {
      State.setStory('conv');
      State.newGame();
      go(this, 'location', { id: 'b_open' }, 1000);
    });
    this.menu.container.setDepth(21);
    void LOCATIONS;
  }
}
