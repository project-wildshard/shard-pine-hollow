// HOST-AUDIT HA16: the skinning beat moves in the forest's own view module (behaviour/skinning.as) and must move the
// camera and sound as the engine's page-life beat did. This compiles the module and runs it through a view lane frame
// by frame beside the old beat: page life's updateBeat (engine client/game/population/pageLife.ts), transcribed line
// for line, kicking the engine's own CameraFX, over the same harvest row, the same frames (uneven, with long ones), a
// moving, looking player, hit-stops (the frame's dt slowed, the camera effects on real time) and four holds (one started again mid-hold). Each frame the camera's pitch, height and roll
// and the cuts heard must agree. The engine's timed hold (its elapsed time, what the `harvest` value lends) is its own
// law: elapsed grows by the frame's dt from the start and the hold ends at `seconds`. The view lane that lands sound
// records is the HA16 engine lane; WS_VIEW_LANE names one before the installed engine has it.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from 'vitest';
import { PerspectiveCamera } from 'three';
import { compileScriptV2 } from '@wildshard/sdk/compileScriptV2';
import { enginePackagePath } from '@wildshard/sdk/headless';
import { PAGE_LIFE } from '../src/generators/pageLife';
import { skinningBeat, skinningDataSource, skinningHarvestTime, skinningViewRows } from '../src/generators/skinningViews';

interface Lane {
  frame: (dt: number, alpha: number, tick: number, samples: readonly { previousTick: number; currentTick: number; values: ArrayLike<number> }[], displayHz: number,
    now: () => number) => boolean;
}
interface Fx { kick: (pitchDeg: number, rollDeg: number) => void }

const engine = path.dirname(enginePackagePath);
const lanePath = process.env['WS_VIEW_LANE'] ?? path.join(engine, 'src/shared/engine/script/viewLane.ts');
const engineSrc = path.resolve(path.dirname(lanePath), '../../..');
const capable = readFileSync(lanePath, 'utf8').includes('readonly commands?:');
const { ViewLane } = await import(lanePath) as { ViewLane: new (bytes: Uint8Array, pages: number, rows: unknown, targets: unknown) => Lane };
const { CameraFX } = await import(path.join(engineSrc, 'client/engine/player/CameraFX.ts')) as { CameraFX: { for: (game: unknown) => Fx } };
const { worldTime } = await import(path.join(engineSrc, 'shared/engine/core/time.ts')) as { worldTime: { realDt: number } };

const life = PAGE_LIFE, beat = skinningBeat(life), rows = skinningViewRows(life);
const COLUMNS = rows.samples.length;

/** the frames: mostly 60 Hz with jitter, a 144 Hz stretch, and long hitches */
function frames(): number[] {
  const out: number[] = [];
  let s = 7;
  const next = (): number => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  for (let i = 0; i < 1400; i++) out.push(i % 97 === 13 ? 0.12 : i > 600 && i < 800 ? 1 / 144 : (1 / 60) * (0.8 + 0.4 * next()));
  return out;
}
/** the hit-stop on each frame (the frame's dt is its real delta times this): stops of a few frames, some on a cut */
function stops(): number[] { return frames().map((_, i) => (i % 113 < 4 ? 0.05 : i >= 1040 && i < 1046 ? 0.2 : 1)); }

test.skipIf(!capable)('the skinning module kneels, tips, cuts and kicks as the engine page-life beat did, frame by frame (HA16)', async () => {
  const bytes = await compileScriptV2(readFileSync('src/behaviour/skinning.as', 'utf8'), {
    lane: 'view', ioBytes: rows.budget.ioBytes, maximumPages: rows.budget.pages, sources: { 'skinningData.ts': skinningDataSource(life) },
  });
  // ── the old world: a camera the player rewrites each frame, the engine's camera effects, page life's beat ──
  const cam = new PerspectiveCamera();
  const updates: ((dt: number, t: number) => void)[] = [];
  const fx = CameraFX.for({ camera: cam, playerScope: { disposed: false, onDispose: () => undefined }, onPlayerUpdate: (fn: (dt: number, t: number) => void) => { updates.push(fn); } });
  const heardOld: number[][] = [];
  let beatT = -1, carcass: { x: number; y: number; z: number } | null = null, cutsDone = 0;
  let addPitch = 0, addY = 0, lastRx = Number.NaN, lastPy = Number.NaN;
  const envelope = (t: number): number => {
    if (t <= 0 || t >= beat.len) return 0; const ease = (u: number): number => u * u * (3 - 2 * u);
    if (t < beat.kneelIn) return ease(t / beat.kneelIn); if (t > beat.rise) return ease(1 - (t - beat.rise) / (beat.len - beat.rise)); return 1;
  };
  const harvestOld = (body: { x: number; y: number; z: number }): void => { beatT = 0; carcass = body; cutsDone = 0; };
  const updateBeat = (dt: number, f: number): void => {
    if (cam.rotation.x === lastRx && cam.position.y === lastPy) { cam.rotation.x -= addPitch; cam.position.y -= addY; }
    addPitch = 0; addY = 0;
    if (beatT < 0) { lastRx = Number.NaN; lastPy = Number.NaN; return; }
    beatT += dt;
    const env = envelope(beatT);
    let tip = beat.camera.defaultPitch;
    if (carcass !== null) {
      const a = carcass, dx = a.x - cam.position.x, dz = a.z - cam.position.z, dy = a.y + beat.camera.targetY - (cam.position.y - beat.camera.down);
      const want = Math.atan2(dy, Math.hypot(dx, dz));
      tip = Math.min(beat.camera.maxPitch, Math.max(0, -(want - cam.rotation.x)));
    }
    addPitch = -tip * env; addY = -beat.camera.down * env;
    const cut = beat.cuts[cutsDone];
    if (cut !== undefined && beatT >= cut) {
      cutsDone++;
      heardOld.push([f, cutsDone % 2 === 1 ? 0 : 1, beat.gain]);
      fx.kick(beat.kick[0], cutsDone % 2 === 0 ? beat.kick[1] : -beat.kick[1]);
    }
    if (beatT >= beat.len) { beatT = -1; carcass = null; }
    cam.rotation.x += addPitch; cam.position.y += addY;
    lastRx = cam.rotation.x; lastPy = cam.position.y;
  };

  // ── the new world: the engine's hold as its `harvest` value, the module through a view lane ──
  const heardNew: number[][] = [];
  let landed = new Float64Array(3), frame = 0;
  const lane = new ViewLane(bytes, rows.budget.pages, {
    bindings: [{ handle: 1, columns: COLUMNS }], transforms: [], channels: rows.channels.length, arrays: [],
    commands: { capacity: rows.sounds.capacity, ops: [103] }, bounds: rows.bounds, targetMs: 16, fuel: rows.budget.fuel,
  }, {
    write: () => undefined, upload: () => undefined, channels: (values: Float64Array) => { landed = values.slice(0, 3); },
    command: (_binding: number, op: number, cue: number, operands: Float64Array) => {
      expect(op).toBe(103); expect([operands[0], operands[1], operands[2], operands[4]]).toEqual([0, 0, 0, 0]);
      heardNew.push([frame, cue, operands[3] ?? Number.NaN]);
    },
  });
  let active = false, elapsed = 0, count = 0, body = { x: 0, y: 0, z: 0 };
  const values = new Float64Array(2 * COLUMNS);

  // the holds: on a deer below the player, on a hillside elk above, one started again mid-hold, one at the end
  const holds = new Map<number, { x: number; y: number; z: number }>([[40, { x: 2, y: -0.4, z: 1.2 }], [260, { x: -1.4, y: 0.6, z: -0.8 }],
    [300, { x: -1.2, y: 0.5, z: -1.1 }], [700, { x: 0.6, y: 0.1, z: 2.4 }], [1200, { x: 1.1, y: -0.2, z: -1.6 }]]);
  let t = 0, worst = 0, sounded = 0, peakTip = 0;
  const scales = stops();
  for (const [f, realDt] of frames().entries()) {
    const dt = realDt * (scales[f] ?? 1);
    frame = f; t += dt;
    // the player stands, sways and looks about
    const px = Math.sin(t * 0.3) * 0.2, pz = Math.cos(t * 0.21) * 0.15, eye = 1.62 + Math.sin(t * 2.1) * 0.01, look = -0.15 + Math.sin(t * 0.7) * 0.35;
    const at = holds.get(f);
    if (at !== undefined) {
      const carcassAt = { x: px + at.x, y: at.y, z: pz + at.z };
      harvestOld(carcassAt);
      active = true; elapsed = 0; count++; body = carcassAt;
    }
    // old: Player.update rewrites the camera, the effects spring and add, then page life's beat
    cam.position.set(px, eye, pz); cam.rotation.set(look, 0.4, 0, 'YXZ');
    worldTime.realDt = realDt; for (const run of updates) run(dt, t);
    updateBeat(dt, f);
    const old = { pitch: cam.rotation.x - look, y: cam.position.y - eye, roll: cam.rotation.z };
    // new: the engine's hold steps, the module samples it and the camera (the player's rewrite, no other effects)
    if (active) { elapsed += dt; }
    const sample = [active ? 1 : 0, active ? elapsed : 0, beat.len, body.x, body.y, body.z, count, px, eye, pz, look, realDt];
    if (active && elapsed >= beat.len) active = false;
    // the hold ends on the frame its time is up: the value the module reads that frame is no longer active
    if (!active) { sample[0] = 0; sample[1] = 0; }
    values.set(sample, COLUMNS);
    expect(lane.frame(dt, 0, f + 1, [{ previousTick: f, currentTick: f + 1, values }], 60, () => 0), `frame ${String(f)}`).toBe(true);
    const now = { pitch: landed[0] ?? Number.NaN, y: landed[1] ?? Number.NaN, roll: landed[2] ?? Number.NaN };
    worst = Math.max(worst, Math.abs(now.pitch - old.pitch), Math.abs(now.y - old.y), Math.abs(now.roll - old.roll));
    peakTip = Math.max(peakTip, -old.pitch);
    expect(Math.abs(now.pitch - old.pitch), `pitch at frame ${String(f)}`).toBeLessThan(1e-9);
    expect(Math.abs(now.y - old.y), `height at frame ${String(f)}`).toBeLessThan(1e-9);
    expect(Math.abs(now.roll - old.roll), `roll at frame ${String(f)}`).toBeLessThan(1e-9);
    sounded = heardNew.length;
  }
  expect(heardNew).toEqual(heardOld);
  // four full holds of two cuts and the one cut short by its restart
  expect(sounded).toBe(9);
  expect(peakTip).toBeGreaterThan(0.3);
  console.log(`skinning parity: ${String(frames().length)} frames, ${String(sounded)} cuts, worst ${worst.toExponential(2)}, peak tip ${peakTip.toFixed(3)} rad`);
});

test('the knife reads only the hold: its kneel, rise and cut times are the beat row\'s own (HA16)', async () => {
  const { default: tool } = await import('../src/data/heldToolPlayback.json', { with: { type: 'json' } }) as { default: { pose: { reads: string[]; nodes: { op: string; value?: number }[] }[] } };
  const pose = tool.pose[0];
  expect(pose?.reads).toEqual(['beatTime', 'aspect', 'length']);
  expect(pose?.nodes.slice(3, 7)).toEqual([beat.kneelIn, beat.rise, ...beat.cuts].map(value => ({ op: 'constant', value })));
});

test('the timed harvest is the beat\'s: its length, the knife, the carcass kept, the kneel on the beat\'s litter (HA16)', () => {
  expect(skinningHarvestTime(life)).toEqual({ seconds: beat.len, tool: true, keep: true, step: 'litter' });
});
