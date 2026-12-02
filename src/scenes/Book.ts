import Phaser from 'phaser';
import { SPECIES, W, type Rarity } from '../data';
import { TOTAL_SPECIES, foundCount } from '../collection';
import { audio } from '../audio';
import { state } from '../save';
import { ambientBubbles, fadeIn, fitScale, goto, homeButton, panel, pixelText, sparkle, tileBg } from '../ui';

const RARITY_COLOR: Record<Rarity, number> = {
  common: 0xcfd8e8, uncommon: 0x6be58f, rare: 0x6f9bff, epic: 0xc89bff, legendary: 0xffd34d,
};

/** The fish book: every fish she has found, and a silhouette for each one still to find. */
export class BookScene extends Phaser.Scene {
  constructor() {
    super('Book');
  }

  create(): void {
    fadeIn(this);
    tileBg(this, 'bg_deep', 120);
    ambientBubbles(this, 1);

    const have = foundCount(state.found);
    pixelText(this, 'FISH BOOK', 100, 14, 3, 0xffe14a).setDepth(10);
    pixelText(this, `${have} OF ${TOTAL_SPECIES}`, W - 56, 14, 2, 0xffffff).setDepth(10);

    // wider screens fit more fish per row
    const cols = Phaser.Math.Clamp(Math.floor((W - 20) / 64), 5, 10);
    const left = W / 2 - ((cols - 1) * 60) / 2;
    SPECIES.forEach((sp, i) => {
      const x = left + (i % cols) * 60;
      const y = 50 + Math.floor(i / cols) * 44;
      const got = state.found.includes(sp.id);
      const cell = this.add.container(x, y).setDepth(5);
      cell.add(got ? panel(this, 56, 40, 0x1b5a8e, 0x4a9ad6, 0x103a60) : panel(this, 56, 40, 0x10294a, 0x1a3a64, 0x0a1a30));
      const img = this.add.image(0, -2, `fish_${sp.id}`);
      img.setScale(fitScale(this, `fish_${sp.id}`, 42, 24, 1.6, 0.5));
      if (!got) img.setTintFill(0x07182c).setAlpha(0.85);
      cell.add(img);
      if (got) {
        cell.add(this.add.rectangle(0, 15, 30, 3, RARITY_COLOR[sp.rarity]));
      } else {
        cell.add(pixelText(this, '?', 0, 0, 2, 0x4a6a9a, null));
      }
      cell.setSize(56, 40).setInteractive({ useHandCursor: true });
      cell.on('pointerdown', () => {
        if (got) {
          audio.speak(`${sp.name}. ${sp.letter}!`);
          this.tweens.add({ targets: img, angle: { from: -10, to: 10 }, duration: 110, yoyo: true, repeat: 2, onComplete: () => img.setAngle(0) });
          const l = pixelText(this, sp.letter, x, y - 24, 3, 0xffe14a).setDepth(20);
          this.tweens.add({ targets: l, y: l.y - 8, alpha: 0, duration: 900, onComplete: () => l.destroy() });
        } else {
          audio.tap();
          audio.speak('A mystery fish! Go diving to find it!');
        }
      });
    });

    homeButton(this, () => goto(this, 'Tank')).setDepth(40);
    if (have === TOTAL_SPECIES) {
      this.time.delayedCall(500, () => {
        audio.fanfare();
        audio.speak('You found every fish!');
        sparkle(this, W / 2, 14, 16);
      });
    }
  }
}
