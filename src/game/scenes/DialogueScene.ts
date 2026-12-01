import Phaser from 'phaser';
import type { Action, ChoiceOpt } from '../../content/types';
import { SCRIPTS } from '../../content/chapter1/scripts';
import { EVIDENCE } from '../../content/evidence';
import { SPEAKER_NAMES } from '../../content/characters';
import { State, check } from '../state/GameState';
import { Settings } from '../state/Settings';
import { Audio } from '../audio/AudioSystem';
import { C, tint, readable } from '../art/palette';
import { PORTRAIT_FRAMES } from '../art/portraits';
import { txt, panelImg, charDelay } from '../ui/Ui';
import { wrap, measure } from '../art/fonts';

class JumpSignal { constructor(public to: string) {} }
class EndSignal {}

export interface RunRequest { script?: string; actions?: Action[]; host: string; }

const BOX_Y = 146, BOX_H = 68;
const TAG_LABEL: Record<string, string> = { ask: 'ВОПРОС', press: 'УТОЧНИТЬ', doubt: 'УСОМНИТЬСЯ', evidence: 'УЛИКА', accuse: 'ОБВИНИТЬ', leave: '' };
const TAG_COLOR: Record<string, string> = { ask: C.teal4, press: C.amber2, doubt: C.amber3, evidence: C.cyan, accuse: C.red2, leave: C.grey2 };

/**
 * Overlay that executes narrative scripts: dialogue lines with portraits and
 * typewriter text, choices (incl. timed), and state actions. Host scenes get
 * events for presentation effects (hide, shake, flash, transitions).
 */
export class DialogueScene extends Phaser.Scene {
  host!: Phaser.Scene;
  box!: Phaser.GameObjects.Container;
  portrait!: Phaser.GameObjects.Sprite;
  portraitFrame!: Phaser.GameObjects.Image;
  nameText!: Phaser.GameObjects.BitmapText;
  nameTab!: Phaser.GameObjects.Image;
  lines: Phaser.GameObjects.BitmapText[] = [];
  nextIcon!: Phaser.GameObjects.Image;
  iconImg!: Phaser.GameObjects.Image;
  staticFx!: Phaser.GameObjects.TileSprite;
  advance: (() => void) | null = null;
  typing = false;
  skipTyping = false;
  font = 'body';
  pending: { kind: 'goto' | 'scene'; key: string; data?: any } | null = null;
  speakerKey = '';
  speakerWho = '';
  emo = 'neutral';
  talkTimer?: Phaser.Time.TimerEvent;
  blinkTimer?: Phaser.Time.TimerEvent;
  choiceObjs: Phaser.GameObjects.GameObject[] = [];
  toastY = 18;
  keyHandler!: (e: KeyboardEvent) => void;

  constructor() { super('dialogue'); }

  create(req: RunRequest) {
    this.host = this.scene.get(req.host);
    this.pending = null;
    this.toastY = 18;
    this.box = this.add.container(0, 0).setVisible(false);
    const panel = panelImg(this, 4, BOX_Y, 376, BOX_H, C.amber);
    this.portraitFrame = panelImg(this, 8, BOX_Y + 2, 60, BOX_H - 4, C.burg2);
    this.portrait = this.add.sprite(10, BOX_Y + 2, 'portrait_reed', 0).setOrigin(0, 0);
    this.iconImg = this.add.image(38, BOX_Y + 34, 'icon_radio').setVisible(false);
    this.staticFx = this.add.tileSprite(10, BOX_Y + 2, 56, 64, 'static_noise').setOrigin(0, 0).setAlpha(0.35).setVisible(false);
    this.nameTab = panelImg(this, 72, BOX_Y - 9, 110, 12, C.amber);
    this.nameText = txt(this, 78, BOX_Y - 7, '', C.amber3);
    this.nameTab.setOrigin(0, 0);
    this.nextIcon = this.add.image(370, BOX_Y + BOX_H - 9, 'ui_next').setOrigin(0, 0);
    this.tweens.add({ targets: this.nextIcon, y: '+=2', duration: 300, yoyo: true, repeat: -1, ease: 'Stepped' });
    this.box.add([panel, this.portraitFrame, this.portrait, this.iconImg, this.staticFx, this.nameTab, this.nameText, this.nextIcon]);
    this.box.setDepth(10);

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { if (!p.rightButtonDown()) this.onAdvance(); });
    this.keyHandler = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') this.onAdvance();
      else if (e.code === 'Escape' && !this.scene.isActive('pause')) {
        this.scene.pause();
        this.scene.launch('pause', { from: 'dialogue' });
        this.scene.bringToTop('pause');
        this.scene.bringToTop('crt');
      }
    };
    this.input.keyboard!.on('keydown', this.keyHandler);

    const actions = req.actions ?? SCRIPTS[req.script ?? ''] ?? [];
    this.runTop(actions).then(() => this.finish());
  }

  update(_t: number, dt: number) {
    if (this.staticFx.visible) { this.staticFx.tilePositionY += dt * 0.2; this.staticFx.tilePositionX = Math.floor(Math.random() * 40); }
  }

  onAdvance() {
    if (this.choiceObjs.length) return;
    if (this.typing) { this.skipTyping = true; return; }
    const a = this.advance; this.advance = null; a?.();
  }

  // ------------------------------------------------------------------ runner
  async runTop(actions: Action[]) {
    const labels = new Map<string, number>();
    actions.forEach((a, i) => { if (a.t === 'label') labels.set(a.id, i); });
    let pc = 0;
    while (pc < actions.length) {
      try {
        await this.exec(actions[pc]);
        pc++;
      } catch (e) {
        if (e instanceof JumpSignal) {
          const i = labels.get(e.to);
          if (i === undefined) { console.warn('missing label', e.to); return; }
          pc = i + 1;
        } else if (e instanceof EndSignal) return;
        else { console.error(e); return; }
      }
    }
  }

  async runList(list: Action[]) { for (const a of list) await this.exec(a); }

  async exec(a: Action): Promise<void> {
    if (this.pending) throw new EndSignal();
    switch (a.t) {
      case 'say': return this.say(a.who, a.text, a.emo);
      case 'choice': return this.choice(a.options, a.prompt, a.timeout);
      case 'label': return;
      case 'jump': throw new JumpSignal(a.to);
      case 'end': throw new EndSignal();
      case 'if': return this.runList(check(a.cond) ? a.then : (a.else ?? []));
      case 'flag': State.setFlag(a.k, a.v ?? true); return;
      case 'inc': State.setFlag(a.k, (Number(State.flag(a.k)) || 0) + 1); return;
      case 'give': if (State.give(a.ev)) await this.toastEvidence(a.ev); return;
      case 'rel': State.rel(a.who, a.d); if (a.d !== 0) this.toast(a.d > 0 ? `${SPEAKER_NAMES[a.who] ?? a.who}: доверие выросло` : `${SPEAKER_NAMES[a.who] ?? a.who}: доверие упало`, a.d > 0 ? C.teal4 : C.red2); return;
      case 'objective': State.setObjective(a.text); this.toast('ЗАДАЧА: ' + a.text, C.amber3); Audio.sfx('note'); return;
      case 'clock': State.setClock(a.v); return;
      case 'sfx': Audio.sfx(a.id); return;
      case 'music': Audio.music(a.id); return;
      case 'amb': Audio.ambience(a.ids); return;
      case 'wait': this.box.setVisible(false); return new Promise((r) => this.time.delayedCall(a.ms, r));
      case 'shake': if (Settings.data.shake) this.host.cameras.main.shake(a.i === 2 ? 400 : 220, a.i === 2 ? 0.012 : 0.006); return;
      case 'flash': this.host.cameras.main.flash(250, 200, 220, 255); return;
      case 'goto': this.pending = { kind: 'goto', key: a.loc, data: a.data }; throw new EndSignal();
      case 'scene': this.pending = { kind: 'scene', key: a.key, data: a.data }; throw new EndSignal();
      case 'run': return this.runTop(SCRIPTS[a.id] ?? []);
      case 'deduce': State.deduce(a.id); return;
      case 'caption': return this.caption(a.text, a.sub);
      case 'cg': this.host.events.emit('script:cg', a.key); return;
      case 'hide': this.host.events.emit('script:hide', a.id); return;
      case 'save': this.host.events.emit('script:save'); return;
    }
  }

  finish() {
    this.input.keyboard?.off('keydown', this.keyHandler);
    const pending = this.pending;
    const host = this.host;
    this.scene.stop();
    host.events.emit('script:done', pending);
  }

  // ---------------------------------------------------------------- dialogue
  interpolate(s: string) {
    return s.replace(/\{(\w+)\}/g, (_, k) => String(State.flag(k) ?? ''));
  }

  async say(who: string, raw: string, emo?: string) {
    const text = this.interpolate(raw);
    this.box.setVisible(true);
    this.setSpeaker(who, emo);
    // 0 = small pixel font, 1 = medium (bold 8px face, default), 2 = large (2x)
    const size = Settings.data.textSize;
    const scale = size === 2 ? 2 : 1;
    const font = size === 1 ? 'head' : 'body';
    const tx = this.portraitFrame.visible ? 74 : 14, ty = BOX_Y + 6;
    const maxW = Math.floor((376 - (tx - 4) - 14) / scale);
    const lineH = size === 1 ? 13 : 11 * scale;
    const maxLines = Math.floor((BOX_H - 10) / lineH);
    const all = wrap(text, maxW, font);
    this.font = font;
    const color = who === 'think' ? C.teal4 : who === 'tape' || who === 'radio' ? C.beige2 : C.beige3;
    for (let page = 0; page < all.length; page += maxLines) {
      const chunk = all.slice(page, page + maxLines);
      await this.typePage(chunk, tx, ty, lineH, scale, color);
      await new Promise<void>((r) => { this.nextIcon.setVisible(true); this.advance = () => { Audio.sfx('tick'); r(); }; });
      this.nextIcon.setVisible(false);
    }
    this.stopTalking();
  }

  async typePage(lines: string[], x: number, y: number, lineH: number, scale: number, color: string) {
    this.lines.forEach((l) => l.destroy());
    this.lines = lines.map((_, i) => txt(this, x, y + i * lineH, '', color, this.font).setScale(scale).setDepth(11));
    this.typing = true; this.skipTyping = false;
    this.nextIcon.setVisible(false);
    this.startTalking();
    const delay = charDelay();
    for (let i = 0; i < lines.length; i++) {
      const full = lines[i];
      if (delay === 0 || this.skipTyping) { this.lines[i].setText(full); continue; }
      for (let c = 1; c <= full.length; c++) {
        if (this.skipTyping) { this.lines[i].setText(full); break; }
        this.lines[i].setText(full.slice(0, c));
        if (c % 2 === 0 && full[c - 1] !== ' ') Audio.sfx('type');
        const ch = full[c - 1];
        const pause = ch === '.' || ch === '?' || ch === '!' ? delay * 6 : ch === ',' || ch === '—' ? delay * 3 : delay;
        await new Promise((r) => this.time.delayedCall(pause, r));
      }
    }
    for (let i = 0; i < lines.length; i++) this.lines[i].setText(lines[i]);
    this.typing = false;
    this.stopTalking();
  }

  setSpeaker(who: string, emo?: string) {
    const portraitKey = who === 'think' ? 'reed' : who;
    const hasPortrait = !!PORTRAIT_FRAMES[portraitKey];
    this.speakerKey = hasPortrait ? portraitKey : '';
    this.emo = emo && hasPortrait && PORTRAIT_FRAMES[portraitKey][emo] !== undefined ? emo : 'neutral';
    if (hasPortrait && PORTRAIT_FRAMES[portraitKey][this.emo] === undefined) this.emo = Object.keys(PORTRAIT_FRAMES[portraitKey])[0];
    const suppress = (this.host as any).suppressPortrait === who;
    this.speakerWho = who;
    this.portrait.setVisible(hasPortrait && !suppress);
    this.portraitFrame.setVisible(!suppress && who !== 'narr');
    this.iconImg.setVisible(!hasPortrait && who !== 'narr');
    if (!hasPortrait) this.iconImg.setTexture(who === 'tape' ? 'icon_cassette' : who === 'radio' ? 'icon_radio' : 'icon_quote');
    if (hasPortrait) {
      this.portrait.setTexture('portrait_' + portraitKey, PORTRAIT_FRAMES[portraitKey][this.emo]);
      this.portrait.setAlpha(1);
      this.portrait.clearTint();
    }
    this.staticFx.setVisible(who === 'voice' || who === 'tape' || who === 'radio');
    const name = who === 'think' ? 'РИД, ПРО СЕБЯ' : SPEAKER_NAMES[who] ?? '';
    this.nameText.setText(name);
    this.nameTab.setVisible(!!name); this.nameText.setVisible(!!name);
    this.nameTab.setDisplaySize(Math.max(40, measure(name) + 14), 12);
    const nx = this.portraitFrame.visible ? 72 : 10;
    this.nameTab.setX(nx); this.nameText.setX(nx + 6);
    this.host.events.emit('dlg:speak', who, this.emo, false);
    this.scheduleBlink();
  }

  frame(suffix = '') {
    const f = PORTRAIT_FRAMES[this.speakerKey];
    return f?.[this.emo + suffix] ?? f?.[this.emo] ?? 0;
  }

  startTalking() {
    this.host.events.emit('dlg:speak', this.speakerWho, this.emo, true);
    if (!this.speakerKey) return;
    this.talkTimer?.remove();
    let open = false;
    this.talkTimer = this.time.addEvent({ delay: 110, loop: true, callback: () => {
      open = !open && Math.random() < 0.8;
      this.portrait.setFrame(this.frame(open ? '_talk' : ''));
    } });
  }

  stopTalking() {
    this.host.events.emit('dlg:speak', this.speakerWho, this.emo, false);
    this.talkTimer?.remove(); this.talkTimer = undefined;
    if (this.speakerKey) this.portrait.setFrame(this.frame());
  }

  scheduleBlink() {
    this.blinkTimer?.remove();
    this.blinkTimer = this.time.addEvent({ delay: Phaser.Math.Between(1800, 4200), callback: () => {
      if (this.speakerKey && !this.talkTimer) {
        this.portrait.setFrame(this.frame('_blink'));
        this.time.delayedCall(110, () => { if (!this.talkTimer) this.portrait.setFrame(this.frame()); });
      }
      this.scheduleBlink();
    } });
  }

  // ----------------------------------------------------------------- choices
  async choice(options: ChoiceOpt[], prompt?: string, timeout?: { ms: number; do: Action[] }) {
    const visible = options.filter((o) => check(o.if) && !(o.once && State.flag(o.once)));
    if (!visible.length) return;
    this.box.setVisible(true);
    this.lines.forEach((l) => l.destroy()); this.lines = [];
    this.nextIcon.setVisible(false);
    if (prompt) this.lines.push(txt(this, 74, BOX_Y + 6, prompt, C.grey2).setDepth(11));
    const rowH = 11;
    const startY = BOX_Y + (prompt ? 18 : 6);
    const maxRows = Math.floor((BOX_H - (prompt ? 20 : 8)) / rowH);
    // If too many options for the box, grow upward with a separate panel.
    const extra = Math.max(0, visible.length - maxRows);
    let baseY = startY;
    if (extra > 0) {
      const ph = visible.length * rowH + 10;
      const pimg = panelImg(this, 70, BOX_Y - ph - 4, 306, ph, C.amber);
      this.choiceObjs.push(pimg);
      baseY = BOX_Y - ph + 1;
    }
    return new Promise<void>((resolve) => {
      let idx = 0;
      const rows: Phaser.GameObjects.BitmapText[] = [];
      const tags: Phaser.GameObjects.BitmapText[] = [];
      const caret = this.add.image(0, 0, 'ui_caret').setOrigin(0, 0).setDepth(12);
      this.choiceObjs.push(caret);
      visible.forEach((o, i) => {
        const y = baseY + i * rowH;
        let x = 84;
        if (o.tag && TAG_LABEL[o.tag]) {
          const tg = txt(this, x, y, '[' + TAG_LABEL[o.tag] + ']', TAG_COLOR[o.tag]).setDepth(12);
          tags.push(tg); this.choiceObjs.push(tg);
          x += tg.width + 4;
        }
        const t = txt(this, x, y, o.text, C.beige1).setDepth(12);
        const hit = this.add.rectangle(80, y - 1, 296, rowH, 0, 0).setOrigin(0, 0).setDepth(12).setInteractive();
        hit.on('pointerover', () => sel(i));
        hit.on('pointerdown', () => { sel(i); pick(); });
        rows.push(t); this.choiceObjs.push(t, hit);
      });
      let bar: Phaser.GameObjects.Rectangle | null = null;
      let timer: Phaser.Time.TimerEvent | null = null;
      if (timeout) {
        bar = this.add.rectangle(74, BOX_Y + BOX_H - 5, 300, 2, tint(C.red2)).setOrigin(0, 0).setDepth(12);
        this.choiceObjs.push(bar);
        this.tweens.add({ targets: bar, width: 0, duration: timeout.ms });
        timer = this.time.delayedCall(timeout.ms, () => { done(null); });
      }
      const sel = (i: number) => {
        if (i !== idx) Audio.sfx('tick');
        idx = i;
        rows.forEach((r, k) => r.setTint(tint(readable(k === idx ? C.amber3 : C.beige1))));
        caret.setPosition(76, baseY + idx * rowH);
      };
      const keyh = (e: KeyboardEvent) => {
        if (e.code === 'ArrowDown' || e.code === 'KeyS') sel((idx + 1) % rows.length);
        else if (e.code === 'ArrowUp' || e.code === 'KeyW') sel((idx - 1 + rows.length) % rows.length);
        else if (e.code === 'Enter' || e.code === 'Space') pick();
        else if (/^Digit[1-9]$/.test(e.code)) { const n = +e.code.slice(5) - 1; if (n < rows.length) { sel(n); pick(); } }
      };
      this.input.keyboard!.on('keydown', keyh);
      const pick = () => done(visible[idx]);
      let finished = false;
      const done = async (o: ChoiceOpt | null) => {
        if (finished) return; finished = true;
        timer?.remove();
        this.input.keyboard!.off('keydown', keyh);
        Audio.sfx(o ? 'select' : 'deny');
        this.choiceObjs.forEach((g) => g.destroy()); this.choiceObjs = [];
        this.lines.forEach((l) => l.destroy()); this.lines = [];
        try {
          if (o) { if (o.once) State.setFlag(o.once); await this.runList(o.do); }
          else if (timeout) await this.runList(timeout.do);
          resolve();
        } catch (e) {
          // propagate jumps / ends to the top-level loop
          (resolve as any)._err = e;
          this.pendingThrow = e;
          resolve();
        }
      };
      sel(0);
    }).then(() => {
      if (this.pendingThrow) { const e = this.pendingThrow; this.pendingThrow = null; throw e; }
    });
  }
  pendingThrow: unknown = null;

  // ---------------------------------------------------------------- caption
  async caption(text: string, sub?: string) {
    this.box.setVisible(false);
    const veil = this.add.rectangle(0, 0, 384, 216, 0x000000, 0).setOrigin(0, 0).setDepth(20);
    const t = txt(this, 0, 98, text, C.amber3, 'head').setDepth(21).setAlpha(0);
    t.setX(Math.round(192 - t.width / 2));
    const s = sub ? txt(this, 0, 114, sub, C.beige1).setDepth(21).setAlpha(0) : null;
    if (s) s.setX(Math.round(192 - s.width / 2));
    this.tweens.add({ targets: veil, fillAlpha: 0.85, duration: 400 });
    this.tweens.add({ targets: [t, s].filter(Boolean), alpha: 1, duration: 600, delay: 200 });
    Audio.sfx('drone_hit');
    await new Promise<void>((r) => this.time.delayedCall(900, () => { this.advance = r; }));
    this.tweens.add({ targets: [veil, t, s].filter(Boolean), alpha: 0, duration: 300, onComplete: () => { veil.destroy(); t.destroy(); s?.destroy(); } });
  }

  // ------------------------------------------------------------------ toasts
  async toastEvidence(id: string) {
    const ev = EVIDENCE[id];
    if (!ev) return;
    Audio.sfx('evidence');
    const c = this.add.container(0, 0).setDepth(30);
    const p = panelImg(this, 0, 0, 220, 34, C.cyan);
    const ic = this.add.image(6, 5, 'icon_' + ev.icon).setOrigin(0, 0);
    const a = txt(this, 34, 6, 'НОВАЯ УЛИКА', C.cyan);
    const b = txt(this, 34, 18, ev.name, C.beige3);
    c.add([p, ic, a, b]);
    c.setPosition(384, 16);
    this.tweens.add({ targets: c, x: 160, duration: 260, ease: 'Cubic.Out' });
    this.tweens.add({ targets: ic, scale: { from: 1.5, to: 1 }, duration: 260, ease: 'Back.Out' });
    this.time.delayedCall(2600, () => this.tweens.add({ targets: c, x: 384, duration: 260, ease: 'Cubic.In', onComplete: () => c.destroy() }));
    await new Promise((r) => this.time.delayedCall(450, r));
  }

  toast(text: string, color: string) {
    const w = Math.min(360, measure(text) + 16);
    const c = this.add.container(Math.round(192 - w / 2), -16).setDepth(30);
    c.add([panelImg(this, 0, 0, w, 14, color), txt(this, 8, 3, text, color)]);
    const y = this.toastY; this.toastY += 16;
    this.tweens.add({ targets: c, y, duration: 220, ease: 'Cubic.Out' });
    this.time.delayedCall(2800, () => this.tweens.add({ targets: c, alpha: 0, duration: 300, onComplete: () => { c.destroy(); this.toastY = Math.max(18, this.toastY - 16); } }));
  }
}

export function runScript(from: Phaser.Scene, script: string | Action[]) {
  const data: RunRequest = typeof script === 'string' ? { script, host: from.scene.key } : { actions: script, host: from.scene.key };
  from.scene.launch('dialogue', data);
  from.scene.bringToTop('dialogue');
}

export function evidenceName(id: string) { return EVIDENCE[id]?.name ?? id; }
