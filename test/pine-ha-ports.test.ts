// HOST-AUDIT Wave 3 (lane pine-w3): Pine's WS_HA_PORTS switches. A switch is on when haPorts.ts' ON holds it (from Z1,
// lane pine-ship: feel, debug, respawn, ammo, verbs, slots, tabs; from round 2, lane pine-r2: collision and sky too;
// from engine 0.1.145, lane floor-play: floor)
// or WS_HA_PORTS names it; each switch's play proof is
// `test/w1-proof/w3-ports.sh <switch>` (tape, walk, four fights, rain, rivals, an old save), the build before against it.
import { expect, test } from 'vitest';
import { startPosts } from '@wildshard/sdk/places';
import { haPort } from '../src/generators/haPorts';
import { KING_RESPAWN, PINE_KING_ENCOUNTER, PINE_SPAWN, PINE_WAYPOINTS } from '../src/generators/declaredRoster';
import { legacyAmmoKind, legacyTouchVerbs } from '@wildshard/format/itemTemplate';
import { CROSSBOW, LEVER, LONGBOW, pineItemEquipment } from '../src/generators/equipment';

test('every port is on: floor too, on an engine whose forest page tiles its celled floor placements (0.1.145)', () => {
  expect(process.env['WS_HA_PORTS'] ?? '').toBe('');
  const ports = ['feel', 'debug', 'respawn', 'collision', 'ammo', 'verbs', 'slots', 'tabs', 'sky', 'floor'] as const;
  for (const port of ports) expect(haPort(port), port).toBe(true);
  expect(PINE_KING_ENCOUNTER.respawn, 'respawn on: the encounter drops its respawn').toBeUndefined();
});

test('respawn: the posts Pine writes are the ones the sdk derived from the spawn and the encounter', () => {
  expect(PINE_WAYPOINTS).toEqual(startPosts({ spawn: PINE_SPAWN, encounters: [{ id: PINE_KING_ENCOUNTER.id, respawn: KING_RESPAWN }] }));
});

test('ammo and verbs: what Pine writes is what its legacy touch mode and magazine flag meant', () => {
  for (const row of [CROSSBOW, LEVER, LONGBOW]) {
    const ui = pineItemEquipment(row).ui, touch = row.ui.touch ?? 'melee';
    expect(ui.ammo?.kind, row.id).toBe(legacyAmmoKind(touch, row.ui.ammo?.magazine));
    expect(ui.ammo?.magazine, row.id).toBe(row.ui.ammo?.magazine);
    expect(ui.verbs, row.id).toEqual(legacyTouchVerbs(touch, row.ui.lockOn));
    expect(ui.touch, row.id).toBe(row.ui.touch);
  }
});
