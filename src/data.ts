// Static game data: creatures, decorations, colors, phrases.

export interface Pal {
  b: string; // body
  l: string; // light
  d: string; // dark
  f: string; // fins
  s?: string; // stripe
}

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
/** swim: free swimmer, crawls on the sand, or floats and pulses */
export type Swim = 'swim' | 'sand' | 'float';

export interface Species {
  id: string;
  name: string; // spoken + shown name, e.g. "clownfish"
  letter: string;
  art: string; // key into FISH_ART, or a legacy 'round' / 'long' recipe drawn from `pal`
  rarity: Rarity;
  swim: Swim;
  pace: number; // swim speed multiplier
  pal?: Pal; // only for the legacy recipes
  legacy?: boolean; // kept so older saved tanks still load; never caught again
}

export const RARITY_WEIGHT: Record<Rarity, number> = {
  common: 10, uncommon: 5, rare: 2.5, epic: 1, legendary: 0.4,
};

const sp = (id: string, name: string, letter: string, rarity: Rarity, swim: Swim = 'swim', pace = 1): Species => ({
  id, name, letter, art: id, rarity, swim, pace,
});

export const SPECIES: Species[] = [
  sp('clownfish', 'clownfish', 'C', 'common'),
  sp('bluetang', 'blue tang', 'B', 'common'),
  sp('sunnytang', 'sunny tang', 'S', 'common'),
  sp('angelfish', 'angelfish', 'A', 'common', 'swim', 0.9),
  sp('crab', 'crab', 'C', 'common', 'sand'),
  sp('puffer', 'pufferfish', 'P', 'uncommon', 'swim', 0.8),
  sp('lionfish', 'lionfish', 'L', 'uncommon', 'swim', 0.8),
  sp('seahorse', 'seahorse', 'S', 'uncommon', 'swim', 0.7),
  sp('eel', 'moray eel', 'M', 'uncommon', 'swim', 0.9),
  sp('jelly', 'jellyfish', 'J', 'uncommon', 'float'),
  sp('turtle', 'sea turtle', 'T', 'rare', 'swim', 0.6),
  sp('octopus', 'octopus', 'O', 'rare', 'swim', 0.8),
  sp('stingray', 'stingray', 'S', 'rare', 'swim', 0.8),
  sp('swordfish', 'swordfish', 'S', 'rare', 'swim', 1.4),
  sp('dolphin', 'dolphin', 'D', 'rare', 'swim', 1.3),
  sp('reefshark', 'reef shark', 'R', 'epic', 'swim', 1.1),
  sp('hammerhead', 'hammerhead shark', 'H', 'epic', 'swim', 1.1),
  sp('manta', 'manta ray', 'M', 'epic', 'swim', 0.7),
  sp('whaleshark', 'whale shark', 'W', 'legendary', 'swim', 0.6),
  sp('angler', 'anglerfish', 'A', 'legendary', 'swim', 0.7),
  // round two
  sp('goldfish', 'goldfish', 'G', 'common'),
  sp('betta', 'betta fish', 'B', 'common', 'swim', 0.9),
  sp('zebrafish', 'zebrafish', 'Z', 'common', 'swim', 1.2),
  sp('tuna', 'tuna', 'T', 'common', 'swim', 1.3),
  sp('shrimp', 'shrimp', 'S', 'common', 'sand'),
  sp('koi', 'koi', 'K', 'uncommon', 'swim', 0.8),
  sp('piranha', 'piranha', 'P', 'uncommon', 'swim', 1.2),
  sp('urchin', 'sea urchin', 'U', 'uncommon', 'sand', 0.5),
  sp('lobster', 'lobster', 'L', 'uncommon', 'sand', 0.8),
  sp('flounder', 'flounder', 'F', 'uncommon', 'sand', 0.7),
  sp('barracuda', 'barracuda', 'B', 'uncommon', 'swim', 1.5),
  sp('penguin', 'penguin', 'P', 'rare', 'swim', 1.1),
  sp('otter', 'sea otter', 'O', 'rare', 'swim', 0.9),
  sp('nautilus', 'nautilus', 'N', 'rare', 'swim', 0.6),
  sp('nudibranch', 'sea slug', 'S', 'rare', 'sand', 0.5),
  sp('sunfish', 'sunfish', 'S', 'rare', 'swim', 0.6),
  sp('narwhal', 'narwhal', 'N', 'epic', 'swim', 0.9),
  sp('orca', 'orca', 'O', 'epic', 'swim', 1.2),
  sp('bluewhale', 'blue whale', 'B', 'legendary', 'swim', 0.5),
  sp('seadragon', 'sea dragon', 'S', 'legendary', 'swim', 0.6),
];

/** The first eight fish. No longer caught, but still drawn if they are in a saved tank. */
const legacy = (id: string, name: string, letter: string, art: 'round' | 'long', pal: Pal): Species => ({
  id, name, letter, art, rarity: 'common', swim: 'swim', pace: 1, pal, legacy: true,
});
export const LEGACY_SPECIES: Species[] = [
  legacy('blue', 'blue fish', 'B', 'round', { b: '#3b82f6', l: '#7fb2ff', d: '#2250b8', f: '#ffd23f', s: '#bcdcff' }),
  legacy('red', 'red fish', 'R', 'round', { b: '#e8383d', l: '#ff7d7d', d: '#a3202c', f: '#ffb03f', s: '#ffd0c0' }),
  legacy('yellow', 'yellow fish', 'Y', 'round', { b: '#ffd23f', l: '#fff08a', d: '#d9971a', f: '#ff8f3a', s: '#ff8f3a' }),
  legacy('green', 'green fish', 'G', 'round', { b: '#3ccf6f', l: '#8cf0a8', d: '#1f9449', f: '#ffe14a', s: '#1f9449' }),
  legacy('orange', 'orange fish', 'O', 'long', { b: '#ff8f3a', l: '#ffbf7a', d: '#d4601a', f: '#ffffff', s: '#ffffff' }),
  legacy('pink', 'pink fish', 'P', 'long', { b: '#ff7eb6', l: '#ffb3d6', d: '#d44a86', f: '#ffe0f0', s: '#ffffff' }),
];

export const ALL_SPECIES: Species[] = [...SPECIES, ...LEGACY_SPECIES];

export const STARTER_FISH = ['clownfish', 'bluetang'];
export const MAX_FISH = 40;
export const MAX_DECOR = 16;

export const speciesById = (id: string): Species =>
  ALL_SPECIES.find((s) => s.id === id) ?? SPECIES[0];

export const FISH_NAMES = [
  'Bubbles', 'Splash', 'Dot', 'Zig', 'Waffles', 'Pickle', 'Noodle', 'Muffin',
  'Pip', 'Coco', 'Sunny', 'Biscuit', 'Peanut', 'Gus', 'Mimi', 'Zuzu',
];

export interface DecorDef {
  id: string;
  name: string;
  price: number;
  tex: string;
}

export const DECOR: DecorDef[] = [
  { id: 'rock', name: 'smooth rock', price: 1, tex: 'rock' },
  { id: 'seaweed', name: 'seaweed', price: 2, tex: 'weed_0' },
  { id: 'starfish', name: 'starfish', price: 3, tex: 'star' },
  { id: 'shell', name: 'spiral shell', price: 3, tex: 'shell' },
  { id: 'coral', name: 'branch coral', price: 5, tex: 'coral' },
  { id: 'anemone', name: 'anemone', price: 6, tex: 'anemone' },
  { id: 'chest', name: 'treasure chest', price: 8, tex: 'chest' },
  { id: 'arch', name: 'coral arch', price: 12, tex: 'arch' },
  { id: 'ship', name: 'sunken ship', price: 15, tex: 'ship' },
  { id: 'castle', name: 'stone castle', price: 20, tex: 'castle' },
];

export const decorById = (id: string): DecorDef =>
  DECOR.find((d) => d.id === id) ?? DECOR[0];

// Pattern colors (also used for color words)
export const COLORS = ['#e8383d', '#3b82f6', '#ffd23f', '#3ccf6f', '#a35de8', '#ff8f3a'];
export const COLOR_NAMES = ['red', 'blue', 'yellow', 'green', 'purple', 'orange'];

export const SHAPES = ['circle', 'square', 'triangle', 'star', 'heart', 'diamond'];

export const NUM_WORDS = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
];
export const numWord = (n: number): string => NUM_WORDS[n] ?? String(n);

export const PRAISE = ['Yes!', 'You did it!', 'Great job!', 'Hooray!', 'Wow!', 'Awesome!', 'Super!'];
export const OOPS = ['Oops, try again!', 'Not that one. Try again!', 'Almost! Try another!'];

/** Width of one background tile / the original 4:3 design width. */
export const TILE_W = 320;
export const H = 240;
export const MAX_W = 572;
/** Logical game width. Height is fixed; width follows the screen shape (never narrower than 4:3). */
export let W = 320;
export function setW(v: number): void {
  W = v;
}
export function widthForAspect(aspect: number): number {
  return Math.max(TILE_W, Math.min(MAX_W, Math.round((H * aspect) / 2) * 2));
}
