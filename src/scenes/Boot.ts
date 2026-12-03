import Phaser from 'phaser';
import { generateAllTextures } from '../sprites';
import { generateEventTextures } from '../eventart';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }
  create(): void {
    generateAllTextures(this);
    generateEventTextures(this);
    this.scene.start('Title');
  }
}
