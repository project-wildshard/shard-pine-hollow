import { nativeRapierFile } from '../fixtures/native-rapier-file';
// oxlint-disable-next-line import/no-nodejs-modules -- The population journey runs the shipped product bytes and physics module.
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { expect, test } from 'vitest';
import { loadHeadlessFolder } from '@wildshard/sdk/headless/host/headlessFolder';
import { outputDescriptor } from '@wildshard/sdk/headless/game/shardfile/outputDescriptor';
import { loadRapier } from '@wildshard/sdk/headless/physics/rapier';
import { createNativeHeadlessResident, type NativeHeadlessResident } from '@wildshard/sdk/headless/host/headlessRuntime';
import { HeadlessSimulation } from '@wildshard/sdk/headless/host/headless';
import { openWorldAdapter } from '@wildshard/sdk/internal/engine/host/openWorld';
import { runHeadlessJourney } from '@wildshard/sdk/headless/host/headlessJourney';
import { decodeSimSnapshot, serializeSimSnapshot, snapshotSimHost, snapshotSimHostBytes } from '@wildshard/sdk/headless/sim/snapshot';
import { hasNativeAssembly } from '@wildshard/sdk/internal/engine/game/shardfile/nativeAssembly';
import { populationCensus, type PopulationCensus } from '@wildshard/sdk/internal/engine/game/population/census';
import { encodeCanonicalJson } from '@wildshard/sdk/immutable';
import { canonicalSimDigest } from '@wildshard/sdk/internal/engine/test/simState';
import { builtProduct } from '../fixtures/builtProduct';
import { fencedNativeOracle } from '../fixtures/native-oracle';
import { pineNativeOracleInputs } from '../fixtures/pine-native-oracle-inputs';
import { pineNativeOracleSpec } from '../fixtures/pine-native-oracle-spec';

// P1-E3.1b: Pine Hollow's world from the built product alone: the plan and its server-class files, with no terrain,
// navmesh or story lent by a fixture. The roster lands, lives, falls and answers the night in the fixed tick.

async function shipped() {
  const directory = builtProduct('pine-hollow'), product = await loadHeadlessFolder(directory), shard = product.shardfile;
  const descriptor = outputDescriptor(shard);
  if (descriptor === undefined) throw new Error('Missing admitted Pine output');
  const assets = new Map(descriptor.index.files.map(file => [file.commons === true ? `commons:${file.hash}` : file.hash, Uint8Array.from(readFileSync(`${directory}/${file.path}`))]));
  const rapier = await loadRapier(readFileSync(nativeRapierFile));
  return { directory, product, shard, assets, rapier, resident: (snapshot?: string) => createNativeHeadlessResident({ shard, assets, rapier, product }, snapshot) };
}
const steps = (resident: NativeHeadlessResident, ticks: number): void => { for (let i = 0; i < ticks; i++) resident.step([]); };
const variants = (census: PopulationCensus, ...names: string[]): string[] => census.bodies.filter(body => names.includes(body.variant)).map(body => body.variant).sort();

test('the product ships the facts the fixture lent, as server files only', async () => {
  const { product, shard } = await shipped(), oracle = await fencedNativeOracle(pineNativeOracleSpec(), pineNativeOracleInputs);
  expect(hasNativeAssembly(product)).toBe(true);
  const text = async (name: string): Promise<string> => new TextDecoder().decode(await product.file(name));
  expect(await text('server/habitat.json')).toBe(encodeCanonicalJson(oracle.environment));
  expect((await product.file('server/terrain.bin')).byteLength).toBe(537_984);
  expect((await product.file('server/navmesh.bin')).byteLength).toBe(171_456);
  const index = outputDescriptor(shard)?.index, server = index?.admission.server ?? [];
  // HOST-AUDIT HA19 (`questWasm` on): the quest policy rides the quest table's step rules row, so no server file carries it
  expect(server.map(row => row.name)).toEqual(['server/habitat.json', 'server/navmesh.bin', 'server/terrain.bin']);
  const client = new Set([...index?.files.map(file => file.hash) ?? [], ...(index?.packs ?? []).flatMap(pack => pack.entries.map(entry => entry.hash))]);
  expect(server.filter(row => client.has(row.hash))).toEqual([]);
}, 120_000);

test('Pine lands, moves, loses and fills out its population headless, and its census round-trips a snapshot', async () => {
  const { product, resident } = await shipped();
  const creatures = product.section('actors/creatures').creatures, herds = creatures.spawns;
  // HOST-AUDIT HA15 (`creatures` on): the bodies' clocks are the creatures' `schedule`, so `actors/roster.json` (its
  // body count was 0: the camps stood no roster bodies) no longer ships.
  expect(product.hasFile('actors/roster.json')).toBe(false);
  expect(creatures.schedule).toBeDefined();
  // HOST-AUDIT HA15 (Wave 2): the day herds and the elites stand on their camps' points, ids kept; the hares are a
  // camp of their own; the imperial bull's two rivals are its camp's points, unraised like the night and unranked, so
  // the bull stands as its own declared row in that group on rank elite (lane w2-tail-pd).
  const points = (creatures.camps ?? []).flatMap(camp => Array.isArray(camp.points) ? camp.points : []).map(point => {
    if (point.id === undefined) throw new Error('Missing camp point id'); return { id: point.id, variant: point.variant };
  });
  const hares = points.filter(point => point.variant === 'snowshoe');
  const live = await resident();
  let restored: NativeHeadlessResident | undefined;
  try {
    // OF23c and OF23d declare every body: 160 day herds and the four elites
    // stand at birth; the night thralls (11) and the King's group (7) wait
    // unraised, so the census counts them fallen until night calls them.
    const born = populationCensus(live.host);
    const bull = herds.filter(herd => herd.group === 'pine.elite.imperial-bull').map(herd => ({ id: herd.id, variant: herd.variant }));
    const day = [...points.filter(point => point.id.startsWith('creature:')), ...bull];
    expect(bull).toEqual([{ id: 'creature:167', variant: 'imperial' }]);
    expect(herds.every(herd => herd.group === 'pine.night' || herd.group === 'pine.king' || herd.id === 'creature:167')).toBe(true);
    expect(herds.length + points.length).toBe(228);
    expect(day).toHaveLength(164);
    expect(hares).toHaveLength(44);
    expect(born.alive).toBe(day.length + hares.length);
    const byId = new Map(born.bodies.map(body => [body.id, body]));
    for (const herd of day) expect(byId.get(herd.id)).toMatchObject({ alive: true, variant: herd.variant });
    for (const hare of hares) expect(byId.get(hare.id)).toMatchObject({ alive: true, variant: hare.variant });
    expect(born.kinds).toEqual({ deer: { alive: 91, fallen: 0 }, elk: { alive: 23, fallen: 10 }, boar: { alive: 46, fallen: 9 }, bear: { alive: 4, fallen: 0 }, hare: { alive: 44, fallen: 0 }, 'antler-king': { alive: 0, fallen: 1 } });
    // Day bodies keep r6's creature ids; the hares, the night and King groups name their own.
    expect(born.bodies.filter(body => body.alive && !body.id.startsWith('creature:')).map(body => body.id).sort()).toEqual(hares.map(hare => hare.id).sort());
    expect(born.homes).toEqual([]);
    const wire = JSON.stringify(born); // plain JSON: no live body, vector or clock
    expect(JSON.parse(wire)).toEqual(born);

    // AI: walk the player at the eastern herd; the population moves and notices on the fixed tick
    const states = new Set<string>();
    const journey = runHeadlessJourney(live.host, input => {
      live.step(input);
      for (const body of live.host.entities.values()) states.add(body.state);
    }, { ticks: 900, points: [{ x: 0, z: -235 }, { x: 97, z: -219 }] });
    expect(journey.ticks).toBe(900);
    const walked = populationCensus(live.host), was = new Map(born.bodies.map(body => [body.id, body]));
    const moved = walked.bodies.filter(body => { const before = was.get(body.id); return before !== undefined
      && Math.hypot(body.position[0] - before.position[0], body.position[2] - before.position[2]) > 1; });
    expect(moved.length).toBeGreaterThanOrEqual(10);
    // The declared herd still grazes and wanders. The retained skirmisher
    // responds to the player's approach with its engage-state sidestep.
    expect([...states].sort()).toEqual(expect.arrayContaining(['graze', 'wander', 'sidestep']));

    // a kill: the body stays counted as fallen, its kind's living count drops
    const victim = live.host.entities.get('creature:11');
    if (victim === undefined) throw new Error('Missing the herd stag');
    const dealt = live.host.combat.hit({ source: 'env', sourceTags: ['dmg.legacy', 'cover.checked'], target: victim.combatActor(), amount: victim.maxHp * 10, point: victim.position.clone(), dir: new Vector3(0, 0, 1) });
    expect(dealt?.killed).toBe(true);
    steps(live, 1);
    const fallen = populationCensus(live.host);
    expect(fallen.kinds.deer).toEqual({ alive: 90, fallen: 1 });

    // the night: the declared night group raises its first thralls beside the elites
    await live.host.dayClock?.set(0.9);
    steps(live, 300);
    const night = populationCensus(live.host);
    const awake = { ...night, bodies: night.bodies.filter(body => body.alive) };
    expect(night.alive).toBe(fallen.alive + 3);
    expect(variants(awake, 'thrall')).toEqual(['thrall', 'thrall', 'thrall']);
    expect(variants(awake, 'ghost', 'imperial', 'ironhide')).toEqual(['ghost', 'imperial', 'ironhide']);

    // snapshot → restore at night: bodies, poses and canonical state come back exactly, then both carry on as one
    restored = await resident(serializeSimSnapshot(snapshotSimHostBytes(live.host)));
    expect(populationCensus(restored.host)).toEqual(night);
    expect(canonicalSimDigest(snapshotSimHost(restored.host))).toBe(canonicalSimDigest(snapshotSimHost(live.host)));
    for (let tick = 0; tick < 600; tick++) { live.step([]); restored.step([]); }
    expect(populationCensus(restored.host)).toEqual(populationCensus(live.host));
  } finally { restored?.dispose(); live.dispose(); }
}, 120_000);

// SERVER-PARITY HS1: the worker ticks the room's world (`openWorldAdapter`), so its twin here is that world too
test('the tick worker runs Pine from its built product: the same world, and it resumes from its own checkpoint', async () => {
  const { directory, shard, assets, product, rapier } = await shipped(), options = { deadline: 'advisory', product: directory } as const;
  const twin = await openWorldAdapter({ shard, assets, rapier, product }), worker = await HeadlessSimulation.create(shard, assets, undefined, options);
  try {
    const start = canonicalSimDigest(snapshotSimHost(twin.host)), input = [{ kind: 'player' as const, moveX: 0.6, moveZ: -0.8, yaw: 0 }];
    let tick = 0;
    for (; tick < 120; tick++) { await worker.step([{ source: 'player', commands: input }]); twin.step(input); }
    const commit = worker.checkpoint;
    if (commit === undefined) throw new Error('Missing worker checkpoint');
    expect(commit.tick).toBe(tick);
    const moved = canonicalSimDigest(snapshotSimHost(twin.host));
    expect(moved).not.toBe(start);
    expect(canonicalSimDigest(decodeSimSnapshot(commit.snapshot))).toBe(moved);
    const resumed = await HeadlessSimulation.create(shard, assets, commit.snapshot, options);
    try {
      for (let at = 0; at < 60; at++) { await worker.step(); await resumed.step(); twin.step([]); }
      const end = resumed.checkpoint;
      if (end === undefined) throw new Error('Missing resumed checkpoint');
      expect(canonicalSimDigest(decodeSimSnapshot(end.snapshot))).toBe(canonicalSimDigest(snapshotSimHost(twin.host)));
    } finally { await resumed.dispose(); }
  } finally { await worker.dispose(); twin.dispose(); }
}, 360_000);
