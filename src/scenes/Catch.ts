import Phaser from 'phaser';
import { FISH_NAMES, MAX_FISH, RARITY_WEIGHT, SPECIES, type Species } from '../data';
import { audio } from '../audio';
import { state, save } from '../save';
import { ambientBubbles, burst, fadeIn, fitScale, goto, panel, pixelText, sparkle } from '../ui';

function weightedPick(): Species {
  const total = SPECIES.reduce((a, s) => a + RARITY_WEIGHT[s.rarity], 0);
  let r = Math.random() * total;
  for (const s of SPECIES) {
    r -= RARITY_WEIGHT[s.rarity];
    if (r <= 0) return s;
  }
  return SPECIES[0];
}

function newName(): string {
  const used = new Set(state.fish.map((f) => f.name));
  const free = FISH_NAMES.filter((n) => !used.has(n));
  if (free.length) return free[Math.floor(Math.random() * free.length)];
  return FISH_NAMES[Math.floor(Math.random() * FISH_NAMES.length)] + ' ' + (state.fish.length + 1);
}

/** The reward cut scene: Pip's sub vacuums up a fish. */
export class CatchScene extends Phaser.Scene {
  private hose!: Phaser.GameObjects.Graphics;
  private sub!: Phaser.GameObjects.Image;
  private hoseOn = false;
  private end = { x: 0, y: 0 };
  private ready = false;
  private added = false;

  constructor() {
    super('Catch');
  }

  create(): void {
    fadeIn(this);
    this.ready = false;
    this.added = false;
    this.hoseOn = false;
    this.add.image(160, 120, 'bg_deep');
    ambientBubbles(this, 1);
    this.add.image(160, 222, 'bg_sand').setDepth(5);

    const full = state.fish.length >= MAX_FISH;
    const sp = weightedPick();

    this.hose = this.add.graphics().setDepth(9);
    this.sub = this.add.image(-60, 66, 'sub').setScale(1.3).setDepth(10);
    this.end = { x: -40, y: 90 };

    audio.speak(full ? 'Your tank is full!' : "Let's catch a fish!");
    audio.whoosh();
    this.tweens.add({ targets: this.sub, x: 112, duration: 900, ease: 'Quad.out' });
    this.tweens.add({ targets: this.sub, y: 60, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: 900 });

    this.time.delayedCall(1000, () => {
      this.hoseOn = true;
      this.end = { x: this.sub.x - 4, y: this.sub.y + 24 };
      this.tweens.add({ targets: this.end, x: 150, y: 130, duration: 600, ease: 'Back.out' });
    });

    if (full) {
      this.time.delayedCall(1900, () => this.revealBonus());
    } else {
      this.time.delayedCall(1300, () => this.swimIn(sp));
    }
  }

  private swimIn(sp: Species): void {
    const scale = fitScale(this, `fish_${sp.id}`, 84, 56, 2.4, 1.2);
    const fish = this.add.image(360, sp.swim === 'sand' ? 188 : 150, `fish_${sp.id}`).setScale(scale).setDepth(11);
    this.tweens.add({ targets: fish, x: 250, duration: 1300, ease: 'Sine.out' });
    this.tweens.add({ targets: fish, y: fish.y + 5, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.time.delayedCall(2000, () => {
      this.tweens.killTweensOf(fish);
      audio.slurp();
      const sx = fish.x;
      const sy = fish.y;
      const prog = { t: 0 };
      this.tweens.add({
        targets: prog, t: 1, duration: 1100, ease: 'Quad.in',
        onUpdate: () => {
          const t = prog.t;
          const wob = (1 - t) * Math.sin(t * 12) * 14;
          fish.x = sx + (this.end.x - sx) * t;
          fish.y = sy + (this.end.y - sy) * t + wob;
          fish.setScale(scale * (1 - t) + 0.12);
          fish.setAngle(t * 540);
          if (Math.random() < 0.35) burst(this, fish.x, fish.y, 1);
        },
        onComplete: () => {
          fish.destroy();
          this.tweens.add({ targets: this.sub, scale: 1.45, duration: 120, yoyo: true });
          sparkle(this, this.end.x, this.end.y, 10);
          this.time.delayedCall(350, () => this.reveal(sp));
        },
      });
    });
  }

  private reveal(sp: Species): void {
    const name = newName();
    this.clearSub();
    state.fish.push({ id: sp.id, name });
    this.added = true;
    save();
    audio.fanfare();
    audio.speak(`You caught a ${sp.name}! ${sp.letter}! Its name is ${name}.`);

    const group = this.add.container(160, 112).setDepth(70).setScale(0.2);
    group.add(panel(this, 214, 150, 0x1b5a8e, 0x4a9ad6, 0x103a60));
    const img = this.add.image(0, -34, `fish_${sp.id}`);
    img.setScale(fitScale(this, `fish_${sp.id}`, 100, 60, 4, 1));
    group.add(img);
    group.add(pixelText(this, sp.letter, 0, 18, 5, 0xffe14a));
    group.add(pixelText(this, name, 0, 52, 2, 0xffffff));
    this.tweens.add({ targets: group, scale: 1, duration: 450, ease: 'Back.out' });
    this.tweens.add({ targets: img, y: img.y - 4, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    sparkle(this, 160, 80, 14);
    this.armContinue();
  }

  private revealBonus(): void {
    this.clearSub();
    state.pearls += 5;
    save();
    audio.fanfare();
    audio.speak('Here are five bonus pearls!');
    const group = this.add.container(160, 112).setDepth(70).setScale(0.2);
    group.add(panel(this, 214, 110, 0x1b5a8e, 0x4a9ad6, 0x103a60));
    for (let i = 0; i < 5; i++) group.add(this.add.image(-60 + i * 30, -8, 'pearl').setScale(2.6));
    group.add(pixelText(this, '+5', 0, 30, 4, 0xffe14a));
    this.tweens.add({ targets: group, scale: 1, duration: 450, ease: 'Back.out' });
    sparkle(this, 160, 90, 14);
    this.armContinue();
  }

  private clearSub(): void {
    this.hoseOn = false;
    this.tweens.killTweensOf(this.sub);
    this.tweens.add({ targets: this.sub, x: 420, duration: 600, ease: 'Quad.in' });
  }

  private armContinue(): void {
    const cue = this.add.image(160, 214, 'arrow').setScale(2.5).setDepth(80).setAlpha(0);
    this.time.delayedCall(2200, () => {
      this.ready = true;
      cue.setAlpha(1);
      this.tweens.add({ targets: cue, y: 222, duration: 450, yoyo: true, repeat: -1 });
    });
    this.input.on('pointerdown', () => {
      if (this.ready) goto(this, 'Tank', { arrive: this.added });
    });
  }

  update(time: number): void {
    this.hose.clear();
    if (!this.hoseOn) return;
    const nozzle = { x: this.sub.x - 4 * (this.sub.scale / 1.3), y: this.sub.y + 21 * (this.sub.scale / 1.3) };
    const e = this.end;
    const c = { x: nozzle.x + 4 + Math.sin(time / 300) * 3, y: nozzle.y + (e.y - nozzle.y) * 0.8 };
    const N = 16;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const x = (1 - t) * (1 - t) * nozzle.x + 2 * (1 - t) * t * c.x + t * t * e.x;
      const y = (1 - t) * (1 - t) * nozzle.y + 2 * (1 - t) * t * c.y + t * t * e.y;
      this.hose.fillStyle(0x14243d, 1).fillRect(Math.round(x) - 5, Math.round(y) - 5, 10, 10);
    }
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const x = (1 - t) * (1 - t) * nozzle.x + 2 * (1 - t) * t * c.x + t * t * e.x;
      const y = (1 - t) * (1 - t) * nozzle.y + 2 * (1 - t) * t * c.y + t * t * e.y;
      this.hose.fillStyle(i % 2 ? 0xffffff : 0xe8383d, 1).fillRect(Math.round(x) - 4, Math.round(y) - 4, 8, 8);
    }
    this.hose.fillStyle(0x14243d, 1).fillRect(Math.round(e.x) - 9, Math.round(e.y) - 3, 18, 10);
    this.hose.fillStyle(0x8a96a8, 1).fillRect(Math.round(e.x) - 8, Math.round(e.y) - 2, 16, 8);
    this.hose.fillStyle(0x3a4658, 1).fillRect(Math.round(e.x) - 6, Math.round(e.y) + 2, 12, 3);
  }
}
