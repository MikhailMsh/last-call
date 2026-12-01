import Phaser from 'phaser';
import { BootScene } from './game/scenes/BootScene';
import { SCENES } from './game/scenes/registry';
import { VW, VH, Z } from './game/view';
import { State } from './game/state/GameState';
import { Audio } from './game/audio/AudioSystem';

export { VW, VH };

// Every scene's main camera looks at the 384x216 world at zoom Z, so all
// layout code keeps working in art pixels.
const CM = Phaser.Cameras.Scene2D.CameraManager.prototype as any;
const origAdd = CM.add;
CM.add = function (...args: any[]) {
  const cam = origAdd.apply(this, args);
  if (this.cameras.length === 1) { cam.setZoom(Z); cam.centerOn(VW / 2, VH / 2); }
  return cam;
};

const game = new Phaser.Game({
  type: Phaser.WEBGL,
  parent: 'game',
  width: VW * Z,
  height: VH * Z,
  backgroundColor: '#05060c',
  pixelArt: true,
  roundPixels: false,
  antialias: false,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  audio: { noAudio: true },
  disableContextMenu: true,
  scene: [BootScene, ...SCENES],
});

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
(window as any).__State = State;
(window as any).__Audio = Audio;
