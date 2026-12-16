// HOST-AUDIT HA14 (G7), lane ha14-3: Pine's `items` switch. Off, the items are as before; on, the crossbow and lever rows
// name their held documents, the items carry `loadout.ranged` (the `held/loadout` rows) and the catalogue's equipment
// row the gear cards. The play proof is `test/w1-proof/w3-ports.sh` off against on (W4-ha14.md "ha14-3").
import { afterEach, expect, test, vi } from 'vitest';
import heldLoadout from '../src/data/loadout.json' with { type: 'json' };

afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });

/** Pine's items as a build with `WS_HA_PORTS` set to `ports` writes them. */
async function itemsWith(ports: string): Promise<typeof import('../src/generators/items')['PINE_ITEMS']> {
  vi.resetModules();
  vi.stubEnv('WS_HA_PORTS', ports);
  return (await import('../src/generators/items')).PINE_ITEMS;
}

test('items off: no row names a held document and the items carry no ranged loadout', async () => {
  const items = await itemsWith('');
  expect(items.rows.map(row => row.held)).toEqual([undefined, undefined, undefined]);
  expect(items.loadout.ranged).toBeUndefined();
});

test('items on: the crossbow names its launcher, the lever its firearm, and the loadout rides the items', async () => {
  const items = await itemsWith('items');
  const { viewSoundLoadout } = await import('../src/generators/viewSounds');
  expect(Object.fromEntries(items.rows.map(row => [row.id, row.held]))).toEqual({
    'weapon.crossbow': 'items/held/launcher/crossbow.json', 'weapon.lever': 'items/held/firearm/lever.json', 'weapon.longbow': undefined });
  expect(items.loadout.ranged).toEqual(viewSoundLoadout(heldLoadout));
});

test('the held documents split the equipment rows and join back to them', async () => {
  const { heldItemDocuments } = await import('../src/generators/heldItems');
  const equipment = { launcher: { pool: 1 }, launcherTuning: { a: 1 }, firearm: { steel: 2 }, firearmTuning: { b: 2 }, hands: { h: 3 }, tool: { t: 4 } };
  const [[launcherFile, launcher], [firearmFile, firearm]] = heldItemDocuments(equipment) as [[string, { launcher: unknown; tuning: unknown; rig: object }], [string, { firearm: unknown; tuning: unknown }]];
  expect([launcherFile, firearmFile]).toEqual(['items/held/launcher/crossbow.json', 'items/held/firearm/lever.json']);
  expect({ ...launcher.rig, launcher: launcher.launcher, launcherTuning: launcher.tuning, firearm: firearm.firearm, firearmTuning: firearm.tuning }).toEqual(equipment);
});

test('the gear cards ride the catalogue’s one equipment row', async () => {
  const { catalogueWithGear } = await import('../src/generators/heldItems');
  const { EXPLORER_CATALOGUE } = await import('../src/generators/explorerCatalogue');
  const gear = { slug: 'pine', cards: [] }, moved = catalogueWithGear(EXPLORER_CATALOGUE, gear);
  expect(moved.entries.filter(row => 'gear' in row)).toEqual([{ kind: 'equipment', gear }]);
  expect(moved.entries.map(row => row.kind)).toEqual(EXPLORER_CATALOGUE.entries.map(row => row.kind));
  expect(() => catalogueWithGear({ entries: [] }, gear)).toThrow('no equipment row');
});
