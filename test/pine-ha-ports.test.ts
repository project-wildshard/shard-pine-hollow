// HOST-AUDIT Wave 3 (lane pine-w3): Pine's WS_HA_PORTS switches. Off by default, so main builds the live product byte for
// byte; each switch's play proof is `test/w1-proof/w3-ports.sh <switch>` (tape, walk, four fights, rain, rivals, an old
// save), main's build against the switch's.
import { expect, test, vi } from 'vitest';
import { startPosts } from '@wildshard/sdk/places';
import { haPort } from '../src/generators/haPorts';
import { KING_RESPAWN, PINE_KING_ENCOUNTER, PINE_SPAWN, PINE_WAYPOINTS } from '../src/generators/declaredRoster';
import { legacyAmmoKind, legacyTouchVerbs } from '@wildshard/format/itemTemplate';
import { CROSSBOW, LEVER, LONGBOW, pineItemEquipment } from '../src/generators/equipment';

test('every port is off unless WS_HA_PORTS names it', () => {
  expect(process.env['WS_HA_PORTS'] ?? '').toBe('');
  for (const port of ['feel', 'debug', 'respawn', 'collision', 'ammo', 'verbs', 'slots', 'tabs', 'sky'] as const) expect(haPort(port), port).toBe(false);
  expect(PINE_KING_ENCOUNTER.respawn, 'off: the encounter keeps its respawn').toEqual(KING_RESPAWN);
});

test('respawn: the posts Pine writes are the ones the sdk derived from the spawn and the encounter', () => {
  expect(PINE_WAYPOINTS).toEqual(startPosts({ spawn: PINE_SPAWN, encounters: [{ id: PINE_KING_ENCOUNTER.id, respawn: KING_RESPAWN }] }));
});

test('off, the item rows carry no template words', () => {
  for (const row of [CROSSBOW, LEVER, LONGBOW]) expect(pineItemEquipment(row), row.id).toBe(row);
});

test('ammo and verbs: what Pine writes is what its legacy touch mode and magazine flag meant', () => {
  vi.stubEnv('WS_HA_PORTS', 'ammo,verbs');
  try {
    for (const row of [CROSSBOW, LEVER, LONGBOW]) {
      const ui = pineItemEquipment(row).ui, touch = row.ui.touch ?? 'melee';
      expect(ui.ammo?.kind, row.id).toBe(legacyAmmoKind(touch, row.ui.ammo?.magazine));
      expect(ui.ammo?.magazine, row.id).toBe(row.ui.ammo?.magazine);
      expect(ui.verbs, row.id).toEqual(legacyTouchVerbs(touch, row.ui.lockOn));
      expect(ui.touch, row.id).toBe(row.ui.touch);
    }
  } finally { vi.unstubAllEnvs(); }
});
