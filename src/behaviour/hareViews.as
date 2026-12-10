// HOST-AUDIT HA15: a shot hare vanishes at once, as page life's retired forager did (engine ForagerPopulation.kill: out
// of the draw the frame it was hit, never back). The hares are camp bodies now (generators/hares.ts), and a dead body
// lies where it fell, fading over a second and a half; this SCRIPT-ABI v2 view module takes it out of the draw instead.
// Its one binding's current columns are the hare pool (per slot: present, x, y, z, yaw, alive, ground); each frame lands
// one channel per slot, the slot's `hide` field: 1 while its body lies dead, else 0.
import { SLOTS } from './hareViewsData';

const IO: i32 = 1024;
const HEADER: i32 = 128;
const ENTRY: i32 = 24;
const SAMPLE_DIRECTORY: i32 = 15;
const CHANNELS: i32 = 18;
const SLOT_COLUMNS: i32 = 7;
const ALIVE: i32 = 5;

function entry(kind: i32): usize { return <usize>(IO + HEADER + (kind - 1) * ENTRY); }
function region(kind: i32): usize { return <usize>IO + <usize>load<i32>(entry(kind) + 4); }

export function ws_abi(): i32 { return 2; }
export function ws_io(): i32 { return IO; }
export function ws_init(lo: i32, hi: i32, fuel: i32): i32 { return fuel; }
export function ws_view(dt: f64, alpha: f64, fuel: i32): i32 {
  const stamp = region(SAMPLE_DIRECTORY);
  if (load<i32>(stamp + 4) == 0) return fuel;
  const c = <usize>IO + <usize>load<i32>(stamp + 20), out = region(CHANNELS);
  for (let i = 0; i < SLOTS; i++) {
    const at = c + <usize>(i * SLOT_COLUMNS) * 8;
    const dead = load<f64>(at) > 0.5 && load<f64>(at + <usize>ALIVE * 8) < 0.5;
    store<f64>(out + <usize>i * 8, dead ? 1.0 : 0.0);
  }
  store<i32>(entry(CHANNELS) + 16, SLOTS); store<i32>(IO + 76, SLOTS);
  return fuel;
}
