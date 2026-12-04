// A classic-Mac style menu bar along the top of every screen: FILE (saves) and
// PARENTS (voice, difficulty, calm mode). The bar is always visible, but both
// menus sit behind the grown-ups math gate (which stays unlocked for 30 seconds).
import Phaser from 'phaser';
import { audio } from './audio';
import { W } from './data';
import { menusUnlocked, openMathGate } from './gate';
import { openFileMenu, openParentMenu } from './parent';
import { activeSlotName } from './save';
import { NAVY, pixelText } from './ui';

export const MENU_H = 14;

const PAD = 9; // space either side of each item's label
const INK = 0x14243d;
const textW = (str: string): number => str.length * 6 - 1;

export function menuBar(scene: Phaser.Scene, onReset: () => void, onMute?: () => void): void {
  const D = 90;
  const g = scene.add.graphics().setDepth(D).setScrollFactor(0);
  g.fillStyle(0xdcdcdc, 1).fillRect(0, 0, W, MENU_H - 1);
  g.fillStyle(0xffffff, 1).fillRect(0, 0, W, 1);
  g.fillStyle(0x9a9a9a, 1).fillRect(0, MENU_H - 2, W, 1);
  g.fillStyle(NAVY, 1).fillRect(0, MENU_H - 1, W, 1);

  const open = (which: 'file' | 'parents'): void => {
    audio.tap();
    const go = (): void => (which === 'file' ? openFileMenu(scene, onReset) : openParentMenu(scene, onReset));
    if (menusUnlocked()) go();
    else openMathGate(scene, { title: 'GROWN-UPS ONLY', blurb: 'SOLVE TO OPEN THE MENUS', onPass: go });
  };

  // a clickable label that highlights (black on white) while pressed, like a real menu title
  const item = (x: number, label: () => string, color: () => number, onUp: () => void, widestLabel = ''): { setLabel: () => void; width: number } => {
    const widest = Math.max(textW(label()), textW(widestLabel));
    const w = widest + PAD * 2;
    const bg = scene.add.rectangle(x + w / 2, (MENU_H - 1) / 2, w, MENU_H - 1, 0x000000, 0).setDepth(D + 1).setScrollFactor(0);
    let t: Phaser.GameObjects.Container;
    const draw = (tint = color()): void => {
      t?.destroy();
      t = pixelText(scene, label(), x + PAD + textW(label()) / 2, 6, 1, tint, null).setDepth(D + 2).setScrollFactor(0);
    };
    draw();
    bg.setInteractive({ useHandCursor: true });
    bg.on('pointerdown', () => {
      bg.setFillStyle(0x000000, 1);
      draw(0xffffff);
    });
    const release = (): void => {
      bg.setFillStyle(0x000000, 0);
      draw();
    };
    bg.on('pointerout', release);
    bg.on('pointerup', () => {
      release();
      onUp();
    });
    return { setLabel: () => draw(), width: w };
  };

  let x = 0;
  x += item(x, () => 'FILE', () => INK, () => open('file')).width;
  x += item(x, () => 'PARENTS', () => INK, () => open('parents')).width;
  // SOUND: a plain on/off toggle (not gated); reserve room for the longer label so nothing shifts
  const sound = item(x, () => (audio.muted ? 'SOUND OFF' : 'SOUND ON'), () => (audio.muted ? 0xb23a3a : INK), () => {
    audio.setMuted(!audio.muted);
    if (!audio.muted) audio.tap();
    sound.setLabel();
    onMute?.();
  }, 'SOUND OFF');

  // right edge: which save is being played
  let gameLabel: Phaser.GameObjects.Container | null = null;
  const drawGame = (): void => {
    gameLabel?.destroy();
    const str = `GAME: ${activeSlotName()}`;
    gameLabel = pixelText(scene, str, W - PAD - textW(str) / 2, 6, 1, INK, null).setDepth(D + 2).setScrollFactor(0);
  };
  drawGame();
  scene.game.events.on('slotname', drawGame);
  scene.events.once('shutdown', () => scene.game.events.off('slotname', drawGame));
}
