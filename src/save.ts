import { STARTER_FISH, FISH_NAMES, SPECIES, speciesById } from './data';
import type { Difficulty, Level } from './rounds';

export interface SaveData {
  pearls: number;
  fish: { id: string; name: string; outfit?: string }[];
  decor: { id: string; x: number; y: number }[];
  level: Level;
  difficulty: Difficulty; // parents: nudge the puzzles easier or harder (per save)
  streak: number;
  struggle: number;
  muted: boolean;
  calm: boolean; // parents: no big sea creatures (shark, kraken) in the random events
  dives: number;
  voice: string; // preferred speech voice name ('' = automatic)
  tankSeen: number; // widest tank (in screens) she has been shown, to celebrate growth once
  found: string[]; // every collectable species she has ever caught (the fish book)
  paints: string[]; // paint colors she has bought (ids from PAINTS)
  subColor: string; // paint on her submarine ('' = the original yellow)
  decorPaint: Record<string, string>; // decoration id -> paint color, applied to every one of that kind
  outfits: string[]; // outfits she has bought (ids from OUTFITS); worn per fish via fish[i].outfit
}

// Four save slots. Slot 1 keeps the original key, so a game saved before slots
// existed is simply slot 1. Voice and sound settings are shared by every slot.
const KEY = 'pearl-dive-v1';
const ACTIVE_KEY = 'pearl-dive-slot';
export const SLOT_COUNT = 4;
const slotKey = (i: number): string => (i === 0 ? KEY : `${KEY}-s${i}`);

function fresh(): SaveData {
  return {
    pearls: 0,
    fish: STARTER_FISH.map((id, i) => ({ id, name: FISH_NAMES[i] })),
    decor: [
      { id: 'seaweed', x: 36, y: 192 },
      { id: 'rock', x: 262, y: 194 },
    ],
    level: 1,
    difficulty: 'auto',
    streak: 0,
    struggle: 0,
    muted: false,
    calm: false,
    dives: 0,
    voice: '',
    tankSeen: 1,
    found: [...STARTER_FISH],
    paints: ['yellow'],
    subColor: '',
    decorPaint: {},
    outfits: [],
  };
}

/** Erase everything except her voice and sound settings. */
export function resetGame(): void {
  const keep = { voice: state.voice, muted: state.muted, calm: state.calm };
  Object.assign(state, fresh(), keep);
  save();
}

function normalize(parsed: Partial<SaveData>): SaveData {
  const merged = { ...fresh(), ...parsed } as SaveData;
  // drop anything referring to species we no longer have
  merged.pearls = Math.max(0, Math.floor(Number(merged.pearls) || 0)); // heal an old double-charge bug
  merged.fish = merged.fish.filter((f) => speciesById(f.id).id === f.id);
  // the book remembers every collectable species she has found or still owns
  const collectable = new Set(SPECIES.map((sp) => sp.id));
  merged.found = [...new Set([...(parsed.found ?? []), ...merged.fish.map((f) => f.id)])].filter((id) => collectable.has(id));
  return merged;
}

function readSlot(i: number): SaveData | null {
  try {
    const raw = localStorage.getItem(slotKey(i));
    return raw ? normalize(JSON.parse(raw) as Partial<SaveData>) : null;
  } catch {
    return null;
  }
}

function readActive(): number {
  try {
    const v = Number(localStorage.getItem(ACTIVE_KEY));
    return Number.isInteger(v) && v >= 0 && v < SLOT_COUNT ? v : 0;
  } catch {
    return 0;
  }
}

let activeSlot = readActive();

function load(): SaveData {
  try {
    if (typeof location !== 'undefined' && /[?&]reset\b/.test(location.search)) {
      localStorage.removeItem(slotKey(activeSlot));
    }
  } catch {
    /* storage unavailable */
  }
  return readSlot(activeSlot) ?? fresh();
}

export const state: SaveData = load();

export function save(): void {
  try {
    localStorage.setItem(slotKey(activeSlot), JSON.stringify(state));
  } catch {
    /* ignore */
  }
}

export const getActiveSlot = (): number => activeSlot;

export interface SlotSummary {
  pearls: number;
  fish: number;
  found: number;
}

/** What is in each slot (null = empty). The active slot is read live. */
export function slotSummaries(): (SlotSummary | null)[] {
  return Array.from({ length: SLOT_COUNT }, (_, i) => {
    const d = i === activeSlot ? state : readSlot(i);
    return d ? { pearls: d.pearls, fish: d.fish.length, found: d.found.length } : null;
  });
}

/** Switch to another slot (starting a fresh game there if it is empty). */
export function switchSlot(i: number): void {
  if (i === activeSlot || i < 0 || i >= SLOT_COUNT) return;
  save();
  const keep = { voice: state.voice, muted: state.muted, calm: state.calm };
  const next = { ...(readSlot(i) ?? fresh()), ...keep };
  activeSlot = i;
  try {
    localStorage.setItem(ACTIVE_KEY, String(i));
  } catch {
    /* ignore */
  }
  for (const k of Object.keys(state)) delete (state as unknown as Record<string, unknown>)[k];
  Object.assign(state, next);
  save();
}

/** Copy the current game into the first empty slot. Returns the slot, or null if none is free. */
export function copyToFreeSlot(): number | null {
  save();
  for (let i = 0; i < SLOT_COUNT; i++) {
    if (i !== activeSlot && readSlot(i) === null) {
      try {
        localStorage.setItem(slotKey(i), JSON.stringify(state));
        return i;
      } catch {
        return null;
      }
    }
  }
  return null;
}
