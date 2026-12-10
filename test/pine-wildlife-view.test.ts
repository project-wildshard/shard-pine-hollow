// HOST-AUDIT HA16: the forest's birds move in its own view module (behaviour/wildlife.as) and must look and sound as the
// engine's page-life host made them. This compiles the module, runs it through a view lane frame by frame beside the
// engine's own classes (shared/game/ambient/flock AmbientGroup for the ravens, the owl, the woodpecker and the guide
// flock, quest/view PlaceGuide, app/scheduler TickScheduler, the format's Rng), wired the way client pageLife.ts wires
// them with behaviour/ambient.as's carcass and guide rules, over the same rows, perches, seed and ground. Every drawn
// copy's matrix and both pose attributes, every call, and every carcass slot's coat share and fade must agree. The
// player skins carcasses (pageLife's harvest hook: a tracked one, one the page never tracked, one past the ravens' reach)
// and, in a second run with a short give-up, one the ravens are still at when the page gives up on them. The view lane that lands two attributes and
// sound records is the HA16 engine lane; WS_VIEW_LANE names one before the installed engine has it.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from 'vitest';
import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { compileScriptV2 } from '@wildshard/sdk/compileScriptV2';
import { enginePackagePath } from '@wildshard/sdk/headless';
import { parseBakedTerrain } from '@wildshard/format/bakedTerrainBytes';
import { bakedSamplers } from '@wildshard/format/bakedTerrainSampling';
import { Rng } from '@wildshard/format/seededRng';
import bindings from '../src/data/terrainBindings.json' with { type: 'json' };
import { pageLife } from '../src/generators/pageLife';
import { pineAmbientPerches } from '../src/generators/perchInputs';
import {
  CARCASS_KINDS, CARCASS_SLOTS, GUIDE_FLOCK_ID, VISITOR_FLOCKS, WILDLIFE_GROUND, WILDLIFE_PLACES,
  groundHeight, wildlifeCues, wildlifeDataSource, wildlifeGround, wildlifeViewRows,
} from '../src/generators/wildlifeViews';

interface Bird { state: number; x: number; y: number; z: number; yaw: number; pitch: number; roll: number; site?: number; [field: string]: unknown }
interface Call { x: number; y: number; z: number; cue: string; gain: number }
interface Player { x: number; y: number; z: number; fast: boolean; light: number; fx: number; fz: number; readonly toward: { x: number; z: number } | null }
interface Group {
  readonly birds: readonly Bird[]; readonly calls: readonly Call[]; update: (dt: number, player: Player) => void;
  guide: (player: { x: number; y: number; z: number }, x: number, z: number) => boolean;
  gather: (x: number, z: number, width: number, n: number) => number; siteVisit: (id: number) => number; release: (id: number, player: { x: number; y: number; z: number }) => void;
}
interface Place { id: string; x: number; z: number; r: number }
interface Guide { update: (dt: number, speed: number, eligible: () => boolean) => void; target: () => Place | null }
interface Lane {
  frame: (dt: number, alpha: number, tick: number, samples: readonly { previousTick: number; currentTick: number; values: ArrayLike<number> }[], displayHz: number,
    now: () => number, arrays?: readonly ArrayLike<number>[]) => boolean;
  readonly isFrozen: boolean;
}

const engine = path.dirname(enginePackagePath);
const lanePath = process.env['WS_VIEW_LANE'] ?? path.join(engine, 'src/shared/engine/script/viewLane.ts');
const laneSource = readFileSync(lanePath, 'utf8');
/** the lane carries two attributes a batch and sound records (HA16) */
const capable = laneSource.includes('readonly commands?:') && /MAX_ITEM\s*=\s*8/u.test(laneSource);
const { setTerrainHeight } = await import(path.join(engine, 'src/shared/engine/world/terrainHeight.ts')) as { setTerrainHeight: (fn: (x: number, z: number) => number) => void };
const { AmbientGroup } = await import(path.join(engine, 'src/shared/game/ambient/flock.ts')) as { AmbientGroup: new (row: unknown, perches: unknown) => Group };
const { PlaceGuide } = await import(path.join(engine, 'src/client/engine/quest/view.ts')) as { PlaceGuide: new (policy: unknown, ports: unknown) => Guide };
const { TickScheduler } = await import(path.join(engine, 'src/shared/engine/app/scheduler.ts')) as {
  TickScheduler: new () => { beginFrame: (dt: number, player: { x: number; y: number; z: number }) => void; systemDt: (system: unknown, dt: number) => number };
};
const { ViewLane } = await import(lanePath) as { ViewLane: new (bytes: Uint8Array, pages: number, rows: unknown, targets: unknown, seed?: readonly [number, number]) => Lane };

// ── the rows, perches and ground ──
const read = (url: string): Uint8Array => new Uint8Array(readFileSync(path.join('src/static', url)));
const perches = await pineAmbientPerches({ cached: async (row: { inputs: readonly string[] }, make: (files: ReadonlyMap<string, Uint8Array>) => unknown) =>
  make(new Map(row.inputs.map(url => [url, read(url)]))) } as never);
const baseLife = pageLife(perches);
type Life = typeof baseLife;
const terrain = parseBakedTerrain(readFileSync(bindings.terrain));
if (terrain === null) throw new Error('Pine terrain does not parse');
const heightLaw = bakedSamplers(terrain).heightAt;
const ground = wildlifeGround(heightLaw);
/** the module's own bilinear read of the ground grid */
function gridHeight(x: number, z: number): number {
  const g = WILDLIFE_GROUND;
  const fx = Math.max(0, Math.min(g.nx - 1, (x - g.x0) / g.step)), fz = Math.max(0, Math.min(g.nz - 1, (z - g.z0) / g.step));
  const i = Math.min(g.nx - 2, Math.floor(fx)), k = Math.min(g.nz - 2, Math.floor(fz)), u = fx - i, v = fz - k;
  const at = (a: number, b: number): number => groundHeight(ground[b * g.nx + a] ?? 0);
  return (at(i, k) * (1 - u) + at(i + 1, k) * u) * (1 - v) + (at(i, k + 1) * (1 - u) + at(i + 1, k + 1) * u) * v;
}
setTerrainHeight(gridHeight);

const SLOT_COLUMNS = 7, SCALARS = 12, COLUMNS = SCALARS + CARCASS_KINDS.length * CARCASS_SLOTS * SLOT_COLUMNS, SLOTS_ALL = CARCASS_KINDS.length * CARCASS_SLOTS;

// ── the scene: two hundred seconds of the forest ──
const FRAMES = 12_000;
const startPerches = (life: Life): { wood: { x: number; z: number }; owl: { x: number; z: number } } => ({
  wood: life.flocks.find(row => row.id === 'trunk-forager')?.perches[0] as { x: number; z: number },
  owl: life.flocks.find(row => row.id === 'sentinel')?.perches[0] as { x: number; z: number } });
/** mostly 60 fps, a slow frame every seventh (the ambient tick's credit carries) */
const frameDt = (f: number): number => f % 7 === 3 ? 1 / 40 : 1 / 60;
/** day, then night from 40 s (the owl's hours), then day again from 100 s (the woodpecker's, and the guide's) */
function nightAt(t: number): number {
  const ramp = (a: number, b: number): number => Math.max(0, Math.min(1, (t - a) / (b - a)));
  return 0.1 + 0.7 * ramp(40, 50) - 0.7 * ramp(95, 105);
}
const { wood: woodPerch, owl: owlPerch } = startPerches(baseLife);
/** the kill: a deer 30 m off the start, shot at 1 s; an elk 300 m off at 3 s (too far: the ravens never come) */
const START = { x: woodPerch.x + 35, z: woodPerch.z };
const DEER = { x: START.x + 30, z: START.z + 6 }, ELK = { x: START.x - 200, z: START.z + 230 };
/** a boar dead before the page came (never tracked), 25 m off the start */
const BOAR = { x: START.x + 15, z: START.z - 20 };
/** the walk: about the start, to the owl's snag at night, back past the kill (flushing the feeding ravens), then away */
const STOPS: { t: number; x: number; z: number; sprint?: boolean }[] = [
  { t: 0, ...START }, { t: 20, x: START.x - 10, z: START.z + 12 }, { t: 45, x: owlPerch.x + 40, z: owlPerch.z }, { t: 80, x: owlPerch.x + 15, z: owlPerch.z + 5 },
  { t: 110, x: DEER.x + 40, z: DEER.z }, { t: 135, x: DEER.x + 30, z: DEER.z }, { t: 145, x: DEER.x + 2, z: DEER.z + 1, sprint: true }, { t: 170, x: DEER.x - 30, z: DEER.z - 30 },
  { t: 210, x: START.x - 60, z: START.z - 60 },
];
function playerAt(t: number): { x: number; z: number; fx: number; fz: number; sprint: boolean } {
  let k = 0;
  while (k < STOPS.length - 2 && (STOPS[k + 1]?.t ?? 0) <= t) k++;
  const a = STOPS[k] ?? STOPS[0], b = STOPS[k + 1] ?? STOPS[0];
  if (a === undefined || b === undefined) throw new Error('no stops');
  const u = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))), dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1;
  return { x: a.x + dx * u, z: a.z + dz * u, fx: dx / d, fz: dz / d, sprint: b.sprint === true };
}

interface Body { kind: number; slot: number; at: { x: number; z: number }; killAt: number; goneAt: number; dead: boolean }
/** a hold the player starts on a body: at a time, or `afterGather` seconds after its ravens gather */
interface Harvest { body: number; t?: number; afterGather?: number }
interface Scenario { frames: number; bodies: Body[]; harvests: Harvest[] }
interface Report { frames: number; worst: number; worstGlow: number; worstSlot: number; copies: number; calls: number; guided: number; gathered: number; distant: number;
  removed: number; harvested: number; tracked: number; dimmed: number; fadedLeft: number; fadedGiveUp: number; states: Record<string, number[]> }

async function proof(life: Life, scenario: Scenario): Promise<Report> {
  const cues = wildlifeCues(life), rows = wildlifeViewRows(life);
  const entry = (id: string): (typeof life.flocks)[number] => { const out = life.flocks.find(row => row.id === id); if (out === undefined) throw new Error(`no ${id}`); return out; };
  const bytes = await compileScriptV2(readFileSync('src/behaviour/wildlife.as', 'utf8'), {
    lane: 'view', ioBytes: rows.budget.ioBytes, maximumPages: rows.budget.pages, sources: { 'wildlifeData.ts': wildlifeDataSource(life, ground) },
  });
  // the reference: the engine's groups, place guide and scheduler, wired as pageLife wires them
  const visitors = VISITOR_FLOCKS.map(id => new AmbientGroup(entry(id).row, entry(id).perches));
  const guideFlock = new AmbientGroup(entry(GUIDE_FLOCK_ID).row, []);
  const ravens = visitors[0];
  if (ravens === undefined || life.carcasses === undefined || life.guide === undefined || life.draw === null) throw new Error('Pine life is incomplete');
  const carcassRow = life.carcasses, guideRow = life.guide, glowRow = life.draw.glow;
  const pageRng = new Rng(life.seed), scheduler = new TickScheduler();
  const ambient = { id: `${life.system.id}.decisions`, phase: 'update', tick: 'fx', run: (): void => undefined };
  const seen = new Set<string>([WILDLIFE_PLACES[0]?.id ?? '']);
  let clock = 100, night = nightAt(0), fighting = 0, decisionTime = 0;
  const pos = { x: START.x, y: 0, z: START.z };
  const heard: number[][] = [];
  let guided = 0;
  // installed at the module's first frame: the schedule's first pass comes `initial` seconds after it
  let guide: Guide | null = null;
  const install = (): Guide => new PlaceGuide(guideRow.policy, {
    points: () => WILDLIFE_PLACES, discovered: (id: string) => seen.has(id), position: () => pos, time: () => clock,
    random: (lo: number, hi: number) => pageRng.range(lo, hi),
    fly: (target: Place) => {
      if (!guideFlock.guide(pos, target.x, target.z)) return false;
      const lead = guideFlock.birds[0];
      if (lead !== undefined) heard.push([0, 103, cues.indexOf(guideRow.cue), lead.x, lead.y, lead.z, guideRow.gain, 1, 0]);
      guided++; return true;
    },
  });
  const reader: Player = { x: 0, y: 0, z: 0, fast: false, light: 0, fx: 0, fz: 1, get toward() { return guide?.target() ?? null; } };
  interface Carcass { kind: number; slot: number; killT: number; comeT: number; harvestT: number; site: number; gatheredAt: number }
  const carcasses: Carcass[] = [];
  // the pools: per kind, per slot present, x, y, z, yaw, alive, ground
  const bodies = scenario.bodies.map(body => ({ ...body, at: { ...body.at } }));
  /** each body's coat dimmed and its fade, as page life left them on it */
  const dimmedBody = new Set<Body>(), fadedBody = new Set<Body>();
  const rule = (c: Carcass, present: boolean, visit: number, distance: number): { gather?: number; dim: boolean; fade: boolean; giveUp: boolean; remove: boolean } => {
    // behaviour/ambient.as's carcass rule
    if (!present) return { remove: true, dim: false, fade: false, giveUp: false };
    const out: { gather?: number; dim: boolean; fade: boolean; giveUp: boolean; remove: boolean } = { remove: false, dim: false, fade: false, giveUp: false };
    if (c.site === -1 && clock >= c.comeT) out.gather = distance > carcassRow.reach ? -2 : 1;
    const left = c.site === -2 || (c.site >= 0 && visit === 3);
    if (c.harvestT >= 0) {
      out.dim = true;
      if (left || clock - c.harvestT > carcassRow.giveUp) { out.fade = true; out.remove = true; out.giveUp = !left; }
    } else if (left && clock - c.killT > 900) out.remove = true;
    return out;
  };
  let harvestCount = 0, harvestX = 0, harvestZ = 0, harvested = 0, tracked = 0, dimmed = 0, fadedLeft = 0, fadedGiveUp = 0, worstSlot = 0;
  const pending = scenario.harvests.map(row => ({ ...row, done: false }));

  const drawn = rows.batches.map(row => ({ total: -1, matrices: new Float32Array(row.capacity * 16), lanes: new Float32Array(row.capacity * 8) }));
  const sounds: number[][] = [];
  let glow = Number.NaN;
  const bank = new Float64Array(rows.channels.length).fill(Number.NaN);
  const lane = new ViewLane(bytes, rows.budget.pages, {
    bindings: [{ handle: 1, columns: COLUMNS }], transforms: [], channels: rows.channels.length, arrays: rows.arrays.map(row => row.length),
    batches: rows.batches.map(row => ({ instances: row.capacity, capacity: row.capacity, itemSize: row.attributes.reduce((n, a) => n + a.itemSize, 0) })),
    commands: { capacity: rows.sounds.capacity, ops: [103] }, bounds: rows.bounds, targetMs: 16, fuel: rows.budget.fuel,
  }, {
    write: () => undefined, upload: () => undefined, channels: (values: Float64Array) => { glow = values[0] ?? Number.NaN; bank.set(values.subarray(0, bank.length)); },
    batch: (index: number, total: number, first: number, changed: number, matrices: Float32Array, lanes: Float32Array) => {
      const out = drawn[index]; if (out === undefined) return;
      out.total = total; out.matrices.set(matrices.subarray(0, changed * 16), first * 16); out.lanes.set(lanes.subarray(0, changed * 8), first * 8);
    },
    command: (binding: number, op: number, target: number, operands: Float64Array) => { sounds.push([binding, op, target, ...operands]); },
  });

  const values = new Float64Array(2 * COLUMNS), places = new Float32Array(rows.arrays[0]?.length ?? 4);
  const m = new Matrix4(), q = new Quaternion(), e = new Euler(), p = new Vector3(), s = new Vector3();
  let worst = 0, worstGlow = 0, calls = 0, copies = 0, gathered = 0, distant = 0, removed = 0;
  const states = new Map<string, Set<number>>();
  const mark = (name: string, state: number): void => { const set = states.get(name) ?? new Set(); set.add(state); states.set(name, set); };
  for (let f = 0; f < scenario.frames; f++) {
    const dt = frameDt(f);
    clock += dt;
    guide ??= install();
    const t = clock - 100, at = playerAt(t);
    pos.x = at.x; pos.z = at.z; pos.y = gridHeight(at.x, at.z) + 1.6;
    night = nightAt(t); fighting = t > 60 && t < 70 ? 1 : 0;
    if (t > 150) seen.add(WILDLIFE_PLACES[1]?.id ?? '');
    Object.assign(reader, { x: pos.x, y: pos.y, z: pos.z, fast: at.sprint, light: night, fx: at.fx, fz: at.fz });
    // the pools this frame, and each death the page hears (actor.died, before the page's system)
    const current = new Float64Array(COLUMNS);
    for (const body of bodies) {
      if (t >= body.goneAt) continue;
      const alive = t < body.killAt, k = SCALARS + (body.kind * CARCASS_SLOTS + body.slot) * SLOT_COLUMNS, y = gridHeight(body.at.x, body.at.z);
      current.set([1, body.at.x, y, body.at.z, 0, alive ? 1 : 0, y], k);
      if (!alive && !body.dead) { body.dead = true; carcasses.push({ kind: body.kind, slot: body.slot, killT: clock, comeT: clock + (carcassRow.arrival[0] + Math.max(0, Math.min(1, pageRng.next())) * (carcassRow.arrival[1] - carcassRow.arrival[0])), harvestT: -1, site: -1, gatheredAt: -1 }); }
    }
    // the player skins a body (pageLife's harvest hook, called by the use binding before the page's system)
    for (const row of pending) {
      const body = bodies[row.body]; if (row.done || body === undefined || t >= body.goneAt || t < body.killAt) continue;
      const c = carcasses.find(k => k.kind === body.kind && k.slot === body.slot);
      const due = row.t !== undefined ? t >= row.t : c !== undefined && c.gatheredAt >= 0 && clock >= c.gatheredAt + (row.afterGather ?? 0);
      if (!due) continue;
      row.done = true; harvested++; harvestCount++; harvestX = body.at.x; harvestZ = body.at.z;
      if (c !== undefined) { c.harvestT = clock; tracked++; }
      else carcasses.push({ kind: body.kind, slot: body.slot, killT: clock - carcassRow.untrackedAge,
        comeT: clock + (carcassRow.arrival[0] + Math.max(0, Math.min(1, pageRng.next())) * (carcassRow.arrival[1] - carcassRow.arrival[0])) * carcassRow.harvestDelay, harvestT: clock, site: -1, gatheredAt: -1 });
    }
    current.set([pos.x, pos.y, pos.z, clock, night, fighting, at.fx, at.fz, at.sprint ? 1 : 0, harvestCount, harvestX, harvestZ]);
    for (const [i, place] of WILDLIFE_PLACES.entries()) places.set([place.x, place.z, place.r, seen.has(place.id) ? 1 : 0], i * 4);
    // the page's system (pageLife.ts): the scheduler, the glow, the carcasses, the guide, the packed flocks; then the guide flock's own
    heard.length = 0;
    scheduler.beginFrame(dt, pos);
    const g = Math.max(0, Math.min(1, (night - glowRow[0]) / (glowRow[1] - glowRow[0]))), glowWant = g * g * (3 - 2 * g);
    const ambientDt = scheduler.systemDt(ambient, dt);
    decisionTime += dt;
    if (ambientDt > 0 && decisionTime >= 0.1) {
      for (let k = carcasses.length - 1; k >= 0; k--) {
        const c = carcasses[k]; if (c === undefined) continue;
        const body = bodies.find(row => row.kind === c.kind && row.slot === c.slot), present = body !== undefined && t < body.goneAt;
        const distance = body === undefined ? 0 : Math.hypot(body.at.x - pos.x, body.at.z - pos.z);
        let action = rule(c, present, ravens.siteVisit(c.site), distance);
        if (action.gather !== undefined && body !== undefined) {
          c.site = action.gather === 1 ? ravens.gather(body.at.x, body.at.z, carcassRow.bodyWidths[CARCASS_KINDS[c.kind] ?? ''] ?? carcassRow.defaultWidth,
            carcassRow.visitors[CARCASS_KINDS[c.kind] ?? ''] ?? carcassRow.defaultVisitors) : -2;
          if (c.site < 0) c.site = -2;
          if (c.site >= 0) { gathered++; c.gatheredAt = clock; } else distant++;
          action = rule(c, present, ravens.siteVisit(c.site), distance);
        }
        if (action.dim && body !== undefined && !dimmedBody.has(body)) { dimmedBody.add(body); dimmed++; }
        if (action.fade && body !== undefined && !fadedBody.has(body)) { fadedBody.add(body); if (action.giveUp) fadedGiveUp++; else fadedLeft++; }
        if (action.remove) { if (c.site >= 0) ravens.release(c.site, pos); carcasses.splice(k, 1); removed++; }
      }
      decisionTime = 0;
    }
    if (ambientDt > 0) guide.update(ambientDt, 0, () => night < 0.5 && fighting === 0);
    for (const flock of visitors) { flock.update(ambientDt, reader); for (const call of flock.calls.slice(0, 8)) heard.push([0, 103, cues.indexOf(call.cue), call.x, call.y, call.z, call.gain, 1, 0]); }
    guideFlock.update(dt, reader);

    values.copyWithin(0, COLUMNS, 2 * COLUMNS); values.set(current, COLUMNS);
    sounds.length = 0;
    expect(lane.frame(dt, 0, f + 1, [{ previousTick: f, currentTick: f + 1, values }], 60, () => 0, [places]), `frame ${String(f)}`).toBe(true);
    expect(lane.isFrozen).toBe(false);
    // each carcass slot's coat share and fade: its body's, while it lies there (1 and 0 for every other slot)
    const want = new Float64Array(2 * SLOTS_ALL);
    for (let i = 0; i < SLOTS_ALL; i++) want[i] = 1;
    for (const body of bodies) {
      if (t >= body.goneAt || t < body.killAt) continue;
      const i = body.kind * CARCASS_SLOTS + body.slot;
      if (dimmedBody.has(body)) want[i] = carcassRow.tint;
      if (fadedBody.has(body)) want[SLOTS_ALL + i] = 1;
    }
    for (let i = 0; i < 2 * SLOTS_ALL; i++) worstSlot = Math.max(worstSlot, Math.abs((want[i] ?? 0) - (bank[1 + i] ?? Number.NaN)));
    if (!(worstSlot < 1e-9)) throw new Error(`frame ${String(f)} carcass slots drifted ${String(worstSlot)}`);
    worstGlow = Math.max(worstGlow, Math.abs(glowWant - glow));

    // the wildlife draw: the visitor flocks packed in order (the library's lanes: a0..a3, kind, b1, b2, b1 > .5 or a1 < .5)
    const wantDraw: { bird: Bird; scale: number; lanes: number[] }[] = [];
    for (const [k, flock] of visitors.entries()) {
      const row = entry(VISITOR_FLOCKS[k] ?? '').row, [a, b] = row.channels;
      for (const bird of flock.birds) {
        mark(VISITOR_FLOCKS[k] ?? '', bird.state);
        if (bird.state === 0) continue;
        const v = (lane: unknown): number => typeof lane === 'number' ? lane : Number(bird[String(lane)]);
        const a1 = v(a[1]), b1 = v(b?.[1]);
        wantDraw.push({ bird, scale: row.scale, lanes: [v(a[0]), a1, v(a[2]), v(a[3]), v(b?.[0]), b1, v(b?.[2]), b1 > 0.5 || a1 < 0.5 ? 1 : 0] });
      }
    }
    const guideRowFlock = entry(GUIDE_FLOCK_ID).row, [ga, gb] = guideRowFlock.channels, guideWant: typeof wantDraw = [];
    for (const bird of guideFlock.birds) {
      mark('guide', bird.state);
      if (bird.state === 0) continue;
      const v = (lane: unknown): number => typeof lane === 'number' ? lane : Number(bird[String(lane)]);
      guideWant.push({ bird, scale: guideRowFlock.scale, lanes: [...ga.map(v), ...(gb ?? [0, 0, 0, 0]).map(v)] });
    }
    for (const [index, list] of [wantDraw, guideWant].entries()) {
      const out = drawn[index];
      expect(out?.total, `batch ${String(index)} frame ${String(f)} count`).toBe(list.length);
      for (const [i, { bird, scale, lanes }] of list.entries()) {
        q.setFromEuler(e.set(-bird.pitch, bird.yaw, bird.roll, 'YXZ'));
        m.compose(p.set(bird.x, bird.y, bird.z), q, s.setScalar(scale));
        for (let c = 0; c < 16; c++) worst = Math.max(worst, Math.abs((m.elements[c] ?? 0) - (out?.matrices[i * 16 + c] ?? 0)));
        for (let c = 0; c < 8; c++) worst = Math.max(worst, Math.abs((lanes[c] ?? 0) - (out?.lanes[i * 8 + c] ?? 0)));
        copies++;
      }
    }
    // every call, in the page's order: the guide's cue, then each packed flock's
    calls += heard.length;
    expect(sounds.length, `frame ${String(f)} calls`).toBe(heard.length);
    for (const [i, call] of heard.entries()) for (let c = 0; c < 9; c++) worst = Math.max(worst, Math.abs((call[c] ?? 0) - (sounds[i]?.[c] ?? 0)));
    if (worst >= 1e-3) throw new Error(`frame ${String(f)} drifted ${String(worst)}`);
  }
  return { frames: scenario.frames, worst, worstGlow, worstSlot, copies, calls, guided, gathered, distant, removed, harvested, tracked, dimmed, fadedLeft, fadedGiveUp,
    states: Object.fromEntries([...states].map(([k, v]) => [k, [...v].sort((a, b) => a - b)])) };
}

const reports: Record<string, Report> = {};
const writeReports = (): void => { if (process.env['WS_WILDLIFE_REPORT'] !== undefined) writeFileSync(process.env['WS_WILDLIFE_REPORT'], JSON.stringify(reports)); };

test.skipIf(!capable)('the forest wildlife module draws, calls and skins as the engine page life did, frame by frame (HA16)', async () => {
  // a deer shot at 1 s and skinned at 130 s while its ravens feed (the sprint past it flushes them at 145 s), an elk shot
  // too far for the ravens and skinned at 60 s, and a boar dead before the page came, skinned at 30 s (never tracked)
  const report = await proof(baseLife, { frames: FRAMES, bodies: [
    { kind: 0, slot: 3, at: DEER, killAt: 1, goneAt: 185, dead: false }, { kind: 2, slot: 0, at: ELK, killAt: 3, goneAt: Infinity, dead: false },
    { kind: 1, slot: 5, at: BOAR, killAt: -1000, goneAt: Infinity, dead: true },
  ], harvests: [{ body: 2, t: 30 }, { body: 1, t: 60 }, { body: 0, t: 130 }] });
  reports['forest'] = report; writeReports();
  const { worst, worstGlow, worstSlot, gathered, distant, removed, guided, calls } = report;
  const states = new Map(Object.entries(report.states).map(([k, v]) => [k, new Set(v)]));
  // f32 matrices a few hundred metres out: the module and the engine law agree to a millimetre
  expect(worst).toBeLessThan(1e-3);
  expect(worstGlow).toBeLessThan(1e-9);
  expect(worstSlot).toBeLessThan(1e-9);
  // three skinned: the deer and elk tracked, the boar tracked by its harvest; each dims, and each fades as its ravens leave
  expect(report.harvested).toBe(3);
  expect(report.tracked).toBe(2);
  expect(report.dimmed).toBe(3);
  expect(report.fadedLeft).toBe(3);
  expect(report.fadedGiveUp).toBe(0);
  // the run exercised what page life does: two gathered carcasses (circling, feeding, flushed), a kill too far for the
  // ravens, the skinned carcasses' removals, both guide passes, the owl's night visit and the woodpecker's day one, and their calls
  expect(gathered).toBe(2);
  expect(distant).toBe(1);
  expect(removed).toBe(3);
  expect(guided).toBe(2);
  expect(states.get('scavengers')).toEqual(new Set([0, 7, 8, 9]));
  expect(states.get('sentinel')?.has(10)).toBe(true);
  expect(states.get('trunk-forager')?.has(10)).toBe(true);
  expect(calls).toBeGreaterThan(10);
});

test.skipIf(!capable)('a skinned carcass its ravens are still at fades when the page gives up on them (HA16)', async () => {
  // the same forest with a 12 s give-up: the deer is skinned 2 s after its ravens gather, and they are still there
  const life: Life = { ...baseLife, carcasses: baseLife.carcasses === undefined ? undefined : { ...baseLife.carcasses, giveUp: 12 } };
  const report = await proof(life, { frames: 5_000, bodies: [{ kind: 0, slot: 3, at: DEER, killAt: 1, goneAt: Infinity, dead: false }],
    harvests: [{ body: 0, afterGather: 2 }] });
  reports['give-up'] = report; writeReports();
  expect(report.worst).toBeLessThan(1e-3);
  expect(report.worstSlot).toBeLessThan(1e-9);
  expect(report.gathered).toBe(1);
  expect(report.harvested).toBe(1);
  expect(report.dimmed).toBe(1);
  expect(report.fadedGiveUp).toBe(1);
  expect(report.fadedLeft).toBe(0);
  expect(report.removed).toBe(1);
});

test('the wildlife ground grid stays on the forest height law', () => {
  const g = WILDLIFE_GROUND;
  let worst = 0;
  for (let k = 0; k < 400; k++) {
    const x = g.x0 + 8 + ((k * 37) % 97) / 97 * (g.nx - 3) * g.step, z = g.z0 + 8 + ((k * 61) % 89) / 89 * (g.nz - 3) * g.step;
    worst = Math.max(worst, Math.abs(gridHeight(x, z) - heightLaw(x, z)));
  }
  // every post of the bake, to the centimetre: the birds stand where the forest's ground is
  expect(worst).toBeLessThan(0.01);
});
