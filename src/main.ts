import Phaser from 'phaser';
import { W, H } from './data';
import { audio } from './audio';
import { BootScene } from './scenes/Boot';
import { TitleScene } from './scenes/Title';
import { TankScene } from './scenes/Tank';
import { DiveScene } from './scenes/Dive';
import { CatchScene } from './scenes/Catch';
import { ShopScene } from './scenes/Shop';
import { BookScene } from './scenes/Book';
import { state } from './save';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: W,
  height: H,
  backgroundColor: '#07182c',
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { activePointers: 2 },
  scene: [BootScene, TitleScene, TankScene, DiveScene, CatchScene, ShopScene, BookScene],
});

// Browsers only allow sound after a touch/click.
for (const ev of ['pointerdown', 'touchend', 'keydown']) {
  document.addEventListener(ev, () => audio.unlock(), { capture: true });
}
document.addEventListener('contextmenu', (e) => e.preventDefault());

// handy for debugging / automated checks
(window as unknown as { __pearl: object }).__pearl = { game, state };

// Installable + offline: register the service worker (production only).
if ('serviceWorker' in navigator && import.meta.env.PROD && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
