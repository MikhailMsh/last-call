import { STORIES } from '../state/Story';
import Phaser from 'phaser';
import { Menu, txt, panelImg, type UText, closeButton } from '../ui/Ui';
import { C, tint, readable } from '../art/palette';
import { Audio } from '../audio/AudioSystem';
import { Settings } from '../state/Settings';
import { State, SlotId } from '../state/GameState';
import { LOCATIONS } from '../../content/chapter1/locations';
import { wrap } from '../art/fonts';
import { go } from '../systems/Flow';

export function overlayBase(scene: Phaser.Scene, w: number, h: number, title: string, accent: string = C.amber) {
  scene.add.rectangle(0, 0, 384, 216, tint(C.ink), 0.78).setOrigin(0, 0);
  const x = Math.round(192 - w / 2), y = Math.round(108 - h / 2);
  panelImg(scene, x, y, w, h, accent);
  const t = txt(scene, 0, y + 7, title, C.amber3, 'head');
  t.setX(Math.round(192 - t.width / 2));
  scene.add.rectangle(x + 10, y + 19, w - 20, 1, tint(C.amber0)).setOrigin(0, 0);
  closeButton(scene, x + w - 18, y + 4);
  return { x, y };
}

function closeOverlay(scene: Phaser.Scene, from: string) {
  Audio.sfx('back');
  scene.scene.stop();
  if (from && scene.scene.isPaused(from)) scene.scene.resume(from);
  scene.scene.get(from)?.events.emit('resume');
}

// --------------------------------------------------------------------- PAUSE
export class PauseScene extends Phaser.Scene {
  from = 'location';
  menu!: Menu;
  constructor() { super('pause'); }
  create(data: { from: string }) {
    this.from = data.from;
    const { x, y } = overlayBase(this, 160, 150, 'ПАУЗА');
    txt(this, x + 12, y + 24, State.s.clock + '  ' + (LOCATIONS[State.s.location]?.name ?? ''), C.grey2);
    this.menu = new Menu(this, x + 30, y + 40, [
      { label: 'Продолжить', action: () => closeOverlay(this, this.from) },
      { label: 'Улики', action: () => this.sub('evidence', { mode: 'view' }) },
      { label: 'Досье', action: () => this.sub('evidence', { mode: 'view', tab: 'chars' }) },
      { label: 'Доска расследования', action: () => this.sub('board', {}) },
      { label: 'Сохранить игру', enabled: this.from !== 'dialogue', action: () => this.sub('saveload', { mode: 'save' }) },
      { label: 'Загрузить игру', action: () => this.sub('saveload', { mode: 'load' }) },
      { label: 'Настройки', action: () => this.sub('settings', {}) },
      { label: 'В главное меню', action: () => this.quit() },
    ], { gap: 12, width: 120 });
    this.input.keyboard!.on('keydown-ESC', () => { if (this.menu.active) closeOverlay(this, this.from); });
    Audio.sfx('select');
  }
  sub(key: string, data: object) {
    this.menu.setActive(false);
    this.scene.launch(key, { ...data, from: 'pause' });
    this.scene.bringToTop(key);
    this.scene.pause();
    this.events.once('resume', () => this.menu.setActive(true));
  }
  quit() {
    this.menu.setActive(false);
    confirmBox(this, 'Выйти в главное меню? Прогресс сохранён автоматически.', (ok) => {
      if (!ok) { this.menu.setActive(true); return; }
      State.save('auto');
      for (const k of GAMEPLAY_SCENES) if (k !== this.scene.key && (this.scene.isActive(k) || this.scene.isPaused(k))) this.scene.stop(k);
      this.scene.start(STORIES[State.s.story ?? 'call'].titleScene, {});
    });
  }
}

export const GAMEPLAY_SCENES = ['location', 'interrogation', 'board', 'evidence', 'pause', 'dialogue', 'travel', 'settings', 'saveload', 'funnel', 'usability', 'ending', 'convending', 'intro'];

export function confirmBox(scene: Phaser.Scene, text: string, cb: (ok: boolean) => void) {
  const c = scene.add.container(0, 0).setDepth(100);
  const lines = wrap(text, 200);
  const h = 34 + lines.length * 11;
  c.add(scene.add.rectangle(0, 0, 384, 216, tint(C.ink), 0.6).setOrigin(0, 0));
  c.add(panelImg(scene, 82, 108 - h / 2, 220, h, C.red2));
  lines.forEach((l, i) => c.add(txt(scene, 92, 108 - h / 2 + 8 + i * 11, l, C.beige3)));
  let done = false;
  const m = new Menu(scene, 120, 108 + h / 2 - 16, [
    { label: 'Да', action: () => finish(true) },
    { label: 'Нет', action: () => finish(false) },
  ], { gap: 0 });
  m.rows[1].setX(190);
  m.container.setDepth(101);
  m.onMove = (i) => m.cursor.setPosition(m.rows[i].x - 7, m.rows[i].y);
  const keyh = (e: KeyboardEvent) => { if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') m.move(1); if (e.code === 'Escape') finish(false); };
  scene.input.keyboard!.on('keydown', keyh);
  m.select(1, true);
  const finish = (ok: boolean) => {
    if (done) return; done = true;
    scene.input.keyboard!.off('keydown', keyh);
    m.destroy(); c.destroy();
    cb(ok);
  };
}

// ------------------------------------------------------------------ SETTINGS
export class SettingsScene extends Phaser.Scene {
  from = '';
  rows: { label: string; get: () => string; change: (d: number) => void }[] = [];
  texts: UText[] = [];
  vals: UText[] = [];
  sel = 0;
  caret!: Phaser.GameObjects.Image;
  constructor() { super('settings'); }
  create(data: { from: string }) {
    this.from = data.from; this.sel = 0; this.texts = []; this.vals = [];
    const { x, y } = overlayBase(this, 260, 198, 'НАСТРОЙКИ');
    const bar = (v: number) => Array.from({ length: 10 }, (_, i) => (i < v ? '|' : '·')).join('');
    const S = Settings.data;
    const speed = ['Медленно', 'Обычно', 'Быстро', 'Мгновенно'];
    this.rows = [
      { label: 'Общая громкость', get: () => bar(S.master), change: (d) => { S.master = Phaser.Math.Clamp(S.master + d, 0, 10); } },
      { label: 'Музыка', get: () => bar(S.music), change: (d) => { S.music = Phaser.Math.Clamp(S.music + d, 0, 10); } },
      { label: 'Звуки', get: () => bar(S.sfx), change: (d) => { S.sfx = Phaser.Math.Clamp(S.sfx + d, 0, 10); Audio.sfx('select'); } },
      { label: 'Без звука', get: () => (S.mute ? 'Вкл.' : 'Выкл.'), change: () => { S.mute = !S.mute; } },
      { label: 'Скорость текста', get: () => speed[S.textSpeed], change: (d) => { S.textSpeed = (S.textSpeed + d + 4) % 4; } },
      { label: 'Размер текста', get: () => ['Мелкий', 'Средний', 'Крупный'][S.textSize] ?? 'Средний', change: (d) => { S.textSize = (S.textSize + d + 3) % 3; } },
      { label: 'Полный экран (F)', get: () => (document.fullscreenElement ? 'Вкл.' : 'Выкл.'), change: () => { (window as any).__toggleFullscreen?.(); this.time.delayedCall(350, () => this.vals.forEach((v, k) => v.setText(this.rows[k].get()))); } },
      { label: 'Тряска экрана', get: () => (S.shake ? 'Вкл.' : 'Выкл.'), change: () => { S.shake = !S.shake; } },
      { label: 'Виньетка ЭЛТ', get: () => (S.crt ? 'Вкл.' : 'Выкл.'), change: () => { S.crt = !S.crt; } },
      { label: 'Назад', get: () => '', change: () => {} },
    ];
    this.rows.forEach((r, i) => {
      const ty = y + 28 + i * 15;
      const t = txt(this, x + 24, ty, r.label, C.beige1);
      const v = txt(this, x + 152, ty, r.get(), C.amber2);
      t.setInteractive(new Phaser.Geom.Rectangle(-10, -3, 130, 14), Phaser.Geom.Rectangle.Contains);
      t.on('pointerover', () => this.select(i));
      t.on('pointerdown', () => { this.select(i); if (i === this.rows.length - 1) this.close(); else this.change(1); });
      if (i < this.rows.length - 1) {
        // explicit «−» / «+» buttons so values can go both ways with the mouse
        const mk = (bx: number, label: string, d: number) => {
          const b = txt(this, bx, ty, label, C.amber3, 'bodyB');
          b.setInteractive(new Phaser.Geom.Rectangle(-4, -2, 14, 14), Phaser.Geom.Rectangle.Contains);
          b.on('pointerover', () => { this.select(i); b.setTint(tint(C.white)); });
          b.on('pointerout', () => b.setTint(tint(C.amber3)));
          b.on('pointerdown', () => { this.select(i); this.change(d); });
        };
        mk(x + 140, '−', -1);
        mk(x + 236, '+', 1);
      }
      this.texts.push(t); this.vals.push(v);
    });
    txt(this, x + 24, y + 182, 'Стрелки влево-вправо или кнопки − и + меняют значение. ESC — назад', C.grey1, 'sm');
    this.caret = this.add.image(0, 0, 'ui_caret').setOrigin(0, 0);
    this.select(0, true);
    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => {
      if (e.code === 'ArrowDown' || e.code === 'KeyS') this.select((this.sel + 1) % this.rows.length);
      else if (e.code === 'ArrowUp' || e.code === 'KeyW') this.select((this.sel - 1 + this.rows.length) % this.rows.length);
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') this.change(1);
      else if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.change(-1);
      else if (e.code === 'Enter' || e.code === 'Space') { if (this.sel === this.rows.length - 1) this.close(); else this.change(1); }
      else if (e.code === 'Escape') this.close();
    });
  }
  select(i: number, silent = false) {
    if (!silent && i !== this.sel) Audio.sfx('tick');
    this.sel = i;
    this.texts.forEach((t, k) => t.setTint(tint(readable(k === i ? C.amber3 : C.beige1))));
    this.caret.setPosition(this.texts[i].x - 8, this.texts[i].y);
  }
  change(d: number) {
    if (this.sel === this.rows.length - 1) return;
    this.rows[this.sel].change(d);
    Settings.save();
    Audio.sfx('tick');
    this.vals[this.sel].setText(this.rows[this.sel].get());
  }
  close() { closeOverlay(this, this.from); }
}

// ------------------------------------------------------------------ SAVE/LOAD
export class SaveLoadScene extends Phaser.Scene {
  from = ''; mode: 'save' | 'load' = 'load';
  menu!: Menu;
  constructor() { super('saveload'); }
  create(data: { from: string; mode: 'save' | 'load' }) {
    this.from = data.from; this.mode = data.mode;
    const { x, y } = overlayBase(this, 300, 150, this.mode === 'save' ? 'СОХРАНИТЬ' : 'ЗАГРУЗИТЬ');
    const slots: SlotId[] = this.mode === 'save' ? ['1', '2', '3'] : ['auto', '1', '2', '3'];
    const items = slots.map((sl) => {
      const d = State.peek(sl);
      const name = sl === 'auto' ? 'Автосохранение' : 'Ячейка ' + sl;
      const info = d ? `${d.clock}  ${LOCATIONS[d.location]?.name ?? ''}  улик: ${d.evidence.length}` : '— пусто —';
      return { label: `${name}:  ${info}`, enabled: this.mode === 'save' || !!d, action: () => this.pick(sl, !!d) };
    });
    items.push({ label: 'Назад', enabled: true, action: () => closeOverlay(this, this.from) });
    this.menu = new Menu(this, x + 20, y + 30, items, { gap: 16, width: 260 });
    txt(this, x + 20, y + 134, 'Прогресс также сохраняется автоматически.', C.grey1);
    this.input.keyboard!.on('keydown-ESC', () => { if (this.menu.active) closeOverlay(this, this.from); });
  }
  pick(sl: SlotId, exists: boolean) {
    if (this.mode === 'save') {
      const doSave = () => {
        const ok = State.save(sl);
        Audio.sfx(ok ? 'evidence' : 'deny');
        this.scene.restart({ from: this.from, mode: this.mode });
      };
      if (exists) { this.menu.setActive(false); confirmBox(this, 'Перезаписать эту ячейку?', (ok) => { if (ok) doSave(); else this.menu.setActive(true); }); }
      else doSave();
    } else {
      if (!State.load(sl)) { Audio.sfx('deny'); return; }
      // stop every gameplay scene, then enter the saved location
      for (const k of [...GAMEPLAY_SCENES, 'title', 'convtitle', 'storyselect', 'chapters']) {
        if (k !== this.scene.key && (this.scene.isActive(k) || this.scene.isPaused(k))) this.scene.stop(k);
      }
      this.scene.start('location', { id: State.s.location, resumed: true });
    }
  }
}

// --------------------------------------------------------------------- ABOUT
export class AboutScene extends Phaser.Scene {
  from = '';
  constructor() { super('about'); }
  create(data: { from: string }) {
    this.from = data.from;
    const { x, y } = overlayBase(this, 320, 190, 'ОБ ИГРЕ');
    const lines = [
      'LAST CALL. Две независимые детективные истории.',
      '«Последний звонок» — нуар, 1996. «Дело о потерянной конверсии» — банк, 2011.',
      '',
      'УПРАВЛЕНИЕ',
      'Мышь: осмотреть, взять, поговорить. Стрелки/Tab: выбор объекта.',
      'Enter/Пробел: подтвердить. Esc: пауза/назад.',
      'I: улики и досье. B: доска расследования.',
      '',
      'Вся графика нарисована пиксель за пикселем в коде игры.',
      'Музыка: джаз и дождь от автора проекта, синтез WebAudio.',
      'Шрифты: PT Sans, Tiny5, Press Start 2P (SIL Open Font License).',
      'Персонажи и события вымышлены.',
    ];
    lines.forEach((l, i) => txt(this, x + 14, y + 26 + i * 11, l, l === l.toUpperCase() && l ? C.amber2 : C.beige2));
    const back = txt(this, x + 14, y + 172, 'Назад', C.amber3);
    back.setInteractive(new Phaser.Geom.Rectangle(0, 0, 50, 10), Phaser.Geom.Rectangle.Contains).on('pointerdown', () => closeOverlay(this, this.from));
    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => { if (['Escape', 'Enter', 'Space'].includes(e.code)) closeOverlay(this, this.from); });
  }
}

export { go };
