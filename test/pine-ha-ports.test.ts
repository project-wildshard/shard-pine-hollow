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
  const ports = ['feel', 'debug', 'respawn', 'collision', 'ammo', 'verbs', 'slots', 'tabs', 'sky', 'floor', 'doors', 'boss'] as const;
  for (const port of ports) expect(haPort(port), port).toBe(true);
  expect(PINE_KING_ENCOUNTER.respawn, 'respawn on: the encounter drops its respawn').toBeUndefined();
});

test('respawn: the posts Pine writes are the start post the sdk derives from the spawn, and the King\'s own post', () => {
  // sdk 0.10.12 (format 0.113 deleted the encounter respawn, HA29 D) derives the start post alone; the King's is Pine's
  expect(PINE_WAYPOINTS).toEqual({ posts: [...startPosts({ spawn: PINE_SPAWN })?.posts ?? [],
    { id: `${PINE_KING_ENCOUNTER.id}.respawn`, kind: 'respawn', at: KING_RESPAWN.at, yaw: KING_RESPAWN.yaw, encounter: PINE_KING_ENCOUNTER.id }] });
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

test('doors (HA12): each cabin door is a door mover whose shut leaf stands where the bake stood it', async () => {
  const { doorMovers } = await import('../src/generators/doorMovers');
  const { default: rows } = await import('../src/data/physicsRows.json', { with: { type: 'json' } });
  expect(haPort('doors'), 'doors is on: format 0.113 door mode, engine 0.1.146 door host').toBe(true);
  const movers = doorMovers({ door: 'cabin-7-door', flag: 'errand:done' });
  expect(movers.map(row => row.id)).toEqual(['cabin-1-door', 'cabin-2-door', 'cabin-3-door', 'cabin-4-door', 'cabin-6-door', 'cabin-7-door']);
  for (const row of movers) {
    const leaf = rows.solids.find(solid => solid.ownerId === `piece:${row.id}`), box = row.boxes[0], yaw = row.euler.y;
    if (leaf === undefined || box === undefined) throw new Error(`no leaf for ${row.id}`);
    // three.js turns (x, z) by yaw about y: x' = x cos + z sin, z' = -x sin + z cos
    const x = row.at.x + box.x * Math.cos(yaw) + box.z * Math.sin(yaw), z = row.at.z - box.x * Math.sin(yaw) + box.z * Math.cos(yaw);
    expect([x, row.at.y + box.y, z].map(n => n.toFixed(3))).toEqual(leaf.at.map(n => n.toFixed(3)));
    expect(row.driver).toMatchObject({ kind: 'winch', mode: 'door', seconds: 0.6, angle: 1.85, rearm: 1.4, flag: `door:${row.id}` });
  }
  const mill = movers.at(-1);
  expect(mill?.trigger).toEqual({ kind: 'interact', permission: 0, when: { all: ['errand:done'] } });
  expect(mill?.driver.kind === 'winch' && mill.driver.mode === 'door' ? mill.driver.bar : undefined).toBeDefined();
});

test('boss (HA18, on from format 0.115): the King\'s encounter carries his ground brain, the brain row the engine proves', async () => {
  const { vi } = await import('vitest');
  const { BRAIN_FIGHT_ENTRIES, brainFields, brainFrame } = await import('@wildshard/format/encounterBrain');
  const v = await import('valibot');
  const { pineKingBrain, pineKingEncounter, pineKingLawInputs, pineKingStrikeRows } = await import('../src/generators/kingBoss');
  const { kingLawRowsSource, KING_LAW_PROGRAM } = await import('../src/generators/kingLaw');
  expect(haPort('boss'), 'boss is on (sdk 0.10.14, format 0.115)').toBe(true);
  vi.stubEnv('WS_HA_PORTS', 'boss');
  try {
    const row = pineKingEncounter(), brain = pineKingBrain();
    expect(row).toEqual({ ...PINE_KING_ENCOUNTER, brain });
    v.parse(v.strictObject(BRAIN_FIGHT_ENTRIES), { brain });
    expect(brain.program).toBe(KING_LAW_PROGRAM);
    // a presence brain with three tracked thralls reads where each stands, and fits one frame
    expect(brainFields(brain)).toEqual(expect.arrayContaining(['boss', 'night', 'add.0.x', 'add.2.z', 'add.0.y', 'add.2.y']));
    expect(brainFrame(brain).fields.length).toBeLessThanOrEqual(256);
    // he shares Pine's life module (nine sim modules a level, and Pine ships nine): his frame is the merged module's
    const { kingLifeGuest } = await import('../src/generators/kingLife');
    const { lifeContractsGuest } = await import('../src/generators/lifeContracts');
    const merged = kingLifeGuest(lifeContractsGuest(), brain).row, frame = brainFrame(brain), sorted = (names: Record<string, string>): string[] => [...new Set(Object.values(names))].sort();
    expect(brain.program).toBe('pine.life.projection');
    expect([...frame.fields].sort()).toEqual(sorted(merged.fields));
    expect([...frame.channels].sort()).toEqual(sorted(merged.channels));
    expect([...frame.signals].sort()).toEqual(sorted(merged.signals));
    expect(frame.outputCapacity).toBe(128);
    expect(merged.reads).toEqual(expect.arrayContaining(['groundHeight', 'random']));
    const rows = kingLawRowsSource(pineKingLawInputs(), brain);
    expect(rows).toContain('export const OX=<f64>150.0,OZ=<f64>-30.0');
    expect(rows).toContain(`MEMORY:i32=${String(brain.memory.length)}`);
    // the shard file's rules hold a brain's strikes to its own rows: each the brain names stands there, once
    const strikes = pineKingStrikeRows([]).strikes ?? [];
    expect(strikes.map(strike => strike.id).sort()).toEqual([...brain.strikes].sort());
    expect(pineKingStrikeRows(strikes).strikes).toHaveLength(strikes.length);
  } finally { vi.unstubAllEnvs(); }
});

test('folders (HA12, lane ha12-2): off keeps the biome page, sites and cave files; on moves them to their folders', async () => {
  const ports = await import('../src/generators/haPorts');
  const saved = process.env['WS_HA_PORTS'];
  const row = { kind: 'world.forest-page', file: 'world/forest-page.json', cave: { file: 'world/cave-interior.json', cap: 1 }, rest: 2 };
  try {
    delete process.env['WS_HA_PORTS'];
    expect(haPort('folders'), 'folders waits for its format folders').toBe(false);
    expect(ports.forestFiles()).toEqual({ page: 'world/forest-page.json', sites: 'world/building-sites.json', shell: 'world/crag-cave.json', interior: 'world/cave-interior.json' });
    expect(ports.folderPlanRow(row)).toBe(row);
    process.env['WS_HA_PORTS'] = 'folders';
    expect(ports.forestFiles()).toEqual({ page: 'world/biome-pages/pine-hollow.json', sites: 'world/building-sites/pine-hollow.json',
      shell: 'world/interior-shells/pine-hollow.json', interior: 'world/interiors/pine-hollow.json' });
    const moved = ports.folderPlanRow(row);
    expect(JSON.stringify(moved)).toBe(JSON.stringify({ kind: 'world.forest-page', file: 'world/biome-pages/pine-hollow.json',
      cave: { file: 'world/interiors/pine-hollow.json', cap: 1 }, rest: 2 }));
    expect(ports.folderPlanRow({ kind: 'world.sets', file: 'x' })).toEqual({ kind: 'world.sets', file: 'x' });
  } finally {
    if (saved === undefined) delete process.env['WS_HA_PORTS']; else process.env['WS_HA_PORTS'] = saved;
  }
});

test('scenes (HA12, lane ha12-3): off keeps the forest-page row; on writes the generic scene-page row, its cave as interior', async () => {
  const ports = await import('../src/generators/haPorts');
  const saved = process.env['WS_HA_PORTS'];
  const row = { kind: 'world.forest-page', file: 'world/forest-page.json', cave: { file: 'world/cave-interior.json', cap: 1 } };
  try {
    delete process.env['WS_HA_PORTS'];
    expect(haPort('scenes'), 'scenes waits for format 0.118').toBe(false);
    expect(ports.scenePlanRow(row)).toBe(row);
    process.env['WS_HA_PORTS'] = 'scenes';
    expect(JSON.stringify(ports.scenePlanRow(row))).toBe(JSON.stringify({ kind: 'world.scene-page', file: 'world/forest-page.json',
      interior: { file: 'world/cave-interior.json', cap: 1 } }));
    expect(ports.scenePlanRow({ kind: 'world.forest-page', file: 'a.json' })).toEqual({ kind: 'world.scene-page', file: 'a.json' });
    process.env['WS_HA_PORTS'] = 'scenes,folders';
    expect(ports.scenePlanRow(ports.folderPlanRow(row))).toEqual({ kind: 'world.scene-page', file: 'world/biome-pages/pine-hollow.json',
      interior: { file: 'world/interiors/pine-hollow.json', cap: 1 } });
    expect(ports.scenePlanRow({ kind: 'world.sets', file: 'x' })).toEqual({ kind: 'world.sets', file: 'x' });
  } finally {
    if (saved === undefined) delete process.env['WS_HA_PORTS']; else process.env['WS_HA_PORTS'] = saved;
  }
});
