import Phaser from 'phaser';
import { Rain } from '../systems/Rain';
import { Audio } from '../audio/AudioSystem';
import { State } from '../state/GameState';
import { C, tint } from '../art/palette';

/** Environmental animation per location: lights, LEDs, smoke, rain on glass, signs. */
export function setupFx(scene: Phaser.Scene, id: string) {
  const anim = (key: string, tex: string, frames: number[], fps: number) => {
    if (!scene.anims.exists(key)) scene.anims.create({ key, frames: frames.map((f) => ({ key: tex, frame: f })), frameRate: fps, repeat: -1 });
    return key;
  };
  const flicker = (obj: { setAlpha: (a: number) => any }, on: number, off: number, chance = 0.06, delay = 90) => {
    scene.time.addEvent({ delay, loop: true, callback: () => obj.setAlpha(Math.random() < chance ? off : on) });
  };
  const smoke = (x: number, y: number, depth = 7) => {
    scene.time.addEvent({ delay: 650, loop: true, callback: () => {
      const s = scene.add.image(x + Phaser.Math.Between(-1, 1), y, 'smoke', Phaser.Math.Between(0, 2)).setDepth(depth).setAlpha(0.5);
      scene.tweens.add({ targets: s, y: y - 26, x: s.x + Phaser.Math.Between(-6, 6), alpha: 0, duration: 2600, onComplete: () => s.destroy() });
    } });
  };
  const offRing = Audio.onSfx((sfx) => { if (sfx === 'ring') scene.events.emit('fx:ring'); });
  scene.events.once('shutdown', offRing);

  switch (id) {
    case 'office': {
      new Rain(scene, 34, { area: new Phaser.Geom.Rectangle(24, 30, 112, 66), floor: [94, 96], depth: 1, alpha: 0.5, speed: 0.5, splashes: false });
      const phone = scene.add.sprite(166, 136, 'office_phone', 0).setOrigin(0, 0).setDepth(3);
      scene.events.on('fx:ring', () => {
        let n = 0;
        scene.time.addEvent({ delay: 50, repeat: 36, callback: () => { n++; phone.setFrame(n > 35 ? 0 : (n % 2) + 1); } });
      });
      scene.add.sprite(83, 109, 'office_crt', 0).setOrigin(0, 0).setDepth(2).play(anim('office_crt_a', 'office_crt', [0, 1, 2, 3], 6));
      const led = scene.add.sprite(221, 150, 'led_red', 0).setOrigin(0, 0).setDepth(3).play(anim('led_red_a', 'led_red', [0, 1], 2));
      scene.events.on('fx:refresh', () => led.setVisible(!State.has('msg_vail')));
      led.setVisible(!State.has('msg_vail'));
      const tube = scene.add.rectangle(234, 15, 50, 2, tint(C.grey)).setOrigin(0, 0).setDepth(2).setAlpha(0);
      const veil = scene.add.rectangle(180, 10, 160, 90, tint(C.ink)).setOrigin(0, 0).setDepth(2).setAlpha(0);
      scene.time.addEvent({ delay: 80, loop: true, callback: () => {
        const off = Math.random() < 0.05;
        tube.setAlpha(off ? 1 : 0); veil.setAlpha(off ? 0.25 : 0);
      } });
      smoke(262, 146);
      break;
    }
    case 'chief': {
      new Rain(scene, 30, { area: new Phaser.Geom.Rectangle(262, 34, 96, 70), floor: [100, 104], depth: 1, alpha: 0.4, speed: 0.5, splashes: false });
      smoke(150, 70, 6);
      break;
    }
    case 'hall': {
      const dark = scene.add.image(0, 0, 'hall_dark').setOrigin(0, 0).setDepth(3).setAlpha(0);
      scene.time.addEvent({ delay: 70, loop: true, callback: () => {
        const r = Math.random();
        dark.setAlpha(r < 0.04 ? 0.9 : r < 0.08 ? 0.4 : 0);
      } });
      const neon = scene.add.rectangle(188, 92, 24, 8, tint(C.night)).setOrigin(0, 0).setDepth(2);
      flicker(neon, 0, 1, 0.1, 140);
      break;
    }
    case 'apartment': {
      new Rain(scene, 40, { area: new Phaser.Geom.Rectangle(196, 30, 100, 80), floor: [106, 110], depth: 1, alpha: 0.45, speed: 0.5, splashes: false });
      scene.add.sprite(255, 132, 'led_red', 0).setOrigin(0, 0).setDepth(3).play(anim('led_red_a', 'led_red', [0, 1], 2));
      const neon = scene.add.rectangle(260, 56, 30, 12, tint(C.ink)).setOrigin(0, 0).setDepth(2);
      flicker(neon, 0, 0.85, 0.12, 120);
      scene.add.sprite(296, 125, 'led_green', 1).setOrigin(0, 0).setDepth(3);
      break;
    }
    case 'studio': {
      const on = scene.add.sprite(198, 32, 'onair', 0).setOrigin(0, 0).setDepth(2);
      scene.time.addEvent({ delay: 4000, loop: true, callback: () => on.setFrame(on.frame.name === '1' || on.frame.name === (1 as any) ? 0 : 1) });
      const vu = scene.add.sprite(152, 134, 'vu', 0).setOrigin(0, 0).setDepth(9);
      scene.time.addEvent({ delay: 110, loop: true, callback: () => vu.setFrame(Phaser.Math.Between(1, 5)) });
      smoke(306, 144, 9);
      break;
    }
    case 'street': {
      const sign = scene.add.sprite(152, 36, 'kmrd_sign', 0).setOrigin(0, 0).setDepth(2);
      scene.time.addEvent({ delay: 110, loop: true, callback: () => { const r = Math.random(); sign.setFrame(r < 0.05 ? 2 : r < 0.1 ? 1 : 0); } });
      const ev = scene.add.sprite(187, 118, 'evelyn_fig', 0).setOrigin(0, 0).setDepth(4);
      scene.time.addEvent({ delay: 2200, loop: true, callback: () => { ev.setFrame(1); scene.time.delayedCall(400, () => ev.setFrame(0)); } });
      const upd = () => ev.setVisible(!State.flag('evelyn_done'));
      scene.events.on('fx:refresh', upd); upd();
      const booth = scene.add.rectangle(179, 101, 30, 2, tint(C.mint)).setOrigin(0, 0).setDepth(3);
      flicker(booth, 1, 0.2, 0.08, 90);
      break;
    }
    case 'morgue': {
      const veil = scene.add.rectangle(0, 0, 384, 216, tint(C.ink)).setOrigin(0, 0).setDepth(3).setAlpha(0);
      scene.time.addEvent({ delay: 120, loop: true, callback: () => veil.setAlpha(Math.random() < 0.03 ? 0.3 : 0) });
      scene.add.sprite(339, 129, 'led_red', 0).setOrigin(0, 0).setDepth(9).play(anim('led_red_a', 'led_red', [0, 1], 2));
      break;
    }
    case 'b_open': {
      new Rain(scene, 40, { area: new Phaser.Geom.Rectangle(12, 24, 280, 64), floor: [86, 88], depth: 1, alpha: 0.35, speed: 0.5, splashes: false });
      const pos = scene.registry.get('b_open_crt_pos') as [number, number] | undefined;
      if (pos) scene.add.sprite(pos[0], pos[1], 'b_open_crt', 0).setOrigin(0, 0).setDepth(2).play(anim('b_open_crt_a', 'b_open_crt', [0, 0, 1, 0, 2], 3));
      break;
    }
    case 'b_meet':
      new Rain(scene, 18, { area: new Phaser.Geom.Rectangle(292, 22, 84, 80), floor: [100, 102], depth: 1, alpha: 0.35, speed: 0.5, splashes: false });
      break;
    case 'b_flat':
      new Rain(scene, 18, { area: new Phaser.Geom.Rectangle(40, 24, 84, 70), floor: [92, 94], depth: 1, alpha: 0.4, speed: 0.5, splashes: false });
      break;
    case 'b_dev':
      new Rain(scene, 22, { area: new Phaser.Geom.Rectangle(196, 20, 70, 60), floor: [78, 80], depth: 1, alpha: 0.35, speed: 0.5, splashes: false });
      // fall through to server LEDs
    case 'b_analytics': {
      const xs = id === 'b_dev' ? [18, 42] : [318, 344];
      for (let k = 0; k < 10; k++) {
        const led = scene.add.rectangle(xs[k % 2] + 2, 52 + Math.floor(k / 2) * 14 + (id === 'b_dev' ? -20 : 0), 2, 1, tint(k % 3 ? C.teal4 : C.amber3)).setOrigin(0, 0).setDepth(2);
        flicker(led, 1, 0.1, 0.25, 140 + k * 13);
      }
      break;
    }
    case 'b_branch': {
      const veil = scene.add.rectangle(30, 26, 48, 12, tint(C.ink)).setOrigin(0, 0).setDepth(2).setAlpha(0);
      scene.time.addEvent({ delay: 5000, loop: true, callback: () => { Audio.sfx('beep'); veil.setAlpha(1); scene.time.delayedCall(250, () => veil.setAlpha(0)); } });
      break;
    }
    case 'b_lab': case 'b_corridor': {
      const veil = scene.add.rectangle(0, 0, 384, 216, tint(C.ink)).setOrigin(0, 0).setDepth(3).setAlpha(0);
      scene.time.addEvent({ delay: 140, loop: true, callback: () => veil.setAlpha(Math.random() < 0.02 ? 0.18 : 0) });
      break;
    }
  }
}
