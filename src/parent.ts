// Hidden parent menu: pick a voice, manage save slots, or start over. It opens
// only after holding the pearl counter, and erasing needs a second, longer hold.
import Phaser from 'phaser';
import { audio } from './audio';
import { SLOT_COUNT, copyToFreeSlot, getActiveSlot, resetGame, slotSummaries, switchSlot } from './save';
import { TOTAL_SPECIES } from './collection';
import { W } from './data';
import { NAVY, panel, pixelText } from './ui';

const ERASE_MS = 2500;

/** Collects overlay objects, pins them to the screen (the tank scrolls) and can remove them all. */
function overlay(scene: Phaser.Scene): {
  keep: <T extends Phaser.GameObjects.GameObject>(o: T) => T;
  close: () => void;
  button: (x: number, y: number, w: number, h: number, label: string, fill: number, hi: number, lo: number) => Phaser.GameObjects.Container;
} {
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
  const button = (x: number, y: number, w: number, h: number, label: string, fill: number, hi: number, lo: number): Phaser.GameObjects.Container => {
    const c = scene.add.container(x, y).setDepth(202);
    c.add(panel(scene, w, h, fill, hi, lo));
    c.add(pixelText(scene, label, 0, 0, 2, 0xffffff));
    c.setSize(w, h).setInteractive({ useHandCursor: true });
    return keep(c);
  };
  return { keep, close, button };
}

export function openParentMenu(scene: Phaser.Scene, onReset: () => void): void {
  const { keep, close, button } = overlay(scene);
  const dim = keep(scene.add.rectangle(W / 2, 120, W, 240, 0x07182c, 0.94).setDepth(200));
  dim.setInteractive();
  keep(panel(scene, 230, 184, 0x1b3a6a, 0x3a64a0, 0x10264a).setPosition(W / 2, 122).setDepth(201));
  keep(pixelText(scene, 'PARENTS', W / 2, 50, 3, 0xffe14a)).setDepth(202);

  button(W / 2, 78, 170, 24, 'NEXT VOICE', 0x2b6cb0, 0x63a4e8, 0x174a82).on('pointerup', () => {
    audio.tap();
    audio.nextVoice();
  });

  button(W / 2, 106, 170, 24, 'SAVES', 0x6a3fb0, 0xa57be8, 0x44287a).on('pointerup', () => {
    audio.tap();
    close();
    openSaves(scene, onReset, () => openParentMenu(scene, onReset));
  });

  const erase = button(W / 2, 134, 170, 24, 'START OVER', 0xb02a2a, 0xe86a6a, 0x701818);
  keep(pixelText(scene, 'HOLD TO ERASE THIS SAVE', W / 2, 152, 1, 0xffd0d0)).setDepth(202);
  const bar = keep(scene.add.graphics().setDepth(203));
  let held: Phaser.Tweens.Tween | undefined;
  const progress = { v: 0 };
  const draw = (): void => {
    bar.clear();
    bar.fillStyle(NAVY, 1).fillRect(W / 2 - 80, 158, 160, 5);
    bar.fillStyle(0xffd34d, 1).fillRect(W / 2 - 79, 159, Math.round(158 * progress.v), 3);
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

  button(W / 2, 190, 170, 24, 'CLOSE', 0x2b9a5a, 0x5fd18d, 0x186a3a).on('pointerup', () => {
    audio.tap();
    close();
  });
}

/** Four save slots: tap one to play it (an empty slot starts a new game), or copy the current game. */
function openSaves(scene: Phaser.Scene, onSwitch: () => void, onBack: () => void): void {
  const { keep, close, button } = overlay(scene);
  const dim = keep(scene.add.rectangle(W / 2, 120, W, 240, 0x07182c, 0.94).setDepth(200));
  dim.setInteractive();
  keep(panel(scene, 290, 204, 0x1b3a6a, 0x3a64a0, 0x10264a).setPosition(W / 2, 120).setDepth(201));
  keep(pixelText(scene, 'SAVES', W / 2, 34, 3, 0xffe14a)).setDepth(202);

  const active = getActiveSlot();
  const sums = slotSummaries();
  for (let i = 0; i < SLOT_COUNT; i++) {
    const y = 62 + i * 33;
    const s = sums[i];
    const isActive = i === active;
    const c = scene.add.container(W / 2, y).setDepth(202);
    c.add(
      isActive ? panel(scene, 262, 28, 0x2b9a5a, 0x5fd18d, 0x186a3a)
        : s ? panel(scene, 262, 28, 0x2b6cb0, 0x63a4e8, 0x174a82)
          : panel(scene, 262, 28, 0x10294a, 0x1a3a64, 0x0a1a30),
    );
    c.add(pixelText(scene, String(i + 1), -116, 0, 3, 0xffe14a));
    if (s) {
      c.add(scene.add.image(-84, 0, 'pearl').setScale(1.1));
      c.add(pixelText(scene, String(s.pearls), -58, 0, 2, 0xffffff));
      c.add(scene.add.image(-16, 0, 'fish_clownfish').setScale(0.55));
      c.add(pixelText(scene, String(s.fish), 12, 0, 2, 0xffffff));
      c.add(scene.add.image(40, 0, 'ico_book').setScale(0.9));
      c.add(pixelText(scene, `${s.found}/${TOTAL_SPECIES}`, 82, 0, 2, 0xffffff));
    } else {
      c.add(pixelText(scene, 'EMPTY', 0, 0, 2, 0x6a8ac0, null));
    }
    c.setSize(262, 28).setInteractive({ useHandCursor: true });
    keep(c);
    c.on('pointerup', () => {
      if (isActive) return;
      audio.tap();
      switchSlot(i);
      close();
      onSwitch();
    });
  }

  const copyBtn = button(W / 2 - 54, 203, 160, 22, 'SAVE A COPY', 0x6a3fb0, 0xa57be8, 0x44287a);
  copyBtn.on('pointerup', () => {
    audio.tap();
    const slot = copyToFreeSlot();
    close();
    if (slot === null) {
      const note = pixelText(scene, 'NO EMPTY SLOT', W / 2, 120, 2, 0xffd0d0).setDepth(210).setScrollFactor(0);
      scene.tweens.add({ targets: note, alpha: 0, delay: 900, duration: 400, onComplete: () => { note.destroy(); openSaves(scene, onSwitch, onBack); } });
    } else {
      openSaves(scene, onSwitch, onBack);
    }
  });
  button(W / 2 + 96, 203, 66, 22, 'BACK', 0x2b9a5a, 0x5fd18d, 0x186a3a).on('pointerup', () => {
    audio.tap();
    close();
    onBack();
  });
}
