import { STARTER_FISH, FISH_NAMES, SPECIES, speciesById } from './data';
import { FEEDS_PER_DIVE } from './collection';
import { DEFAULT_DIVE_LENGTH, cleanDiveLength } from './rounds';
import { DEFAULT_AGE, cleanAge, cleanSkills, migrateOldLevel, presetSkills, type AgeSetting, type Skills } from './skills';

export const MAX_NAME = 12;

export interface SaveData {
  name: string; // what the grown-up called this save ('' = "SLOT n")
  pearls: number;
  fish: { id: string; name: string; outfit?: string }[];
  decor: { id: string; x: number; y: number }[];
  diveLength: number; // parents: puzzles per dive (4, 6, 8 or 10; per save)
  age: AgeSetting; // parents: the age group the puzzle skills were last set from ('custom' once changed by hand)
  skills: Skills; // parents: which puzzle skills are on, and the level of each (per save)
  auto: boolean; // parents: let each skill's level rise and fall with how she does
  muted: boolean;
  calm: boolean; // parents: no big sea creatures (shark, kraken) in the random events
  dives: number;
  goal: string; // what she is saving for, e.g. 'decor:castle' ('' = nothing)
  feedsLeft: number; // feeds left before the fish are full (refilled by finishing a dive)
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
    name: '',
    pearls: 0,
    fish: STARTER_FISH.map((id, i) => ({ id, name: FISH_NAMES[i] })),
    decor: [
      { id: 'seaweed', x: 36, y: 192 },
      { id: 'rock', x: 262, y: 194 },
    ],
    diveLength: DEFAULT_DIVE_LENGTH,
    age: DEFAULT_AGE,
    skills: presetSkills(DEFAULT_AGE),
    auto: true,
    muted: false,
    calm: false,
    dives: 0,
    goal: '',
    feedsLeft: FEEDS_PER_DIVE,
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
  const keep = { voice: state.voice, muted: state.muted, calm: state.calm, name: state.name };
  Object.assign(state, fresh(), keep);
  save();
}

/** Upper-case letters, digits and spaces only (all the pixel font can draw), trimmed and capped. */
export function cleanName(raw: unknown): string {
  return String(raw ?? '').toUpperCase().replace(/[^A-Z0-9 ]/g, '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
}

function normalize(parsed: Partial<SaveData>): SaveData {
  const merged = { ...fresh(), ...parsed } as SaveData;
  // saves from before puzzle skills had one level and an easier/auto/harder nudge
  const old = parsed as { level?: unknown; difficulty?: unknown; skills?: unknown };
  if (old.skills === undefined) {
    const m = migrateOldLevel(old.level, old.difficulty);
    merged.skills = m.skills;
    merged.age = m.age;
  } else {
    merged.skills = cleanSkills(old.skills);
    merged.age = cleanAge(merged.age);
  }
  merged.auto = merged.auto !== false;
  for (const k of ['level', 'difficulty', 'streak', 'struggle']) delete (merged as unknown as Record<string, unknown>)[k];
  // drop anything referring to species we no longer have
  merged.name = cleanName(merged.name);
  merged.diveLength = cleanDiveLength(merged.diveLength);
  merged.pearls = Math.max(0, Math.floor(Number(merged.pearls) || 0)); // heal an old double-charge bug
  merged.goal = typeof merged.goal === 'string' ? merged.goal : '';
  merged.feedsLeft = Math.min(FEEDS_PER_DIVE, Math.max(0, Math.floor(Number(merged.feedsLeft) || 0)));
  merged.fish = merged.fish.filter((f) => speciesById(f.id).id === f.id);
  // the book remembers every collectable species she has found or still owns
  const collectable = new Set(SPECIES.map((sp) => sp.id));
  merged.found = [...new Set([...(parsed.found ?? []), ...merged.fish.map((f) => f.id)])].filter((id) => collectable.has(id));
  // the tank has no cap now: fish that were only in the book (old 40-fish limit) move in
  const inTank = new Set(merged.fish.map((f) => f.id));
  for (const id of merged.found) {
    if (inTank.has(id)) continue;
    const used = new Set(merged.fish.map((f) => f.name));
    const free = FISH_NAMES.filter((n) => !used.has(n));
    const name = free.length ? free[0] : `${FISH_NAMES[0]} ${merged.fish.length + 1}`;
    merged.fish.push({ id, name });
  }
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
  name: string; // custom name or "SLOT n"
  custom: boolean;
  pearls: number;
  fish: number;
  found: number;
}

/** What is in each slot (null = empty). The active slot is read live. */
export function slotSummaries(): (SlotSummary | null)[] {
  return Array.from({ length: SLOT_COUNT }, (_, i) => {
    const d = i === activeSlot ? state : readSlot(i);
    return d ? { name: d.name || `SLOT ${i + 1}`, custom: !!d.name, pearls: d.pearls, fish: d.fish.length, found: d.found.length } : null;
  });
}

/** The display name of the slot being played. */
export const activeSlotName = (): string => state.name || `SLOT ${activeSlot + 1}`;

/** Rename a slot that has a game in it. Returns false if it is empty. */
export function renameSlot(i: number, raw: string): boolean {
  const name = cleanName(raw);
  if (i === activeSlot) {
    state.name = name;
    save();
    return true;
  }
  const d = readSlot(i);
  if (!d) return false;
  d.name = name;
  try {
    localStorage.setItem(slotKey(i), JSON.stringify(d));
  } catch {
    return false;
  }
  return true;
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
        const copy = { ...state, name: state.name ? cleanName(`${state.name.slice(0, 7).trim()} COPY`) : '' };
        localStorage.setItem(slotKey(i), JSON.stringify(copy));
        return i;
      } catch {
        return null;
      }
    }
  }
  return null;
}
