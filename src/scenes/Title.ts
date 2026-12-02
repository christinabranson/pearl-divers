import Phaser from 'phaser';
import { audio } from '../audio';
import { fadeIn, goto, pixelText, ambientBubbles } from '../ui';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }
  create(): void {
    fadeIn(this);
    this.add.image(160, 120, 'bg_water');
    ambientBubbles(this, 1);

    const sub = this.add.image(160, 164, 'sub').setScale(1.9);
    this.tweens.add({ targets: sub, y: 156, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const pearl = this.add.image(246, 184, 'pearl').setScale(2.4);
    this.tweens.add({ targets: pearl, y: 178, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    pixelText(this, 'PEARL', 160, 34, 6, 0xffe14a);
    pixelText(this, 'DIVERS', 160, 78, 6, 0xff8fb3);
    this.add.rectangle(160, 104, 118, 2, 0xfff4d6, 0.6);

    const cue = this.add.image(160, 222, 'arrow').setScale(2.5).setAngle(0);
    this.tweens.add({ targets: cue, y: 229, duration: 500, yoyo: true, repeat: -1 });
    const hint = pixelText(this, 'TAP', 160, 206, 3, 0xffffff);
    this.tweens.add({ targets: hint, alpha: 0.4, duration: 600, yoyo: true, repeat: -1 });

    this.input.once('pointerdown', () => {
      audio.unlock();
      audio.good();
      audio.speak("Let's go diving!");
      goto(this, 'Tank');
    });
  }
}
