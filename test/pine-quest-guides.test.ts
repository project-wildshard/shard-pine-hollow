// HOST-AUDIT HA19 (Wave 2): what quest.views drew beside its views, as generic rows, played as the old host played them.
// - The stag lead's walk: behaviour/stag.as (the life guest's `lead` signal, run through the engine's return program as
//   the chapter projected it) decides exactly as the engine's guide walk (shared/game/quest/guideWalk.ts) over the
//   `stag` guide row this repo writes, decision for decision, over random walks along the road at dusk.
// - The puffs: behaviour/questViews.as, run through the engine's view lane with the page's moment arrays, shows, places,
//   sizes and fades each sphere as the engine's `DomePuffs` did when quest.views burst the same moments, frame by frame.
// The guide walk is engine `plan/w2-pine`: WS_ENGINE_SRC names that engine's source tree before the installed engine has it.
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from 'vitest';
import { Group } from 'three';
import { enginePackagePath } from '@wildshard/sdk/headless';
import { compileReturnProjectionV2 } from '@wildshard/sdk/returnProjectionV2';
import { compileScriptV2 } from '@wildshard/sdk/compileScriptV2';
import { ReturnProgram } from '@wildshard/sdk/internal/engine/game/population/returnProgram';
import { Scope } from '@wildshard/sdk/headless/app/scope';
import { Rng } from '@wildshard/format/seededRng';
import { returnGuest, returnRegistries } from '../src/generators/returnPrograms';
import { GUIDE_HEAD, MOMENT_ENTRIES, questViewProgram, questViewsDataSource, type QuestPuffs } from '../src/generators/questViewRows';
import { journalCompendium, pineStagGuide } from '../src/generators/viewPrograms';
import { PINE_QUEST_RUNTIME } from '../src/generators/questRuntime';
import { POOL_LEVEL } from '../src/generators/geographyRows';
import story from '../src/data/forestStory.json' with { type: 'json' };
import waterLook from '../src/data/waterLook.json' with { type: 'json' };
import lead from '../src/data/questLead.json' with { type: 'json' };

const engine = path.dirname(enginePackagePath), source = process.env['WS_ENGINE_SRC'] ?? path.join(engine, 'src');
const walkPath = path.join(source, 'shared/game/quest/guideWalk.ts');
const walking = existsSync(walkPath);
const report = (row: unknown): void => { const out = process.env['WS_GUIDE_REPORT']; if (out !== undefined) appendFileSync(out, `${JSON.stringify(row)}\n`); };

test('the stag guide is the lead: its walk, actor, gate and moments are the lead page\'s and the decision\'s (HA19)', () => {
  const guide = pineStagGuide(), page = PINE_QUEST_RUNTIME.leadPage;
  expect(guide).toMatchObject({ id: 'stag', quest: 'wardens-hollow', step: 'stag', when: { world: { night: true } }, species: 'pine.creature.deer', variant: page.actor.variant,
    path: lead.path, first: lead.first, near: lead.near, past: lead.past, trot: lead.trot, gone: lead.gone, motion: page.motion, sound: page.sound });
  expect(guide.appear).toEqual({ toast: 'On the west road, something pale is standing very still' });
  expect(guide.done).toEqual({ sets: ['followed:stag'], toast: 'The stag is gone. Ahead, the standing stones, and the fog between them' });
  expect(journalCompendium([{ id: 'journal', event: 'journal' }, { id: 'other' }])).toEqual([{ id: 'journal', event: 'journal', compendium: { id: 'pine.journal', reached: 'seen' } }, { id: 'other' }]);
});

test.runIf(walking)('stag.as decides as the engine\'s guide walk over the stag guide row, decision for decision (HA19)', async () => {
  const { guideStep } = await import(walkPath) as { guideStep: (row: unknown, walk: { i: number; mode: number; elapsed: number }, on: boolean, dt: number,
    player: { x: number; z: number }, at: { x: number; z: number }) => number };
  const life = returnGuest('life');
  const built = await compileReturnProjectionV2(life.row, returnRegistries(life.row), new Map(life.sources.map(name => [name, readFileSync(`src/${name}`, 'utf8')])), { asLineCeiling: 2130 });
  const owner = new Scope('pine.guide-parity'), artifact = built.program.v2.artifact;
  ReturnProgram.lendModules(owner, new Map([[artifact.hash, built.binary]]), [{ id: built.program.script.id, module: built.program.script.module, side: 'sim',
    abi: 2, lane: 'project', pages: artifact.pages, ioBytes: artifact.ioBytes, compilerRevision: artifact.compilerRevision, admissionRevision: artifact.admissionRevision }]);
  const program = ReturnProgram.page(built.program, owner), guide = pineStagGuide(), rng = new Rng(19);
  const fields = Object.values(life.row.fields), events = [0, 0, 0, 0, 0, 0];
  let decisions = 0;
  for (let trial = 0; trial < 120; trial++) {
    // the projection's state (the page's continuation) and the walk's, from the same start
    const walk = { i: 0, mode: 0, elapsed: 0 }, state = { i: 0, mode: 0, elapsed: 0 };
    let px = guide.path[0]?.[0] ?? 0, pz = (guide.path[0]?.[1] ?? 0) - 40 - rng.range(0, 60), step = 1, night = rng.range(0.3, 0.9);
    for (let n = 0; n < 500; n++) {
      // the player walks toward the stag's point (or wanders), the night drifts across half, the step comes and goes
      const point = guide.path[Math.min(walk.i + (rng.chance(0.7) ? 1 : 0), guide.path.length - 1)] ?? [0, 0];
      const speed = rng.range(0, 1.4), toward = Math.atan2(point[0] - px, point[1] - pz) + rng.range(-0.8, 0.8);
      px += Math.sin(toward) * speed; pz += Math.cos(toward) * speed;
      if (rng.chance(0.01)) step = 1 - step;
      night = Math.min(1, Math.max(0, night + rng.range(-0.04, 0.04)));
      const dt = rng.chance(0.9) ? rng.range(0.1, 0.12) : rng.range(0.1, 0.6);
      const standing = guide.path[walk.i] ?? [0, 0], at = rng.chance(0.5) ? { x: standing[0], z: standing[1] } : { x: standing[0] + rng.range(-3, 3), z: standing[1] + rng.range(-3, 3) };
      const observed: Record<string, number> = Object.fromEntries(fields.map(field => [field, 0]));
      Object.assign(observed, state, { begin: 0, dt, night, leadStep: step, playerX: px, playerZ: pz, atX: at.x, atZ: at.z });
      const out = program.project('lead', observed);
      const event = guideStep(guide, walk, step !== 0 && night > 0.5, dt, { x: px, z: pz }, at);
      expect({ i: out['i'], mode: out['mode'], elapsed: out['elapsed'], event: out['event'] }, `trial ${String(trial)} decision ${String(n)}`).toEqual({ ...walk, event });
      expect([out['leadAppear'], out['leadDone']]).toEqual([event === 1 ? 1 : 0, event === 5 ? 1 : 0]);
      state.i = walk.i; state.mode = walk.mode; state.elapsed = walk.elapsed;
      events[event] = (events[event] ?? 0) + 1; decisions++;
    }
  }
  report({ decisions, events });
  // every event the walk raises was raised and agreed: stands, stands again, fades, cancelled, done
  for (const event of [1, 2, 3, 4, 5]) expect(events[event], `event ${String(event)}`).toBeGreaterThan(0);
  owner.dispose();
}, 600_000);

interface Sphere { readonly visible: boolean; readonly position: { x: number; y: number; z: number }; readonly scale: { x: number }; readonly material: { uniforms: Record<string, { value: number }> } }
interface Puffs {
  burst: (at: { x: number; y: number; z: number }, r0: number, r1: number, life: number, a: number) => void; update: (dt: number, t: number) => void }
interface Lane { frame: (dt: number, alpha: number, tick: number, samples: readonly { previousTick: number; currentTick: number; values: ArrayLike<number> }[], displayHz: number,
  now: () => number, arrays?: readonly ArrayLike<number>[]) => boolean; readonly isFrozen: boolean }

test('the quest views module bursts, swells, fades and parks its puffs as the engine\'s DomePuffs did, frame by frame (HA19)', async () => {
  const { DomePuffs } = await import(path.join(source, 'client/engine/fx/groundFx.ts')) as { DomePuffs: new (parent: unknown, color: unknown, count: number) => Puffs & { dispose: () => void } };
  const { ViewLane } = await import(path.join(source, 'shared/engine/script/viewLane.ts')) as { ViewLane: new (bytes: Uint8Array, pages: number, rows: unknown, targets: unknown) => Lane };
  const pool = waterLook.surfaces.pool, t0 = pool.transition, views = { wheel: story.wheel, pool: { level: { look: pool.look, param: 'level' }, fade: { look: waterLook.surfaces.trickle.look, param: 'fade' } } };
  const puffs: QuestPuffs = { lead: PINE_QUEST_RUNTIME.leadPage.puffs, spawns: PINE_QUEST_RUNTIME.spawns.puffs };
  const rows = questViewProgram(views, POOL_LEVEL, puffs), arrays = rows.arrays ?? [], spheres = rows.transforms.length;
  const bytes = await compileScriptV2(readFileSync('src/behaviour/questViews.as', 'utf8'), { lane: 'view', ioBytes: rows.budget.ioBytes, maximumPages: rows.budget.pages,
    sources: { 'questViewsData.ts': questViewsDataSource(views, { ...t0, reveal: [t0.reveal[0] ?? 0, t0.reveal[1] ?? 1] }, puffs) } });
  const matrices = new Map<number, number[]>();
  let landed: number[] = [];
  const lane = new ViewLane(bytes, rows.budget.pages, { bindings: [{ handle: 1, columns: rows.samples.length }],
    transforms: rows.transforms.map((_, output) => ({ binding: 0, output, element: 0 })), channels: rows.channels.length, arrays: arrays.map(row => row.length),
    bounds: rows.bounds, targetMs: 16, fuel: rows.budget.fuel }, { write: (index: number, matrix: ArrayLike<number>) => { matrices.set(index, Array.from(matrix)); }, upload: () => undefined,
    channels: (values: Float64Array) => { landed = [...values]; } });
  // the old host's two pools, burst as quest.views burst them (generators/questRuntime.ts's lead and spawn pages)
  // each pool's spheres are its parent's children, in burst order
  const leadParent = new Group(), spawnParent = new Group(), lead = new DomePuffs(leadParent, 0xffffff, puffs.lead.count), spawn = new DomePuffs(spawnParent, 0xffffff, puffs.spawns.count);
  // the page's moments as the engine's PageMoments writes them: the head, the count, the ring (moment n in entry n % entries)
  const guideMoments: [number, number, number, number][] = [], spawnMoments: [number, number, number, number][] = [];
  const write = (moments: readonly (readonly number[])[], head: number): Float64Array => {
    const out = new Float64Array(head + 1 + 4 * MOMENT_ENTRIES); out[head] = moments.length;
    for (let n = Math.max(0, moments.length - MOMENT_ENTRIES); n < moments.length; n++) out.set(moments[n] ?? [], head + 1 + (n % MOMENT_ENTRIES) * 4);
    return out;
  };
  const rng = new Rng(23), values = new Float64Array(2 * rows.samples.length);
  let t = 37.25, worstPlace = 0, shownFrames = 0, bursts = 0;
  const f32 = Math.fround;
  for (let f = 0; f < 60 * 120; f++) {
    const dt = rng.chance(0.95) ? 1 / 60 : rng.range(0.001, 0.1); t += dt;
    // the old frame: both pools update, then this frame's moments burst
    lead.update(dt, t); spawn.update(dt, t);
    const fresh = rng.chance(0.04) ? rng.int(1, 3) : 0;
    for (let k = 0; k < fresh; k++) {
      const x = rng.range(-300, 300), y = rng.range(-5, 40), z = rng.range(-300, 300), guide = rng.chance(0.5), kind = rng.chance(0.5) ? 1 : 2;
      if (guide) { guideMoments.push([kind, x, y, z]); lead.burst({ x, y: y + puffs.lead.height, z }, ...(kind === 1 ? puffs.lead.appear : puffs.lead.fade) as [number, number, number, number]); }
      else { spawnMoments.push([1, x, y, z]); spawn.burst({ x, y: y + puffs.spawns.height, z }, ...puffs.spawns.burst as [number, number, number, number]); }
      bursts++;
    }
    values.copyWithin(0, rows.samples.length, 2 * rows.samples.length); values.set([0, t0.full, t], rows.samples.length);
    matrices.clear();
    expect(lane.frame(dt, 0, f + 1, [{ previousTick: f, currentTick: f + 1, values }], 60, () => 0, [write(guideMoments, GUIDE_HEAD), write(spawnMoments, 0)])).toBe(true);
    expect(lane.isFrozen).toBe(false);
    const meshes = [...leadParent.children, ...spawnParent.children] as unknown as readonly Sphere[];
    expect(meshes.length).toBe(spheres);
    for (const [i, mesh] of meshes.entries()) {
      const channel = 4 + i * 3, uniforms = mesh.material.uniforms;
      expect([landed[channel], landed[channel + 1], landed[channel + 2]], `frame ${String(f)} sphere ${String(i)}`).toEqual([mesh.visible ? 1 : 0, uniforms['uAlpha']?.value, uniforms['uTime']?.value]);
      const matrix = matrices.get(i);
      expect(matrix !== undefined, `frame ${String(f)} sphere ${String(i)} placed`).toBe(mesh.visible);
      if (matrix === undefined) continue;
      shownFrames++;
      // the drawn matrix is f32: the old mesh's place and radius as the renderer took them
      const r = f32(mesh.scale.x);
      expect([matrix[0], matrix[5], matrix[10], matrix[15]]).toEqual([r, r, r, 1]);
      worstPlace = Math.max(worstPlace, Math.abs((matrix[12] ?? 0) - f32(mesh.position.x)), Math.abs((matrix[13] ?? 0) - f32(mesh.position.y)), Math.abs((matrix[14] ?? 0) - f32(mesh.position.z)));
    }
  }
  report({ bursts, shownFrames, worstPlace });
  expect(bursts).toBeGreaterThan(200); expect(shownFrames).toBeGreaterThan(1000);
  // the page's moments are f32 (a view array) and the module raises the f32 place by the pool's height: within one f32
  // step of the old f64 place as the renderer took it (an island's metres: a few hundredths of a millimetre)
  expect(worstPlace).toBeLessThan(1e-4);
  lead.dispose(); spawn.dispose();
}, 600_000);
