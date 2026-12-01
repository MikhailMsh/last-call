import Phaser from 'phaser';
import { BootScene } from './game/scenes/BootScene';
import { SCENES } from './game/scenes/registry';

export const VW = 384, VH = 216;

// Integer scaling when the window is big enough for crisp 3x+ pixels; on
// smaller windows fill the space instead, because readable text matters more
// than perfectly even pixels at 1x-2x.
function fitZoom() {
  const fit = Math.min(window.innerWidth / VW, window.innerHeight / VH);
  if (fit >= 3) return Math.floor(fit);
  return Math.max(1, Math.floor(fit * 100) / 100);
}

const game = new Phaser.Game({
  type: Phaser.WEBGL,
  parent: 'game',
  width: VW,
  height: VH,
  backgroundColor: '#05060c',
  pixelArt: true,
  roundPixels: true,
  antialias: false,
  scale: { mode: Phaser.Scale.NONE, zoom: fitZoom() },
  audio: { noAudio: true },
  disableContextMenu: true,
  scene: [BootScene, ...SCENES],
});

window.addEventListener('resize', () => game.scale.setZoom(fitZoom()));
document.addEventListener('fullscreenchange', () => setTimeout(() => game.scale.setZoom(fitZoom()), 50));
// F toggles fullscreen anywhere in the game.
window.addEventListener('keydown', (e) => { if (e.code === 'KeyF' && !e.repeat) toggleFullscreen(); });
export function toggleFullscreen() {
  try {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen().catch(() => {});
  } catch { /* not allowed here */ }
}
(window as any).__toggleFullscreen = toggleFullscreen;
(window as any).__game = game;
import { State } from './game/state/GameState';
(window as any).__State = State;
import { Audio as __A } from './game/audio/AudioSystem';
(window as any).__Audio = __A;
