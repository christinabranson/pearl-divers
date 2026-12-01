import { STARTER_FISH, FISH_NAMES, SPECIES, speciesById } from './data';
import type { Level } from './rounds';

export interface SaveData {
  pearls: number;
  fish: { id: string; name: string }[];
  decor: { id: string; x: number; y: number }[];
  level: Level;
  streak: number;
  struggle: number;
  muted: boolean;
  dives: number;
  voice: string; // preferred speech voice name ('' = automatic)
  tankSeen: number; // widest tank (in screens) she has been shown, to celebrate growth once
  found: string[]; // every collectable species she has ever caught (the fish book)
}

const KEY = 'pearl-dive-v1';

function fresh(): SaveData {
  return {
    pearls: 0,
    fish: STARTER_FISH.map((id, i) => ({ id, name: FISH_NAMES[i] })),
    decor: [
      { id: 'seaweed', x: 36, y: 192 },
      { id: 'rock', x: 262, y: 194 },
    ],
    level: 1,
    streak: 0,
    struggle: 0,
    muted: false,
    dives: 0,
    voice: '',
    tankSeen: 1,
    found: [...STARTER_FISH],
  };
}

/** Erase everything except her voice and sound settings. */
export function resetGame(): void {
  const keep = { voice: state.voice, muted: state.muted };
  Object.assign(state, fresh(), keep);
  save();
}

function load(): SaveData {
  try {
    if (typeof location !== 'undefined' && /[?&]reset\b/.test(location.search)) {
      localStorage.removeItem(KEY);
    }
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      const base = fresh();
      const merged = { ...base, ...parsed } as SaveData;
      // drop anything referring to species we no longer have
      merged.fish = merged.fish.filter((f) => speciesById(f.id).id === f.id);
      // the book remembers every collectable species she has found or still owns
      const collectable = new Set(SPECIES.map((sp) => sp.id));
      merged.found = [...new Set([...(parsed.found ?? []), ...merged.fish.map((f) => f.id)])].filter((id) => collectable.has(id));
      return merged;
    }
  } catch {
    /* storage unavailable: fall through to a fresh, in-memory game */
  }
  return fresh();
}

export const state: SaveData = load();

export function save(): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
}
