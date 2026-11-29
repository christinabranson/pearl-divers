// Static game data: creatures, decorations, colors, phrases.

export interface Pal {
  b: string; // body
  l: string; // light
  d: string; // dark
  f: string; // fins
  s?: string; // stripe
}

export type Shape = 'round' | 'long' | 'jelly' | 'crab';

export interface Species {
  id: string;
  name: string; // spoken + shown name, e.g. "red fish"
  letter: string;
  shape: Shape;
  pal: Pal;
  weight: number; // catch rarity (higher = more common)
}

export const SPECIES: Species[] = [
  { id: 'blue', name: 'blue fish', letter: 'B', shape: 'round', weight: 10,
    pal: { b: '#3b82f6', l: '#7fb2ff', d: '#2250b8', f: '#ffd23f', s: '#bcdcff' } },
  { id: 'red', name: 'red fish', letter: 'R', shape: 'round', weight: 10,
    pal: { b: '#e8383d', l: '#ff7d7d', d: '#a3202c', f: '#ffb03f', s: '#ffd0c0' } },
  { id: 'yellow', name: 'yellow fish', letter: 'Y', shape: 'round', weight: 10,
    pal: { b: '#ffd23f', l: '#fff08a', d: '#d9971a', f: '#ff8f3a', s: '#ff8f3a' } },
  { id: 'green', name: 'green fish', letter: 'G', shape: 'round', weight: 6,
    pal: { b: '#3ccf6f', l: '#8cf0a8', d: '#1f9449', f: '#ffe14a', s: '#1f9449' } },
  { id: 'orange', name: 'orange fish', letter: 'O', shape: 'long', weight: 5,
    pal: { b: '#ff8f3a', l: '#ffbf7a', d: '#d4601a', f: '#ffffff', s: '#ffffff' } },
  { id: 'pink', name: 'pink fish', letter: 'P', shape: 'long', weight: 4,
    pal: { b: '#ff7eb6', l: '#ffb3d6', d: '#d44a86', f: '#ffe0f0', s: '#ffffff' } },
  { id: 'jelly', name: 'jellyfish', letter: 'J', shape: 'jelly', weight: 2,
    pal: { b: '#d79bff', l: '#f0d0ff', d: '#9a5fd6', f: '#d79bff' } },
  { id: 'crab', name: 'crab', letter: 'C', shape: 'crab', weight: 1.5,
    pal: { b: '#ff6a3d', l: '#ff9a73', d: '#c23d1a', f: '#ff6a3d' } },
];

export const STARTER_FISH = ['blue', 'yellow'];
export const MAX_FISH = 12;
export const MAX_DECOR = 10;

export const speciesById = (id: string): Species =>
  SPECIES.find((s) => s.id === id) ?? SPECIES[0];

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
  { id: 'rock', name: 'rock', price: 1, tex: 'rock' },
  { id: 'seaweed', name: 'seaweed', price: 2, tex: 'weed_0' },
  { id: 'starfish', name: 'starfish', price: 3, tex: 'star' },
  { id: 'shell', name: 'shell', price: 3, tex: 'shell' },
  { id: 'chest', name: 'treasure chest', price: 5, tex: 'chest' },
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

export const W = 320;
export const H = 240;
