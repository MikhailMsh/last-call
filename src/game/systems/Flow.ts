import Phaser from 'phaser';

/** Fade-to-black transition between scenes. */
export function go(from: Phaser.Scene, key: string, data?: object, ms = 450) {
  if ((from as any)._leaving) return;
  (from as any)._leaving = true;
  from.input.enabled = false;
  from.cameras.main.fadeOut(ms, 5, 6, 12);
  from.cameras.main.once('camerafadeoutcomplete', () => {
    // stop overlay scenes that belong to gameplay
    for (const k of ['dialogue', 'hud', 'evidence', 'board', 'pause', 'settings', 'saveload', 'charinfo']) {
      if (k !== key && from.scene.isActive(k)) from.scene.stop(k);
    }
    from.scene.start(key, data);
  });
}

export function fadeIn(scene: Phaser.Scene, ms = 600) {
  scene.cameras.main.fadeIn(ms, 5, 6, 12);
}
