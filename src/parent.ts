// Hidden parent menu: pick a voice or start over. It opens only after holding
// the pearl counter, and erasing needs a second, longer hold.
import Phaser from 'phaser';
import { audio } from './audio';
import { resetGame } from './save';
import { NAVY, panel, pixelText } from './ui';

const ERASE_MS = 2500;

export function openParentMenu(scene: Phaser.Scene, onReset: () => void): void {
  const objs: Phaser.GameObjects.GameObject[] = [];
  const keep = <T extends Phaser.GameObjects.GameObject>(o: T): T => {
    (o as unknown as Phaser.GameObjects.Components.ScrollFactor).setScrollFactor(0);
    objs.push(o);
    return o;
  };
  const close = (): void => {
    for (const o of objs) {
      scene.tweens.killTweensOf(o);
      o.destroy();
    }
  };
  const dim = keep(scene.add.rectangle(160, 120, 320, 240, 0x07182c, 0.94).setDepth(200));
  dim.setInteractive();
  keep(panel(scene, 230, 160, 0x1b3a6a, 0x3a64a0, 0x10264a).setPosition(160, 120).setDepth(201));
  keep(pixelText(scene, 'PARENTS', 160, 62, 3, 0xffe14a)).setDepth(202);

  const button = (y: number, label: string, fill: number, hi: number, lo: number): Phaser.GameObjects.Container => {
    const c = scene.add.container(160, y).setDepth(202);
    c.add(panel(scene, 170, 24, fill, hi, lo));
    c.add(pixelText(scene, label, 0, 0, 2, 0xffffff));
    c.setSize(170, 24).setInteractive({ useHandCursor: true });
    keep(c);
    return c;
  };

  const voice = button(92, 'NEXT VOICE', 0x2b6cb0, 0x63a4e8, 0x174a82);
  voice.on('pointerup', () => {
    audio.tap();
    audio.nextVoice();
  });

  const erase = button(124, 'START OVER', 0xb02a2a, 0xe86a6a, 0x701818);
  keep(pixelText(scene, 'HOLD TO ERASE ALL', 160, 146, 1, 0xffd0d0)).setDepth(202);
  const bar = keep(scene.add.graphics().setDepth(203));
  let held: Phaser.Tweens.Tween | undefined;
  const progress = { v: 0 };
  const draw = (): void => {
    bar.clear();
    bar.fillStyle(NAVY, 1).fillRect(80, 152, 160, 5);
    bar.fillStyle(0xffd34d, 1).fillRect(81, 153, Math.round(158 * progress.v), 3);
  };
  draw();
  const cancel = (): void => {
    held?.stop();
    held = undefined;
    progress.v = 0;
    draw();
  };
  erase.on('pointerdown', () => {
    held?.stop();
    progress.v = 0;
    held = scene.tweens.add({
      targets: progress, v: 1, duration: ERASE_MS, ease: 'Linear',
      onUpdate: draw,
      onComplete: () => {
        held = undefined;
        resetGame();
        close();
        onReset();
      },
    });
  });
  erase.on('pointerup', cancel);
  erase.on('pointerout', cancel);

  const done = button(180, 'CLOSE', 0x2b9a5a, 0x5fd18d, 0x186a3a);
  done.on('pointerup', () => {
    audio.tap();
    close();
  });
}
