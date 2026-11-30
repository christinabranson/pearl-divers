import { STARTER_FISH, FISH_NAMES, speciesById } from './data';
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
  };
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
