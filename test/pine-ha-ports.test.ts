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

test('quests (HA19, off until format 0.116): the composition\'s spots are table rows at world/tags points, the old file\'s numbers', async () => {
  const { vi } = await import('vitest');
  const { pineQuestSpots, QUEST_SPOT_TAG } = await import('../src/generators/questSpots');
  const { pineShelterTags } = await import('../src/generators/treeTags');
  const { pineSpots } = await import('../src/generators/spots');
  expect(haPort('quests'), 'quests is off on main').toBe(false);
  expect(pineShelterTags().points?.some(point => point.tags.includes(QUEST_SPOT_TAG))).toBe(false);
  const { spots, points } = pineQuestSpots(), byId = new Map(points.map(point => [point.id, point]));
  const xyz = (id: string): { x: number; y: number; z: number } => { const [x, y, z] = byId.get(id)?.at ?? []; return { x: x ?? NaN, y: y ?? NaN, z: z ?? NaN }; };
  const radius = (id: string): { radius: number } => ({ radius: byId.get(id)?.radius ?? NaN });
  // the engine's reading (questSpots.ts) spelled here: each role back to the old file's field
  const old = pineSpots();
  expect(spots.filter(spot => spot.role === 'row').map(spot => ({ id: spot.id, kind: spot.kind, ...xyz(spot.place), yaw: byId.get(spot.place)?.yaw, prompt: spot.prompt === undefined ? null : xyz(spot.prompt) })))
    .toEqual(old.rows.map(row => ({ id: row.id, kind: row.kind, x: row.x, y: row.y, z: row.z, yaw: row.yaw, prompt: row.prompt })));
  expect(spots.filter(spot => spot.role === 'person').map(spot => ({ kind: spot.kind, at: xyz(spot.place), prompt: { ...xyz(spot.prompt ?? ''), ...radius(spot.prompt ?? '') } }))).toEqual(old.people);
  const one = (role: string): string => spots.find(spot => spot.role === role)?.place ?? '';
  expect({ ...xyz(one('board')), ...radius(one('board')) }).toEqual(old.board);
  expect({ ...xyz(one('pickup')), ...radius(one('pickup')) }).toEqual(old.rifle);
  expect({ prompt: { ...xyz(one('cable.prompt')), ...radius(one('cable.prompt')) }, top: xyz(one('cable.top')), bottom: xyz(one('cable.bottom')), landing: xyz(one('cable.landing')) }).toEqual(old.zip);
  expect(Object.fromEntries(spots.filter(spot => spot.role === 'signal').map(spot => [spot.id, { ...xyz(spot.place), ...radius(spot.place) }]))).toEqual(old.lanterns);
  vi.stubEnv('WS_HA_PORTS', 'quests');
  try {
    const tags = pineShelterTags();
    expect(tags.tags.map(tag => tag.id)).toContain(QUEST_SPOT_TAG);
    expect(tags.points?.filter(point => point.tags.includes(QUEST_SPOT_TAG))).toEqual(points);
  } finally { vi.unstubAllEnvs(); }
});

test('quests (HA19, off until format 0.117): the night spawn and the contract board are quest table rows', async () => {
  const { pineTableSpawn, pineContractBoard, PINE_SPAWN } = await import('../src/generators/questTablePieces');
  const { PINE_QUEST_RUNTIME } = await import('../src/generators/questRuntime');
  const { contractCatalogue } = await import('../src/generators/contractRows');
  const { puffs: _puffs, ...heard } = PINE_QUEST_RUNTIME.spawns;
  const spawn = pineTableSpawn() as { id: string; cues: { id: number; sound?: string }[] };
  expect(spawn.id).toBe(PINE_SPAWN);
  // the engine's reading (tableSpawns.ts) spelled here: a cue with a sound plays it, one with none is the puff moment
  const cues = spawn.cues.map(cue => cue.sound === undefined ? { id: cue.id, kind: 'puff' } : { id: cue.id, kind: 'sound', name: cue.sound });
  expect({ ...spawn, id: undefined, cues }).toEqual({ ...heard, id: undefined });
  expect(pineContractBoard({ program: 1 })).toEqual({ ...contractCatalogue(), program: { program: 1 } });
});

test('quests (HA19 ha19-2, off until format 0.117): the runtime document\'s parts are quest table rows', async () => {
  const { pineRuntimeRows, TABLE_RUNTIME } = await import('../src/generators/questTablePieces');
  const { PINE_QUEST_PAYLOAD } = await import('../src/generators/questRuntime');
  const rows = pineRuntimeRows({ program: 1 }) as Record<string, Record<string, unknown>[]>;
  const one = (name: string): Record<string, unknown> => { expect(rows[name]).toHaveLength(1); return rows[name]?.[0] ?? {}; };
  // each row is the part the runtime file held, under one id; the lead walks the program it is given
  expect(one('stepRules')['rules']).toEqual(PINE_QUEST_PAYLOAD.steps);
  expect(one('deaths')['rows']).toEqual(PINE_QUEST_PAYLOAD.deaths);
  expect({ ...one('readings'), id: undefined }).toEqual({ ...PINE_QUEST_PAYLOAD.readings, id: undefined });
  expect(one('leads')).toEqual({ id: 'pine', walk: { ...PINE_QUEST_PAYLOAD.lead, program: { program: 1 } }, page: PINE_QUEST_PAYLOAD.leadPage });
  expect({ ...one('interactions'), id: undefined }).toEqual({ ...PINE_QUEST_PAYLOAD.table, id: undefined });
  // the server reads each by its section path, so it names no runtime file
  for (const [part, read] of Object.entries(TABLE_RUNTIME)) expect(read.path[1], part).toBe({ table: 'interactions', steps: 'stepRules', lead: 'leads' }[part] ?? part);
});

test('quests (HA19 ha19-2): the board and count panels are ui/ui panel rows, the file\'s panels', async () => {
  const { PINE_PANELS, PINE_PANEL_ROWS } = await import('../src/generators/panels');
  expect(Object.fromEntries(PINE_PANEL_ROWS.map(row => [row.id, row.panel]))).toEqual(PINE_PANELS);
  expect(PINE_PANEL_ROWS.every(row => row.kind === 'panel')).toBe(true);
});

// HOST-AUDIT HA19 (lane ha19-3, off until format 0.117): the quest page's files as quest table rows, each the file's rows
test('quests (HA19 ha19-3): the quest page files are quest table rows, the files\' rows', async () => {
  const { pinePageRows, PAGE_TABLE } = await import('../src/generators/questTablePieces');
  const rows = pinePageRows({ id: 'pine.quest-page' }) as Record<string, Record<string, unknown>[]>;
  const row = (member: string, id: string): Record<string, unknown> => rows[member]?.find(entry => entry['id'] === id) ?? {};
  const { TRADER_STALL } = await import('../src/generators/questShop');
  expect(row('stalls', PAGE_TABLE.stall)['stall']).toEqual(TRADER_STALL);
  const { PINE_QUEST_SERVICES } = await import('../src/generators/questConsequences');
  const { questServiceRows } = await import('@wildshard/sdk/rows');
  expect(row('serviceActions', PAGE_TABLE.services)['actions']).toEqual(questServiceRows(PINE_QUEST_SERVICES));
  const { CHAPTER_DIRECTOR } = await import('../src/generators/chapterDirector');
  expect(row('directors', PAGE_TABLE.director)['director']).toEqual(CHAPTER_DIRECTOR);
  const { PAGE_STORY } = await import('../src/generators/pageStory');
  expect(row('stories', PAGE_TABLE.story)['story']).toEqual(PAGE_STORY);
  const { PAGE_PROGRAMS } = await import('../src/generators/questTablePieces');
  const { PINE_MILL_DOOR } = await import('../src/generators/questConsequences');
  const { questPageInteractionRows } = await import('@wildshard/sdk/rows');
  expect(row('pageInteractions', PAGE_PROGRAMS.door)['page']).toEqual(questPageInteractionRows(PINE_MILL_DOOR));
  const { PINE_LANTERN_PAGE } = await import('../src/generators/questPageInteractions');
  expect(row('pageInteractions', PAGE_PROGRAMS.signals)['page']).toEqual(questPageInteractionRows(PINE_LANTERN_PAGE));
  // the page rows themselves, under the page's id, which the client plan's composition row names as its `table`
  expect(row('pages', 'pine.quest-page')['rows']).toEqual({ id: 'pine.quest-page' });
});

test('creatures (HA15): off until Pine\'s upload; on, the body scheduler says what the roster file\'s bands said', async () => {
  expect(haPort('creatures'), 'creatures is off: Pine still writes actors/roster.json').toBe(false);
  const { PINE_NATIVE_HUNT } = await import('../src/generators/nativeHunt');
  const { POPULATION_ROSTER } = await import('../src/generators/population');
  // the roster's `hunt.bands` is what a shard of camps stood from the file (engine nativeAssemblyHosts.ts, population.roster)
  const bands = POPULATION_ROSTER.hunt?.bands;
  expect(bands?.legacyKinds ?? [], 'no legacy kinds: the schedule has none').toEqual([]);
  expect({ states: [...PINE_NATIVE_HUNT.bands.states], scripted: PINE_NATIVE_HUNT.bands.scripted })
    .toEqual({ states: bands?.states, scripted: bands?.scripted });
});

test('names (HA9, lane gaps-2): off keeps the rain and observation files; on moves them to their folders', async () => {
  const ports = await import('../src/generators/haPorts');
  const saved = process.env['WS_HA_PORTS'];
  try {
    delete process.env['WS_HA_PORTS'];
    expect(haPort('names'), 'names waits for format 0.117').toBe(false);
    expect([ports.rainFile(), ports.weatherObservationsFile()]).toEqual(['world/rain.json', 'world/weather-observations.json']);
    process.env['WS_HA_PORTS'] = 'names';
    expect([ports.rainFile(), ports.weatherObservationsFile()]).toEqual(['world/rains/pine-hollow.json', 'world/weather-observations/pine-hollow.json']);
    expect(ports.forestWeatherFiles({ observations: 'world/weather-observations.json', rain: 'world/rain.json', program: 'world/weather.json' }))
      .toEqual({ observations: 'world/weather-observations/pine-hollow.json', rain: 'world/rains/pine-hollow.json', program: 'world/weather.json' });
  } finally {
    if (saved === undefined) delete process.env['WS_HA_PORTS']; else process.env['WS_HA_PORTS'] = saved;
  }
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

test('folders (HA11, lane ha11-pine): off keeps look/cover-appearance; on ships it as look/appearances/<id>, every row naming it', async () => {
  const ports = await import('../src/generators/haPorts');
  const { readFileSync, readdirSync } = await import('node:fs');
  const saved = process.env['WS_HA_PORTS'];
  try {
    delete process.env['WS_HA_PORTS'];
    expect(ports.appearanceFile()).toBe('look/cover-appearance.json');
    process.env['WS_HA_PORTS'] = 'folders';
    expect(ports.appearanceFile()).toBe('look/appearances/pine-hollow.json');
  } finally {
    if (saved === undefined) delete process.env['WS_HA_PORTS']; else process.env['WS_HA_PORTS'] = saved;
  }
  // No generator spells the exact name but for its contract: each takes it from appearanceFile(), so no row keeps the old
  // name with `folders` on.
  const dir = new URL('../src/generators/', import.meta.url);
  const spelled = readdirSync(dir).filter(name => name.endsWith('.ts') && name !== 'haPorts.ts')
    .filter(name => readFileSync(new URL(name, dir), 'utf8').replaceAll("registeredJsonSchema('look/cover-appearance.json')", '')
      .includes("'look/cover-appearance.json'"));
  expect(spelled).toEqual([]);
});
