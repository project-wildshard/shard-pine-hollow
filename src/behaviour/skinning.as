// HOST-AUDIT HA16: the skinning beat (page life's timed harvest, engine client/game/population/pageLife.ts) as a
// SCRIPT-ABI v2 view module (lane 3). The engine holds the player for the species' harvest time and lends the hold as
// the page value `harvest`; this carries the beat's camera and cuts, line for line:
//  - the kneel: the camera down `DOWN` and tipped toward the carcass (`TARGET_Y` above it, at most `MAX_PITCH`, never
//    past it) under the beat's envelope (smoothstep in over `KNEEL_IN`, held, smoothstep out from `RISE` to the end);
//  - each cut at its time (one a frame): its sound (the first cue, then the second), unplaced, and a camera kick, sprung
//    as the engine's camera effects spring one (client/engine/player/CameraFX.ts: K 190, damping 15, 29 per unit of peak,
//    120 Hz substeps, on the frame's real delta, so a hit-stop never slows it). The engine's spring is linear, so this
//    one, added beside it, moves the camera as the old kick did.
// The camera the old beat read already held its kick's spring (the effects step before the page's systems), so the tip
// reads the lent camera pitch plus this module's own spring, integrated before the frame's cut kicks it.
//
// The one binding's current columns: harvest active, elapsed, seconds, the body's x, y, z, the hold count, then the
// camera's x, y, z and pitch, the frame's real delta. Channels: the camera's pitch, height and roll, every frame. Sounds: the two cuts.
import { SOUND_OP, KNEEL_IN, RISE, CUT0, CUT1, DOWN, TARGET_Y, MAX_PITCH, KICK_PITCH, KICK_ROLL, GAIN } from './skinningData';

const IO: i32 = 1024;
const HEADER: i32 = 128;
const ENTRY: i32 = 24;
const COMMANDS: i32 = 10;
const SAMPLE_DIRECTORY: i32 = 15;
const CHANNELS: i32 = 18;
const CHANNEL_COUNT: i32 = 3;
const DEG: f64 = Math.PI / 180;
const K: f64 = 190, DAMP: f64 = 15, KICK_V: f64 = 29;

// the module's spring (CameraFX's pitch and roll) and the beat's state
let pitch: f64 = 0, pitchV: f64 = 0, roll: f64 = 0, rollV: f64 = 0;
let lastCount: f64 = 0, cutsDone: i32 = 0;

function entry(kind: i32): usize { return <usize>(IO + HEADER + (kind - 1) * ENTRY); }
function region(kind: i32): usize { return <usize>IO + <usize>load<i32>(entry(kind) + 4); }
function ease(u: f64): f64 { return u * u * (3 - 2 * u); }
/** page life's beatEnvelope */
function envelope(t: f64, len: f64): f64 {
  if (t <= 0 || t >= len) return 0;
  if (t < KNEEL_IN) return ease(t / KNEEL_IN);
  if (t > RISE) return ease(1 - (t - RISE) / (len - RISE));
  return 1;
}

export function ws_abi(): i32 { return 2; }
export function ws_io(): i32 { return IO; }
export function ws_init(lo: i32, hi: i32, fuel: i32): i32 { return fuel; }

export function ws_view(dt: f64, alpha: f64, fuel: i32): i32 {
  const stamp = region(SAMPLE_DIRECTORY);
  if (load<i32>(stamp + 4) == 0) return fuel;
  const c = <usize>IO + <usize>load<i32>(stamp + 20);
  const active = load<f64>(c) > 0.5, elapsed = load<f64>(c + 8), seconds = load<f64>(c + 16);
  const bx = load<f64>(c + 24), by = load<f64>(c + 32), bz = load<f64>(c + 40), count = load<f64>(c + 48);
  const vx = load<f64>(c + 56), vy = load<f64>(c + 64), vz = load<f64>(c + 72), viewPitch = load<f64>(c + 80);
  const realDt = load<f64>(c + 88);
  // the spring steps first, on real time, as the camera effects step before the page's systems
  for (let rem = realDt; rem > 1e-6; rem -= 1.0 / 120) {
    const h = Math.min(rem, 1.0 / 120);
    pitchV += (-pitch * K - pitchV * DAMP) * h; pitch += pitchV * h;
    rollV += (-roll * K - rollV * DAMP) * h; roll += rollV * h;
  }
  // a new hold (a second one mid-hold too) starts its cuts again
  if (count != lastCount) { lastCount = count; cutsDone = 0; }
  let addPitch: f64 = 0, addY: f64 = 0;
  let sounds: i32 = 0;
  const out = region(COMMANDS), lent = load<i32>(entry(COMMANDS) + 12);
  if (active) {
    const env = envelope(elapsed, seconds);
    const dx = bx - vx, dz = bz - vz, dy = by + TARGET_Y - (vy - DOWN);
    const want = Math.atan2(dy, Math.sqrt(dx * dx + dz * dz));
    const tip = Math.min(MAX_PITCH, Math.max(0, -(want - (viewPitch + pitch))));
    addPitch = -tip * env; addY = -DOWN * env;
    const cut = cutsDone == 0 ? CUT0 : cutsDone == 1 ? CUT1 : -1;
    if (cut >= 0 && elapsed >= cut) {
      cutsDone++;
      if (sounds < lent) {
        const at = out + <usize>sounds * 64;
        store<u32>(at, 0); store<u32>(at + 4, SOUND_OP); store<u32>(at + 8, cutsDone % 2 == 1 ? 0 : 1); store<u32>(at + 12, 0);
        store<f64>(at + 16, 0); store<f64>(at + 24, 0); store<f64>(at + 32, 0);
        store<f64>(at + 40, GAIN); store<f64>(at + 48, 0); store<f64>(at + 56, 0);
        sounds++;
      }
      pitchV += KICK_PITCH * DEG * KICK_V; rollV += (cutsDone % 2 == 0 ? KICK_ROLL : -KICK_ROLL) * DEG * KICK_V;
    }
  }
  const channels = region(CHANNELS);
  store<f64>(channels, addPitch + pitch); store<f64>(channels + 8, addY); store<f64>(channels + 16, roll);
  store<i32>(entry(CHANNELS) + 16, CHANNEL_COUNT); store<i32>(IO + 76, CHANNEL_COUNT);
  if (lent > 0) { store<i32>(entry(COMMANDS) + 16, sounds); store<i32>(IO + 56, sounds); }
  return fuel;
}
