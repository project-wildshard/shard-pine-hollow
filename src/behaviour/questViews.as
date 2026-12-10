// HOST-AUDIT HA16: the quest page's mill wheel and beaver-pool look as a SCRIPT-ABI v2 view module (lane 3), in place of
// the engine's quest-views host (engine game/quest/questPageViews). Its one binding's current columns are two page values
// (engine shardfile/viewPageValues): the errand's flag (`quest.flags`) and the creek's pool level (`water`), which the
// creek's own states driver moves (generators/questViewRows.ts). Each frame lands four channels:
//   0  the wheels' speed (cell `buildings.wheelSpeed`): the errand done, the wheel turns
//   1  the pool surface's level (its look's `level`): the driven level itself
//   2  the trickle's fade (its look's `fade`): the transition's reveal, read back from where the level stands on its curve
//   3  the trickle's visibility (the attached pool scene's `pool.trickle`): shown while its reveal is above a thousandth
// HOST-AUDIT HA19 (Wave 2, generators/questViewRows.ts `withQuestPuffs`): with puff pools (the program's `puffs`, objects
// `lead.<n>` then `spawn.<n>`), the binding's third column is the clock, and the two lent arrays are the page's moments:
// the stag guide's (`quest.guides.stag`: shown, x, y, z, then the count and the ring of kind, x, y, z; kind 1 stands, 2
// fades) and the night spawn script's (`quest.spawns.pine.quest-spawns`: the count and the ring; kind 1 puffs). Each
// frame every shown sphere swells and fades by the frame's dt, then each new moment bursts the pool's next sphere at its
// place raised by the pool's height: engine `DomePuffs` (fx/groundFx.ts) update then burst, number for number, as the
// quest views host stepped them. After the four channels, each sphere's visibility, `uAlpha` and `uTime`; each shown
// sphere's place and radius is its transform.
import { WHEEL_SPEED, FULL, LOWERED, EXPONENT, REVEAL_FROM, REVEAL_TO, LEAD_COUNT, SPAWN_COUNT, ENTRIES, GUIDE_HEAD, LEAD_HEIGHT, SPAWN_HEIGHT,
  APPEAR_R0, APPEAR_R1, APPEAR_LIFE, APPEAR_ALPHA, FADE_R0, FADE_R1, FADE_LIFE, FADE_ALPHA, SPAWN_R0, SPAWN_R1, SPAWN_LIFE, SPAWN_ALPHA } from './questViewsData';

const IO: i32 = 1024;
const HEADER: i32 = 128;
const ENTRY: i32 = 24;
const SAMPLE_DIRECTORY: i32 = 15;
const TRANSFORMS: i32 = 17;
const CHANNELS: i32 = 18;
const ARRAYS: i32 = 23;
const COUNT: i32 = 4;
const SPHERES: i32 = LEAD_COUNT + SPAWN_COUNT;
// a sphere's state, f64 each: t, life, r0, r1, alpha, x, y, z, shown, uAlpha, uTime, radius (DomePuffs' item and mesh)
const T = 0, LIFE = 8, R0 = 16, R1 = 24, ALPHA = 32, X = 40, Y = 48, Z = 56, SHOWN_AT = 64, U_ALPHA = 72, U_TIME = 80, RADIUS = 88, STRIDE = 96;
let spheres: usize = 0;
let leadNext: i32 = 0, spawnNext: i32 = 0;
let guideSeen: f64 = 0, spawnSeen: f64 = 0;
const SHOWN: f64 = 0.001;

function entry(kind: i32): usize { return <usize>(IO + HEADER + (kind - 1) * ENTRY); }
function region(kind: i32): usize { return <usize>IO + <usize>load<i32>(entry(kind) + 4); }

/** the engine's smoothstep */
function smoothstep(a: f64, b: f64, x: f64): f64 { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

/** where the level stands on the transition (0 full, 1 lowered): the inverse of full + (lowered - full)(1 - (1 - travel)^exponent) */
function travel(level: f64): f64 {
  const eased = Math.min(1, Math.max(0, (level - FULL) / (LOWERED - FULL)));
  return 1 - Math.pow(1 - eased, 1 / EXPONENT);
}

export function ws_abi(): i32 { return 2; }
export function ws_io(): i32 { return IO; }
export function ws_init(lo: i32, hi: i32, fuel: i32): i32 {
  spheres = (__heap_base + 15) & ~15;
  // a parked sphere: DomePuffs' `{ t: 0, life: 0, r0: 0.5, r1: 3, a: 1 }`, hidden, its uniforms at 0
  for (let i = 0; i < SPHERES; i++) {
    const p = sphere(i);
    memory.fill(p, 0, STRIDE);
    store<f64>(p + R0, 0.5); store<f64>(p + R1, 3); store<f64>(p + ALPHA, 1);
  }
  return fuel;
}

function sphere(i: i32): usize { return spheres + <usize>i * STRIDE; }

/** DomePuffs.update: each shown sphere of the pool ages by `dt`, swells r0 to r1 eased out, fades, and parks at its life */
function update(first: i32, count: i32, dt: f64, t: f64): void {
  for (let k = 0; k < count; k++) {
    const p = sphere(first + k);
    if (load<f64>(p + SHOWN_AT) == 0) continue;
    const age = load<f64>(p + T) + dt; store<f64>(p + T, age);
    const r0 = load<f64>(p + R0), r1 = load<f64>(p + R1), k1 = Math.min(1, age / Math.max(0.001, load<f64>(p + LIFE)));
    store<f64>(p + RADIUS, r0 + (r1 - r0) * (1 - (1 - k1) * (1 - k1)));
    store<f64>(p + U_ALPHA, load<f64>(p + ALPHA) * (1 - k1) * Math.min(1, age * 12));
    store<f64>(p + U_TIME, t);
    if (k1 >= 1) store<f64>(p + SHOWN_AT, 0);
  }
}

/** DomePuffs.burst: the pool's next sphere at the place, radius r0, shown; its uniforms stay as they stood */
function burst(p: usize, x: f64, y: f64, z: f64, r0: f64, r1: f64, life: f64, alpha: f64): void {
  store<f64>(p + X, x); store<f64>(p + Y, y); store<f64>(p + Z, z);
  store<f64>(p + T, 0); store<f64>(p + LIFE, life); store<f64>(p + R0, r0); store<f64>(p + R1, r1); store<f64>(p + ALPHA, alpha);
  store<f64>(p + RADIUS, r0); store<f64>(p + SHOWN_AT, 1);
}

/** the moments an array gained since `seen` (its count after `head` values, then its ring of kind, x, y, z): the last
 *  ENTRIES of them, oldest first; returns the count */
function moments(array: usize, head: i32, seen: f64, guide: bool): f64 {
  const count = <f64>load<f32>(array + <usize>head * 4);
  const from = count < seen ? 0 : Math.max(seen, count - <f64>ENTRIES);
  for (let n = <i32>from; n < <i32>count; n++) {
    const at = array + <usize>(head + 1 + (n % ENTRIES) * 4) * 4;
    const kind = <i32>load<f32>(at), x = <f64>load<f32>(at + 4), y = <f64>load<f32>(at + 8), z = <f64>load<f32>(at + 12);
    if (guide) {
      const p = sphere(leadNext); leadNext = (leadNext + 1) % LEAD_COUNT;
      if (kind == 1) burst(p, x, y + LEAD_HEIGHT, z, APPEAR_R0, APPEAR_R1, APPEAR_LIFE, APPEAR_ALPHA);
      else burst(p, x, y + LEAD_HEIGHT, z, FADE_R0, FADE_R1, FADE_LIFE, FADE_ALPHA);
    } else {
      const p = sphere(LEAD_COUNT + spawnNext); spawnNext = (spawnNext + 1) % SPAWN_COUNT;
      burst(p, x, y + SPAWN_HEIGHT, z, SPAWN_R0, SPAWN_R1, SPAWN_LIFE, SPAWN_ALPHA);
    }
  }
  return count;
}
export function ws_view(dt: f64, alpha: f64, fuel: i32): i32 {
  const stamp = region(SAMPLE_DIRECTORY);
  if (load<i32>(stamp + 4) == 0) return fuel;
  const c = <usize>IO + <usize>load<i32>(stamp + 20);
  const errand = load<f64>(c), level = load<f64>(c + 8);
  const out = region(CHANNELS);
  store<f64>(out, errand > 0.5 ? WHEEL_SPEED : 0);
  store<f64>(out + 8, level);
  const reveal = smoothstep(REVEAL_FROM, REVEAL_TO, travel(level));
  store<f64>(out + 16, reveal);
  store<f64>(out + 24, reveal > SHOWN ? 1 : 0);
  if (SPHERES == 0) { store<i32>(entry(CHANNELS) + 16, COUNT); store<i32>(IO + 76, COUNT); return fuel; }
  // the quest views host's order: both pools update, then the guide's moments burst, then the spawns'
  const t = load<f64>(c + 16);
  update(0, LEAD_COUNT, dt, t); update(LEAD_COUNT, SPAWN_COUNT, dt, t);
  const arrays = region(ARRAYS);
  guideSeen = moments(arrays, GUIDE_HEAD, guideSeen, true);
  spawnSeen = moments(arrays + <usize>(GUIDE_HEAD + 1 + 4 * ENTRIES) * 4, 0, spawnSeen, false);
  const transforms = region(TRANSFORMS);
  let changed: i32 = 0;
  for (let i = 0; i < SPHERES; i++) {
    const p = sphere(i), shown = load<f64>(p + SHOWN_AT) != 0, channel = out + <usize>(COUNT + i * 3) * 8;
    store<f64>(channel, shown ? 1 : 0); store<f64>(channel + 8, load<f64>(p + U_ALPHA)); store<f64>(channel + 16, load<f64>(p + U_TIME));
    const record = transforms + <usize>i * 80;
    store<u32>(record, 0); store<u32>(record + 4, i); store<u32>(record + 8, 0); store<u32>(record + 12, shown ? 1 : 0);
    if (!shown) continue;
    changed++;
    const m = record + 16, r = <f32>load<f64>(p + RADIUS);
    memory.fill(m, 0, 64);
    store<f32>(m, r); store<f32>(m + 20, r); store<f32>(m + 40, r);
    store<f32>(m + 48, <f32>load<f64>(p + X)); store<f32>(m + 52, <f32>load<f64>(p + Y)); store<f32>(m + 56, <f32>load<f64>(p + Z)); store<f32>(m + 60, 1);
  }
  store<i32>(entry(TRANSFORMS) + 16, SPHERES); store<i32>(IO + 72, changed);
  store<i32>(entry(CHANNELS) + 16, COUNT + SPHERES * 3); store<i32>(IO + 76, COUNT + SPHERES * 3);
  return fuel;
}
