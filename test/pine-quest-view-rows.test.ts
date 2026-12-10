// HOST-AUDIT HA16: the quest page's secret and pool level as generic rows (src/generators/questViewRows.ts) must play as the
// engine's quest views did. The secret: the region trigger with its height band holds exactly where behaviour/life.as's
// `secret` projection accepted, over a dense sweep around the log. The pool: the creek's driven live level stands where
// the engine's own `WaterSurface` transition stood, frame by frame, through the sluice opening, a load with it open and
// a close mid-way. The wheel and the pool's look: behaviour/questViews.as, run through the engine's view lane, lands the
// wheel's speed and the pool look's level and fade the quest views set, every frame of the same walk. The driven half
// needs an engine that reads stream `drivers` (engine main past 98b869d92); WS_ENGINE_SRC names an engine source tree to
// run it before the installed engine has it.
import { existsSync, readFileSync } from 'node:fs';
import path, { resolve } from 'node:path';
import { expect, test } from 'vitest';
import { enginePackagePath } from '@wildshard/sdk/headless';
import { createProjectGeneration } from '@wildshard/sdk/projectGeneration';
import { hashImmutableBytes } from '@wildshard/sdk/immutable';
import { readPineSources } from '../src/generators/programSources';
import { pineQuestSites } from '../src/generators/bake-timber-scenes.mjs';
import { POOL_LEVEL } from '../src/generators/geographyRows';
import { BEAVER_POOL } from '../src/generators/layout';
import { SECRET_FLOOR, SECRET_REACH, hollowSecretTrigger, poolLevelDrivers, questViewProgram, questViewsDataSource } from '../src/generators/questViewRows';
import { compileScriptV2 } from '@wildshard/sdk/compileScriptV2';
import story from '../src/data/forestStory.json' with { type: 'json' };
import waterLook from '../src/data/waterLook.json' with { type: 'json' };

const engine = path.dirname(enginePackagePath), source = process.env['WS_ENGINE_SRC'] ?? path.join(engine, 'src');
const declaredPath = path.join(source, 'shared/engine/world/water/declared.ts');
const driving = existsSync(declaredPath) && readFileSync(declaredPath, 'utf8').includes('streamDrivers');
const { WaterSurface } = await import(path.join(engine, 'src/client/game/systems/looks/waterSurface.ts')) as {
  WaterSurface: new (row: unknown, look: object) => { level: number; readonly reveal: number; setLowered: (lowered: boolean, instant?: boolean) => void; update: (dt: number) => void } };
interface Lane { frame: (dt: number, alpha: number, tick: number, samples: readonly { previousTick: number; currentTick: number; values: ArrayLike<number> }[], displayHz: number, now: () => number) => boolean; readonly isFrozen: boolean }
const { ViewLane } = await import(path.join(source, 'shared/engine/script/viewLane.ts')) as { ViewLane: new (bytes: Uint8Array, pages: number, rows: unknown, targets: unknown) => Lane };

const sources = await readPineSources(createProjectGeneration(resolve('src'), hashImmutableBytes(new TextEncoder().encode('pine-quest-view-rows')),
  new Map(), undefined, [{ prefix: '/assets/', directory: resolve('src/static/assets') }]));
const hollow = pineQuestSites(sources).hollow;

test('the hollow log\'s region trigger holds exactly where the life.as secret accepted (HA16)', () => {
  const mid = [hollow.mid[0], hollow.mid[1], hollow.mid[2]] as const, floorY = hollow.floorY;
  const trigger = hollowSecretTrigger({ mid, floorY }, story.secret);
  expect(trigger).toMatchObject({ kind: 'region', flag: 'secret:log', x: mid[0], z: mid[2], toast: story.secret.text });
  // behaviour/life.as: dx, dy (the floor's step from the middle), dz within 2.2 m and the feet within 0.8 m of the floor
  const old = (x: number, y: number, z: number): boolean => {
    const dx = x - mid[0], dy = floorY - mid[1], dz = z - mid[2];
    return dx * dx + dy * dy + dz * dz < SECRET_REACH * SECRET_REACH && Math.abs(y - floorY) < SECRET_FLOOR;
  };
  // the engine's region trigger (quest/declared watch) and its world height band (server questWorld inBand)
  const band = trigger.when.world.height;
  const next = (x: number, y: number, z: number): boolean => Math.hypot(x - trigger.x, z - trigger.z) < trigger.radius && y >= band.min && y <= band.max;
  let inside = 0, disagree = 0;
  for (let i = -40; i <= 40; i++) for (let k = -40; k <= 40; k++) for (let j = -12; j <= 12; j++) {
    // off the grid's lattice so no sample sits on the disc's or band's edge, where only `<` and `<=` differ
    const x = mid[0] + i * 0.0731 + 0.0013, z = mid[2] + k * 0.0731 + 0.0017, y = floorY + j * 0.0911 + 0.0007;
    const was = old(x, y, z); if (was) inside++;
    if (was !== next(x, y, z)) disagree++;
  }
  if (process.env['WS_QUEST_VIEW_REPORT'] !== undefined) console.log(JSON.stringify({ inside, disagree, radius: trigger.radius }));
  expect(inside).toBeGreaterThan(1000);
  expect(disagree).toBe(0);
});

test('the creek\'s driven pool level stands where the engine\'s WaterSurface transition stood, frame by frame (HA16)', async () => {
  const pool = waterLook.surfaces.pool, t = pool.transition;
  // the creek's rest pool level is the transition's full level, so the driver starts where the surface did
  expect(BEAVER_POOL.full).toBe(t.full);
  const drivers = poolLevelDrivers(POOL_LEVEL, 'open:dam-sluice', t);
  expect(drivers[POOL_LEVEL]?.states.map(state => state.level)).toEqual([t.full, t.lowered]);
  if (!driving) return;
  const { declaredWaterBody } = await import(declaredPath) as { declaredWaterBody: (row: unknown, clock: unknown) => { liveLevel?: (name: string) => number | undefined } };
  const creek = (flags: Set<string>, clock: { t: number }) => declaredWaterBody({ id: 'creek', kind: 'stream', width: 4, levels: { [POOL_LEVEL]: t.full },
    points: [{ x: 0, z: 0, level: -4, under: POOL_LEVEL }, { x: 10, z: 0, level: -4, under: POOL_LEVEL }], drivers }, { seconds: () => clock.t, flags: (flag: string) => flags.has(flag) });
  const dt = 1 / 60;
  // a walk of the flag: shut 2 s, open (the sluice lifts) for 5 s, shut 3 s (mid-way back), open for 12 s
  const timeline = (frame: number): boolean => { const s = frame * dt; return (s >= 2 && s < 7) || s >= 10; };
  let worst = 0;
  for (const startOpen of [false, true]) {
    const surface = new WaterSurface(pool, {}), flags = new Set<string>(), clock = { t: 0 }, body = creek(flags, clock);
    // the old page stood the surface at its saved state at once (setLowered(flag, true)); a load with the sluice open
    if (startOpen) flags.add('open:dam-sluice');
    surface.setLowered(startOpen, true);
    expect(body.liveLevel?.(POOL_LEVEL)).toBeCloseTo(surface.level, 9);
    for (let f = 0; f < 22 * 60; f++) {
      const open = startOpen || timeline(f);
      if (open) flags.add('open:dam-sluice'); else flags.delete('open:dam-sluice');
      // the old views: setLowered(flag) then update(dt) each frame; the driver reads its flags on the water clock
      surface.setLowered(open); surface.update(dt); clock.t += dt;
      worst = Math.max(worst, Math.abs((body.liveLevel?.(POOL_LEVEL) ?? Number.NaN) - surface.level));
    }
  }
  if (process.env['WS_QUEST_VIEW_REPORT'] !== undefined) console.log(JSON.stringify({ worst, driving }));
  // one frame's lag at most where a move turns: the surface moves on the frame its flag changes, the driver from then
  expect(worst).toBeLessThan(5e-3);
});

test('the quest views module lands the wheel and the pool look as the engine\'s quest views set them, frame by frame (HA16)', async () => {
  const pool = waterLook.surfaces.pool, t = pool.transition, views = { wheel: story.wheel, pool: { level: { look: pool.look, param: 'level' }, fade: { look: waterLook.surfaces.trickle.look, param: 'fade' } } };
  const rows = questViewProgram(views, POOL_LEVEL);
  const bytes = await compileScriptV2(readFileSync('src/behaviour/questViews.as', 'utf8'), { lane: 'view', ioBytes: rows.budget.ioBytes, maximumPages: rows.budget.pages,
    sources: { 'questViewsData.ts': questViewsDataSource(views, { ...t, reveal: [t.reveal[0] ?? 0, t.reveal[1] ?? 1] }) } });
  let landed: number[] = [];
  const lane = new ViewLane(bytes, rows.budget.pages, { bindings: [{ handle: 1, columns: rows.samples.length }], transforms: [], channels: rows.channels.length,
    bounds: rows.bounds, targetMs: 16, fuel: rows.budget.fuel }, { write: () => undefined, upload: () => undefined, channels: (values: Float64Array) => { landed = [...values]; } });
  const surface = new WaterSurface(pool, {}), dt = 1 / 60, values = new Float64Array(4);
  let worst = 0, turning = 0, shown = 0;
  for (let f = 0; f < 30 * 60; f++) {
    const s = f * dt, open = (s >= 2 && s < 7) || s >= 10, errand = s >= 4 && s < 20;
    surface.setLowered(open); surface.update(dt);
    // the old views' writes this frame: the wheel's speed, the still surface's level and the trickle's fade
    const want = [errand ? story.wheel.speed : 0, surface.level, surface.reveal];
    values.copyWithin(0, 2, 4); values.set([errand ? 1 : 0, surface.level], 2);
    expect(lane.frame(dt, 0, f + 1, [{ previousTick: f, currentTick: f + 1, values }], 60, () => 0)).toBe(true);
    expect(lane.isFrozen).toBe(false);
    for (let c = 0; c < 3; c++) worst = Math.max(worst, Math.abs((landed[c] ?? Number.NaN) - (want[c] ?? 0)));
    if (Math.abs(surface.reveal - 0.001) > 1e-6) expect(landed[3], `trickle shown at frame ${String(f)}`).toBe(surface.reveal > 0.001 ? 1 : 0);
    if (landed[3] === 1) shown++;
    if (want[0] !== 0) turning++;
  }
  if (process.env['WS_QUEST_VIEW_REPORT'] !== undefined) console.log(JSON.stringify({ views: worst, turning }));
  expect(turning).toBeGreaterThan(0);
  // the trickle shows (the gate open) and hides again (shut): it is the quest views' own `trickle.visible`
  expect(shown).toBeGreaterThan(0); expect(shown).toBeLessThan(30 * 60);
  // the fade is read back from the level on its curve: f64 throughout, so it agrees to well under a thousandth
  expect(worst).toBeLessThan(1e-6);
});
