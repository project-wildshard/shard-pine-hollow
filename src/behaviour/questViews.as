// HOST-AUDIT HA16: the quest page's mill wheel and beaver-pool look as a SCRIPT-ABI v2 view module (lane 3), in place of
// the engine's quest-views host (engine game/quest/questPageViews). Its one binding's current columns are two page values
// (engine shardfile/viewPageValues): the errand's flag (`quest.flags`) and the creek's pool level (`water`), which the
// creek's own states driver moves (generators/questViewRows.ts). Each frame lands four channels:
//   0  the wheels' speed (cell `buildings.wheelSpeed`): the errand done, the wheel turns
//   1  the pool surface's level (its look's `level`): the driven level itself
//   2  the trickle's fade (its look's `fade`): the transition's reveal, read back from where the level stands on its curve
//   3  the trickle's visibility (the attached pool scene's `pool.trickle`): shown while its reveal is above a thousandth
import { WHEEL_SPEED, FULL, LOWERED, EXPONENT, REVEAL_FROM, REVEAL_TO } from './questViewsData';

const IO: i32 = 1024;
const HEADER: i32 = 128;
const ENTRY: i32 = 24;
const SAMPLE_DIRECTORY: i32 = 15;
const CHANNELS: i32 = 18;
const COUNT: i32 = 4;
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
export function ws_init(lo: i32, hi: i32, fuel: i32): i32 { return fuel; }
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
  store<i32>(entry(CHANNELS) + 16, COUNT); store<i32>(IO + 76, COUNT);
  return fuel;
}
