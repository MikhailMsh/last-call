export interface SettingsData {
  master: number;     // 0..10
  music: number;      // 0..10
  sfx: number;        // 0..10
  mute: boolean;
  textSpeed: number;  // 0 slow .. 3 instant
  textSize: number;   // 0 small, 1 medium, 2 large
  shake: boolean;
  crt: boolean;
}

const KEY = 'lastcall.settings.v2';
const DEFAULTS: SettingsData = { master: 8, music: 6, sfx: 8, mute: false, textSpeed: 1, textSize: 1, shake: true, crt: true };

export const Settings = {
  data: { ...DEFAULTS } as SettingsData,
  listeners: [] as ((d: SettingsData) => void)[],
  load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) this.data = { ...DEFAULTS, ...JSON.parse(raw) };
    } catch { /* storage unavailable: keep defaults */ }
  },
  save() {
    try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch { /* ignore */ }
    this.listeners.forEach((l) => l(this.data));
  },
  onChange(fn: (d: SettingsData) => void) { this.listeners.push(fn); },
};
Settings.load();
