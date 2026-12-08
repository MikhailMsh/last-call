import Phaser from 'phaser';
import { INTERROGATIONS } from '../../content/chapter1/interrogations';
import type { Action, InterrogationDef, Statement } from '../../content/types';
import { State, check } from '../state/GameState';
import { Audio } from '../audio/AudioSystem';
import { C, tint, readable } from '../art/palette';
import { txt, panelImg, type UText } from '../ui/Ui';
import { wrap } from '../art/fonts';
import { runScript } from './DialogueScene';
import { go, fadeIn } from '../systems/Flow';
import { PORTRAIT_FRAMES } from '../art/portraits';
import { whereToFind } from '../systems/Hints';
import { EVIDENCE } from '../../content/evidence';
import { Settings } from '../state/Settings';

type Mode = 'menu' | 'busy';

const VERBS = [
  { id: 'ask', label: 'Задать вопрос', color: C.teal4 },
  { id: 'press', label: 'Уточнить', color: C.amber2 },
  { id: 'doubt', label: 'Усомниться', color: C.amber3 },
  { id: 'present', label: 'Предъявить улику', color: C.cyan },
  { id: 'accuse', label: 'Обвинить', color: C.red2 },
  { id: 'leave', label: 'Закончить допрос', color: C.grey2 },
] as const;
const CONV_LABELS: Record<string, string> = { present: 'Показать улику', accuse: 'Сделать вывод', leave: 'Закончить разговор' };

/**
 * Interrogation as a state machine over statements:
 * unknown -> made (after a question) -> pressed -> exposed (lie proven).
 * Patience falls on wrong doubts, wrong evidence and wrong accusations.
 */
export class InterrogationScene extends Phaser.Scene {
  def!: InterrogationDef;
  bust!: Phaser.GameObjects.Sprite;
  emo = 'neutral';
  talking = false;
  stRows: Phaser.GameObjects.GameObject[] = [];
  verbRows: UText[] = [];
  verbCaret!: Phaser.GameObjects.Image;
  stCaret!: Phaser.GameObjects.Image;
  patienceBlocks: Phaser.GameObjects.Rectangle[] = [];
  selStatement = 0;
  selVerb = 0;
  focusCol: 'verbs' | 'statements' = 'verbs';
  mode: Mode = 'busy';
  ui!: Phaser.GameObjects.Container;
  detail!: UText;
  queue: Action[][] = [];
  afterScript: (() => void) | null = null;

  constructor() { super('interrogation'); }
  get suppressPortrait() { return this.def?.who; }

  get prog() { return State.interrogation(this.def.id, this.def.patience); }

  create(data: { id: string }) {
    (this as any)._leaving = false;
    this.def = INTERROGATIONS[data.id];
    this.mode = 'busy';
    this.selStatement = 0; this.selVerb = 0; this.focusCol = 'verbs';
    this.verbRows = []; this.stRows = [];
    fadeIn(this, 600);
    Audio.music('tension');
    // background: the location, darkened
    this.add.image(0, 0, this.def.bg).setOrigin(0, 0).setAlpha(0.35);
    this.add.rectangle(0, 0, 384, 216, tint(C.ink), 0.55).setOrigin(0, 0);
    // spotlight behind suspect
    const spot = this.add.ellipse(64, 90, 140, 150, tint(C.burg0), 0.7);
    this.tweens.add({ targets: spot, alpha: 0.5, duration: 2200, yoyo: true, repeat: -1 });
    panelImg(this, 4, 14, 120, 134, C.burg2);
    this.bust = this.add.sprite(8, 18, 'bust_' + this.def.who, 0).setOrigin(0, 0);
    this.bust.setCrop(0, 0, 112, 126);
    this.tweens.add({ targets: this.bust, y: 19, duration: 1700, yoyo: true, repeat: -1, ease: 'Stepped', easeParams: [2] });
    this.scheduleBlink();
    // header
    this.add.rectangle(0, 0, 384, 12, tint(C.ink)).setOrigin(0, 0);
    const conv = State.s.story === 'conv';
    txt(this, 4, 2, (conv ? 'РАЗГОВОР: ' : 'ДОПРОС: ') + this.def.name.toUpperCase(), C.amber3);
    txt(this, 250, 2, 'ТЕРПЕНИЕ', C.grey2);
    for (let i = 0; i < this.def.patience; i++) {
      this.patienceBlocks.push(this.add.rectangle(296 + i * 9, 3, 7, 6, tint(C.red2)).setOrigin(0, 0));
    }
    // statements panel
    panelImg(this, 128, 14, 252, 134, C.amber);
    txt(this, 136, 19, conv ? 'УТВЕРЖДЕНИЯ' : 'ПОКАЗАНИЯ', C.amber2);
    this.detail = txt(this, 136, 108, '', C.beige2).setDepth(2);
    this.stCaret = this.add.image(0, 0, 'ui_caret').setOrigin(0, 0).setVisible(false);
    // verbs panel
    panelImg(this, 4, 150, 376, 62, C.amber);
    VERBS.forEach((v, i) => {
      const x = 22 + (i % 3) * 122, y = 160 + Math.floor(i / 3) * 16;
      const t = txt(this, x, y, (State.s.story === 'conv' && CONV_LABELS[v.id]) || v.label, C.beige1);
      t.setInteractive(new Phaser.Geom.Rectangle(-10, -3, 120, 14), Phaser.Geom.Rectangle.Contains);
      t.on('pointerover', () => { if (this.mode === 'menu') { this.focusCol = 'verbs'; this.selectVerb(i); } });
      t.on('pointerdown', () => { if (this.mode === 'menu') { this.selectVerb(i); this.doVerb(); } });
      this.verbRows.push(t);
    });
    this.verbCaret = this.add.image(0, 0, 'ui_caret').setOrigin(0, 0);
    this.add.existing(this.verbCaret);
    this.guide = txt(this, 12, 196, '', C.amber2).setDepth(5);
    const hb = txt(this, 300, 196, 'H  ПОДСКАЗКА', C.amber3).setDepth(5);
    hb.setInteractive(new Phaser.Geom.Rectangle(-3, -2, hb.width + 6, 12), Phaser.Geom.Rectangle.Contains);
    hb.on('pointerdown', () => { if (this.mode === 'menu') this.hint(); });

    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => this.onKey(e));
    this.events.on('script:done', () => this.onScriptDone());
    this.events.on('dlg:speak', (who: string, emo: string, talking: boolean) => this.onSpeak(who, emo, talking));
    this.events.on('present', (id: string | null) => this.onPresent(id));
    this.events.on('resume', () => { this.refresh(); });

    this.refresh();
    if (!this.prog.statements.length && !this.prog.pressed.includes('__intro')) {
      this.prog.pressed.push('__intro');
      const tut: Action[] = State.flag('tut_int_' + State.s.story) ? [] : [
        { t: 'flag', k: 'tut_int_' + State.s.story },
        { t: 'say', who: 'hint', text: 'Это разговор с подозрением. Цель — найти, где собеседник говорит неправду.' },
        { t: 'say', who: 'hint', text: 'Сначала задавайте вопросы. Ответы появятся справа как утверждения.' },
        { t: 'say', who: 'hint', text: 'Потом выберите утверждение и покажите улику, которая ему противоречит. Ошибки отнимают терпение — красные квадраты вверху.' },
        { t: 'say', who: 'hint', text: 'Внизу всегда написан текущий шаг. Застряли — нажмите «Подсказка» (H).' },
      ];
      this.play([...this.def.intro, ...tut]);
    } else this.setMode('menu');
  }

  // ---------------------------------------------------------- presentation
  scheduleBlink() {
    this.time.delayedCall(Phaser.Math.Between(1800, 4200), () => {
      if (!this.talking) {
        this.bust.setFrame(this.frame('_blink'));
        this.time.delayedCall(120, () => { if (!this.talking) this.bust.setFrame(this.frame()); });
      }
      this.scheduleBlink();
    });
  }

  frame(suf = '') {
    const f = PORTRAIT_FRAMES[this.def.who];
    return f[this.emo + suf] ?? f[this.emo] ?? 0;
  }

  onSpeak(who: string, emo: string, talking: boolean) {
    if (who !== this.def.who) { this.talking = false; this.talkTimer?.remove(); this.talkTimer = undefined; this.bust.setFrame(this.frame()); return; }
    if (emo && PORTRAIT_FRAMES[this.def.who][emo] !== undefined) this.emo = emo;
    this.talking = talking;
    this.talkTimer?.remove(); this.talkTimer = undefined;
    this.bust.setFrame(this.frame());
    if (talking) {
      let open = false;
      this.talkTimer = this.time.addEvent({ delay: 120, loop: true, callback: () => { open = !open && Math.random() < 0.8; this.bust.setFrame(this.frame(open ? '_talk' : '')); } });
    }
  }
  talkTimer?: Phaser.Time.TimerEvent;
  guide!: UText;

  /** Progressive disclosure: verbs appear only when they make sense. */
  verbVisible(i: number): boolean {
    const id = VERBS[i].id;
    if (id === 'ask' || id === 'leave') return true;
    if (id === 'accuse') return this.prog.exposed.length > 0;
    return this.visibleStatements().length > 0;
  }
  visVerbs(): number[] { return VERBS.map((_, i) => i).filter((i) => this.verbVisible(i)); }

  visibleStatements(): Statement[] {
    return this.def.statements.filter((s) => this.prog.statements.includes(s.id));
  }

  refresh() {
    this.stRows.forEach((o) => o.destroy()); this.stRows = [];
    const list = this.visibleStatements();
    if (this.selStatement >= list.length) this.selStatement = Math.max(0, list.length - 1);
    list.forEach((s, i) => {
      const y = 32 + i * 13;
      const exposed = this.prog.exposed.includes(s.id);
      const pressed = this.prog.pressed.includes(s.id);
      const mark = exposed ? (State.s.story === 'conv' ? 'НЕВЕРНО' : 'ЛОЖЬ') : pressed ? 'УТОЧН.' : '';
      const t = txt(this, 146, y, s.note, exposed ? C.grey2 : i === this.selStatement && this.focusCol === 'statements' ? C.amber3 : C.beige2);
      t.setInteractive(new Phaser.Geom.Rectangle(-10, -2, 230, 12), Phaser.Geom.Rectangle.Contains);
      t.on('pointerdown', () => { if (this.mode === 'menu') { this.selStatement = i; this.focusCol = 'statements'; Audio.sfx('tick'); this.refresh(); } });
      this.stRows.push(t);
      if (exposed) this.stRows.push(this.add.rectangle(146, y + 4, t.width, 1, tint(C.red2)).setOrigin(0, 0));
      if (mark) this.stRows.push(txt(this, 346, y, mark, exposed ? C.red2 : C.teal3));
    });
    if (!list.length) this.stRows.push(txt(this, 146, 34, 'Пока ничего. Задайте вопрос.', C.grey1));
    const cur = list[this.selStatement];
    if (cur) {
      const lines = wrap('«' + cur.text + '»', 232).slice(0, 3);
      this.detail.setText(lines.join('\n')).setY(146 - lines.length * 11 - 2);
      this.detail.setTint(tint(readable(C.beige1)));
    } else this.detail.setText('');
    this.stCaret.setVisible(!!cur && this.focusCol === 'statements');
    if (cur) this.stCaret.setPosition(138, 32 + this.selStatement * 13);
    this.patienceBlocks.forEach((b, i) => b.setFillStyle(tint(i < this.prog.patience ? C.red2 : C.burg0)));
    const vis = this.visVerbs();
    if (!vis.includes(this.selVerb)) this.selVerb = vis[0];
    this.verbRows.forEach((r, i) => {
      const k = vis.indexOf(i);
      r.setVisible(k >= 0);
      if (k >= 0) r.setPosition(22 + (k % 3) * 122, 160 + Math.floor(k / 3) * 16);
    });
    const lies = this.def.statements.filter((x) => x.lie).length;
    const found = this.prog.exposed.length;
    const conv = State.s.story === 'conv';
    this.guide?.setText(
      !list.length ? 'Шаг 1. Задайте вопрос — ответ появится справа.'
      : !found ? 'Шаг 2. Выберите утверждение справа и покажите улику против него.'
      : found < lies ? `Неправда найдена: ${found} из ${lies}. Проверьте остальные утверждения.`
      : conv ? 'Шаг 3. Всё раскрыто — нажмите «Сделать вывод».' : 'Шаг 3. Ложь раскрыта — предъявите обвинение.');
    this.verbRows.forEach((r, i) => {
      const needsSt = ['press', 'doubt', 'present'].includes(VERBS[i].id);
      const enabled = !needsSt || !!cur;
      r.setTint(tint(readable(!enabled ? C.grey1 : i === this.selVerb && this.focusCol === 'verbs' ? C.amber3 : VERBS[i].color)));
    });
    const vr = this.verbRows[this.selVerb];
    this.verbCaret.setPosition(vr.x - 9, vr.y).setVisible(this.focusCol === 'verbs' && this.mode === 'menu');
  }

  setMode(m: Mode) {
    this.mode = m;
    this.refresh();
  }

  selectVerb(i: number) {
    if (i !== this.selVerb) Audio.sfx('tick');
    this.selVerb = i;
    this.refresh();
  }

  onKey(e: KeyboardEvent) {
    if (this.mode !== 'menu') return;
    const list = this.visibleStatements();
    if (e.code === 'Tab') { e.preventDefault?.(); this.focusCol = this.focusCol === 'verbs' && list.length ? 'statements' : 'verbs'; Audio.sfx('tick'); this.refresh(); return; }
    if (this.focusCol === 'statements') {
      if (e.code === 'ArrowDown' || e.code === 'KeyS') { this.selStatement = (this.selStatement + 1) % list.length; Audio.sfx('tick'); }
      else if (e.code === 'ArrowUp' || e.code === 'KeyW') { this.selStatement = (this.selStatement - 1 + list.length) % list.length; Audio.sfx('tick'); }
      else if (e.code === 'Enter' || e.code === 'Space' || e.code === 'ArrowLeft' || e.code === 'ArrowRight') { this.focusCol = 'verbs'; Audio.sfx('select'); }
      else if (e.code === 'Escape') { this.focusCol = 'verbs'; }
      this.refresh();
      return;
    }
    if (e.code === 'KeyH') { this.hint(); return; }
    const vis = this.visVerbs(), k = Math.max(0, vis.indexOf(this.selVerb)), n = vis.length;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') this.selectVerb(vis[(k + 1) % n]);
    else if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.selectVerb(vis[(k + n - 1) % n]);
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') this.selectVerb(vis[Math.min(n - 1, k + 3)]);
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') this.selectVerb(vis[Math.max(0, k - 3)]);
    else if (e.code === 'Enter' || e.code === 'Space') this.doVerb();
    else if (e.code === 'Escape') { this.selectVerb(VERBS.findIndex((v) => v.id === 'leave')); }
  }

  // --------------------------------------------------------------- verbs
  play(actions: Action[], after?: () => void) {
    this.mode = 'busy';
    this.verbCaret.setVisible(false);
    this.afterScript = after ?? null;
    runScript(this, actions);
  }

  onScriptDone() {
    const cb = this.afterScript; this.afterScript = null;
    // statements unlocked by topics
    for (const s of this.def.statements) {
      if (State.flag(`st_${this.def.id}_${s.id}`) && !this.prog.statements.includes(s.id) && check(s.after)) {
        this.prog.statements.push(s.id);
        this.selStatement = this.visibleStatements().findIndex((v) => v.id === s.id);
        this.play([{ t: 'say', who: this.def.who, emo: s.emo, text: s.text }], cb ?? undefined);
        return;
      }
    }
    if (cb) { cb(); return; }
    this.checkEnd();
  }

  checkEnd() {
    const p = this.prog;
    if (p.done) { this.leave(); return; }
    if (p.patience <= 0) {
      p.done = true; p.outcome = 'walked';
      Audio.sfx('wrong');
      this.play(this.def.outroWalked, () => this.leave());
      return;
    }
    if (check(this.def.doneWhen)) {
      p.done = true; p.outcome = 'broke';
      this.play(this.def.outroBroke, () => this.leave());
      return;
    }
    this.setMode('menu');
  }

  leave() {
    State.save('auto');
    go(this, 'location', { id: State.s.location, resumed: true });
  }

  penalty(n = 1) {
    this.prog.patience = Math.max(0, this.prog.patience - n);
    Audio.sfx('wrong');
    if (Settings.data.shake) this.cameras.main.shake(180, 0.006);
    this.refresh();
    const b = this.patienceBlocks[this.prog.patience];
    if (b) this.tweens.add({ targets: b, alpha: 0.2, duration: 80, yoyo: true, repeat: 3 });
  }

  expose(s: Statement) {
    if (this.prog.exposed.includes(s.id)) return;
    this.prog.exposed.push(s.id);
    Audio.sfx('contradiction');
    this.cameras.main.flash(200, 160, 40, 50);
    if (Settings.data.shake) this.cameras.main.shake(260, 0.01);
    const banner = txt(this, 0, 60, 'ПРОТИВОРЕЧИЕ!', C.red2, 'head').setDepth(50);
    banner.setX(Math.round(192 - banner.width / 2));
    this.tweens.add({ targets: banner, alpha: 0, delay: 900, duration: 400, onComplete: () => banner.destroy() });
    // unlock statements that depend on this one
    this.time.delayedCall(700, () => this.play(s.expose ?? []));
  }

  doVerb() {
    const v = VERBS[this.selVerb].id;
    const list = this.visibleStatements();
    const s = list[this.selStatement];
    Audio.sfx('select');
    switch (v) {
      case 'ask': {
        const topics = this.def.topics.filter((t) => check(t.if) && !State.flag(`st_${this.def.id}_${t.do.find((a) => a.t === 'flag') ? (t.do.find((a) => a.t === 'flag') as any).k.split('_').pop() : t.id}`));
        if (!topics.length) { this.play([{ t: 'say', who: 'think', emo: 'think', text: 'Вопросы кончились. Пора работать с ответами.' }]); return; }
        this.play([{ t: 'choice', options: [
          ...topics.map((t) => ({ text: t.text, tag: 'ask' as const, do: [{ t: 'say' as const, who: (State.s.story === 'conv' ? 'mike' : 'reed'), emo: 'neutral', text: t.text }, ...t.do] })),
          { text: 'Назад', tag: 'leave' as const, do: [] },
        ] }]);
        return;
      }
      case 'press': {
        if (!s) return this.deny();
        if (!this.prog.pressed.includes(s.id)) this.prog.pressed.push(s.id);
        this.play(s.press);
        return;
      }
      case 'doubt': {
        if (!s) return this.deny();
        if (this.prog.exposed.includes(s.id)) { this.play([{ t: 'say', who: 'think', emo: 'smirk', text: 'Эту ложь я уже поймал.' }]); return; }
        if (s.lie && s.doubtWorks) { this.expose(s); return; }
        if (s.lie) {
          this.play([...s.doubt, { t: 'say', who: 'think', emo: 'think', text: 'Врёт. Чувствую. Но словами его не прижать — нужна улика.' }]);
          return;
        }
        this.play([...s.doubt, ...this.def.wrongDoubt], () => { this.penalty(); this.checkEnd(); });
        return;
      }
      case 'present': {
        if (!s) return this.deny();
        if (!State.s.evidence.length) { this.play([{ t: 'say', who: 'think', emo: 'tired', text: 'Мне нечего ему показать.' }]); return; }
        this.mode = 'busy';
        this.scene.pause();
        this.scene.launch('evidence', { mode: 'present', from: 'interrogation', statement: s.note });
        this.scene.bringToTop('evidence');
        return;
      }
      case 'accuse': {
        const acc = this.def.accusations.filter((a) => check(a.if));
        this.play([{ t: 'choice', prompt: State.s.story === 'conv' ? 'Какой вывод?' : 'В чём обвинить?', options: [
          ...acc.map((a) => ({ text: a.text, tag: 'accuse' as const, do: [{ t: 'flag' as const, k: `acc_pick_${this.def.id}`, v: a.id }] })),
          { text: 'Передумать', tag: 'leave' as const, do: [{ t: 'flag' as const, k: `acc_pick_${this.def.id}`, v: '' }] },
        ] }], () => this.resolveAccusation());
        return;
      }
      case 'leave': {
        this.play([{ t: 'say', who: (State.s.story === 'conv' ? 'mike' : 'reed'), emo: 'tired', text: 'На сегодня хватит. Я ещё вернусь.' }], () => this.leave());
        return;
      }
    }
  }

  resolveAccusation() {
    const id = State.flag(`acc_pick_${this.def.id}`);
    const a = this.def.accusations.find((x) => x.id === id);
    if (!a) { this.checkEnd(); return; }
    if (check(a.correct)) {
      Audio.sfx('contradiction');
      this.play(a.success, () => this.checkEnd());
    } else {
      this.play(a.fail, () => { this.penalty(a.fatal ? 99 : 1); this.checkEnd(); });
    }
  }

  onPresent(id: string | null) {
    const s = this.visibleStatements()[this.selStatement];
    if (!id || !s) { this.setMode('menu'); return; }
    const evName = EVIDENCE[id]?.name ?? id;
    const show: Action = { t: 'say', who: (State.s.story === 'conv' ? 'mike' : 'reed'), emo: 'neutral', text: `Взгляните: ${evName.charAt(0).toLowerCase() + evName.slice(1)}.` };
    if (this.prog.exposed.includes(s.id)) { this.play([{ t: 'say', who: 'think', emo: 'smirk', text: 'Эту ложь я уже поймал.' }]); return; }
    if (s.lie && s.proof?.includes(id)) {
      if (s.pressReveals && !this.prog.pressed.includes(s.id)) {
        this.play([show, { t: 'say', who: this.def.who, emo: 'neutral', text: 'И что я должен на это сказать?' }, { t: 'say', who: 'think', emo: 'think', text: 'Рано. Улика правильная, но сначала нужно выяснить подробности. Уточню.' }]);
        return;
      }
      this.play([show], () => this.expose(s));
      return;
    }
    this.play([show, ...this.def.wrongEvidence], () => { this.penalty(); this.checkEnd(); });
  }

  hint() {
    if (this.mode !== 'menu') return;
    const conv = State.s.story === 'conv';
    const L = (id: string) => `«${(conv && CONV_LABELS[id]) || VERBS.find((v) => v.id === id)!.label}»`;
    const ev = (id: string) => `«${EVIDENCE[id]?.name ?? id}»`;
    const say = (text: string) => this.play([{ t: 'say', who: 'hint', text }]);
    const list = this.visibleStatements();
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (!s.lie || this.prog.exposed.includes(s.id)) continue;
      this.selStatement = i; this.refresh();
      if (s.doubtWorks) return say(`Утверждение «${s.note}» звучит неубедительно. Выберите его и нажмите ${L('doubt')}.`);
      const have = (s.proof ?? []).filter((p) => State.has(p));
      if (!have.length) {
        const need = (s.proof ?? []).map((p) => { const w = whereToFind(p); return w ? `${ev(p)} (${w})` : ev(p); });
        return say(`Утверждение «${s.note}» неверно, но опровергнуть его пока нечем. Нужна одна из улик: ${need.join(', ')}. Нажмите ${L('leave')}, найдите её и возвращайтесь: прогресс разговора сохранится.`);
      }
      if (s.pressReveals && !this.prog.pressed.includes(s.id)) return say(`Выберите утверждение «${s.note}» и сначала нажмите ${L('press')}.`);
      return say(`Утверждение «${s.note}» противоречит улике ${ev(have[0])}. Выберите его и нажмите ${L('present')}.`);
    }
    const topics = this.def.topics.filter((t) => check(t.if) && !State.flag(`st_${this.def.id}_${t.do.find((a) => a.t === 'flag') ? (t.do.find((a) => a.t === 'flag') as any).k.split('_').pop() : t.id}`));
    if (topics.length) return say(`Задайте вопросы: ${L('ask')}. Ответы появятся справа как утверждения, и среди них будет неправда.`);
    const acc = this.def.accusations.filter((a) => check(a.if) && check(a.correct));
    if (acc.length) return say(`Неправда раскрыта. Нажмите ${L('accuse')} и выберите: «${acc[0].text}».`);
    return say(`Здесь больше нечего выяснять. Нажмите ${L('leave')}.`);
  }

  deny() { Audio.sfx('deny'); this.focusCol = 'statements'; this.refresh(); }
}
