import Phaser from 'phaser';
import { DECOR, MAX_DECOR, W, numWord, type DecorDef } from '../data';
import { audio } from '../audio';
import { tankScreens } from '../collection';
import { state, save } from '../save';
import { PearlCounter, burst, fadeIn, fitScale, goto, homeButton, panel, pixelText, sparkle, tileBg } from '../ui';

const SLOTS: { id: string; x: number; y: number }[] = [
  { id: 'rock', x: 34, y: 99 },
  { id: 'seaweed', x: 97, y: 99 },
  { id: 'starfish', x: 160, y: 99 },
  { id: 'shell', x: 223, y: 99 },
  { id: 'coral', x: 286, y: 99 },
  { id: 'anemone', x: 34, y: 171 },
  { id: 'chest', x: 97, y: 171 },
  { id: 'arch', x: 160, y: 171 },
  { id: 'ship', x: 223, y: 171 },
  { id: 'castle', x: 286, y: 171 },
];

export class ShopScene extends Phaser.Scene {
  private counter!: PearlCounter;
  private crab!: Phaser.GameObjects.Image;
  private overlay: Phaser.GameObjects.GameObject[] = [];
  private busy = false;
  /** Bumped whenever a purchase screen opens or closes, so late callbacks from an old one are ignored. */
  private buyId = 0;
  private completing = false;
  private items: { def: DecorDef; img: Phaser.GameObjects.Image }[] = [];

  constructor() {
    super('Shop');
  }

  create(): void {
    fadeIn(this);
    this.busy = false;
    this.completing = false;
    this.overlay = [];
    this.items = [];
    tileBg(this, 'bg_shop', 120);

    this.counter = new PearlCounter(this, 36, 12);
    this.counter.container.setDepth(40);
    homeButton(this, () => goto(this, 'Tank')).setDepth(40);

    this.crab = this.add.image(40, 233, 'fish_crab').setOrigin(0.5, 1).setScale(1.7).setFlipX(true).setDepth(20);
    this.tweens.add({ targets: this.crab, y: 230, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    // five shelves across the full width
    const pitch = (W - 68) / 4;
    SLOTS.forEach((s0, si) => {
      const slot = { ...s0, x: 34 + (si % 5) * pitch };
      const def = DECOR.find((d) => d.id === slot.id)!;
      const item = this.add.image(slot.x, slot.y, def.tex).setOrigin(0.5, 1).setScale(fitScale(this, def.tex, 54, 46, 1.7, 0.8)).setDepth(10);
      this.items.push({ def, img: item });
      item.setInteractive({ useHandCursor: true });
      item.input!.hitArea.setTo(-10, -10, item.width + 20, item.height + 24);
      item.on('pointerdown', () => this.tapItem(def, item));
      // price shown as pearls in rows of five (count them!)
      for (let i = 0; i < def.price; i++) {
        const row = Math.floor(i / 5);
        const inRow = Math.min(5, def.price - row * 5);
        const col = i % 5;
        this.add.image(slot.x + (col - (inRow - 1) / 2) * 9, slot.y + 9 + row * 7, 'pearl').setScale(0.85).setDepth(11);
      }
    });
    this.refreshItems();
    this.time.delayedCall(400, () => audio.speak('Welcome to the shop!'));
  }

  private refreshItems(): void {
    for (const { def, img } of this.items) img.setAlpha(state.pearls < def.price ? 0.75 : 1);
  }

  private crabSays(text: string): void {
    audio.speak(text);
    this.tweens.add({ targets: this.crab, angle: { from: -6, to: 6 }, duration: 110, yoyo: true, repeat: 3, onComplete: () => this.crab.setAngle(0) });
  }

  private tapItem(def: DecorDef, item: Phaser.GameObjects.Image): void {
    if (this.busy) return;
    const have = state.pearls;
    if (state.decor.length >= MAX_DECOR) {
      this.crabSays('Your tank is full of decorations!');
      return;
    }
    if (have < def.price) {
      const need = def.price - have;
      audio.wrong();
      this.tweens.add({ targets: item, x: item.x + 4, duration: 60, yoyo: true, repeat: 3 });
      this.crabSays(`That costs ${numWord(def.price)}. You need ${numWord(need)} more. Let's go diving!`);
      return;
    }
    this.openBuy(def);
  }

  private openBuy(def: DecorDef): void {
    this.busy = true;
    this.completing = false;
    const myId = ++this.buyId;
    const keep = <T extends Phaser.GameObjects.GameObject>(o: T): T => {
      this.overlay.push(o);
      return o;
    };
    const dim = keep(this.add.rectangle(W / 2, 120, W, 240, 0x07182c, 0.92).setDepth(100));
    dim.setInteractive(); // swallows taps so nothing behind the overlay can be hit; only BACK closes it

    // explicit BACK button, tucked in the corner away from the pearls so little fingers don't hit it by accident
    const back = keep(this.add.container(38, 218).setDepth(105));
    back.add(panel(this, 62, 22, 0x2b9a5a, 0x5fd18d, 0x186a3a));
    back.add(pixelText(this, 'BACK', 0, 0, 2, 0xffffff));
    back.setSize(62, 22).setInteractive({ useHandCursor: true });
    back.on('pointerup', () => {
      if (this.completing || myId !== this.buyId) return;
      audio.tap();
      this.closeBuy();
    });

    const item = keep(this.add.image(W / 2, 88, def.tex).setScale(fitScale(this, def.tex, 96, 64, 3.4, 1.4)).setDepth(101));
    this.tweens.add({ targets: item, y: 84, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const tag = keep(pixelText(this, String(def.price), W / 2, 36, 4, 0xffe14a));
    tag.setDepth(101);

    let paid = 0;
    let landed = 0;
    const n = def.price;
    const perRow = n <= 7 ? n : 10;
    const rows = Math.ceil(n / perRow);
    const sp = n <= 7 ? 34 : 28;
    const ps = n <= 7 ? 2.8 : 2.1;
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / perRow);
      const inRow = Math.min(perRow, n - row * perRow);
      const x = W / 2 + ((i % perRow) - (inRow - 1) / 2) * sp;
      const y0 = 168 + (row - (rows - 1) / 2) * 30;
      const pearl = keep(this.add.image(x, y0, 'pearl').setScale(ps).setDepth(102));
      pearl.setInteractive(new Phaser.Geom.Circle(5.5, 5.5, 6), Phaser.Geom.Circle.Contains);
      this.tweens.add({ targets: pearl, y: y0 - 4, duration: 500, delay: i * 80, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      pearl.once('pointerdown', () => {
        paid++;
        audio.tick(paid - 1);
        audio.speak(numWord(paid));
        this.counter.setValue(state.pearls - paid);
        pearl.disableInteractive();
        this.tweens.killTweensOf(pearl);
        this.tweens.add({
          targets: pearl, x: W / 2, y: 96, scale: 1, alpha: 0.2, duration: 380, ease: 'Quad.inOut',
          onComplete: () => {
            if (myId !== this.buyId) return; // this purchase screen was already closed
            burst(this, W / 2, 90, 4);
            // count pearls that have actually arrived; charge exactly once, when the last one lands
            landed++;
            if (landed === n) this.complete(def, myId);
          },
        });
      });
    }
    this.crabSays(`${def.name}. That costs ${numWord(n)}. Tap each pearl to pay!`);
  }

  private complete(def: DecorDef, myId: number): void {
    if (this.completing || myId !== this.buyId) return; // never charge or place twice
    if (state.pearls < def.price || state.decor.length >= MAX_DECOR) {
      this.closeBuy();
      return;
    }
    this.completing = true;
    state.pearls = Math.max(0, state.pearls - def.price);
    // spread decorations over the whole tank: land in whichever screen has the fewest
    const screens = tankScreens(state.fish.length + state.decor.length + 1);
    const counts = Array.from({ length: screens }, (_v, s) => state.decor.filter((d) => Math.floor(d.x / 320) === s).length);
    const least = Math.min(...counts);
    const choices = counts.map((n, s) => (n === least ? s : -1)).filter((s) => s >= 0);
    const page = choices[Math.floor(Math.random() * choices.length)];
    const lo = 320 * page + 30;
    let x = lo + Math.round(Math.random() * 260);
    for (let tries = 0; tries < 40; tries++) {
      const cand = lo + Math.round(Math.random() * 260);
      if (state.decor.every((d) => Math.abs(d.x - cand) >= 38)) {
        x = cand;
        break;
      }
    }
    this.registry.set('focusPage', page); // the tank opens on it
    state.decor.push({ id: def.id, x, y: 186 + Math.round(Math.random() * 12) });
    save();
    this.counter.setValue(state.pearls);
    audio.fanfare();
    sparkle(this, W / 2, 88, 14);
    this.crabSays(`You got a ${def.name}! It is in your tank!`);
    this.time.delayedCall(1700, () => {
      if (myId === this.buyId) this.closeBuy();
    });
  }

  private closeBuy(): void {
    this.buyId++;
    this.completing = false;
    for (const o of this.overlay) {
      this.tweens.killTweensOf(o);
      o.destroy();
    }
    this.overlay = [];
    this.counter.setValue(state.pearls);
    this.busy = false;
    this.refreshItems();
  }
}
