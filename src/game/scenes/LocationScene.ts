import Phaser from 'phaser';
import { LOCATIONS } from '../../content/chapter1/locations';
import type { Action, Hotspot, LocationDef } from '../../content/types';
import { SCRIPTS } from '../../content/chapter1/scripts';
import { givesNew, roomHint } from '../systems/Hints';
import { State, check } from '../state/GameState';
import { Audio } from '../audio/AudioSystem';
import { C, tint, readable } from '../art/palette';
import { txt, panelImg, type UText } from '../ui/Ui';
import { measure } from '../art/fonts';
import { runScript } from './DialogueScene';
import { go, fadeIn } from '../systems/Flow';
import { setCursor } from './CrtScene';
import { Rain } from '../systems/Rain';
import { setupFx } from './fx';
import { PORTRAIT_FRAMES } from '../art/portraits';

const CURSOR_VERB: Record<string, string> = { look: 'Осмотреть', take: 'Взять', talk: 'Поговорить', exit: 'Идти' };

/**
 * First-person location view (the Snatcher-style "scene window"): hotspots with
 * hover feedback, keyboard focus cycling, NPC idle animation and a diegetic HUD.
 */
export class LocationScene extends Phaser.Scene {
  def!: LocationDef;
  spots: { h: Hotspot; zone: Phaser.GameObjects.Zone; sprite?: Phaser.GameObjects.Image; glint?: Phaser.GameObjects.Sprite }[] = [];
  focus = -1;
  busy = false;
  brackets!: Phaser.GameObjects.Graphics;
  label!: Phaser.GameObjects.Container;
  labelText!: UText;
  labelBg!: Phaser.GameObjects.Image;
  hud!: Phaser.GameObjects.Container;
  clockText!: UText;
  objText!: UText;
  leftText?: UText;
  leftBg!: Phaser.GameObjects.Rectangle;
  evBadge!: UText;
  npcs: Record<string, Phaser.GameObjects.Sprite> = {};
  unsub: (() => void) | null = null;
  afterRunning = false;

  constructor() { super('location'); }

  create(data: { id: string; resumed?: boolean; run?: string }) {
    (this as any)._leaving = false;
    this.busy = false; this.focus = -1; this.spots = []; this.npcs = {};
    this.def = LOCATIONS[data.id] ?? LOCATIONS.office;
    State.s.location = this.def.id;
    fadeIn(this, 700);
    const d = this.def;
    this.add.image(0, 0, d.bg).setOrigin(0, 0).setDepth(0);
    setupFx(this, d.id);
    for (const n of d.npcs ?? []) {
      if (!check(n.if)) continue;
      const spr = this.add.sprite(n.x, n.y, n.tex, 0).setOrigin(0, 0).setDepth(5);
      this.npcs[n.id] = spr;
      this.tweens.add({ targets: spr, y: n.y + 1, duration: 1600, yoyo: true, repeat: -1, ease: 'Stepped', easeParams: [2] });
      const key = n.tex.replace('bust_', '');
      const blink = () => {
        this.time.delayedCall(Phaser.Math.Between(2000, 5000), () => {
          if (!spr.active) return;
          spr.setFrame(PORTRAIT_FRAMES[key]?.neutral_blink ?? 2);
          this.time.delayedCall(120, () => { spr.setFrame(0); blink(); });
        });
      };
      blink();
    }
    if (d.fg) {
      this.add.image(0, 0, d.bg).setOrigin(0, 0).setDepth(8).setCrop(d.fg[0], d.fg[1], d.fg[2], d.fg[3]);
    }
    if (d.rain) new Rain(this, d.rain.count, { area: new Phaser.Geom.Rectangle(d.rain.x, d.rain.y, d.rain.w, d.rain.h), floor: d.rain.floor, depth: 9, alpha: d.rain.alpha });

    // Hotspots
    for (const h of d.hotspots) {
      const zone = this.add.zone(h.x, h.y, h.w, h.h).setOrigin(0, 0).setInteractive();
      let sprite: Phaser.GameObjects.Image | undefined;
      if (h.sprite) sprite = this.add.image(h.x + Math.round((h.w - this.textures.get(h.sprite).getSourceImage().width) / 2), h.y + Math.round((h.h - this.textures.get(h.sprite).getSourceImage().height) / 2), h.sprite).setOrigin(0, 0).setDepth(6);
      let glint: Phaser.GameObjects.Sprite | undefined;
      if (h.cursor === 'take') {
        glint = this.add.sprite(h.x + h.w / 2 - 3, h.y + h.h / 2 - 3, 'glint', 0).setOrigin(0, 0).setDepth(12).setVisible(false);
      }
      const entry = { h, zone, sprite, glint };
      this.spots.push(entry);
      zone.on('pointerover', () => this.hover(this.spots.indexOf(entry), true));
      zone.on('pointerout', () => { if (this.focus === this.spots.indexOf(entry)) this.hover(-1, true); });
      zone.on('pointerdown', (p: Phaser.Input.Pointer) => { if (!p.rightButtonDown()) this.activate(this.spots.indexOf(entry)); });
    }
    this.refreshSpots();
    // Glints on collectibles, staggered
    this.time.addEvent({ delay: 2600, loop: true, callback: () => {
      const g = this.spots.filter((s) => s.glint && s.zone.input?.enabled);
      if (!g.length || this.busy) return;
      const s = Phaser.Utils.Array.GetRandom(g);
      s.glint!.setVisible(true).setFrame(0);
      let f = 0;
      this.time.addEvent({ delay: 70, repeat: 4, callback: () => { f++; if (f > 3) s.glint!.setVisible(false); else s.glint!.setFrame(f); } });
    } });

    this.brackets = this.add.graphics().setDepth(20);
    this.labelBg = panelImg(this, 0, 0, 160, 14, C.amber).setDepth(21);
    this.labelText = txt(this, 6, 3, '', C.amber3).setDepth(22);
    this.label = this.add.container(0, 200, [this.labelBg, this.labelText]).setDepth(21).setVisible(false);

    this.buildHud();

    // Input
    const kb = this.input.keyboard!;
    kb.on('keydown', (e: KeyboardEvent) => this.onKey(e));
    this.input.on('pointermove', () => { if (!this.busy && this.focus < 0) setCursor(this, 'arrow'); });

    this.events.on('script:hide', (id: string) => { State.setFlag(`hid_${d.id}_${id}`); this.refreshSpots(); });
    this.events.on('script:save', () => { State.save('auto'); this.flashSaved(); });
    this.events.on('script:done', (pending: any) => this.onScriptDone(pending));
    this.events.on('resume', () => { this.refreshHud(); this.refreshSpots(); });
    this.unsub = State.on(() => this.refreshHud());
    this.events.once('shutdown', () => { this.unsub?.(); setCursor(this, 'arrow'); });

    Audio.music(d.music);
    Audio.ambience(d.amb);
    const entry = data.run ?? d.onEnter;
    // Block hotspots until the entry script starts, so a quick click can't race it.
    if (entry) { this.busy = true; this.time.delayedCall(data.resumed ? 300 : 650, () => this.run(entry)); }
    State.save('auto');
  }

  // ----------------------------------------------------------------- HUD
  buildHud() {
    const h = this.add.container(0, 0).setDepth(30);
    const bar = this.add.rectangle(0, 0, 384, 13, tint(C.ink), 1).setOrigin(0, 0);
    const line = this.add.rectangle(0, 13, 384, 1, tint(C.amber0)).setOrigin(0, 0);
    h.add([bar, line]);
    const name = txt(this, 4, 3, this.def.name.toUpperCase(), C.amber2);
    this.clockText = txt(this, name.width + 12, 3, State.s.clock, C.red2);
    const btn = (x: number, label: string, key: string, fn: () => void) => {
      const t = txt(this, x, 3, label, C.beige1);
      const k = txt(this, x - measure(key) - 3, 3, key, C.grey1);
      t.setInteractive(new Phaser.Geom.Rectangle(-2, -2, t.width + 4, 12), Phaser.Geom.Rectangle.Contains);
      t.on('pointerover', () => { t.setTint(tint(C.amber3)); Audio.sfx('tick'); setCursor(this, 'arrow'); });
      t.on('pointerout', () => t.setTint(tint(readable(C.beige1))));
      t.on('pointerdown', () => { if (!this.busy) { Audio.sfx('select'); fn(); } });
      h.add([k, t]);
      return t;
    };
    const evB = btn(258, 'УЛИКИ', 'I', () => this.openOverlay('evidence', {}));
    this.evBadge = txt(this, evB.x + evB.width + 2, 1, '', C.cyan);
    btn(312, 'ДОСКА', 'B', () => this.openOverlay('board', {}));
    btn(356, 'МЕНЮ', '', () => this.openOverlay('pause', {}));
    btn(196, 'ПОДСКАЗКА', 'H', () => this.showHint());
    // objective ticker at the bottom-left
    const objBg = this.add.rectangle(0, 203, 384, 13, tint(C.ink), 0.7).setOrigin(0, 0);
    this.objText = txt(this, 4, 205, '', C.beige1);
    // "evidence still here" hint under the top bar
    this.leftBg = this.add.rectangle(2, 15, 10, 11, tint(C.ink), 0.75).setOrigin(0, 0).setVisible(false);
    this.leftText = txt(this, 6, 16, '', C.amber3, 'sm').setVisible(false);
    h.add([name, this.clockText, this.evBadge, objBg, this.objText, this.leftBg, this.leftText]);
    this.hud = h;
    // Fixed exit button bottom-right: the same place in every room (mouse or E)
    this.exitBtn = this.add.container(0, 0).setDepth(31);
    this.refreshExit();
    this.refreshHud();
  }

  exitBtn!: Phaser.GameObjects.Container;
  exitIndex() {
    const ex = this.spots.map((s, i) => ({ s, i })).filter(({ s, i }) => s.h.cursor === 'exit' && this.visibleSpot(i));
    for (const id of ['exit', 'door', 'stairs', 'street']) { const f = ex.find(({ s }) => s.h.id === id); if (f) return f.i; }
    return ex.length ? ex[ex.length - 1].i : -1;
  }

  refreshExit() {
    if (!this.exitBtn?.active) return;
    this.exitBtn.removeAll(true);
    const i = this.exitIndex();
    if (i < 0) return;
    const label = txt(this, 0, 0, this.spots[i].h.name, C.beige3, 'bodyB');
    const key = txt(this, 0, 0, 'E', C.grey2, 'sm');
    const w = label.width + 34, x = 380 - w, y = 186;
    const bg = this.add.rectangle(x, y, w, 15, tint(C.ink), 0.85).setOrigin(0, 0).setStrokeStyle(1, tint(C.teal3));
    const g = this.add.graphics();
    g.fillStyle(tint(C.teal3), 1); g.fillRect(x + 5, y + 3, 7, 10);
    g.fillStyle(tint(C.ink), 1); g.fillRect(x + 6, y + 4, 5, 9);
    g.fillStyle(tint(C.amber3), 1); g.fillTriangle(x + 13, y + 5, x + 13, y + 11, x + 17, y + 8); g.fillRect(x + 9, y + 7, 4, 2);
    label.setPosition(x + 20, y + 3);
    key.setPosition(x + w - 9, y + 4);
    this.exitBtn.add([bg, g, label, key]);
    bg.setInteractive({ cursor: 'pointer' });
    bg.on('pointerover', () => { bg.setStrokeStyle(1, tint(C.amber2)); (label as any).setTint?.(tint(C.amber3)); Audio.sfx('tick'); });
    bg.on('pointerout', () => { bg.setStrokeStyle(1, tint(C.teal3)); (label as any).setTint?.(tint(readable(C.beige3))); });
    bg.on('pointerdown', () => { const j = this.exitIndex(); if (j >= 0) this.activate(j); });
  }

  refreshHud() {
    if (!this.clockText?.active) return;
    this.clockText.setText(State.s.clock);
    const n = State.s.newEvidence.length;
    this.evBadge.setText(n ? '+' + n : '');
    this.objText.setText(State.s.objective ? 'ЗАДАЧА: ' + State.s.objective : '');
    const left = this.spots.filter((sp, i) => this.visibleSpot(i) && givesNew(SCRIPTS[sp.h.script ?? ''] ?? [])).length;
    if (this.leftText) {
      this.leftText.setText(left ? `В этой комнате ещё есть улики: ${left}` : '');
      this.leftText.setVisible(!!left); this.leftBg.setVisible(!!left);
      this.leftBg.width = this.leftText.width + 8;
    }
  }

  flashSaved() {
    const t = txt(this, 330, 205, 'СОХРАНЕНО', C.teal4).setDepth(32);
    this.tweens.add({ targets: t, alpha: 0, delay: 1200, duration: 500, onComplete: () => t.destroy() });
  }

  // ------------------------------------------------------------ hotspots
  visibleSpot(i: number) {
    const s = this.spots[i];
    return s && check(s.h.if) && !State.flag(`hid_${this.def.id}_${s.h.id}`);
  }

  refreshSpots() {
    this.spots.forEach((s, i) => {
      const v = this.visibleSpot(i);
      if (s.zone.input) s.zone.input.enabled = v;
      s.sprite?.setVisible(v);
      if (!v) s.glint?.setVisible(false);
    });
    // NPC visibility follows the matching hotspot (e.g. Evelyn leaves)
    for (const [id, spr] of Object.entries(this.npcs)) {
      const idx = this.spots.findIndex((s) => s.h.id === id);
      if (idx >= 0) spr.setVisible(this.visibleSpot(idx));
    }
    this.events.emit('fx:refresh');
    this.refreshExit();
    this.refreshHud();
  }

  hover(i: number, fromMouse = false) {
    if (this.busy) return;
    if (i >= 0 && !this.visibleSpot(i)) i = -1;
    // when spots overlap, prefer the smallest under the pointer
    if (fromMouse && i >= 0) {
      const p = this.input.activePointer;
      let best = i, area = Infinity;
      this.spots.forEach((s, k) => {
        if (!this.visibleSpot(k)) return;
        const h = s.h;
        if (p.worldX >= h.x && p.worldX < h.x + h.w && p.worldY >= h.y && p.worldY < h.y + h.h && h.w * h.h < area) { area = h.w * h.h; best = k; }
      });
      i = best;
    }
    if (i !== this.focus && i >= 0) Audio.sfx('hover');
    this.focus = i;
    this.brackets.clear();
    if (i < 0) { this.label.setVisible(false); setCursor(this, 'arrow'); return; }
    const h = this.spots[i].h;
    setCursor(this, h.cursor);
    this.drawBrackets(h);
    const text = `${CURSOR_VERB[h.cursor]}: ${h.name}`;
    this.labelText.setText(text);
    const w = measure(text) + 12;
    this.labelBg.setDisplaySize(w, 14);
    const lx = Phaser.Math.Clamp(Math.round(h.x + h.w / 2 - w / 2), 2, 382 - w);
    const ly = h.y + h.h + 3 > 186 ? Math.max(16, h.y - 17) : h.y + h.h + 3;
    this.label.setPosition(lx, ly).setVisible(true);
  }

  drawBrackets(h: Hotspot) {
    const g = this.brackets;
    const pulse = 1;
    const x0 = h.x - pulse, y0 = h.y - pulse, x1 = h.x + h.w + pulse, y1 = h.y + h.h + pulse;
    const L = Math.min(6, Math.floor(Math.min(h.w, h.h) / 3));
    g.fillStyle(tint(C.amber3), 1);
    for (const [x, y, dx, dy] of [[x0, y0, 1, 1], [x1 - 1, y0, -1, 1], [x0, y1 - 1, 1, -1], [x1 - 1, y1 - 1, -1, -1]] as const) {
      g.fillRect(dx > 0 ? x : x - L + 1, y, L, 1);
      g.fillRect(x, dy > 0 ? y : y - L + 1, 1, L);
    }
    if (this.spots[this.focus]?.sprite) this.spots[this.focus].sprite!.setTint(tint(C.amber4));
    this.spots.forEach((s, k) => { if (k !== this.focus) s.sprite?.clearTint(); });
  }

  onKey(e: KeyboardEvent) {
    if (this.busy) return;
    const order = this.spots.map((_, i) => i).filter((i) => this.visibleSpot(i))
      .sort((a, b) => (this.spots[a].h.x + this.spots[a].h.w / 2) - (this.spots[b].h.x + this.spots[b].h.w / 2));
    if (e.code === 'ArrowRight' || e.code === 'KeyD' || (e.code === 'Tab' && !e.shiftKey)) {
      e.preventDefault?.();
      const pos = order.indexOf(this.focus);
      this.hover(order[(pos + 1) % order.length]);
    } else if (e.code === 'ArrowLeft' || e.code === 'KeyA' || (e.code === 'Tab' && e.shiftKey)) {
      e.preventDefault?.();
      const pos = order.indexOf(this.focus);
      this.hover(order[(pos - 1 + order.length) % order.length]);
    } else if (e.code === 'Enter' || e.code === 'Space') {
      if (this.focus >= 0) this.activate(this.focus);
      else if (order.length) this.hover(order[0]);
    } else if (e.code === 'KeyI') this.openOverlay('evidence', {});
    else if (e.code === 'KeyB') this.openOverlay('board', {});
    else if (e.code === 'KeyH') this.showHint();
    else if (e.code === 'KeyE') { const j = this.exitIndex(); if (j >= 0) this.activate(j); }
    else if (e.code === 'Escape' || e.code === 'KeyP') this.openOverlay('pause', {});
  }

  activate(i: number) {
    if (this.busy || i < 0 || !this.visibleSpot(i)) return;
    const s = this.spots[i];
    Audio.sfx(s.h.cursor === 'take' ? 'paper' : 'select');
    this.tweens.add({ targets: s.sprite ?? s.zone, alpha: 0.6, duration: 60, yoyo: true });
    this.run(s.h.script);
  }

  showHint() {
    if (this.busy) return;
    const here = this.spots.filter((sp, i) => this.visibleSpot(i) && givesNew(SCRIPTS[sp.h.script ?? ''] ?? []));
    // outline the spots that still hold evidence
    const g = this.add.graphics().setDepth(19);
    g.lineStyle(1, tint(C.amber3), 1);
    here.forEach((sp) => g.strokeRect(sp.h.x + 0.5, sp.h.y + 0.5, sp.h.w - 1, sp.h.h - 1));
    this.tweens.add({ targets: g, alpha: 0.25, duration: 500, yoyo: true, repeat: 7, onComplete: () => g.destroy() });
    const lines = roomHint(this.def, here.map((sp) => sp.h.name));
    this.run(lines.map((text) => ({ t: 'say', who: 'hint', text }) as Action));
  }

  run(script: string | Action[]) {
    this.busy = true;
    this.brackets.clear();
    this.label.setVisible(false);
    setCursor(this, 'arrow');
    this.events.emit('fx:busy', true);
    runScript(this, script);
  }

  onScriptDone(pending: { kind: 'goto' | 'scene'; key: string; data?: any } | null) {
    this.busy = false;
    this.events.emit('fx:busy', false);
    this.refreshSpots();
    this.refreshHud();
    if (pending) {
      if (pending.kind === 'goto') go(this, 'location', { id: pending.key, ...(pending.data ?? {}) });
      else go(this, pending.key, pending.data ?? {});
      return;
    }
    if (this.def.afterScript && !this.afterRunning) {
      // story triggers (e.g. the phone rings after a few looks around)
      this.afterRunning = true;
      this.run(this.def.afterScript);
      return;
    }
    this.afterRunning = false;
    // re-show hover under pointer
    const p = this.input.activePointer;
    const idx = this.spots.findIndex((s, k) => this.visibleSpot(k) && p.worldX >= s.h.x && p.worldX < s.h.x + s.h.w && p.worldY >= s.h.y && p.worldY < s.h.y + s.h.h);
    if (idx >= 0 && !this.busy) this.hover(idx, true);
  }

  openOverlay(key: string, data: object) {
    if (this.busy) return;
    this.brackets.clear(); this.label.setVisible(false);
    this.scene.pause();
    this.scene.launch(key, { ...data, from: 'location' });
    this.scene.bringToTop(key);
  }
}

