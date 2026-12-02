import { Settings } from '../state/Settings';

// LAST CALL audio: everything is synthesised live with WebAudio, so the score
// and the foley are original and nothing has to be downloaded.
// Buses: master -> music / sfx / ambience. Music tracks are generative noir
// jazz loops scheduled with a look-ahead clock and cross-faded on change.

type TrackId = 'none' | 'title' | 'office' | 'tension' | 'radio' | 'morgue' | 'drive' | 'board' | 'ending';
type AmbId = 'rain_loud' | 'rain' | 'rain_in' | 'hum' | 'car' | 'traffic' | 'studio' | 'cold' | 'office' | 'talk';

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

type SfxListener = (id: string) => void;

const Audio_ = window.Audio;

class AudioSystemImpl {
  listeners: SfxListener[] = [];
  onSfx(fn: SfxListener) { this.listeners.push(fn); return () => { this.listeners = this.listeners.filter((l) => l !== fn); }; }
  ctx: AudioContext | null = null;
  master!: GainNode; musicBus!: GainNode; sfxBus!: GainNode; ambBus!: GainNode;
  noise!: AudioBuffer;
  reverb!: ConvolverNode; reverbSend!: GainNode;
  currentTrack: TrackId = 'none';
  trackGain: GainNode | null = null;
  trackTimer: number | null = null;
  ambNodes = new Map<AmbId, { gain: GainNode; stop: () => void }>();
  wantedAmb: AmbId[] = [];
  wantedTrack: TrackId = 'none';
  lastTick = 0;
  // Recorded audio (rain bed + jazz playlist), streamed through media elements.
  rec = { ok: false, failed: false };
  jazzEls: HTMLAudioElement[] = [];
  jazzIdx = 0;
  jazzGain: GainNode | null = null;
  rainEl: HTMLAudioElement | null = null;
  // story 2 office beds: computer hum + keyboard (loops), colleagues talking (now and then)
  office: { hum: HTMLAudioElement; keys: HTMLAudioElement; talk: HTMLAudioElement; gHum: GainNode; gKeys: GainNode; gTalk: GainNode } | null = null;
  talkTimer: number | null = null;
  rainGain: GainNode | null = null;
  rainLp: BiquadFilterNode | null = null;

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      this.ctx = new AudioContext();
    } catch { return; }
    const c = this.ctx;
    this.master = c.createGain(); this.master.connect(c.destination);
    this.musicBus = c.createGain(); this.musicBus.connect(this.master);
    this.sfxBus = c.createGain(); this.sfxBus.connect(this.master);
    this.ambBus = c.createGain(); this.ambBus.connect(this.master);
    // noise buffer
    const len = c.sampleRate * 3;
    this.noise = c.createBuffer(1, len, c.sampleRate);
    const d = this.noise.getChannelData(0);
    let b = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b = 0.97 * b + 0.03 * w; d[i] = w * 0.6 + b * 2.2; }
    // small room reverb
    this.reverb = c.createConvolver();
    const ir = c.createBuffer(2, c.sampleRate * 2.2, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const x = ir.getChannelData(ch);
      for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / x.length, 3.2);
    }
    this.reverb.buffer = ir;
    this.reverbSend = c.createGain(); this.reverbSend.gain.value = 0.35;
    this.reverbSend.connect(this.reverb); this.reverb.connect(this.master);
    this.initRecorded();
    this.applySettings();
    Settings.onChange(() => this.applySettings());
    // start whatever was requested before unlock
    const t = this.wantedTrack; this.wantedTrack = 'none'; this.currentTrack = 'none';
    this.music(t);
    this.ambience(this.wantedAmb);
  }

  applySettings() {
    if (!this.ctx) return;
    const s = Settings.data;
    const now = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(s.mute ? 0 : 0.9 * ((s.master ?? 8) / 8), now, 0.05);
    this.musicBus.gain.setTargetAtTime((s.music / 10) * 0.55, now, 0.1);
    this.sfxBus.gain.setTargetAtTime((s.sfx / 10) * 0.8, now, 0.05);
    this.ambBus.gain.setTargetAtTime((s.sfx / 10) * 0.55, now, 0.1);
  }

  // ---------- primitives ----------
  private env(g: GainNode, t: number, a: number, peak: number, d: number, sustain = 0.0001) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, sustain), t + a + d);
  }

  private osc(type: OscillatorType, f: number, t: number, dur: number, peak: number, out: AudioNode, a = 0.005) {
    const c = this.ctx!;
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    const g = c.createGain(); this.env(g, t, a, peak, dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + a + dur + 0.05);
    return o;
  }

  private noiseBurst(t: number, dur: number, peak: number, filter: BiquadFilterType, freq: number, q: number, out: AudioNode, a = 0.003) {
    const c = this.ctx!;
    const s = c.createBufferSource(); s.buffer = this.noise;
    s.playbackRate.value = 0.8 + Math.random() * 0.4;
    const f = c.createBiquadFilter(); f.type = filter; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); this.env(g, t, a, peak, dur);
    s.connect(f); f.connect(g); g.connect(out);
    const off = Math.random() * 2;
    s.start(t, off); s.stop(t + a + dur + 0.05);
    return f;
  }

  // ---------- SFX ----------
  sfx(id: string) {
    this.listeners.forEach((l) => l(id));
    if (!this.ctx || Settings.data.mute) return;
    const c = this.ctx, t = c.currentTime + 0.005, out = this.sfxBus;
    switch (id) {
      case 'keys': for (let i = 0; i < 9; i++) this.noiseBurst(t + i * (0.05 + Math.random() * 0.06), 0.014, 0.09, 'bandpass', 2400 + Math.random() * 1200, 5, out); break;
      case 'beep': this.osc('square', 1046, t, 0.09, 0.04, out); this.osc('square', 1568, t + 0.11, 0.12, 0.035, out); break;
      case 'mail': [76, 83, 88].forEach((m, i) => this.osc('triangle', mtof(m), t + i * 0.08, 0.18, 0.05, out)); break;
      case 'modem': for (let i = 0; i < 6; i++) this.osc('square', 900 + ((i * 523) % 1400), t + i * 0.09, 0.08, 0.02, out); this.noiseBurst(t + 0.55, 0.5, 0.04, 'bandpass', 2200, 2, out); break;
      case 'click': this.noiseBurst(t, 0.01, 0.3, 'highpass', 3500, 1, out); break;
      case 'tick': {
        if (t - this.lastTick < 0.03) return; this.lastTick = t;
        this.osc('square', 1650, t, 0.025, 0.035, out); break;
      }
      case 'type': {
        if (t - this.lastTick < 0.045) return; this.lastTick = t;
        this.noiseBurst(t, 0.018, 0.05, 'bandpass', 3200 + Math.random() * 800, 6, out); break;
      }
      case 'select': this.osc('square', 880, t, 0.04, 0.05, out); this.osc('square', 1320, t + 0.05, 0.06, 0.04, out); break;
      case 'back': this.osc('square', 990, t, 0.04, 0.04, out); this.osc('square', 660, t + 0.05, 0.06, 0.035, out); break;
      case 'deny': this.osc('sawtooth', 110, t, 0.16, 0.08, out); this.osc('sawtooth', 116, t, 0.16, 0.06, out); break;
      case 'hover': this.osc('triangle', 1200, t, 0.03, 0.03, out); break;
      case 'ring': this.ring(t, 2.0); break;
      case 'pickup':
        this.noiseBurst(t, 0.05, 0.4, 'lowpass', 900, 1, out);
        this.osc('sine', 90, t, 0.12, 0.3, out);
        this.noiseBurst(t + 0.12, 0.6, 0.05, 'bandpass', 1800, 2, out, 0.05); break;
      case 'hangup':
        this.noiseBurst(t, 0.08, 0.5, 'lowpass', 700, 1, out); this.osc('sine', 70, t, 0.15, 0.4, out);
        this.osc('square', 480, t + 0.5, 0.25, 0.03, out); this.osc('square', 480, t + 1.0, 0.25, 0.03, out); break;
      case 'paper':
        for (let i = 0; i < 4; i++) this.noiseBurst(t + i * 0.045 + Math.random() * 0.02, 0.06, 0.18, 'bandpass', 2500 + Math.random() * 2500, 1.5, out);
        break;
      case 'step':
        this.noiseBurst(t, 0.07, 0.35, 'lowpass', 380, 2, out); this.noiseBurst(t + 0.01, 0.04, 0.08, 'bandpass', 2400, 3, out); break;
      case 'steps':
        for (let i = 0; i < 4; i++) { this.noiseBurst(t + i * 0.42, 0.07, 0.3, 'lowpass', 380, 2, out); this.noiseBurst(t + i * 0.42 + 0.01, 0.04, 0.07, 'bandpass', 2400, 3, out); }
        break;
      case 'door': {
        const o = c.createOscillator(); o.type = 'sawtooth';
        o.frequency.setValueAtTime(140, t); o.frequency.linearRampToValueAtTime(230, t + 0.5); o.frequency.linearRampToValueAtTime(170, t + 0.8);
        const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 8;
        const g = c.createGain(); this.env(g, t, 0.1, 0.05, 0.7);
        o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + 1);
        this.noiseBurst(t + 0.85, 0.2, 0.5, 'lowpass', 300, 1, out); this.osc('sine', 60, t + 0.85, 0.25, 0.35, out);
        break;
      }
      case 'tape_play':
        this.noiseBurst(t, 0.03, 0.4, 'highpass', 2000, 1, out); this.osc('square', 220, t, 0.02, 0.1, out);
        this.noiseBurst(t + 0.06, 0.8, 0.04, 'bandpass', 600, 4, out, 0.2); break;
      case 'tape_stop':
        this.noiseBurst(t, 0.04, 0.45, 'highpass', 1500, 1, out); this.osc('square', 160, t, 0.03, 0.1, out); break;
      case 'static': this.noiseBurst(t, 0.6, 0.18, 'highpass', 3000, 0.7, out, 0.02); break;
      case 'radio':
        this.osc('square', 1400, t, 0.05, 0.04, out); this.osc('square', 1900, t + 0.06, 0.05, 0.035, out);
        this.noiseBurst(t + 0.1, 0.5, 0.12, 'bandpass', 1800, 1.2, out); break;
      case 'lighter':
        this.noiseBurst(t, 0.03, 0.5, 'highpass', 4000, 1, out);
        this.noiseBurst(t + 0.08, 0.5, 0.18, 'lowpass', 1400, 0.8, out, 0.08); break;
      case 'evidence': {
        const fs = [mtof(76), mtof(83), mtof(88)];
        fs.forEach((f, i) => { this.osc('triangle', f, t + i * 0.08, 0.9, 0.07, out); this.osc('sine', f * 2, t + i * 0.08, 0.4, 0.02, this.reverbSend); });
        break;
      }
      case 'note': this.osc('triangle', mtof(81), t, 0.35, 0.05, out); this.osc('triangle', mtof(88), t + 0.07, 0.4, 0.04, out); break;
      case 'contradiction': {
        // piano cluster stab + hit + reverb tail
        [36, 43, 48, 51, 54].forEach((m) => this.epiano(t, mtof(m), 1.6, 0.16, out));
        this.noiseBurst(t, 0.35, 0.5, 'lowpass', 500, 1, out);
        this.noiseBurst(t, 1.2, 0.08, 'bandpass', 3000, 0.8, this.reverbSend, 0.01);
        break;
      }
      case 'wrong': [41, 42, 47].forEach((m) => this.epiano(t, mtof(m), 0.9, 0.1, out)); break;
      case 'link': this.osc('triangle', mtof(72), t, 0.15, 0.06, out); this.osc('triangle', mtof(79), t + 0.09, 0.3, 0.06, out); break;
      case 'deduce': [60, 64, 67, 71, 74].forEach((m, i) => this.epiano(t + i * 0.09, mtof(m + 12), 1.4, 0.07, out)); break;
      case 'thunder': {
        const f = this.noiseBurst(t, 3.5, 0.6, 'lowpass', 220, 0.7, out, 0.15);
        f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(90, t + 3);
        break;
      }
      case 'car_door': this.noiseBurst(t, 0.15, 0.6, 'lowpass', 500, 1, out); this.osc('sine', 75, t, 0.2, 0.4, out); this.noiseBurst(t, 0.05, 0.2, 'highpass', 3000, 1, out); break;
      case 'heartbeat': this.osc('sine', 55, t, 0.15, 0.5, out); this.osc('sine', 50, t + 0.22, 0.2, 0.4, out); break;
      case 'drawer':
        this.noiseBurst(t, 0.9, 0.12, 'bandpass', 700, 3, out, 0.1); this.osc('sine', 80, t + 0.9, 0.2, 0.3, out); this.noiseBurst(t + 0.9, 0.05, 0.3, 'highpass', 2500, 1, out); break;
      case 'switch': this.noiseBurst(t, 0.02, 0.5, 'highpass', 2500, 1, out); this.osc('square', 300, t, 0.015, 0.08, out); break;
      case 'dial': for (let i = 0; i < 5; i++) this.noiseBurst(t + i * 0.07, 0.015, 0.3, 'bandpass', 2000, 4, out); break;
      case 'whoosh': this.noiseBurst(t, 0.5, 0.15, 'bandpass', 900, 0.8, out, 0.2); break;
      case 'drone_hit': this.osc('sawtooth', 36.7, t, 3, 0.12, out, 0.01); this.osc('sawtooth', 37.2, t, 3, 0.12, out, 0.01); this.noiseBurst(t, 2, 0.05, 'lowpass', 200, 1, out); break;
    }
  }

  /** Old electromechanical bell: two detuned partial clusters hammered at ~20 Hz. */
  ring(t: number, dur: number) {
    const c = this.ctx!;
    const g = c.createGain(); g.gain.value = 0; g.connect(this.sfxBus);
    const send = c.createGain(); send.gain.value = 0.4; g.connect(send); send.connect(this.reverbSend);
    [[1120, 0.25], [1180, 0.22], [2350, 0.08], [3420, 0.05], [840, 0.08]].forEach(([f, a]) => {
      const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
      const og = c.createGain(); og.gain.value = a; o.connect(og); og.connect(g); o.start(t); o.stop(t + dur + 0.3);
    });
    const lfo = c.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 22;
    const lg = c.createGain(); lg.gain.value = 0.11; lfo.connect(lg); lg.connect(g.gain);
    lfo.start(t); lfo.stop(t + dur);
    g.gain.setValueAtTime(0.12, t); g.gain.setValueAtTime(0.12, t + dur - 0.05); g.gain.linearRampToValueAtTime(0, t + dur + 0.25);
  }

  // ---------- instruments ----------
  epiano(t: number, f: number, dur: number, vel: number, out: AudioNode) {
    const c = this.ctx!;
    const car = c.createOscillator(); car.type = 'sine'; car.frequency.value = f;
    const mod = c.createOscillator(); mod.type = 'sine'; mod.frequency.value = f * 1.0;
    const mg = c.createGain(); mg.gain.setValueAtTime(f * 1.6, t); mg.gain.exponentialRampToValueAtTime(f * 0.08, t + 0.5);
    mod.connect(mg); mg.connect(car.frequency);
    const tine = c.createOscillator(); tine.type = 'sine'; tine.frequency.value = f * 7.1;
    const tg = c.createGain(); this.env(tg, t, 0.002, vel * 0.12, 0.12);
    const g = c.createGain(); this.env(g, t, 0.004, vel, dur);
    car.connect(g); tine.connect(tg); tg.connect(g);
    g.connect(out); g.connect(this.reverbSend);
    [car, mod, tine].forEach((o) => { o.start(t); o.stop(t + dur + 0.1); });
  }

  bass(t: number, f: number, dur: number, vel: number, out: AudioNode) {
    const c = this.ctx!;
    const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
    const o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.value = f / 2;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(220, t + 0.25);
    const g = c.createGain(); this.env(g, t, 0.01, vel, dur);
    o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(out);
    [o, o2].forEach((x) => { x.start(t); x.stop(t + dur + 0.1); });
    this.noiseBurst(t, 0.03, vel * 0.25, 'lowpass', 600, 1, out);
  }

  brush(t: number, vel: number, out: AudioNode, long = false) {
    this.noiseBurst(t, long ? 0.22 : 0.07, vel, 'bandpass', 5200, 0.9, out, long ? 0.05 : 0.004);
  }

  sax(t: number, f: number, dur: number, vel: number, out: AudioNode) {
    const c = this.ctx!;
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.985, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.08);
    const vib = c.createOscillator(); vib.frequency.value = 5.2; const vg = c.createGain(); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.012, t + dur * 0.6);
    vib.connect(vg); vg.connect(o.frequency);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 3;
    lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(1700, t + 0.12); lp.frequency.linearRampToValueAtTime(1100, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vel, t + 0.07);
    g.gain.setValueAtTime(vel * 0.8, t + dur * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.15);
    o.connect(lp); lp.connect(g); g.connect(out); g.connect(this.reverbSend);
    o.start(t); vib.start(t); o.stop(t + dur + 0.2); vib.stop(t + dur + 0.2);
    this.noiseBurst(t, dur * 0.8, vel * 0.18, 'bandpass', 2200, 2, out, 0.05);
  }

  pad(t: number, fs: number[], dur: number, vel: number, out: AudioNode, cutoff = 700) {
    const c = this.ctx!;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cutoff;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vel, t + dur * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    lp.connect(g); g.connect(out); g.connect(this.reverbSend);
    fs.forEach((f) => [-5, 5].forEach((cents) => {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = cents;
      o.connect(lp); o.start(t); o.stop(t + dur + 0.1);
    }));
  }

  // ---------- recorded audio ----------
  private initRecorded() {
    const c = this.ctx!;
    const mk = (src: string, loop: boolean) => {
      const el = new Audio_(src);
      el.loop = loop; el.preload = 'auto'; el.crossOrigin = 'anonymous';
      el.addEventListener('error', () => this.recordedFailed());
      return el;
    };
    try {
      this.jazzEls = ['audio/jazz1.mp3', 'audio/jazz2.mp3'].map((u) => mk(u, false));
      this.jazzGain = c.createGain(); this.jazzGain.gain.value = 0.0001; this.jazzGain.connect(this.musicBus);
      this.jazzEls.forEach((el, i) => {
        c.createMediaElementSource(el).connect(this.jazzGain!);
        el.addEventListener('ended', () => { this.jazzIdx = (i + 1) % this.jazzEls.length; this.jazzEls[this.jazzIdx].currentTime = 0; this.jazzEls[this.jazzIdx].play().catch(() => {}); });
      });
      this.rainEl = mk('audio/rain.mp3', true);
      this.rainLp = c.createBiquadFilter(); this.rainLp.type = 'lowpass'; this.rainLp.frequency.value = 20000;
      this.rainGain = c.createGain(); this.rainGain.gain.value = 0.0001;
      c.createMediaElementSource(this.rainEl).connect(this.rainLp); this.rainLp.connect(this.rainGain); this.rainGain.connect(this.ambBus);
      this.rec.ok = true;
      this.rainEl.play().catch(() => {});
      this.jazzEls[0].play().catch(() => {});
    } catch { this.recordedFailed(); }
  }

  private recordedFailed() {
    if (this.rec.failed) return;
    this.rec.failed = true; this.rec.ok = false;
    this.jazzEls.forEach((e) => e.pause()); this.rainEl?.pause();
    if (this.office) { this.office.hum.pause(); this.office.keys.pause(); this.office.talk.pause(); }
    if (this.talkTimer !== null) { window.clearTimeout(this.talkTimer); this.talkTimer = null; }
    // fall back to the synthesised score and rain
    const t = this.wantedTrack; this.currentTrack = 'none'; this.music(t);
    const a = this.wantedAmb; this.ambNodes.forEach((n) => n.stop()); this.ambNodes.clear(); this.ambience(a);
  }

  /** Jazz plays all the time; scenes only change how far forward it sits. */
  private jazzLevel(id: TrackId) {
    const lv: Record<TrackId, number> = { none: 0.3, title: 1, office: 0.85, tension: 0.7, radio: 1, morgue: 0.6, drive: 0.9, board: 0.8, ending: 1 };
    const g = this.jazzGain!, now = this.ctx!.currentTime;
    g.gain.cancelScheduledValues(now);
    g.gain.setTargetAtTime(lv[id], now, 0.8);
    const el = this.jazzEls[this.jazzIdx];
    if (el.paused) el.play().catch(() => {});
  }

  private officeLevel(ids: AmbId[]) {
    const c = this.ctx!, now = c.currentTime;
    const wantOffice = ids.includes('office'), wantTalk = ids.includes('talk');
    if (!this.office && !wantOffice && !wantTalk) return;
    if (!this.office) {
      const mk = (src: string, loop: boolean, level: number) => {
        const el = new Audio_(src); el.loop = loop; el.preload = 'auto'; el.crossOrigin = 'anonymous';
        const g = c.createGain(); g.gain.value = 0.0001; g.connect(this.ambBus);
        c.createMediaElementSource(el).connect(g);
        void level; return { el, g };
      };
      const h = mk('audio/pc_hum.mp3', true, 0), k = mk('audio/keys.mp3', true, 0), t = mk('audio/office_talk.mp3', false, 0);
      this.office = { hum: h.el, keys: k.el, talk: t.el, gHum: h.g, gKeys: k.g, gTalk: t.g };
    }
    const o = this.office;
    o.gHum.gain.setTargetAtTime(wantOffice ? 0.55 : 0.0001, now, 1.0);
    o.gKeys.gain.setTargetAtTime(wantOffice ? 0.22 : 0.0001, now, 1.0);
    if (wantOffice) { if (o.hum.paused) o.hum.play().catch(() => {}); if (o.keys.paused) o.keys.play().catch(() => {}); }
    else window.setTimeout(() => { if (o.gHum.gain.value < 0.01) { o.hum.pause(); o.keys.pause(); } }, 4000);
    if (wantTalk && this.talkTimer === null) {
      // a murmur of colleagues fades in for about a minute, then the room goes quiet again
      const play = () => {
        if (!this.ctx) return;
        o.talk.currentTime = 0; o.talk.play().catch(() => {});
        o.gTalk.gain.setTargetAtTime(0.3, this.ctx.currentTime, 2.0);
        this.talkTimer = window.setTimeout(play, 150000 + Math.random() * 60000);
      };
      this.talkTimer = window.setTimeout(play, 8000 + Math.random() * 12000);
    } else if (!wantTalk && this.talkTimer !== null) {
      window.clearTimeout(this.talkTimer); this.talkTimer = null;
      o.gTalk.gain.setTargetAtTime(0.0001, now, 1.0);
      window.setTimeout(() => { if (this.talkTimer === null) o.talk.pause(); }, 4000);
    }
  }

  private rainLevel(ids: AmbId[]) {
    const now = this.ctx!.currentTime;
    let level = 0.14, cut = 1400;                       // far away, behind walls
    if (ids.includes('rain_loud')) { level = 0.6; cut = 20000; }   // title & intro
    else if (ids.includes('rain')) { level = 0.32; cut = 9000; }   // outdoors / car
    else if (ids.includes('rain_in')) { level = 0.2; cut = 2200; } // indoors by a window
    this.rainGain!.gain.setTargetAtTime(level, now, 1.2);
    this.rainLp!.frequency.setTargetAtTime(cut, now, 0.6);
    if (this.rainEl!.paused) this.rainEl!.play().catch(() => {});
  }

  // ---------- music ----------
  music(id: TrackId) {
    this.wantedTrack = id;
    if (!this.ctx) return;
    if (this.rec.ok) { this.currentTrack = id; this.jazzLevel(id); return; }
    if (id === this.currentTrack) return;
    const c = this.ctx;
    const now = c.currentTime;
    if (this.trackGain) {
      const old = this.trackGain;
      old.gain.setTargetAtTime(0.0001, now, 0.6);
      setTimeout(() => old.disconnect(), 4000);
    }
    if (this.trackTimer) clearInterval(this.trackTimer);
    this.trackTimer = null; this.trackGain = null;
    this.currentTrack = id;
    if (id === 'none') return;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(1, now + 2.5);
    g.connect(this.musicBus);
    this.trackGain = g;
    const spec = TRACKS[id];
    const beat = 60 / spec.bpm;
    let step = 0;
    let next = now + 0.1;
    const tick = () => {
      if (!this.ctx || this.trackGain !== g) return;
      while (next < this.ctx.currentTime + 0.6) {
        spec.play(this, g, next, step, beat);
        next += beat / 2; // eighth notes
        step++;
      }
    };
    tick();
    this.trackTimer = window.setInterval(tick, 150);
  }

  // ---------- ambience ----------
  ambience(ids: AmbId[]) {
    this.wantedAmb = ids;
    if (!this.ctx) return;
    if (this.rec.ok) { this.rainLevel(ids); this.officeLevel(ids); ids = ids.filter((i) => i !== 'rain' && i !== 'rain_in' && i !== 'rain_loud' && i !== 'office' && i !== 'talk'); }
    else ids = ids.map((i) => (i === 'rain_loud' ? 'rain' : i));
    const c = this.ctx, now = c.currentTime;
    for (const [id, n] of this.ambNodes) {
      if (!ids.includes(id)) {
        n.gain.gain.setTargetAtTime(0.0001, now, 0.5);
        setTimeout(() => n.stop(), 3000);
        this.ambNodes.delete(id);
      }
    }
    for (const id of ids) if (!this.ambNodes.has(id)) this.ambNodes.set(id, this.makeAmb(id));
  }

  private loopNoise(filter: BiquadFilterType, freq: number, q: number, out: AudioNode) {
    const c = this.ctx!;
    const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const f = c.createBiquadFilter(); f.type = filter; f.frequency.value = freq; f.Q.value = q;
    s.connect(f); f.connect(out); s.start();
    return { s, f };
  }

  private makeAmb(id: AmbId) {
    const c = this.ctx!;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, c.currentTime);
    g.connect(this.ambBus);
    const stops: (() => void)[] = [];
    let level = 0.5;
    const timers: number[] = [];
    if (id === 'rain' || id === 'rain_in') {
      const inside = id === 'rain_in';
      const a = this.loopNoise('lowpass', inside ? 900 : 5000, 0.5, g);
      const b = this.loopNoise('highpass', inside ? 600 : 1800, 0.5, g);
      b.s.playbackRate.value = 1.3;
      stops.push(() => { a.s.stop(); b.s.stop(); });
      level = inside ? 0.35 : 0.55;
      // drips
      timers.push(window.setInterval(() => {
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        if (Math.random() < 0.7) this.osc('sine', 1800 + Math.random() * 1600, t, 0.04, inside ? 0.008 : 0.015, g);
      }, 260));
    }
    if (id === 'hum') {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 60;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
      const og = c.createGain(); og.gain.value = 0.05; o.connect(lp); lp.connect(og); og.connect(g); o.start();
      const o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.value = 120; const g2 = c.createGain(); g2.gain.value = 0.04;
      o2.connect(g2); g2.connect(g); o2.start();
      stops.push(() => { o.stop(); o2.stop(); });
      level = 0.6;
    }
    if (id === 'car') {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 38;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 140;
      const og = c.createGain(); og.gain.value = 0.25; o.connect(lp); lp.connect(og); og.connect(g); o.start();
      const r = this.loopNoise('lowpass', 700, 0.6, g);
      stops.push(() => { o.stop(); r.s.stop(); });
      // wipers
      timers.push(window.setInterval(() => {
        if (!this.ctx) return; const t = this.ctx.currentTime;
        this.noiseBurst(t, 0.35, 0.06, 'bandpass', 1400, 3, g, 0.15);
        this.osc('sine', 95, t + 0.36, 0.05, 0.05, g);
      }, 1300));
      level = 0.6;
    }
    if (id === 'traffic') {
      const r = this.loopNoise('lowpass', 300, 0.8, g);
      stops.push(() => r.s.stop());
      timers.push(window.setInterval(() => {
        if (!this.ctx || Math.random() < 0.6) return; const t = this.ctx.currentTime;
        const f = this.noiseBurst(t, 3, 0.08, 'bandpass', 500, 1.5, g, 1.2);
        f.frequency.setValueAtTime(350, t); f.frequency.linearRampToValueAtTime(800, t + 1.4); f.frequency.linearRampToValueAtTime(300, t + 3);
      }, 2600));
      level = 0.4;
    }
    if (id === 'studio') {
      const r = this.loopNoise('bandpass', 4000, 0.4, g);
      stops.push(() => r.s.stop());
      level = 0.05;
    }
    if (id === 'cold') {
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = 50;
      const o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.value = 100.6;
      const og = c.createGain(); og.gain.value = 0.18; o.connect(og); o2.connect(og); og.connect(g); o.start(); o2.start();
      const r = this.loopNoise('bandpass', 250, 2, g);
      stops.push(() => { o.stop(); o2.stop(); r.s.stop(); });
      level = 0.45;
    }
    if (id === 'office') {
      // air conditioning + far-off keyboards + faint CRT whine
      const r = this.loopNoise('lowpass', 420, 0.4, g);
      const whine = c.createOscillator(); whine.type = 'sine'; whine.frequency.value = 15600;
      const wg = c.createGain(); wg.gain.value = 0.004; whine.connect(wg); wg.connect(g); whine.start();
      stops.push(() => { r.s.stop(); whine.stop(); });
      timers.push(window.setInterval(() => {
        if (!this.ctx || Math.random() < 0.45) return; const t = this.ctx.currentTime;
        const n = 3 + Math.floor(Math.random() * 9);
        for (let i = 0; i < n; i++) this.noiseBurst(t + i * (0.07 + Math.random() * 0.08), 0.012, 0.025, 'bandpass', 2600 + Math.random() * 900, 5, g);
      }, 1700));
      level = 0.35;
    }
    g.gain.exponentialRampToValueAtTime(level, c.currentTime + 2);
    return { gain: g, stop: () => { stops.forEach((s) => { try { s(); } catch { /* */ } }); timers.forEach(clearInterval); g.disconnect(); } };
  }
}

// ---------- track definitions ----------
// step counts eighth notes. Harmony in MIDI.
type Player = (a: AudioSystemImpl, out: GainNode, t: number, step: number, beat: number) => void;
const PROG_NOIR = [
  { root: 45, chord: [57, 60, 64, 67, 71] },   // Am9
  { root: 50, chord: [53, 57, 60, 64] },       // Dm9 (F A C E)
  { root: 52, chord: [56, 59, 62, 65] },       // E7b9
  { root: 45, chord: [55, 60, 64, 71] },       // Am(maj7)
];
const PROG_LOUNGE = [
  { root: 50, chord: [60, 64, 65, 69] },   // Dm9
  { root: 43, chord: [59, 62, 65, 69] },   // G13
  { root: 48, chord: [59, 62, 64, 67] },   // Cmaj9
  { root: 45, chord: [55, 58, 61, 65] },   // A7b9
];
const SAX_A = [69, 72, 74, 76, 79, 81];

function rnd(seed: number) { const x = Math.sin(seed * 12.9898) * 43758.5453; return x - Math.floor(x); }

const TRACKS: Record<Exclude<TrackId, 'none'>, { bpm: number; play: Player }> = {
  title: {
    bpm: 62,
    play(a, out, t, step, beat) {
      const bar = Math.floor(step / 8) % 4, pos = step % 8;
      const ch = PROG_NOIR[bar];
      const swing = pos % 2 === 1 ? beat * 0.16 : 0;
      if (pos === 0) ch.chord.forEach((m, i) => a.epiano(t + i * 0.025, mtof(m), beat * 3.6, 0.05, out));
      if (pos === 5 && rnd(step) > 0.4) a.epiano(t + swing, mtof(ch.chord[1] + 12), beat * 1.2, 0.03, out);
      if (pos % 2 === 0) a.bass(t, mtof(ch.root + (pos === 4 ? 7 : pos === 6 ? (rnd(step) > 0.5 ? 5 : 3) : 0) - 12), beat * 0.9, 0.22, out);
      if (pos % 2 === 0) a.brush(t, 0.025, out, pos % 4 === 0);
      if (pos === 3 || pos === 7) a.brush(t + swing, 0.03, out);
      // sax phrase every 4 bars
      const phrase = Math.floor(step / 32) % 2;
      if (phrase === 1 && pos % 3 === 0 && step % 32 < 20) a.sax(t, mtof(SAX_A[Math.floor(rnd(step * 3) * SAX_A.length)] - 12), beat * 1.3, 0.045, out);
    },
  },
  office: {
    bpm: 56,
    play(a, out, t, step, beat) {
      const bar = Math.floor(step / 8) % 4, pos = step % 8;
      const ch = PROG_NOIR[bar];
      if (pos === 0) ch.chord.forEach((m, i) => a.epiano(t + i * 0.03, mtof(m), beat * 3.8, 0.035, out));
      if (pos === 0 || pos === 4) a.bass(t, mtof(ch.root - 12 + (pos === 4 ? 7 : 0)), beat * 1.8, 0.18, out);
      if (pos === 6 && rnd(step) > 0.5) a.epiano(t, mtof(ch.chord[ch.chord.length - 1] + 12), beat, 0.02, out);
      if (step % 64 === 40) a.sax(t, mtof(64), beat * 3, 0.03, out);
    },
  },
  tension: {
    bpm: 50,
    play(a, out, t, step, beat) {
      const pos = step % 16;
      if (pos === 0) a.pad(t, [mtof(38), mtof(45), mtof(51)], beat * 8.5, 0.035, out, 420);
      if (pos % 4 === 0) a.bass(t, mtof(26), beat * 0.6, 0.16, out);
      if (pos === 7 || (pos === 13 && rnd(step) > 0.5)) a.epiano(t, mtof([74, 75, 81, 70][Math.floor(rnd(step) * 4)]), beat * 2, 0.03, out);
      if (step % 4 === 2) a.brush(t, 0.012, out);
    },
  },
  radio: {
    bpm: 84,
    play(a, out, t, step, beat) {
      const bar = Math.floor(step / 8) % 4, pos = step % 8;
      const ch = PROG_LOUNGE[bar];
      const swing = pos % 2 === 1 ? beat * 0.17 : 0;
      if (pos === 0 || pos === 5) ch.chord.forEach((m, i) => a.epiano(t + swing + i * 0.015, mtof(m), beat * (pos === 0 ? 2 : 1.4), 0.035, out));
      if (pos % 2 === 0) a.bass(t, mtof(ch.root - 12 + [0, 4, 7, 9][pos / 2]), beat * 0.9, 0.2, out);
      a.brush(t + swing, pos % 2 === 0 ? 0.02 : 0.03, out, pos === 2 || pos === 6);
      if (Math.floor(step / 16) % 2 === 1 && pos % 2 === 0 && rnd(step) > 0.35) a.sax(t, mtof(SAX_A[Math.floor(rnd(step * 7) * SAX_A.length)] - 12), beat * 0.9, 0.035, out);
    },
  },
  drive: {
    bpm: 66,
    play(a, out, t, step, beat) {
      const bar = Math.floor(step / 8) % 4, pos = step % 8;
      const ch = PROG_NOIR[(bar + 1) % 4];
      if (pos === 0) a.pad(t, ch.chord.slice(0, 3).map(mtof), beat * 4.2, 0.022, out, 900);
      if (pos % 2 === 0) a.bass(t, mtof(ch.root - 12), beat * 0.5, 0.15, out);
      if (pos === 3 || pos === 6) a.epiano(t, mtof(ch.chord[(step >> 1) % ch.chord.length] + 12), beat, 0.025, out);
      if (step % 32 === 16) a.sax(t, mtof(69 - 12), beat * 3.5, 0.035, out);
    },
  },
  board: {
    bpm: 72,
    play(a, out, t, step, beat) {
      const pos = step % 8;
      const bar = Math.floor(step / 8) % 2;
      if (pos === 0) a.pad(t, (bar ? [50, 57, 62] : [48, 55, 63]).map(mtof), beat * 4.2, 0.02, out, 600);
      if (pos % 2 === 0) a.epiano(t, mtof([62, 65, 69, 72, 63, 67][(step / 2) % 6 | 0]), beat * 0.6, 0.02, out);
      if (pos === 0 || pos === 3) a.bass(t, mtof(bar ? 38 : 36), beat * 0.5, 0.14, out);
    },
  },
  morgue: {
    bpm: 44,
    play(a, out, t, step, beat) {
      const pos = step % 16;
      if (pos === 0) a.pad(t, [mtof(40), mtof(47), mtof(55), mtof(58)], beat * 9, 0.028, out, 500);
      if (pos === 9) a.epiano(t, mtof(83), beat * 3, 0.022, out);
      if (pos === 12 && rnd(step) > 0.5) a.epiano(t, mtof(82), beat * 3, 0.018, out);
    },
  },
  ending: {
    bpm: 58,
    play(a, out, t, step, beat) {
      const bar = Math.floor(step / 8) % 4, pos = step % 8;
      const ch = PROG_NOIR[bar];
      if (pos === 0) { ch.chord.forEach((m, i) => a.epiano(t + i * 0.04, mtof(m), beat * 4, 0.04, out)); a.pad(t, [mtof(ch.root)], beat * 4, 0.02, out, 300); }
      if (pos === 0 || pos === 4) a.bass(t, mtof(ch.root - 12), beat * 1.9, 0.16, out);
      if (pos % 3 === 0 && step % 32 >= 8 && step % 32 < 24) a.sax(t, mtof(SAX_A[Math.floor(rnd(step * 5) * 4)] - 12), beat * 1.5, 0.04, out);
    },
  },
};

export const Audio = new AudioSystemImpl();
export type { TrackId, AmbId };
