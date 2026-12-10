// HOST-AUDIT HA15: the rain beat the old herd shelter and the forest's shelter row both play (test/pine-shelter-camps).
// It runs an engine checkout's own sources (`engine`, whose out/ holds the forest's built product): the old room on the
// shipped rows, and a camped room on the same product with the herds as camps (that engine's own camp-port fixture, no
// camp shelter) and the shelter row in sim/scripts, compiled here with this repo's SDK. Until the SDK's decision glue
// knows the camp commands and the weather channel read (format 0.106), their three methods are spliced into the glue the
// SDK writes, exactly as its tables would write them.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { Vector3 } from 'three';
import { fileURLToPath } from 'node:url';
import { compileScriptV2 } from '@wildshard/sdk/compileScriptV2';
import { hashImmutableBytes } from '@wildshard/sdk/immutable';
import { SHELTER_SPOTS_SOURCE, SHELTER_SOURCE, shelterDecisionRow, shelterHerds } from '../../src/generators/shelterRows';
import look from '../../src/data/populationShelter.json' with { type: 'json' };

/** What the beat saw in one room. */
export interface ShelterRoom {
  readonly name: string; readonly underTrees: number[]; readonly fled: number; readonly homeNearest: number[]; readonly homeAfter: number[];
  /** every sheltering herd's centre (its bodies' mean) from its baked spot after two minutes' rain, from its home after a
   *  minute's clear, and from its spot a minute and a half into a second shower past the home hold;
   *  `awake` marks the herds the room simulates (one far from the player stands still) */
  readonly forest: { readonly rain: number[]; readonly home: number[]; readonly again: number[]; readonly awake: boolean[] };
}
/** the herd the old proof watched (mid-forest, its big pines in reach), and where the player waits, out of its sight */
const HERD = 'pine.herd.29', PLAYER = [12, 57] as const;
type Tree = readonly [x: number, z: number, radius: number, height: number, cover: number];
/* oxlint-disable typescript/no-explicit-any -- an engine checkout's modules, loaded by path */
type Any = any;

const SPLICE = {
  Read: '  @inline static weatherChannel(channel:i32):f64{return core.read(31,f64(channel));}',
  Do: ['  @inline static campGoal(camp:i32,x:f64,z:f64,r:f64):void{core.command(29,camp,x,z,r);}',
    '  @inline static campCentre(camp:i32,x:f64,z:f64):void{core.command(30,camp,x,z);}'].join('\n'),
};

/** The row's module: the SDK's v2 glue for the row (its camp commands and weather read spliced in) over its sources. */
async function compileShelter(row: Record<string, unknown>, registries: unknown): Promise<Uint8Array> {
  // the SDK exports its v1 glue writer; the v2 one sits beside it
  const v1 = fileURLToPath(import.meta.resolve('@wildshard/sdk/decisionScriptBindings'));
  const { generateDecisionBindingsV2 } = await import(path.join(path.dirname(v1), 'decisionScriptBindingsV2.ts')) as {
    generateDecisionBindingsV2: (row: unknown, registries: never) => { bindings: string; path: string; glue: string; sources: Record<string, string>; layout: { bytes: number } } };
  const bare = { ...row, reads: [], commands: [] };
  const built = generateDecisionBindingsV2(bare, registries as never);
  const bindings = built.bindings.replace('export class Read {\n', `export class Read {\n${SPLICE.Read}\n`).replace('export class Do {\n', `export class Do {\n${SPLICE.Do}\n`);
  if (!bindings.includes('campGoal') || !bindings.includes('weatherChannel')) throw new Error('Glue splice missed');
  const read = (file: string): string => readFileSync(path.join('src', file), 'utf8');
  const sources = { ...built.sources, [built.path]: bindings, [`${SHELTER_SOURCE.slice(0, -3)}.ts`]: read(SHELTER_SOURCE),
    [`${SHELTER_SPOTS_SOURCE.slice(0, -3)}.ts`]: read(SHELTER_SPOTS_SOURCE) };
  return compileScriptV2(built.glue, { maximumPages: 1, ioBytes: built.layout.bytes, lane: 'sim', sources });
}

/** Play the beat in both rooms. */
export async function runShelterBeat(engine: string): Promise<{ old: ShelterRoom; camped: ShelterRoom }> {
  const load = async (file: string): Promise<Any> => import(path.join(engine, file));
  const [{ campedCreatures }, { loadHeadlessFolder }, { outputDescriptor }, { serverInputFiles }, { readAssemblyInput }, { createNativeHeadlessResident },
    { loadRapier }, { leadPlayer }, { actRoutes }, { declaredHerds }, bindings, { parseActorMoves }, { readCreatureStrikes }, { parseWorldTargets },
    { nativeRuntimeActorIds }, { parseDecisionScripts }] = await Promise.all([
    'test/fixtures/campPort.ts', 'src/server/host/headlessFolder.ts', 'src/shared/game/shardfile/outputDescriptor.ts', 'src/shared/game/shardfile/serverSkinRigs.ts',
    'src/server/game/shardfile/nativeAssemblyInput.ts', 'src/server/host/headlessRuntime.ts', 'src/shared/engine/physics/rapier.ts', 'src/shared/engine/sim/leadPlayer.ts',
    'src/shared/engine/sim/actRoutes.ts', 'src/server/game/shardfile/declaredHerds.ts', 'node_modules/@wildshard/format/src/format/decisionBindings.ts',
    'node_modules/@wildshard/format/src/format/actorMoves.ts', 'node_modules/@wildshard/format/src/format/creatures.ts', 'node_modules/@wildshard/format/src/format/worldTargets.ts',
    'node_modules/@wildshard/format/src/format/nativeRuntimePlan.ts', 'node_modules/@wildshard/format/src/format/decisionScripts.ts'].map(load));
  // WS_SHELTER_OLD / WS_SHELTER_NEW: play two built products (the shipped rows, and a build with the camps and the shelter
  // row wired) as built, in place of the engine's out/ product and the in-memory graft
  const builtNew = process.env['WS_SHELTER_NEW'];
  const directory = process.env['WS_SHELTER_OLD'] ?? path.join(engine, 'out/pine-hollow'), product: Any = await loadHeadlessFolder(directory), descriptor: Any = outputDescriptor(product.shardfile);
  const rapier = await loadRapier(readFileSync(path.join(engine, 'public/assets/physics/rapier.wasm')));
  const assetsOf = (shardfile: Any): Map<string, Uint8Array> => new Map(serverInputFiles(descriptor.index.files, shardfile)
    .map((file: Any) => [file.commons === true ? `commons:${file.hash}` : file.hash, Uint8Array.from(readFileSync(path.join(directory, file.path)))]));
  const room = async (prod: Any, assets: Map<string, Uint8Array>): Promise<Any> => createNativeHeadlessResident({ shard: prod.shardfile, assets, rapier, product: prod }, undefined, { room: true });

  const world = product.section('server/world');
  const trees = ((await readAssemblyInput(product, world.bake.owners)) as { shelterTrees: Tree[] }).shelterTrees.filter(tree => tree[3] >= look.bigTree);
  const old = await room(product, assetsOf(product.shardfile));
  // a room installs its sections on its first step: each takes one before the shared sections change under it
  old.step([]);

  // the camped room: the herds as camps (no shelter of their own), the shelter row beside the King's
  // the camped room's base: a build whose creatures are camps already (WS_SHELTER_NEW), or the old product's herds as
  // camps (that engine's own camp-port fixture, no camp shelter)
  const base: Any = builtNew === undefined ? product : await loadHeadlessFolder(builtNew), baseDirectory = builtNew ?? directory;
  const baseDescriptor: Any = builtNew === undefined ? descriptor : outputDescriptor(base.shardfile);
  const scripts = (base.has('actors/spawn-scripts') ? base.section('actors/spawn-scripts') : []) as unknown[];
  const shardfile = builtNew === undefined ? { ...product.shardfile, creatures: campedCreatures(product.shardfile, new Set(), scripts) } : base.shardfile;
  const sections: Map<string, unknown> = baseDescriptor.sections, shipped = sections.get('sim/scripts') as { id: string }[];
  const row = shelterDecisionRow(shelterHerds()), ships = shipped.some(script => script.id === row['id']);
  const baseAssets = (shard: Any): Map<string, Uint8Array> => new Map(serverInputFiles(baseDescriptor.index.files, shard)
    .map((file: Any) => [file.commons === true ? `commons:${file.hash}` : file.hash, Uint8Array.from(readFileSync(path.join(baseDirectory, file.path)))]));
  let camped: Any;
  if (ships) { camped = await room(base, baseAssets(shardfile)); camped.step([]); } else {
    const declared = parseDecisionScripts([...shipped, row]);
    const plan = sections.get('sim/runtime-plan'), rootStrikes = new Set(shardfile.rows.strikes.map((strike: Any) => strike.id));
    // the engine names handles from the shard as its sim reads it, the camps standing as spawn rows
    const { countedShard } = await load('src/server/game/shardfile/declaredSpawnCount.ts');
    const registries = bindings.buildDecisionRegistries(countedShard(shardfile), parseActorMoves(sections.get('actors/moves') ?? []),
      sections.has('world/targets') ? parseWorldTargets(sections.get('world/targets')) : undefined,
      readCreatureStrikes(sections.get('actors/strikes') ?? []).filter((strike: Any) => !rootStrikes.has(strike.id)), declared,
      shardfile.runtime === null && plan !== undefined ? nativeRuntimeActorIds(plan) : []);
    const bytes = await compileShelter(row, registries), hash = hashImmutableBytes(bytes);
    const assets = baseAssets(shardfile); assets.set(hash, bytes);
    sections.set('sim/scripts', [...shipped, { ...row, module: `blobs/wasm/${hash}.wasm` }]);
    // the row is the shelter: the engine's herd shelter host (actors/shelter.json) does not stand beside it
    try { camped = await room({ ...base, shardfile, hasFile: (file: string): boolean => file !== 'actors/shelter.json' && base.hasFile(file) }, assets); camped.step([]); }
    finally { sections.set('sim/scripts', shipped); }
  }
  if (process.env['WS_SHELTER_DEBUG'] === '1') console.log('CAMPED', builtNew ?? 'graft', ships ? 'row as built' : 'row grafted', 'shelter host', camped.host.adapters.has('pine.rain-shelter'));

  const both: Any[] = [old, camped], name = (r: Any): string => r === old ? 'old' : 'camped';
  const herdIds = (product.shardfile.creatures.spawns as Any[]).filter(s => s.group === HERD).map(s => s.id as string);
  const places = herdIds.map(id => (product.shardfile.creatures.spawns as Any[]).find(s => s.id === id).at as number[]);
  const home = { x: places.reduce((sum, at) => sum + (at[0] ?? 0), 0) / places.length, z: places.reduce((sum, at) => sum + (at[2] ?? 0), 0) / places.length };
  const weather = (host: Any, mode: string): void => { actRoutes(host).climate({ op: 'mode', name: mode, at: -1 }); };
  const hold = (host: Any): void => {
    const player = leadPlayer(host), [x, z] = PLAYER;
    player.position.set(x, host.groundHeightAt(x, z), z); player.velocity.set(0, 0, 0); player.impulse.set(0, 0, 0);
    player.health.attributes.health = player.health.attributes.maxHealth;
  };
  const step = (r: Any, n: number): void => { for (let i = 0; i < n; i++) { hold(r.host); r.step([]); } };
  const at = (r: Any, id: string): { x: number; z: number } => { const b = r.host.entities.get(id); return { x: b.position.x, z: b.position.z }; };
  const nearestTree = (p: { x: number; z: number }): number => Math.min(...trees.map(([x, z]) => Math.hypot(x - p.x, z - p.z)));
  const homeGaps = (r: Any): number[] => herdIds.map(id => { const p = at(r, id); return Math.hypot(p.x - home.x, p.z - home.z); });
  const round = (n: number): number => Math.round(n * 100) / 100;
  // every sheltering herd's centre (the mean of its standing bodies, as its group reckons it) from its baked spot or home
  const sheltering = shelterHerds().filter(herd => herd.spot !== null).map(herd => ({ ...herd,
    ids: (product.shardfile.creatures.spawns as Any[]).filter(s => s.group === herd.camp).map(s => s.id as string) }));
  const forest = (r: Any, to: 'spot' | 'home'): number[] => sheltering.map(herd => {
    const at = herd.ids.map((id: string) => r.host.entities.get(id)).filter((b: Any) => b?.alive === true).map((b: Any) => [b.position.x, b.position.z] as const);
    const [x, z] = to === 'spot' ? herd.spot ?? herd.home : herd.home;
    return round(Math.hypot(at.reduce((sum: number, p: readonly number[]) => sum + (p[0] ?? 0), 0) / at.length - x, at.reduce((sum: number, p: readonly number[]) => sum + (p[1] ?? 0), 0) / at.length - z));
  });
  const seen = new Map<Any, { rain: number[]; home: number[]; again: number[]; awake: boolean[] }>(both.map(r => [r, { rain: [], home: [], again: [], awake: [] }]));
  const out = new Map<Any, { underTrees: number[]; fled: number; homeNearest: number[]; homeAfter: number[] }>();
  try {
    const before = new Map(both.map(r => [r, forest(r, 'spot')]));
    for (const r of both) weather(r.host, 'rain');
    for (const r of both) step(r, 120 * 60);
    for (const r of both) {
      const row = seen.get(r), rain = forest(r, 'spot'); if (row !== undefined) { row.rain = rain; row.awake = rain.map((gap, i) => gap !== before.get(r)?.[i]); }
      out.set(r, { underTrees: herdIds.map(id => round(nearestTree(at(r, id)))), fled: 0, homeNearest: [], homeAfter: [] }); }
    for (const r of both) {
      const body = r.host.entities.get(herdIds[0]), lead = leadPlayer(r.host), from = at(r, herdIds[0] ?? '');
      r.host.combat.hit({ source: lead.health, sourceTags: ['actor.player'], target: body.combatActor(), amount: 1, point: body.position.clone(), dir: new Vector3(0, 0, 1) });
      step(r, 3 * 60);
      const row = out.get(r); if (row !== undefined) row.fled = round(Math.hypot(body.position.x - from.x, body.position.z - from.z));
    }
    for (const r of both) weather(r.host, 'clear');
    const nearest = new Map(both.map(r => [r, herdIds.map(() => Infinity)]));
    for (let second = 0; second < 60; second++) {
      for (const r of both) step(r, 60);
      for (const r of both) { const row = nearest.get(r) ?? []; homeGaps(r).forEach((gap, i) => { row[i] = Math.min(row[i] ?? Infinity, gap); }); }
    }
    for (const r of both) { const row = out.get(r); if (row !== undefined) { row.homeNearest = (nearest.get(r) ?? []).map(round); row.homeAfter = homeGaps(r).map(round); } (seen.get(r) ?? { home: [] }).home = forest(r, 'home'); }
    // past the home hold, and a second shower
    for (const r of both) step(r, 40 * 60);
    for (const r of both) weather(r.host, 'rain');
    for (const r of both) step(r, 90 * 60);
    for (const r of both) (seen.get(r) ?? { again: [] }).again = forest(r, 'spot');
  } finally { old.dispose(); camped.dispose(); }
  const result = (r: Any): ShelterRoom => ({ name: name(r), ...(out.get(r) ?? { underTrees: [], fled: 0, homeNearest: [], homeAfter: [] }),
    forest: seen.get(r) ?? { rain: [], home: [], again: [], awake: [] } });
  if (process.env['WS_SHELTER_DEBUG'] === '1') for (const r of both) console.log('ROOM', JSON.stringify(result(r)));
  return { old: result(old), camped: result(camped) };
}
