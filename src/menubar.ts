// A classic-Mac style menu bar along the top of every screen: FILE (saves) and
// PARENTS (voice, difficulty, calm mode). The bar is always visible, but both
// menus sit behind the grown-ups math gate (which stays unlocked for 30 seconds).
import Phaser from 'phaser';
import { audio } from './audio';
import { W } from './data';
import { menusUnlocked, openMathGate } from './gate';
import { openFileMenu, openParentMenu } from './parent';
import { getActiveSlot } from './save';
import { NAVY, pixelText } from './ui';

export const MENU_H = 14;

export function menuBar(scene: Phaser.Scene, onReset: () => void, onMute?: () => void): void {
  const D = 90;
  const g = scene.add.graphics().setDepth(D).setScrollFactor(0);
  g.fillStyle(0xdcdcdc, 1).fillRect(0, 0, W, MENU_H - 1);
  g.fillStyle(0xffffff, 1).fillRect(0, 0, W, 1);
  g.fillStyle(0x9a9a9a, 1).fillRect(0, MENU_H - 2, W, 1);
  g.fillStyle(NAVY, 1).fillRect(0, MENU_H - 1, W, 1);
  scene.add.image(10, 7, 'pearl').setScale(0.8).setDepth(D + 1).setScrollFactor(0);

  const open = (which: 'file' | 'parents'): void => {
    audio.tap();
    const go = (): void => (which === 'file' ? openFileMenu(scene, onReset) : openParentMenu(scene, onReset));
    if (menusUnlocked()) go();
    else openMathGate(scene, { title: 'GROWN-UPS ONLY', blurb: 'SOLVE TO OPEN THE MENUS', onPass: go });
  };
  const item = (label: string, x: number, w: number, which: 'file' | 'parents'): void => {
    const bg = scene.add.rectangle(x + w / 2, MENU_H / 2 - 1, w, MENU_H - 2, 0x000000, 0).setDepth(D + 1).setScrollFactor(0);
    const t = pixelText(scene, label, x + w / 2, 6, 1, 0x14243d, null).setDepth(D + 2).setScrollFactor(0);
    bg.setInteractive({ useHandCursor: true });
    bg.on('pointerdown', () => {
      bg.setFillStyle(0x000000, 1);
      t.list.forEach((c) => (c as Phaser.GameObjects.Image).setTint(0xffffff));
    });
    bg.on('pointerout', () => {
      bg.setFillStyle(0x000000, 0);
      t.list.forEach((c) => (c as Phaser.GameObjects.Image).setTint(0x14243d));
    });
    bg.on('pointerup', () => {
      bg.setFillStyle(0x000000, 0);
      t.list.forEach((c) => (c as Phaser.GameObjects.Image).setTint(0x14243d));
      open(which);
    });
  };
  item('FILE', 20, 26, 'file');
  item('PARENTS', 50, 50, 'parents');
  // SOUND: a plain on/off toggle (not gated; it's the one menu a kid might poke, and that's fine)
  const sx = 112, sw = 70;
  let st = pixelText(scene, '', 0, 0, 1, 0x14243d, null);
  const label = (): void => {
    st.destroy();
    st = pixelText(scene, audio.muted ? 'SOUND OFF' : 'SOUND ON', sx + sw / 2, 6, 1, audio.muted ? 0xb23a3a : 0x14243d, null).setDepth(D + 2).setScrollFactor(0);
  };
  label();
  const sb = scene.add.rectangle(sx + sw / 2, MENU_H / 2 - 1, sw, MENU_H - 2, 0x000000, 0).setDepth(D + 1).setScrollFactor(0);
  sb.setInteractive({ useHandCursor: true });
  sb.on('pointerup', () => {
    audio.setMuted(!audio.muted);
    if (!audio.muted) audio.tap();
    label();
    onMute?.();
  });
  pixelText(scene, `SLOT ${getActiveSlot() + 1}`, W - 26, 6, 1, 0x14243d, null).setDepth(D + 2).setScrollFactor(0);
}
