// Parent menu: pick a voice, turn calm mode on, manage save slots, or start over.
// It opens only after holding the pearl counter AND solving the grown-ups math
// gate; erasing a save needs a second, fresh problem.
import Phaser from 'phaser';
import { audio } from './audio';
import { SLOT_COUNT, copyToFreeSlot, getActiveSlot, renameSlot, resetGame, save, slotSummaries, state, switchSlot } from './save';
import { openNameEntry } from './keyboard';
import { DIFFICULTIES } from './rounds';
import { TOTAL_SPECIES } from './collection';
import { W } from './data';
import { openMathGate } from './gate';
import { overlay, panel, pixelText } from './ui';

export function openParentMenu(scene: Phaser.Scene, _onReset: () => void): void {
  const { keep, close, button } = overlay(scene);
  const dim = keep(scene.add.rectangle(W / 2, 120, W, 240, 0x07182c, 0.94).setDepth(200));
  dim.setInteractive();
  keep(panel(scene, 240, 196, 0x1b3a6a, 0x3a64a0, 0x10264a).setPosition(W / 2, 120).setDepth(201));
  keep(pixelText(scene, 'PARENTS', W / 2, 36, 3, 0xffe14a)).setDepth(202);

  button(W / 2, 64, 200, 22, 'NEXT VOICE', 0x2b6cb0, 0x63a4e8, 0x174a82).on('pointerup', () => {
    audio.tap();
    audio.nextVoice();
  });

  // puzzle difficulty, per save: nudges the automatic level one step either way
  const diffBlurb: Record<string, string> = {
    easier: 'ONE STEP EASIER THAN AUTO',
    auto: 'ADJUSTS AS SHE LEARNS',
    harder: 'ONE STEP HARDER THAN AUTO',
  };
  const diff = button(W / 2, 91, 200, 22, '', 0x6a3fb0, 0xa57be8, 0x44287a);
  const note = keep(scene.add.container(W / 2, 108).setDepth(202));
  const drawDiff = (): void => {
    diff.removeAll(true);
    diff.add(panel(scene, 200, 22, 0x6a3fb0, 0xa57be8, 0x44287a));
    diff.add(pixelText(scene, `PUZZLES ${state.difficulty.toUpperCase()}`, 0, 0, 2, 0xffffff));
    note.removeAll(true);
    note.add(pixelText(scene, diffBlurb[state.difficulty], 0, 0, 1, 0xbfe0ff));
  };
  drawDiff();
  diff.on('pointerup', () => {
    audio.tap();
    state.difficulty = DIFFICULTIES[(DIFFICULTIES.indexOf(state.difficulty) + 1) % DIFFICULTIES.length];
    save();
    drawDiff();
  });

  // calm mode: no big sea creatures (shark, kraken) in the random events
  const calmFill = (): [number, number, number] => (state.calm ? [0x2b9a5a, 0x5fd18d, 0x186a3a] : [0x6a4a8a, 0x9a7ac0, 0x42285a]);
  const calm = button(W / 2, 134, 200, 22, '', ...calmFill());
  const calmLabel = (): void => {
    calm.removeAll(true);
    calm.add(panel(scene, 200, 22, ...calmFill()));
    calm.add(pixelText(scene, state.calm ? 'CALM MODE ON' : 'CALM MODE OFF', 0, 0, 2, 0xffffff));
  };
  calmLabel();
  calm.on('pointerup', () => {
    audio.tap();
    state.calm = !state.calm;
    save();
    calmLabel();
  });
  keep(pixelText(scene, 'CALM = NO BIG SHARKS OR KRAKENS', W / 2, 151, 1, 0xbfe0ff)).setDepth(202);
  keep(pixelText(scene, 'DIFFICULTY IS PER SAVE', W / 2, 168, 1, 0x8fb4ff)).setDepth(202);

  button(W / 2, 192, 200, 22, 'CLOSE', 0x2b9a5a, 0x5fd18d, 0x186a3a).on('pointerup', () => {
    audio.tap();
    close();
  });
}

/** FILE menu: the save slots, a copy of the current game, or starting this one over. */
export function openFileMenu(scene: Phaser.Scene, onReset: () => void): void {
  openSaves(scene, onReset, () => undefined);
}

/** Four save slots: tap one to play it (an empty slot starts a new game), or copy the current game. */
function openSaves(scene: Phaser.Scene, onSwitch: () => void, onBack: () => void): void {
  const { keep, close, button } = overlay(scene);
  const dim = keep(scene.add.rectangle(W / 2, 120, W, 240, 0x07182c, 0.94).setDepth(200));
  dim.setInteractive();
  keep(panel(scene, 290, 204, 0x1b3a6a, 0x3a64a0, 0x10264a).setPosition(W / 2, 120).setDepth(201));
  keep(pixelText(scene, 'SAVES', W / 2, 30, 3, 0xffe14a)).setDepth(202);

  const active = getActiveSlot();
  const sums = slotSummaries();
  for (let i = 0; i < SLOT_COUNT; i++) {
    const y = 61 + i * 30;
    const s = sums[i];
    const isActive = i === active;
    const c = scene.add.container(W / 2, y).setDepth(202);
    c.add(
      isActive ? panel(scene, 262, 29, 0x2b9a5a, 0x5fd18d, 0x186a3a)
        : s ? panel(scene, 262, 29, 0x2b6cb0, 0x63a4e8, 0x174a82)
          : panel(scene, 262, 29, 0x10294a, 0x1a3a64, 0x0a1a30),
    );
    if (s) {
      // name on top, what is in the save underneath
      const name = pixelText(scene, s.name, 0, -5, 2, 0xffffff);
      name.x = -124 + name.width / 2;
      c.add(name);
      c.add(scene.add.image(-118, 9, 'pearl').setScale(0.7));
      c.add(pixelText(scene, String(s.pearls), -106 + (String(s.pearls).length * 6) / 2, 9, 1, 0xffe14a, null));
      c.add(scene.add.image(-62, 9, 'fish_clownfish').setScale(0.36));
      c.add(pixelText(scene, String(s.fish), -46 + (String(s.fish).length * 6) / 2, 9, 1, 0xffffff, null));
      c.add(scene.add.image(-12, 9, 'ico_book').setScale(0.55));
      c.add(pixelText(scene, `${s.found}/${TOTAL_SPECIES}`, 2 + (`${s.found}/${TOTAL_SPECIES}`.length * 6) / 2, 9, 1, 0xffffff, null));
    } else {
      c.add(pixelText(scene, `${i + 1}  EMPTY`, 0, 0, 2, 0x6a8ac0, null));
    }
    c.setSize(262, 29).setInteractive({ useHandCursor: true });
    keep(c);
    c.on('pointerup', () => {
      if (isActive) return;
      audio.tap();
      switchSlot(i);
      close();
      onSwitch();
    });
    if (s) {
      // RENAME: a small tile on the right of the row (sits above the row, so it gets the tap)
      const r = scene.add.container(W / 2 + 104, y).setDepth(204);
      r.add(panel(scene, 44, 21, 0x6a3fb0, 0xa57be8, 0x44287a));
      r.add(pixelText(scene, 'EDIT', 0, 0, 1, 0xffffff));
      r.setSize(44, 21).setInteractive({ useHandCursor: true });
      keep(r);
      r.on('pointerup', () => {
        audio.tap();
        close();
        openNameEntry(scene, {
          title: 'NAME THIS GAME',
          initial: s.custom ? s.name : '',
          onDone: (n) => { renameSlot(i, n); scene.game.events.emit('slotname'); openSaves(scene, onSwitch, onBack); },
          onCancel: () => openSaves(scene, onSwitch, onBack),
        });
      });
    }
  }

  const copyBtn = button(W / 2 - 54, 182, 160, 22, 'SAVE A COPY', 0x6a3fb0, 0xa57be8, 0x44287a);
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
  button(W / 2 + 96, 182, 66, 22, 'BACK', 0x2b9a5a, 0x5fd18d, 0x186a3a).on('pointerup', () => {
    audio.tap();
    close();
    onBack();
  });

  button(W / 2, 207, 200, 22, 'START OVER', 0xb02a2a, 0xe86a6a, 0x701818).on('pointerup', () => {
    audio.tap();
    close();
    openMathGate(scene, {
      title: 'ERASE THIS SAVE?',
      blurb: 'SOLVE TO CONFIRM',
      okLabel: 'ERASE',
      danger: true,
      onPass: () => {
        resetGame();
        onSwitch();
      },
      onCancel: () => openSaves(scene, onSwitch, onBack),
    });
  });
}
