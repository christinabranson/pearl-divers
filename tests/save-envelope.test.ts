import { afterEach, describe, expect, it, vi } from 'vitest';

function fakeStorage(initial: Record<string, string>) {
  const m = new Map(Object.entries(initial));
  return {
    m,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
}
async function loadWith(initial: Record<string, unknown>) {
  vi.resetModules();
  const store = fakeStorage(Object.fromEntries(Object.entries(initial).map(([k, v]) => [k, JSON.stringify(v)])));
  vi.stubGlobal('localStorage', store);
  const save = await import('../src/save');
  const settings = await import('../src/settings');
  return { ...save, ...settings, store };
}
afterEach(() => vi.unstubAllGlobals());

describe('versioned saves', () => {
  it('writes the current version as an envelope', async () => {
    const m = await loadWith({});
    m.update((d) => void (d.pearls = 7));
    const stored = JSON.parse(m.store.m.get('pearl-dive-v1')!);
    expect(stored.v).toBe(m.SAVE_VERSION);
    expect(stored.data.pearls).toBe(7);
  });

  it('reads an envelope back', async () => {
    const first = await loadWith({});
    first.update((d) => void (d.pearls = 9));
    const m = await loadWith({ 'pearl-dive-v1': JSON.parse(first.store.m.get('pearl-dive-v1')!) });
    expect(m.state.pearls).toBe(9);
  });

  it('upgrades a bare pre-envelope save and keeps its progress', async () => {
    const m = await loadWith({ 'pearl-dive-v1': { pearls: 12, dives: 3, voice: 'Samantha', muted: true, calm: true } });
    expect(m.state.pearls).toBe(12);
    expect(m.state.dives).toBe(3);
    for (const k of ['voice', 'muted', 'calm']) expect(k in m.state).toBe(false);
  });

  it('moves voice, sound and calm from an old save into device settings, once', async () => {
    const m = await loadWith({ 'pearl-dive-v1': { voice: 'Samantha', muted: true, calm: true } });
    expect(m.settings).toEqual({ voice: 'Samantha', muted: true, calm: true });
    expect(JSON.parse(m.store.m.get('pearl-divers-settings')!)).toEqual(m.settings);
    // once settings exist, an old slot no longer overrides them
    const again = await loadWith({
      'pearl-dive-v1': { voice: 'Other', muted: false },
      'pearl-divers-settings': { voice: 'Samantha', muted: true, calm: false },
    });
    expect(again.settings).toEqual({ voice: 'Samantha', muted: true, calm: false });
  });

  it('does not load a save written by a newer build', async () => {
    const m = await loadWith({ 'pearl-dive-v1': { v: 999, data: { pearls: 500 } } });
    expect(m.state.pearls).toBe(0);
  });

  it('update() changes the game and saves it in one step', async () => {
    const m = await loadWith({});
    m.update((d) => void d.fish.push({ id: 'clownfish', name: 'BOB' }));
    expect(m.state.fish.at(-1)?.name).toBe('BOB');
    expect(JSON.parse(m.store.m.get('pearl-dive-v1')!).data.fish.at(-1).name).toBe('BOB');
  });

  it('tells listeners which slot was written', async () => {
    const m = await loadWith({});
    const seen: number[] = [];
    const off = m.onSaveChange((slot) => seen.push(slot));
    m.update((d) => void (d.pearls = 1));
    m.switchSlot(2);
    off();
    m.update((d) => void (d.pearls = 2));
    expect(seen).toEqual([0, 0, 2]); // the update, then switching writes the old slot and the new one
  });
});
