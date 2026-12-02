import Phaser from 'phaser';
import { EVIDENCE } from '../../content/evidence';
import { CHARACTERS } from '../../content/characters';
import { storyCharacters, storyEvidenceTotal } from '../../content/registry';
import { State, check } from '../state/GameState';
import { Audio } from '../audio/AudioSystem';
import { C, tint } from '../art/palette';
import { txt, panelImg, closeButton } from '../ui/Ui';
import { wrap } from '../art/fonts';
import { PORTRAIT_FRAMES } from '../art/portraits';

const KIND: Record<string, string> = { photo: 'ФОТОГРАФИЯ', document: 'ДОКУМЕНТ', record: 'ЗАПИСЬ / ВЫПИСКА', audio: 'АУДИОЗАПИСЬ', object: 'ВЕЩДОК', testimony: 'ПОКАЗАНИЯ' };
const COLS = 6, ROWS = 4, SLOT = 28;

/** Evidence case file + character dossiers. Also used to pick evidence to present. */
export class EvidenceScene extends Phaser.Scene {
  from = 'location';
  mode: 'view' | 'present' = 'view';
  tab: 'ev' | 'chars' = 'ev';
  sel = 0;
  page!: Phaser.GameObjects.Container;
  statement = '';

  constructor() { super('evidence'); }

  create(data: { from: string; mode?: 'view' | 'present'; tab?: 'ev' | 'chars'; statement?: string }) {
    this.from = data.from; this.mode = data.mode ?? 'view'; this.tab = data.tab ?? 'ev'; this.sel = 0;
    this.statement = data.statement ?? '';
    this.add.rectangle(0, 0, 384, 216, tint(C.ink), 0.82).setOrigin(0, 0);
    panelImg(this, 6, 6, 372, 204, this.mode === 'present' ? C.cyan : C.amber);
    closeButton(this, 360, 9);
    this.page = this.add.container(0, 0);
    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => this.onKey(e));
    Audio.sfx('paper');
    this.cameras.main.setAlpha(0);
    this.tweens.add({ targets: this.cameras.main, alpha: 1, duration: 160 });
    this.draw();
  }

  items() {
    if (this.tab === 'ev') return State.s.evidence;
    return storyCharacters().filter((c) => (c.met !== undefined ? check(c.met) : this.met(c.id))).map((c) => c.id);
  }

  met(id: string) {
    const f = State.s.flags;
    switch (id) {
      case 'reed': return true;
      case 'voice': return !!f.call_done;
      case 'brice': return !!f.chief_intro;
      case 'ida': return !!f.hall_intro;
      case 'frank': return !!f.studio_intro || !!f.brice_done;
      case 'evelyn': return State.has('photo_evelyn') || !!f.street_intro;
      case 'cole': return State.has('death_report');
    }
    return false;
  }

  draw() {
    this.page.removeAll(true);
    const P = this.page;
    // tabs
    const tabs: ['ev' | 'chars', string][] = [['ev', 'УЛИКИ'], ['chars', 'ДОСЬЕ']];
    tabs.forEach(([k, label], i) => {
      if (this.mode === 'present' && k === 'chars') return;
      const t = txt(this, 16 + i * 60, 12, label, this.tab === k ? C.amber3 : C.grey2, 'head');
      t.setInteractive(new Phaser.Geom.Rectangle(-2, -2, t.width + 4, 12), Phaser.Geom.Rectangle.Contains);
      t.on('pointerdown', () => { if (this.tab !== k) { this.tab = k; this.sel = 0; Audio.sfx('select'); this.draw(); } });
      P.add(t);
    });
    if (this.mode === 'present') {
      P.add(txt(this, 16, 12, 'ПРЕДЪЯВИТЬ УЛИКУ', C.cyan, 'head'));
      P.add(txt(this, 16, 24, 'Против: ' + this.statement, C.beige1));
    }
    const ids = this.items();
    if (this.sel >= ids.length) this.sel = Math.max(0, ids.length - 1);
    P.add(txt(this, 16, 200, this.mode === 'present' ? 'ENTER предъявить   ESC отмена' : 'СТРЕЛКИ выбор   Q/E вкладки   ESC назад', C.grey1));
    if (this.tab === 'ev') this.drawEvidence(ids); else this.drawChars(ids);
  }

  drawEvidence(ids: string[]) {
    const P = this.page;
    const gx = 16, gy = 36;
    for (let i = 0; i < COLS * ROWS; i++) {
      const x = gx + (i % COLS) * (SLOT + 2), y = gy + Math.floor(i / COLS) * (SLOT + 2);
      const slot = this.add.rectangle(x, y, SLOT, SLOT, tint(i === this.sel && i < ids.length ? C.navy2 : C.night)).setOrigin(0, 0).setStrokeStyle(1, tint(i === this.sel && i < ids.length ? C.amber3 : C.navy));
      P.add(slot);
      const id = ids[i];
      if (!id) continue;
      const ic = this.add.image(x + 2, y + 2, 'icon_' + EVIDENCE[id].icon).setOrigin(0, 0);
      P.add(ic);
      if (State.s.newEvidence.includes(id)) P.add(this.add.rectangle(x + SLOT - 5, y + 2, 3, 3, tint(C.cyan)).setOrigin(0, 0));
      slot.setInteractive();
      slot.on('pointerover', () => { if (this.sel !== i) { this.sel = i; Audio.sfx('tick'); this.draw(); } });
      slot.on('pointerdown', () => { this.sel = i; if (this.mode === 'present') this.pick(); else this.draw(); });
    }
    P.add(txt(this, 16, 158, `Собрано: ${ids.length} / ${storyEvidenceTotal()}`, C.grey2));
    P.add(txt(this, 16, 170, `Выводы: ${State.s.deductions.length}`, C.grey2));
    if (State.s.objective) P.add(txt(this, 16, 182, wrap('Задача: ' + State.s.objective, 172)[0], C.amber1));
    const id = ids[this.sel];
    const dx = 204;
    if (!id) { P.add(txt(this, dx, 40, 'Улик пока нет.', C.grey2)); return; }
    const ev = EVIDENCE[id];
    // mark viewed
    State.s.newEvidence = State.s.newEvidence.filter((n) => n !== id);
    P.add(this.add.image(dx, 34, 'icon_' + ev.icon).setOrigin(0, 0).setScale(2));
    P.add(txt(this, dx + 54, 36, KIND[ev.kind], C.grey2));
    const nameLines = wrap(ev.name, 112);
    nameLines.slice(0, 3).forEach((l, i) => P.add(txt(this, dx + 54, 48 + i * 11, l, C.amber3)));
    let y = 86;
    const block = (label: string, body: string, col: string) => {
      if (y > 190) return;
      P.add(txt(this, dx, y, label, C.grey2)); y += 10;
      for (const l of wrap(body, 166)) { if (y > 192) break; P.add(txt(this, dx, y, l, col)); y += 10; }
      y += 3;
    };
    block('ОПИСАНИЕ', ev.desc, C.beige3);
    block('ГДЕ', ev.where + '. ' + ev.context, C.beige1);
    block('ЗНАЧЕНИЕ', ev.relevance, C.teal4);
    if (this.mode === 'present') {
      const b = txt(this, 300, 200, '[ ПРЕДЪЯВИТЬ ]', C.cyan);
      b.setInteractive(new Phaser.Geom.Rectangle(-2, -2, b.width + 4, 12), Phaser.Geom.Rectangle.Contains);
      b.on('pointerdown', () => this.pick());
      P.add(b);
    }
  }

  drawChars(ids: string[]) {
    const P = this.page;
    ids.forEach((id, i) => {
      const c = CHARACTERS.find((x) => x.id === id)!;
      const y = 34 + i * 18;
      const r = this.add.rectangle(14, y - 2, 120, 16, tint(i === this.sel ? C.navy2 : C.night)).setOrigin(0, 0).setStrokeStyle(1, tint(i === this.sel ? C.amber3 : C.navy));
      r.setInteractive();
      r.on('pointerover', () => { if (this.sel !== i) { this.sel = i; Audio.sfx('tick'); this.draw(); } });
      P.add(r);
      P.add(txt(this, 20, y + 2, c.name, i === this.sel ? C.amber3 : C.beige1));
    });
    const c = CHARACTERS.find((x) => x.id === ids[this.sel]);
    if (!c) return;
    const dx = 142;
    if (PORTRAIT_FRAMES[c.id]) {
      P.add(panelImg(this, dx, 30, 60, 68, C.burg2));
      P.add(this.add.image(dx + 2, 32, 'portrait_' + c.id, 0).setOrigin(0, 0));
    }
    P.add(txt(this, dx + 66, 32, c.name.toUpperCase(), C.amber3));
    P.add(txt(this, dx + 66, 44, c.role, C.beige1));
    P.add(txt(this, dx + 66, 55, c.age, C.grey2));
    const rel = State.s.rel[c.id];
    if (rel !== undefined && c.id !== 'reed') {
      P.add(txt(this, dx + 66, 70, 'ОТНОШЕНИЕ', C.grey2));
      for (let k = -3; k <= 3; k++) P.add(this.add.rectangle(dx + 66 + (k + 3) * 9, 82, 7, 5, tint(k === 0 ? C.grey1 : (k < 0 ? (rel <= k ? C.red2 : C.burg0) : (rel >= k ? C.teal4 : C.teal0)))).setOrigin(0, 0));
    }
    let y = 104;
    for (const l of wrap(c.bio, 226)) { P.add(txt(this, dx, y, l, C.beige3)); y += 10; }
    y += 2;
    for (const l of wrap(c.traits, 226)) { P.add(txt(this, dx, y, l, C.beige1)); y += 10; }
    y += 4;
    P.add(txt(this, dx, y, 'ЗАМЕТКИ', C.grey2)); y += 10;
    for (const n of c.notes.filter((n) => check(n.if))) {
      for (const l of wrap('— ' + n.text, 226)) { if (y > 194) break; P.add(txt(this, dx, y, l, C.teal4)); y += 10; }
    }
  }

  onKey(e: KeyboardEvent) {
    const n = this.items().length;
    const cols = this.tab === 'ev' ? COLS : 1;
    if (e.code === 'Escape' || (e.code === 'KeyI' && this.mode === 'view')) return this.close(null);
    if (e.code === 'KeyQ' || e.code === 'KeyE') { if (this.mode === 'view') { this.tab = this.tab === 'ev' ? 'chars' : 'ev'; this.sel = 0; Audio.sfx('select'); this.draw(); } return; }
    if (!n) return;
    let s = this.sel;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') s = Math.min(n - 1, s + 1);
    else if (e.code === 'ArrowLeft' || e.code === 'KeyA') s = Math.max(0, s - 1);
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') s = Math.min(n - 1, s + cols);
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') s = Math.max(0, s - cols);
    else if ((e.code === 'Enter' || e.code === 'Space') && this.mode === 'present') return this.pick();
    if (s !== this.sel) { this.sel = s; Audio.sfx('tick'); this.draw(); }
  }

  pick() {
    const id = this.items()[this.sel];
    if (!id) return;
    Audio.sfx('select');
    this.close(id);
  }

  close(result: string | null) {
    if (!result) Audio.sfx('back');
    const from = this.scene.get(this.from);
    this.scene.stop();
    this.scene.resume(this.from);
    if (this.mode === 'present') from.events.emit('present', result);
    from.events.emit('resume');
  }
}
