// HOST-AUDIT HA15: the forest's hares, old beside new, headless (test/pine-hares). Old: page life's roaming
// `ForagerPopulation` (client only, five round the viewer) on the page's own level, and its crowd weapon target. New: the
// hare species and camp (generators/hares.ts) grafted onto a built product whose creatures speak camps (`product`, a
// format 0.101 build with a population row; the shipped Pine product has none until the pin), on the installed engine.
// Both hear the same walk: a tour of the forest past every quarter, walking 4.3 m/s with a 5 s sprint each half minute.
// With `engineRoot` (an engine checkout whose @wildshard/format is a 0.109 one), the new room runs that checkout's own
// sources and format: the camp's keep-away and the zig-zag flight need it.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { Vector3 } from 'three';
import { enginePackagePath, engineRequire } from '@wildshard/sdk/headless';
import { loadHeadlessFolder } from '@wildshard/sdk/headless/host/headlessFolder';
import { outputDescriptor } from '@wildshard/sdk/headless/game/shardfile/outputDescriptor';
import { loadRapier } from '@wildshard/sdk/headless/physics/rapier';
import { openWorld } from '@wildshard/sdk/internal/engine/host/openWorld';
import { parseShardfile, shardfileRules } from '@wildshard/format/shardSchema';
import { parseBakedTerrain } from '@wildshard/format/bakedTerrainBytes';
import { bakedSamplers } from '@wildshard/format/bakedTerrainSampling';
import { Rng } from '@wildshard/format/seededRng';
import { PINE_LIFE } from '../../src/generators/ambientLife';
import { pineGeographyRows } from '../../src/generators/geographyRows';
import { HARE_CAMP, HARE_SPECIES, hareCamp, pineHareDeclaration } from '../../src/generators/hares';
import bindings from '../../src/data/terrainBindings.json' with { type: 'json' };
import physics from '../../src/data/physicsRows.json' with { type: 'json' };
import points from '../../src/data/harePoints.json' with { type: 'json' };
import keep from '../../src/data/hareKeepAway.json' with { type: 'json' };

/* oxlint-disable typescript/no-explicit-any -- the installed engine's modules, loaded by path */
type Any = any;
interface Spread { readonly mean: number; readonly p10: number; readonly p50: number; readonly p90: number }
/** One side's run: hares near the walking player, startles on the walk, the staged approaches, the hit. */
export interface HareSide {
  readonly near60: Spread; readonly near95: Spread; readonly startles: number;
  readonly boltAt: Spread; readonly end: Spread; readonly ran: Spread; readonly off: Spread;
  /** the run's weave: each bound's turn (rad) from the one before, while it flees */
  readonly weave: Spread;
  readonly killed: boolean;
  /** a shot hare 125 s on: still gone (page life's for the page; the camp's until its long respawn) */
  readonly stayedGone: boolean;
}
export interface HareProof { readonly old: HareSide; readonly new: HareSide; readonly rules: string[]; readonly bodies: number; readonly kept: number; readonly respawned: boolean }

const engine = path.dirname(enginePackagePath), forager = PINE_LIFE.forager, SEED = PINE_LIFE.seed;
const E = async (file: string): Promise<Any> => import(path.join(engine, 'src', file));
/** a bound's length in sim ticks: the weave samples the heading once a bound */
const BOUND = Math.round(forager.policy.escape.duration * 60), keepPlaces = keep.places;
const row = { id: forager.id, count: forager.count, place: forager.place, policy: forager.policy };
const trees = physics.shelterTrees.map(([x = 0, z = 0, r = 0]) => ({ x, z, r }));
const TICKS = 36_000, WALK = 4.3, SPRINT = 7, DT = 1 / 60;
const TOUR = [[0, -180], [150, -150], [185, 40], [110, 185], [-110, 185], [-190, 10], [-150, -170], [0, -180]] as const;

const spread = (values: readonly number[]): Spread => {
  const s = [...values].sort((a, b) => a - b), at = (q: number): number => s[Math.floor(s.length * q)] ?? 0;
  return { mean: s.reduce((a, b) => a + b, 0) / Math.max(1, s.length), p10: at(0.1), p50: at(0.5), p90: at(0.9) };
};
const near = (list: readonly { x: number; z: number }[], p: { x: number; z: number }, r: number): number => list.filter(q => Math.hypot(q.x - p.x, q.z - p.z) <= r).length;
const turn = (a: number): number => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));

interface Step { readonly x: number; readonly z: number; readonly fast: boolean; readonly fx: number; readonly fz: number }
/** the tour: the player heads for the next waypoint with a slow weave, sprinting 5 s of every 30 */
function tour(): Step[] {
  const out: Step[] = [], p = { x: TOUR[0][0], z: TOUR[0][1] };
  let leg = 1;
  for (let tick = 0; tick < TICKS; tick++) {
    let goal = TOUR[leg % TOUR.length] ?? TOUR[0];
    if (Math.hypot(goal[0] - p.x, goal[1] - p.z) < 8) goal = TOUR[++leg % TOUR.length] ?? TOUR[0];
    const yaw = Math.atan2(-(goal[0] - p.x), -(goal[1] - p.z)) + 0.35 * Math.sin(tick / 300), fast = tick % 1800 >= 1200 && tick % 1800 < 1500;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), v = fast ? SPRINT : WALK;
    p.x += fx * v * DT; p.z += fz * v * DT;
    out.push({ x: p.x, z: p.z, fast, fx, fz });
  }
  return out;
}

/** The page's level, as the page configures it: the declared ground rows over the retained terrain bake. */
async function oldLevel(): Promise<Any> {
  const [H, { setTerrainHeight }, { configureLevel }, { declaredGround }, { installDeclaredBakedTerrain }] = await Promise.all([
    'shared/engine/world/Heightfield.ts', 'shared/engine/world/terrainHeight.ts', 'shared/engine/level/selection.ts',
    'client/game/shard/manifest.ts', 'shared/engine/world/bakedTerrainField.ts'].map(E));
  const ground = declaredGround(pineGeographyRows().ground);
  installDeclaredBakedTerrain(ground.terrain, { seed: bindings.seed, ...bakedSamplers(parseBakedTerrain(readFileSync(bindings.terrain))) });
  configureLevel({ id: 'pine-hollow', ground });
  setTerrainHeight((x: number, z: number) => H.heightAt(x, z));
  return H;
}

/** The new room: `product` with the hare rows, files and camp grafted on (checked against the format's rules first). */
async function newRoom(product: string, engineRoot: string | undefined): Promise<{ resident: Any; rules: string[] }> {
  const at = async (file: string): Promise<Any> => import(path.join(engineRoot ?? '', file));
  const own = engineRoot === undefined ? null : await Promise.all(['src/server/host/headlessFolder.ts', 'src/shared/game/shardfile/outputDescriptor.ts',
    'src/shared/engine/physics/rapier.ts', 'src/server/host/headlessRuntime.ts', 'node_modules/@wildshard/format/src/format/shardSchema.ts'].map(at));
  const folder: Any = await (own?.[0].loadHeadlessFolder ?? loadHeadlessFolder)(product), shard = folder.shardfile;
  const descriptor: Any = (own?.[1].outputDescriptor ?? outputDescriptor)(shard);
  const assets = new Map<string, Uint8Array>(descriptor.index.files.map((file: Any) => [file.commons === true ? `commons:${file.hash}` : file.hash, Uint8Array.from(readFileSync(path.join(product, file.path)))]));
  // a product built with HARES_CREATURES ships the hare already: play it as built, no graft
  if (!(shard.rows.species as Any[]).some(row => row.id === HARE_SPECIES)) {
    const hare = pineHareDeclaration();
    shard.rows.species.push(...hare.rows.species); shard.rows.looks.push(...hare.rows.looks);
    hare.files.forEach((file, i) => { shard.files.push(file); assets.set(file.hash, hare.assets[i] ?? new Uint8Array()); });
    if (Array.isArray(shard.library)) shard.library.push(...hare.library);
    shard.creatures.camps = [...shard.creatures.camps ?? [], hareCamp()];
  }
  const schema = own?.[4] ?? { parseShardfile, shardfileRules };
  const rules = schema.shardfileRules(schema.parseShardfile(shard));
  if (own !== null) {
    const rapier = await own[2].loadRapier(readFileSync(path.join(engineRoot ?? '', 'public/assets/physics/rapier.wasm')));
    return { resident: await own[3].createNativeHeadlessResident({ shard, assets, rapier, product: folder }, undefined, { room: true }), rules };
  }
  const rapier = await loadRapier(readFileSync(engineRequire.resolve('@dimforge/rapier3d-simd/rapier_wasm3d_bg.wasm')));
  const { resident } = await openWorld({ shard, assets, product: folder, rapier } as Any, { room: true } as Any);
  return { resident, rules };
}
const haresOf = (host: Any): { id: string; body: Any }[] => [...host.entities.entries()].filter(([id]: [string]) => id.startsWith(`${HARE_CAMP}.`)).map(([id, body]: [string, Any]) => ({ id, body }));

/** the staged approach: the player walks at the hare from 30 m (each from its own bearing), stops when it bolts */
const approach = (hx: number, hz: number, k: number): { x: number; z: number } => ({ x: hx + Math.sin(k * 2.399) * 30, z: hz + Math.cos(k * 2.399) * 30 });
const TRIALS = 16;
interface Run { boltAt: number; end: number; ran: number; off: number; weave: number[] }
const runOf = (p: { x: number; z: number }, from: { x: number; z: number }, to: { x: number; z: number }, boltAt: number, weave: number[]): Run => ({
  boltAt, end: Math.hypot(to.x - p.x, to.z - p.z), ran: Math.hypot(to.x - from.x, to.z - from.z),
  off: turn(Math.atan2(to.x - from.x, to.z - from.z) - Math.atan2(from.x - p.x, from.z - p.z)), weave,
});
/** the weave of a run: positions once a bound while it flees, each bound's heading's turn from the last */
const weaveOf = (track: readonly { x: number; z: number }[]): number[] => {
  const heads = track.slice(1).flatMap((q, i) => { const a = track[i] ?? q, d = Math.hypot(q.x - a.x, q.z - a.z); return d < 0.3 ? [] : [Math.atan2(q.x - a.x, q.z - a.z)]; });
  return heads.slice(1).map((h, i) => turn(h - (heads[i] ?? h)));
};
const side = (near60: number[], near95: number[], startles: number, runs: Run[], killed: boolean, stayedGone: boolean): HareSide => ({
  near60: spread(near60), near95: spread(near95), startles, killed, stayedGone,
  boltAt: spread(runs.map(r => r.boltAt)), end: spread(runs.map(r => r.end)), ran: spread(runs.map(r => r.ran)), off: spread(runs.map(r => r.off)),
  weave: spread(runs.flatMap(r => r.weave)),
});

/** Play the walk, the approaches and the hit on both sides. */
export async function runHareProof(product: string, engineRoot?: string): Promise<HareProof> {
  const [{ leadPlayer }, { ForagerPopulation, AmbientForager, foragerState }, { CrowdWeaponTarget, CrowdRoster, ForagerTargets }] = await Promise.all([
    'shared/engine/sim/leadPlayer.ts', 'shared/engine/ai/ambientForager.ts', 'shared/game/shardfile/crowdRuntime.ts'].map(E));
  const walk = tour();
  // ── new: the walk, then the approaches, then a hit and the respawn ──
  const { resident, rules } = await newRoom(product, engineRoot), host = resident.host, lead = leadPlayer(host);
  // the player faces the way it walks (a stop keeps its facing): what it sees is what a camp's keep-away reads
  const hold = (x: number, z: number, vx: number, vz: number): void => {
    lead.position.set(x, host.groundHeightAt(x, z), z); lead.velocity.set(vx, 0, vz); lead.impulse.set(0, 0, 0);
    if (Math.hypot(vx, vz) > 0) lead.yaw = Math.atan2(-vx, -vz);
    lead.health.attributes.health = lead.health.attributes.maxHealth;
  };
  const fresh: number[][] = [[], []], fleeing = new Set<string>();
  let startles = 0;
  for (const p of walk) {
    const v = p.fast ? SPRINT : WALK;
    hold(p.x, p.z, p.fx * v, p.fz * v); resident.step([]);
    const hares = haresOf(host);
    for (const { id, body } of hares) { if (body.state === 'flee' && !fleeing.has(id)) startles++; if (body.state === 'flee') fleeing.add(id); else fleeing.delete(id); }
    const alive = hares.filter(({ body }) => body.alive).map(({ body }) => body.position);
    fresh[0]?.push(near(alive, p, 60)); fresh[1]?.push(near(alive, p, 95));
  }
  const bodies = haresOf(host).length, newRuns: Run[] = [];
  // the bodies that kept away over the walk: off their own point
  // the bodies standing on a keep-away place after the walk (only a keep-away move puts one there, give or take a graze)
  const kept = haresOf(host).filter(({ body }) => keepPlaces.some(([x = 0, , z = 0]) => Math.hypot(x - body.position.x, z - body.position.z) < 1.5)).length;
  for (const [k, { body }] of haresOf(host).slice(0, TRIALS).entries()) {
    const p = approach(body.position.x, body.position.z, k), from = { x: body.position.x, z: body.position.z }, track: { x: number; z: number }[] = [];
    let boltAt = Number.NaN, after = 0;
    for (let t = 0; t < 60 * 20 && after < 2; t++) {
      const dx = body.position.x - p.x, dz = body.position.z - p.z, d = Math.hypot(dx, dz), walking = Number.isNaN(boltAt) && d > 0.5;
      if (walking) { p.x += dx / d * WALK * DT; p.z += dz / d * WALK * DT; }
      hold(p.x, p.z, walking ? dx / d * WALK : 0, walking ? dz / d * WALK : 0); resident.step([]);
      if (Number.isNaN(boltAt) && body.state === 'flee') { boltAt = Math.hypot(body.position.x - p.x, body.position.z - p.z); from.x = body.position.x; from.z = body.position.z; }
      if (!Number.isNaN(boltAt) && body.state === 'flee' && t % BOUND === 0) track.push({ x: body.position.x, z: body.position.z });
      if (!Number.isNaN(boltAt) && body.state !== 'flee') after++;
    }
    newRuns.push(runOf(p, from, body.position, boltAt, weaveOf(track)));
  }
  const [{ id, body }] = haresOf(host) as [{ id: string; body: Any }];
  hold(TOUR[0][0], TOUR[0][1], 0, 0);
  host.combat.hit({ source: lead.health, sourceTags: ['actor.player'], target: body.combatActor(), amount: 1, point: body.position.clone(), dir: new Vector3(0, 0, 1) });
  for (let i = 0; i < 30; i++) resident.step([]);
  const newKilled = body.alive === false;
  // 125 s on, the player off: the shot hare is still gone; past HARE_RESPAWN (600 s), the player far from its point, it is back
  const point = hareCamp().points?.find(q => q.id === id)?.at ?? [0, 0, 0], far = { x: point[0] + 150, z: point[2] };
  for (let i = 0; i < 125 * 60; i++) { hold(far.x, far.z, 0, 0); resident.step([]); }
  const newGone = host.entities.get(id)?.alive !== true;
  for (let i = 0; i < 480 * 60; i++) { hold(far.x, far.z, 0, 0); resident.step([]); }
  const respawned = host.entities.get(id)?.alive === true;
  resident.dispose();

  // ── old: the same walk heard by page life's population, the same approaches at the camp's points, its own target ──
  const H = await oldLevel(), population = new ForagerPopulation(row, SEED, trees).roam({ ...walk[0] });
  const before: number[][] = [[], []], was = new Set<number>();
  let oldStartles = 0;
  for (const p of walk) {
    population.update(DT, p, p.fast);
    const shown = (population.rows as Any[]).filter((_, i) => population.shown[i] === 1);
    before[0]?.push(near(shown, p, 60)); before[1]?.push(near(shown, p, 95));
    (population.rows as Any[]).forEach((s, i) => { if (s.mode === 'flee' && !was.has(i)) oldStartles++; if (s.mode === 'flee') was.add(i); else was.delete(i); });
  }
  const oldRuns: Run[] = [];
  for (const [k, [hx = 0, , hz = 0, yaw = 0]] of points.points.slice(0, TRIALS).entries()) {
    const brain = new AmbientForager(row.policy, new Rng(SEED + k), trees), s = foragerState(hx, hz, yaw), motion = { y: 0, hind: 0, fore: 0, pitch: 0 };
    s.timer = 2;
    const p = approach(hx, hz, k), from = { x: hx, z: hz }, track: { x: number; z: number }[] = [];
    let boltAt = Number.NaN;
    for (let t = 0; t < 60 * 20; t++) {
      const dx = s.x - p.x, dz = s.z - p.z, d = Math.hypot(dx, dz);
      if (Number.isNaN(boltAt) && d > 0.5) { p.x += dx / d * WALK * DT; p.z += dz / d * WALK * DT; }
      brain.step(s, motion, DT, p, false);
      if (Number.isNaN(boltAt) && s.mode === 'flee') { boltAt = Math.hypot(s.x - p.x, s.z - p.z); from.x = s.x; from.z = s.z; }
      if (!Number.isNaN(boltAt) && s.mode === 'flee' && t % BOUND === 0) track.push({ x: s.x, z: s.z });
      if (!Number.isNaN(boltAt) && s.mode !== 'flee' && s.t >= s.dur) break;
    }
    oldRuns.push(runOf(p, from, s, boltAt, weaveOf(track)));
  }
  // page life's crowd target: a ray at a shown hare, one hit of the bolt's damage
  const combat = { target: { kind: forager.id, damage: 1 }, preyY: 0.2, hits: [[0, 0.2, 0.28]] };
  const target = new CrowdWeaponTarget(new CrowdRoster([], [new ForagerTargets(population, combat, forager.scale)]), combat.target);
  const index = (population.rows as Any[]).findIndex((_, i) => population.shown[i] === 1), s = population.rows[index];
  const hit = target.raycast(new Vector3(s.x + 10, H.heightAt(s.x, s.z) + 0.2, s.z), new Vector3(-1, 0, 0), 50, null);
  hit?.animal.applyDamage?.(combat.target.damage);
  population.update(DT, walk.at(-1), false);
  const oldKilled = hit !== null && !population.isAlive(index) && population.shown[index] !== 1;
  for (let i = 0; i < 125 * 60; i += 6) population.update(DT * 6, walk.at(-1), false);
  const oldGone = !population.isAlive(index) && population.shown[index] !== 1;
  return {
    old: side(before[0] ?? [], before[1] ?? [], oldStartles, oldRuns, oldKilled, oldGone),
    new: side(fresh[0] ?? [], fresh[1] ?? [], startles, newRuns, newKilled, newGone),
    rules, bodies, kept, respawned,
  };
}
