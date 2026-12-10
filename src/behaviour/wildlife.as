// HOST-AUDIT HA16: the forest's wildlife (the ravens at a kill, the owl and the woodpecker on their perches, the guide
// birds flying to an unseen place) as a SCRIPT-ABI v2 view module (lane 3), in place of the engine's page-life host.
// Each flock is the engine's ambient law, line for line (engine shared/game/ambient/flock.ts AmbientVisitors,
// shared/engine/ai/ambientFlock.ts's guide pass and ambientFlight.ts's flight, client/engine/quest/view.ts's place
// guide), with the same seeds and the same draws in the same order; the carcass rules are behaviour/ambient.as's. Its
// rows come from wildlifeData.ts, written by generators/wildlifeViews.ts from the same page-life rows.
//
// The one binding's current columns: the player's x, y, z, the clock, the sky's night, combat, the camera's flat
// forward (x, z), sprinting, the page's timed harvest (holds started, the last one's body x, z), then the four carcass
// species' pools (per slot: present, x, y, z, yaw, alive, ground).
// The compendium's places are a lent array (x, z, r, seen each). Each scheduled frame: new deaths become carcasses
// (their arrival drawn), the carcass rules run every tenth of a second, the place guide on its period, the three
// visitor flocks step on the 30 Hz ambient tick and pack into the wildlife draw (batch 0: each copy's matrix and both
// pose attributes), and the guide flock steps every frame into its own draw (batch 1). The draw's glow is a look
// channel, then each carcass slot's coat share and fade (a skinned carcass dims, and fades when it is removed); the
// birds' calls are view sounds (kind 10: op view.sound, the cue's index, at the bird, its gain). ABI v2
// memory never grows: every flock, bird, site and carcass is unmanaged memory past the static data, laid out in ws_init.
import {
  VISITORS, PAGES, MAX_CALLS, KINDS, SLOTS, PLACES, DRAW_CAPACITY, SOUND_OP, config, perches, guideConfig, formation, carcass,
  GROUND_X0, GROUND_Z0, GROUND_STEP, GROUND_NX, GROUND_NZ, ground,
  V_SEED, V_COUNT, V_SCALE, V_PITCH, V_PITCH_RATE, V_BANK, V_BANK_LIMIT, V_BANK_RATE, V_EPSILON, V_WAVE, V_AMPLITUDE_FLIGHT,
  V_PHASES, V_PHASE0, V_AMPLITUDE, V_FOLD_PHASE, V_FOLD_AMPLITUDE, V_REST0, V_RATES0, V_GLIDE0, V_BEATS0, V_LANE0,
  V_SC, V_AR_FAR0, V_AR_UP0, V_AR_NEAR, V_AR_HEIGHT, V_AR_SPEED, V_AR_LIFT, V_CI_RADIUS0, V_CI_LOW0, V_CI_HIGH0, V_CI_SPEED0,
  V_CI_TIMER0, V_CI_BEAT, V_CI_CALL, V_LA_SPEED, V_LA_LIFT, V_LA_RING0, V_LA_STAND, V_LA_PAUSE0, V_LA_PITCH,
  V_FE_PECKS0, V_FE_PAUSE0, V_FE_HOP, V_FE_SQUABBLE, V_FE_RATE, V_FE_TIME0, V_FE_LEAVE, V_FE_RELAND, V_FE_LOOK0, V_FE_WINGS0,
  V_FE_PECK0, V_FE_PECK1, V_FE_PECK2, V_FE_HOP_TIME, V_FE_HOP_HEIGHT, V_FLUSH0, V_LI_UP0, V_LI_SIDE, V_LI_SPEED, V_LI_LIFT,
  V_VO_CALL, V_VO_PAIR, V_VO_FLAP, V_VO_GAIN, V_VO_FLAP_GAIN, V_VO_GAP0, V_VO_FLAP_GAP,
  V_DEPART, V_DE_DISTANCE, V_DE_UP0, V_DE_SPEED, V_DE_LIFT, V_DE_SPREAD,
  V_VI, V_VI_ENTER0, V_VI_STAY0, V_VI_NEAR0, V_VI_FROM, V_VI_BACK, V_VI_UP, V_PO_PITCH, V_PO_BODY, V_PO_LEGS, V_PO_STAND, V_PO_PECK,
  V_VI_SWAY, V_VI_STARE, V_VI_STARE_TURN, V_VI_LOOK0, V_VC, V_VC_CUE, V_VC_EVERY0, V_VC_FIRST0, V_VC_WITHIN,
  V_VI_FLUSH, V_VI_FLUSH_LEGS, V_VI_RELOCATE0, V_VI_AIM, V_VI_LEAVE, V_VI_LEAVE_WAIT, V_VI_EVERY, V_VI_SPEED, V_VI_LIFT,
  V_VI_APPROACH0, V_VI_CLING, V_VI_SAG, V_VI_WITHIN, V_VI_CALL_CUE, V_VI_FLUSH_CALL, V_VI_GAIN,
  V_AC, V_AC_FIRST0, V_AC_EVERY0, V_AC_HITCH0, V_AC_CALL, V_DR, V_DR_CUE, V_DR_LENGTH0, V_DR_VOICED, V_DR_WITHIN, V_DR_RATE, V_DR_PECK0,
  G_SEED, G_COUNT, G_SCALE, G_PITCH, G_PITCH_RATE, G_BANK, G_BANK_LIMIT, G_BANK_RATE, G_EPSILON,
  G_PHASES, G_PHASE0, G_AMPLITUDE, G_FOLD_PHASE, G_FOLD_AMPLITUDE, G_REST0, G_RATES0, G_GLIDE0, G_BEATS0, G_LANE0,
  G_G_SPEED, G_G_START0, G_G_PASS0, G_G_END_MIN, G_G_END_MAX, G_G_END_UP, G_G_STAGGER, G_G_BANK,
  G_GP_CENTRE, G_GP_MIN, G_GP_MAX, G_GP_INITIAL, G_GP_PERIOD0, G_GP_CUE, G_GP_GAIN,
  C_SEED, C_ARRIVAL0, C_REACH, C_GIVE_UP, C_KEEP, C_GLOW0, C_GLOW1, C_WIDTH0, C_VISITORS0, C_TINT, C_UNTRACKED_AGE, C_HARVEST_DELAY,
} from './wildlifeData';

const IO: i32 = 1024;
const HEADER: i32 = 128;
const ENTRY: i32 = 24;
const COMMANDS: i32 = 10;
const SAMPLE_DIRECTORY: i32 = 15;
const CHANNELS: i32 = 18;
const ARRAYS: i32 = 23;
const BATCHES: i32 = 24;
const TAU: f64 = Math.PI * 2;
const FAR: f64 = 1e300;
const MAX_SITES: i32 = 512;
const MAX_CARCASSES: i32 = 256;
const FLOCK_CALLS: i32 = 8;
const SLOT_COLUMNS: i32 = 7;
const VALUES: i32 = 8;

// the visitor states (AmbientVisitors) and the guide flock's (AmbientFlock)
const HIDDEN = 0, FLY = 7, CIRCLE = 8, FEED = 9, VISIT = 10, GUIDING = 6;

@unmanaged class Rng {
  s: u32;
  /** mulberry32, as @wildshard/format/seededRng: the same draws for the same seed */
  next(): f64 {
    this.s = this.s + 0x6d2b79f5;
    let t: u32 = this.s;
    t = (t ^ (t >>> 15)) * (t | 1);
    t ^= t + (t ^ (t >>> 7)) * (t | 61);
    return <f64>(t ^ (t >>> 14)) / 4294967296.0;
  }
  range(a: f64, b: f64): f64 { return a + (b - a) * this.next(); }
  int(a: f64, b: f64): i32 { return <i32>Math.floor(this.range(a, b + 1)); }
}

@unmanaged class Bird {
  x: f64; y: f64; z: f64; yaw: f64; pitch: f64; roll: f64;
  flap: f64; fold: f64; head: f64; legs: f64; peck: f64; body: f64;
  phase: f64; t: f64; dur: f64; timer: f64; flapT: f64; burst: f64; glide: f64; headTo: f64;
  ax: f64; ay: f64; az: f64; bx: f64; by: f64; bz: f64; tx: f64; ty: f64; tz: f64;
  ox: f64; oz: f64; orad: f64; oalt: f64; ow: f64; oph: f64;
  pecks: f64; peckT: f64; sx: f64; sy: f64; sz: f64; syaw: f64; hx: f64; hz: f64; hopT: f64; hopDur: f64; act: f64;
  state: i32; next: i32; site: i32; call: i32;
}

@unmanaged class Site { x: f64; z: f64; width: f64; feedLeft: f64; leaveT: f64; visit: i32; open: i32; }

@unmanaged class Carcass { killT: f64; comeT: f64; harvestT: f64; kind: i32; slot: i32; site: i32; pad: i32; }

// ── the frame's samples ──
let px: f64 = 0, py: f64 = 0, pz: f64 = 0, now: f64 = 0, night: f64 = 0, fighting: f64 = 0, fx: f64 = 0, fz: f64 = 1, fast: bool = false;
let poolsAt: usize = 0;
let placesAt: usize = 0;
/** the page's timed harvest: holds started, the last one's body x and z */
let harvestCount: f64 = 0, harvestX: f64 = 0, harvestZ: f64 = 0;
/** a pool slot's column (0 present, 1 x, 2 y, 3 z, 4 yaw, 5 alive, 6 ground) */
function slotValue(kind: i32, slot: i32, column: i32): f64 { return load<f64>(poolsAt + (<usize>((kind * SLOTS + slot) * SLOT_COLUMNS + column)) * 8); }

// ── the frame's calls: x, y, z, the cue's index and the gain ──
let callsAt: usize = 0;
let calls: i32 = 0;
function call(x: f64, y: f64, z: f64, cue: f64, gain: f64): void {
  if (calls >= MAX_CALLS) return;
  const at = callsAt + <usize>calls * 40;
  store<f64>(at, x); store<f64>(at + 8, y); store<f64>(at + 16, z); store<f64>(at + 24, cue); store<f64>(at + 32, gain); calls++;
}

function hypot3(a: f64, b: f64, c: f64): f64 { return Math.sqrt(a * a + b * b + c * c); }
function wrap(a: f64): f64 { return Math.atan2(Math.sin(a), Math.cos(a)); }
function toward(v: f64, to: f64, rate: f64, dt: f64): f64 { return v + (to - v) * Math.min(1, dt * rate); }

/** bilinear over the baked ground grid (the engine's placement height) */
function heightAt(x: f64, z: f64): f64 {
  let gx = (x - GROUND_X0) / GROUND_STEP, gz = (z - GROUND_Z0) / GROUND_STEP;
  gx = Math.max(0, Math.min(<f64>(GROUND_NX - 1), gx)); gz = Math.max(0, Math.min(<f64>(GROUND_NZ - 1), gz));
  const i = <i32>Math.min(<f64>(GROUND_NX - 2), Math.floor(gx)), k = <i32>Math.min(<f64>(GROUND_NZ - 2), Math.floor(gz));
  const u = gx - <f64>i, v = gz - <f64>k;
  const h00 = ground(k * GROUND_NX + i), h10 = ground(k * GROUND_NX + i + 1);
  const h01 = ground((k + 1) * GROUND_NX + i), h11 = ground((k + 1) * GROUND_NX + i + 1);
  return (h00 * (1 - u) + h10 * u) * (1 - v) + (h01 * (1 - u) + h11 * u) * v;
}

/** a pose lane's value: a bird field (0 flap, 1 fold, 2 head, 3 legs, 4 peck, 5 body) or 10 plus a constant */
function lane(b: Bird, code: f64): f64 {
  if (code >= 10) return code - 10;
  const c = <i32>code;
  if (c == 0) return b.flap;
  if (c == 1) return b.fold;
  if (c == 2) return b.head;
  if (c == 3) return b.legs;
  if (c == 4) return b.peck;
  return b.body;
}

// the copy's eight pose values (both attributes), set before `pack` (a v2 function takes at most 16 parameters)
let a0: f64 = 0, a1: f64 = 0, a2: f64 = 0, a3: f64 = 0, b0: f64 = 0, b1: f64 = 0, b2: f64 = 0, b3: f64 = 0;
/** one copy at `n` of a batch record: its matrix (position, Euler (-pitch, yaw, roll) in YXZ order, scale) and 8 values */
function pack(matrices: usize, values: usize, n: i32, x: f64, y: f64, z: f64, pitch: f64, yaw: f64, roll: f64, scale: f64): void {
  const ex = -pitch / 2, ey = yaw / 2, ez = roll / 2;
  const c1 = Math.cos(ex), c2 = Math.cos(ey), c3 = Math.cos(ez), s1 = Math.sin(ex), s2 = Math.sin(ey), s3 = Math.sin(ez);
  const qx = s1 * c2 * c3 + c1 * s2 * s3, qy = c1 * s2 * c3 - s1 * c2 * s3, qz = c1 * c2 * s3 - s1 * s2 * c3, qw = c1 * c2 * c3 + s1 * s2 * s3;
  const x2 = qx + qx, y2 = qy + qy, z2 = qz + qz, xx = qx * x2, xy = qx * y2, xz = qx * z2, yy = qy * y2, yz = qy * z2, zz = qz * z2;
  const wx = qw * x2, wy = qw * y2, wz = qw * z2;
  const m = matrices + <usize>n * 64;
  store<f32>(m, <f32>((1 - (yy + zz)) * scale)); store<f32>(m + 4, <f32>((xy + wz) * scale)); store<f32>(m + 8, <f32>((xz - wy) * scale)); store<f32>(m + 12, 0);
  store<f32>(m + 16, <f32>((xy - wz) * scale)); store<f32>(m + 20, <f32>((1 - (xx + zz)) * scale)); store<f32>(m + 24, <f32>((yz + wx) * scale)); store<f32>(m + 28, 0);
  store<f32>(m + 32, <f32>((xz + wy) * scale)); store<f32>(m + 36, <f32>((yz - wx) * scale)); store<f32>(m + 40, <f32>((1 - (xx + yy)) * scale)); store<f32>(m + 44, 0);
  store<f32>(m + 48, <f32>x); store<f32>(m + 52, <f32>y); store<f32>(m + 56, <f32>z); store<f32>(m + 60, 1);
  const a = values + <usize>n * (VALUES * 4);
  store<f32>(a, <f32>a0); store<f32>(a + 4, <f32>a1); store<f32>(a + 8, <f32>a2); store<f32>(a + 12, <f32>a3);
  store<f32>(a + 16, <f32>b0); store<f32>(a + 20, <f32>b1); store<f32>(a + 24, <f32>b2); store<f32>(a + 28, <f32>b3);
}

// ── the place guide (PlaceGuide, periodic): the nearest unseen compendium place, from the page's own random ──
let pageRng: Rng = changetype<Rng>(0);
let guideNext: f64 = 0;
let guideStarted: bool = false;
let targetX: f64 = 0, targetZ: f64 = 0;
/** the guide's target (into targetX, targetZ); false when every place in range is seen */
function guideTarget(): bool {
  const g = guideConfig(), centre = g[G_GP_CENTRE] == 1, least = g[G_GP_MIN], most = g[G_GP_MAX];
  let nearest = FAR, found = false;
  for (let i = 0; i < PLACES; i++) {
    const at = placesAt + <usize>i * 16;
    const x = <f64>load<f32>(at), z = <f64>load<f32>(at + 4), r = <f64>load<f32>(at + 8), seen = load<f32>(at + 12);
    // a zero place is the array before the page's compendium installs (every Pine place has a radius)
    if (r <= 0 || seen != 0) continue;
    const c = Math.hypot(x - px, z - pz), edge = c - r, distance = centre ? c : edge;
    if (centre ? c < Math.max(least, r) : edge <= 0 || distance < least) continue;
    if (distance > most) continue;
    if (distance < nearest) { nearest = distance; targetX = x; targetZ = z; found = true; }
  }
  return found;
}

// ── a visitor flock (AmbientVisitors): the ravens at a carcass, the owl and the woodpecker on their perches ──
@unmanaged class Visitors {
  index: i32; nBirds: i32; nPerches: i32; nSites: i32; nCalls: i32; pad: i32;
  rng: Rng; birdsAt: usize; sitesAt: usize; mineAt: usize;
  voiceT: f64; flapT: f64; visitT: f64; time: f64;
  px: f64; py: f64; pz: f64; gx: f64; gz: f64;

  bird(i: i32): Bird { return changetype<Bird>(this.birdsAt + <usize>i * offsetof<Bird>()); }
  site(i: i32): Site { return changetype<Site>(this.sitesAt + <usize>i * offsetof<Site>()); }
  perch(i: i32, k: i32): f64 { return unchecked(perches(this.index)[i * 5 + k]); }
  row(k: i32): f64 { return unchecked(config(this.index)[k]); }

  init(index: i32, at: usize): usize {
    this.index = index;
    const n = <i32>this.row(V_COUNT), np = perches(this.index).length / 5;
    this.nBirds = n; this.nPerches = np; this.nSites = 0;
    this.voiceT = 0; this.flapT = 0; this.visitT = 0; this.time = 0;
    this.rng = changetype<Rng>(at); at += 16; this.rng.s = <u32>this.row(V_SEED);
    this.birdsAt = at; at += <usize>n * offsetof<Bird>();
    this.mineAt = at; at += (<usize>n * 4 + 15) & ~15;
    this.sitesAt = at; at += this.row(V_SC) == 1 ? <usize>MAX_SITES * offsetof<Site>() : 0;
    if (at > <usize>PAGES * 65536) unreachable();
    // the original perch-facing and shuffle draws come before the bird phases
    for (let i = 0; i < np; i++) this.rng.range(0, TAU);
    for (let k = 0; k < 4096; k++) { const i = np - 1 - k; if (i <= 0) break; this.rng.int(0, <f64>i); }
    for (let i = 0; i < n; i++) {
      const b = this.bird(i);
      b.state = HIDDEN; b.x = 0; b.y = 0; b.z = 0; b.yaw = 0; b.pitch = 0; b.roll = 0; b.flap = 0.12; b.fold = 0; b.head = 0; b.legs = 1; b.peck = 0; b.body = 0;
      b.next = HIDDEN; b.site = -1; b.ox = 0; b.oz = 0; b.orad = 8; b.oalt = 12; b.ow = 0.5; b.oph = 0; b.pecks = 0; b.peckT = 0;
      b.sx = 0; b.sy = 0; b.sz = 0; b.syaw = 0; b.hx = 0; b.hz = 0; b.hopT = 1; b.hopDur = 0; b.act = 0;
      b.phase = this.rng.range(0, 6.28); b.t = 0; b.dur = 1; b.timer = 0; b.flapT = 0; b.burst = 0; b.glide = this.rng.range(1, 4); b.headTo = 0;
      b.ax = 0; b.ay = 0; b.az = 0; b.bx = 0; b.by = 0; b.bz = 0; b.tx = 0; b.ty = 0; b.tz = 0; b.call = 0;
    }
    return at;
  }

  /** CirclingFlyer.burst, gliding */
  wings(b: Bird, dt: f64): void {
    let flap = b.flap, fold = b.fold;
    if (b.burst > 0) {
      let phase = dt; const n = <i32>this.row(V_PHASES);
      for (let k = 0; k < n; k++) phase *= this.row(V_PHASE0 + k);
      b.flapT += phase;
      flap = Math.sin(b.flapT) * this.row(V_AMPLITUDE); fold = Math.max(0, -Math.sin(b.flapT - this.row(V_FOLD_PHASE))) * this.row(V_FOLD_AMPLITUDE);
      if (b.flapT >= TAU) {
        b.flapT -= TAU; b.burst--;
        if (b.burst == 0) b.glide = this.row(V_GLIDE0) == this.row(V_GLIDE0 + 1) ? this.row(V_GLIDE0) : this.rng.range(this.row(V_GLIDE0), this.row(V_GLIDE0 + 1));
      }
    } else {
      flap += (this.row(V_REST0) - flap) * Math.min(1, dt * this.row(V_RATES0)); fold += (this.row(V_REST0 + 1) - fold) * Math.min(1, dt * this.row(V_RATES0 + 1));
      b.glide -= dt;
      if (b.glide <= 0) { b.burst = this.row(V_BEATS0) == this.row(V_BEATS0 + 1) ? this.row(V_BEATS0) : <f64>this.rng.int(this.row(V_BEATS0), this.row(V_BEATS0 + 1)); b.flapT = 0; }
    }
    b.flap = flap; b.fold = fold;
  }
  /** CirclingFlyer.face */
  face(b: Bird, dx: f64, dy: f64, dz: f64, dt: f64, bank: f64): void {
    const dh = Math.hypot(dx, dz);
    if (dh < this.row(V_EPSILON)) return;
    const turn = Math.atan2(dx, dz) - b.yaw, dyaw = Math.atan2(Math.sin(turn), Math.cos(turn));
    b.yaw += dyaw;
    b.pitch += (Math.atan2(dy, dh) * this.row(V_PITCH) - b.pitch) * Math.min(1, dt * this.row(V_PITCH_RATE));
    const limit = this.row(V_BANK_LIMIT), turnBank = Math.max(-limit, Math.min(limit, dyaw / Math.max(dt, 1e-3) * bank));
    b.roll += (turnBank - b.roll) * Math.min(1, dt * this.row(V_BANK_RATE));
  }
  /** CirclingFlyer.step: round its orbit */
  orbit(b: Bird, dt: f64): void {
    b.oph += b.ow * dt;
    const x = b.ox + Math.cos(b.oph) * b.orad, z = b.oz + Math.sin(b.oph) * b.orad, y = b.oalt + Math.sin(b.oph * this.row(V_WAVE)) * this.row(V_AMPLITUDE_FLIGHT);
    this.face(b, x - b.x, y - b.y, z - b.z, dt, this.row(V_BANK)); b.x = x; b.y = y; b.z = z;
  }
  call(x: f64, y: f64, z: f64, cue: f64, gain: f64): void {
    if (this.nCalls >= FLOCK_CALLS || cue < 0) return;
    this.nCalls++; call(x, y, z, cue, gain);
  }
  bez(b: Bird, cx: f64, cy: f64, cz: f64, u: f64): void {
    const v = 1 - u, w0 = v * v, w1 = 2 * v * u, w2 = u * u;
    this.px = b.ax * w0 + b.bx * w1 + cx * w2; this.py = b.ay * w0 + b.by * w1 + cy * w2; this.pz = b.az * w0 + b.bz * w1 + cz * w2;
  }
  move(b: Bird, dt: f64, bank: f64): void {
    this.face(b, this.px - b.x, this.py - b.y, this.pz - b.z, dt, bank); b.x = this.px; b.y = this.py; b.z = this.pz;
  }

  update(dt: f64): void {
    this.nCalls = 0;
    if (dt <= 0) return;
    this.time += dt;
    for (let i = 0; i < this.nBirds; i++) {
      const b = this.bird(i);
      if (b.state == FLY) this.stepFly(b, dt);
      else if (b.state == CIRCLE) this.stepCircle(b, dt);
      else if (b.state == FEED) this.stepFeed(b, dt);
      else if (b.state == VISIT) this.stepVisit(b, dt);
      else if (b.state == HIDDEN) { if (this.row(V_VI) == 1) this.tryVisit(b); }
    }
    if (this.row(V_SC) == 1) this.stepSites(dt);
  }
  flyTo(b: Bird, x: f64, y: f64, z: f64, speed: f64, lift: f64, next: i32): void {
    const d = hypot3(x - b.x, y - b.y, z - b.z), lead = b.state == FLY || b.state == CIRCLE ? d * 0.35 : d * 0.12;
    b.ax = b.x; b.ay = b.y; b.az = b.z;
    b.bx = (b.x + x) / 4 + (b.x + Math.sin(b.yaw) * lead) / 2; b.bz = (b.z + z) / 4 + (b.z + Math.cos(b.yaw) * lead) / 2; b.by = Math.max(b.y, y) + lift;
    b.tx = x; b.ty = y; b.tz = z; b.t = 0; b.dur = Math.max(0.8, d / speed); b.next = next; b.state = FLY;
  }
  spawnAt(b: Bird, x: f64, y: f64, z: f64, tx: f64, tz: f64): void {
    b.x = x; b.y = y; b.z = z; b.yaw = Math.atan2(tx - x, tz - z); b.pitch = 0; b.roll = 0;
    b.fold = 0; b.legs = 1; b.body = 0; b.head = 0; b.peck = 0; b.burst = 4; b.flapT = 0;
  }
  caw(b: Bird, pair: bool): void {
    if (this.row(V_SC) != 1 || this.time < this.voiceT) return;
    this.voiceT = this.time + this.rng.range(this.row(V_VO_GAP0), this.row(V_VO_GAP0 + 1));
    this.call(b.x, b.y, b.z, pair ? this.row(V_VO_PAIR) : this.row(V_VO_CALL), this.row(V_VO_GAIN));
  }
  flapCall(b: Bird): void {
    if (this.row(V_SC) != 1 || this.time < this.flapT) return;
    this.flapT = this.time + this.row(V_VO_FLAP_GAP); this.call(b.x, b.y, b.z, this.row(V_VO_FLAP), this.row(V_VO_FLAP_GAIN));
  }
  stepFly(b: Bird, dt: f64): void {
    b.t += dt;
    const u = Math.min(1, b.t / b.dur);
    this.bez(b, b.tx, b.ty, b.tz, u * u * (3 - 2 * u) * 0.3 + u * 0.7);
    const sag = this.row(V_VI) == 1 ? this.row(V_VI_SAG) : 0;
    if (sag > 0 && b.burst == 0) this.py -= sag * Math.sin(Math.min(1, 1 - b.glide / 0.3) * Math.PI);
    this.move(b, dt, this.row(V_BANK));
    b.legs = toward(b.legs, 1, 3, dt); this.wings(b, dt);
    if (u < 1) return;
    const known = b.site >= 0 && b.site < this.nSites;
    if (b.next == CIRCLE && known) this.circleOver(b, this.site(b.site), b.act == 1);
    else if (b.next == FEED && this.row(V_SC) == 1) {
      b.state = FEED; b.timer = this.rng.range(this.row(V_LA_PAUSE0), this.row(V_LA_PAUSE0 + 1)); b.pecks = 0; b.pitch = this.row(V_LA_PITCH); b.roll = 0; b.legs = 0; b.hopT = 1;
    } else if (b.next == VISIT && this.row(V_VI) == 1) {
      b.state = VISIT; b.x = b.sx; b.y = b.sy; b.z = b.sz; if (b.syaw != FAR) b.yaw = b.syaw;
      b.pitch = this.row(V_PO_PITCH); b.roll = 0; b.legs = this.row(V_PO_LEGS); b.body = this.row(V_PO_BODY);
      b.timer = this.row(V_AC) == 1 ? this.rng.range(this.row(V_AC_FIRST0), this.row(V_AC_FIRST0 + 1)) : 0; b.act = 0;
      b.peckT = this.time + (this.row(V_VC) == 1 ? this.rng.range(this.row(V_VC_FIRST0), this.row(V_VC_FIRST0 + 1)) : 0);
    } else { b.state = HIDDEN; b.site = -1; }
  }

  /** borrow up to `n` hidden birds to a site at (x, z) whose body is `width` across: its id, or -1 */
  gather(x: f64, z: f64, width: f64, n: i32): i32 {
    if (this.row(V_SC) != 1 || this.nSites >= MAX_SITES) return -1;
    let free = 0;
    for (let i = 0; i < this.nBirds && free < n; i++) if (this.bird(i).state == HIDDEN) { store<i32>(this.mineAt + <usize>free * 4, i); free++; }
    if (free == 0) return -1;
    const id = this.nSites, gy = heightAt(x, z), s = this.site(id);
    this.nSites++;
    s.x = x; s.z = z; s.width = width; s.visit = 1; s.feedLeft = this.rng.range(this.row(V_FE_TIME0), this.row(V_FE_TIME0 + 1)); s.leaveT = this.time + this.row(V_FE_LEAVE); s.open = 1;
    for (let k = 0; k < free; k++) {
      const b = this.bird(load<i32>(this.mineAt + <usize>k * 4));
      const ang = this.rng.range(0, TAU), far = this.rng.range(this.row(V_AR_FAR0), this.row(V_AR_FAR0 + 1));
      b.site = id; b.act = 0;
      this.spawnAt(b, x + Math.cos(ang) * far, gy + this.rng.range(this.row(V_AR_UP0), this.row(V_AR_UP0 + 1)), z + Math.sin(ang) * far, x, z);
      const near = this.row(V_AR_NEAR);
      this.flyTo(b, x + Math.cos(ang) * near, gy + this.row(V_AR_HEIGHT), z + Math.sin(ang) * near, this.row(V_AR_SPEED), this.row(V_AR_LIFT), CIRCLE);
    }
    this.caw(this.bird(load<i32>(this.mineAt)), free > 1);
    return id;
  }
  siteVisit(id: i32): i32 { return id >= 0 && id < this.nSites ? this.site(id).visit : 3; }
  release(id: i32): void {
    if (id < 0 || id >= this.nSites) return;
    const s = this.site(id);
    if (s.open == 0) return;
    for (let i = 0; i < this.nBirds; i++) { const b = this.bird(i); if (b.site == id && b.state != HIDDEN) this.depart(b); }
    s.open = 0; s.visit = 3;
  }
  groundSpot(s: Site, i: f64, n: f64): void {
    const ang = (i / n) * TAU + this.rng.range(-0.5, 0.5), r = s.width + this.rng.range(this.row(V_LA_RING0), this.row(V_LA_RING0 + 1));
    this.gx = s.x + Math.cos(ang) * r; this.gz = s.z + Math.sin(ang) * r;
  }
  circleOver(b: Bird, s: Site, high: bool): void {
    b.state = CIRCLE; b.ox = s.x; b.oz = s.z; b.orad = this.rng.range(this.row(V_CI_RADIUS0), this.row(V_CI_RADIUS0 + 1));
    const band = high ? V_CI_HIGH0 : V_CI_LOW0;
    b.oalt = heightAt(s.x, s.z) + this.rng.range(this.row(band), this.row(band + 1));
    const speed = this.rng.range(this.row(V_CI_SPEED0), this.row(V_CI_SPEED0 + 1));
    b.ow = speed * (this.rng.next() < 0.5 ? -1.0 : 1.0); b.oph = Math.atan2(b.z - b.oz, b.x - b.ox);
    b.timer = this.rng.range(this.row(V_CI_TIMER0), this.row(V_CI_TIMER0 + 1));
  }
  stepCircle(b: Bird, dt: f64): void {
    this.orbit(b, dt); b.timer -= dt; b.legs = 1;
    if (b.burst > 0 || this.rng.next() < dt * this.row(V_CI_BEAT)) this.wings(b, dt);
    else { b.flap = toward(b.flap, 0.1, 4, dt); b.fold = toward(b.fold, 0, 4, dt); }
    if (this.rng.next() < dt * this.row(V_CI_CALL)) { const pair = this.rng.next() < 0.35; this.caw(b, pair); }
  }
  stepFeed(b: Bird, dt: f64): void {
    const known = b.site >= 0 && b.site < this.nSites, s = this.site(known ? b.site : 0);
    if (known) b.yaw += wrap(Math.atan2(s.x - b.x, s.z - b.z) - b.yaw) * Math.min(1, dt * 3);
    b.flap = toward(b.flap, this.row(V_FE_WINGS0), 6, dt); b.fold = toward(b.fold, this.row(V_FE_WINGS0 + 1), 6, dt); b.legs = toward(b.legs, 0, 8, dt);
    b.timer -= dt;
    if (b.pecks > 0) {
      b.peckT += dt * this.row(V_FE_RATE);
      b.peck = this.row(V_FE_PECK0) + this.row(V_FE_PECK1) * Math.max(0, Math.sin(b.peckT * Math.PI));
      b.head = toward(b.head, 0, 6, dt);
      if (b.peckT >= 1) { b.peckT = 0; b.pecks--; }
    } else {
      b.peck = toward(b.peck, this.row(V_FE_PECK2), 5, dt);
      this.lookAbout(b, dt, this.row(V_FE_LOOK0), this.row(V_FE_LOOK0 + 1));
      if (b.timer <= 0) {
        b.timer = this.rng.range(this.row(V_FE_PAUSE0), this.row(V_FE_PAUSE0 + 1));
        if (this.rng.next() < this.row(V_FE_SQUABBLE)) this.caw(b, true);
        if (this.rng.next() < this.row(V_FE_HOP) && known) {
          const i = this.rng.int(0, 5);
          this.groundSpot(s, <f64>i, 6);
          b.ax = b.x; b.az = b.z; b.hx = this.gx; b.hz = this.gz; b.hopT = 0; b.hopDur = this.row(V_FE_HOP_TIME); b.burst = 1;
        } else { b.pecks = <f64>this.rng.int(this.row(V_FE_PECKS0), this.row(V_FE_PECKS0 + 1)); b.peckT = 0; }
      }
    }
    if (b.hopT < 1) {
      b.hopT = Math.min(1, b.hopT + dt / b.hopDur);
      const u = b.hopT;
      b.x = b.ax + (b.hx - b.ax) * u; b.z = b.az + (b.hz - b.az) * u; b.y = heightAt(b.x, b.z) + this.row(V_LA_STAND) + Math.sin(u * Math.PI) * this.row(V_FE_HOP_HEIGHT);
      if (b.burst > 0) { b.fold = 0.3; b.flap = Math.sin(u * TAU) * 0.6; }
      if (u >= 1) b.burst = 0;
    } else b.y = heightAt(b.x, b.z) + this.row(V_LA_STAND);
  }
  depart(b: Bird): void {
    if (this.row(V_DEPART) != 1) { b.state = HIDDEN; return; }
    const spread = this.row(V_DE_SPREAD), ang = Math.atan2(b.z - pz, b.x - px) + this.rng.range(-spread, spread);
    if (b.state == FEED) { b.legs = 0; b.burst = 6; this.flapCall(b); }
    b.body = 0; b.site = -1;
    const distance = this.row(V_DE_DISTANCE), x = b.x + Math.cos(ang) * distance, y = b.y + this.rng.range(this.row(V_DE_UP0), this.row(V_DE_UP0 + 1)), z = b.z + Math.sin(ang) * distance;
    this.flyTo(b, x, y, z, this.row(V_DE_SPEED), this.row(V_DE_LIFT), HIDDEN);
  }
  stepSites(dt: f64): void {
    const flushAt = fast ? this.row(V_FLUSH0 + 1) : this.row(V_FLUSH0);
    for (let id = 0; id < this.nSites; id++) {
      const s = this.site(id);
      if (s.open == 0) continue;
      let mine = 0, near = FAR, feeding = false;
      for (let i = 0; i < this.nBirds; i++) {
        const b = this.bird(i);
        if (b.site != id) continue;
        store<i32>(this.mineAt + <usize>mine * 4, i); mine++;
        near = Math.min(near, Math.hypot(b.x - px, b.z - pz)); feeding = feeding || b.state == FEED;
      }
      if (mine == 0) { s.open = 0; s.visit = 3; continue; }
      const dist = Math.hypot(s.x - px, s.z - pz);
      for (let k = 0; k < mine; k++) {
        const b = this.bird(load<i32>(this.mineAt + <usize>k * 4));
        if (b.state == FEED) {
          if (near >= flushAt) continue;
          b.legs = 0; b.burst = 7; b.act = 1;
          const side = this.row(V_LI_SIDE);
          const x = b.x + this.rng.range(-side, side), y = b.y + this.rng.range(this.row(V_LI_UP0), this.row(V_LI_UP0 + 1)), z = b.z + this.rng.range(-side, side);
          this.flyTo(b, x, y, z, this.row(V_LI_SPEED), this.row(V_LI_LIFT), CIRCLE);
          this.flapCall(b); this.caw(b, false);
        } else if (b.state == CIRCLE && dist > this.row(V_FE_RELAND) && b.timer <= 0 && this.time < s.leaveT) {
          this.groundSpot(s, <f64>k, <f64>mine);
          const x = this.gx, z = this.gz;
          b.act = 0; this.flyTo(b, x, heightAt(x, z) + this.row(V_LA_STAND), z, this.row(V_LA_SPEED), this.row(V_LA_LIFT), FEED);
        }
      }
      s.visit = feeding ? 2 : 1;
      if (feeding) s.feedLeft -= dt;
      if (s.feedLeft <= 0 || this.time > s.leaveT) {
        for (let k = 0; k < mine; k++) this.depart(this.bird(load<i32>(this.mineAt + <usize>k * 4)));
        s.open = 0; s.visit = 3;
      }
    }
  }
  lookAbout(b: Bird, dt: f64, range: f64, rate: f64): void {
    if (this.rng.next() < dt * rate) b.headTo = this.rng.range(-range, range);
    b.head = toward(b.head, b.headTo, 7, dt);
  }
  /** the best perch `rMin`..`rMax` from (x, z), weighted, facing (ax, az) when `aimed`; -1 for none */
  pickPerch(x: f64, z: f64, rMin: f64, rMax: f64, aimed: bool, ax: f64, az: f64): i32 {
    let best = -1, bs: f64 = 0;
    for (let i = 0; i < this.nPerches; i++) {
      const qx = this.perch(i, 0), qz = this.perch(i, 2), d = Math.hypot(qx - x, qz - z);
      if (d < rMin || d > rMax) continue;
      let aim: f64 = 1;
      if (aimed) { let span = d * Math.hypot(ax - x, az - z); if (span == 0) span = 1; aim = Math.max(0.1, ((qx - x) * (ax - x) + (qz - z) * (az - z)) / span + 1); }
      const score = this.perch(i, 4) * aim * (0.6 + this.rng.next() * 0.8);
      if (score > bs) { bs = score; best = i; }
    }
    return best;
  }
  settle(b: Bird, p: i32): void {
    const qx = this.perch(p, 0), qy = this.perch(p, 1), qz = this.perch(p, 2), r = this.perch(p, 3);
    if (r < 0) {
      b.sx = qx; b.sy = qy + this.row(V_PO_STAND); b.sz = qz; b.syaw = FAR; // the engine's Infinity (no yaw: a point perch keeps its heading); v2 stores stay finite
      this.flyTo(b, b.sx, b.sy, b.sz, this.row(V_VI_SPEED), this.row(V_VI_LIFT), VISIT); return;
    }
    const cling = this.row(V_VI_CLING), ang = Math.atan2(pz - qz, px - qx) + this.rng.range(-cling, cling), rad = r + 0.05;
    b.sx = qx + Math.cos(ang) * rad; b.sy = qy; b.sz = qz + Math.sin(ang) * rad; b.syaw = Math.atan2(-Math.cos(ang), -Math.sin(ang));
    const back = this.row(V_VI_APPROACH0), down = this.row(V_VI_APPROACH0 + 1);
    this.flyTo(b, b.sx - Math.sin(b.syaw) * back, b.sy - down, b.sz - Math.cos(b.syaw) * back, this.row(V_VI_SPEED), this.row(V_VI_LIFT), VISIT);
  }
  arriveFrom(b: Bird, p: i32): void {
    const qx = this.perch(p, 0), qy = this.perch(p, 1), qz = this.perch(p, 2), back = this.row(V_VI_BACK), up = this.row(V_VI_UP);
    if (this.row(V_VI_FROM) == 0) { const x = px - fx * back, z = pz - fz * back; this.spawnAt(b, x, heightAt(x, z) + up, z, qx, qz); }
    else this.spawnAt(b, qx + (qx - px) * back, qy + up, qz + (qz - pz) * back, qx, qz);
    this.settle(b, p);
  }
  tryVisit(b: Bird): void {
    if (night < this.row(V_VI_ENTER0) || night > this.row(V_VI_ENTER0 + 1) || this.time < this.visitT) return;
    this.visitT = this.time + this.row(V_VI_EVERY);
    const p = this.pickPerch(px, pz, this.row(V_VI_NEAR0), this.row(V_VI_NEAR0 + 1), false, 0, 0);
    if (p >= 0) this.arriveFrom(b, p);
  }
  stepVisit(b: Bird, dt: f64): void {
    const d = Math.hypot(b.x - px, b.z - pz), stare = this.row(V_VI_STARE), acts = this.row(V_AC) == 1, drum = acts && this.row(V_DR) == 1;
    if (stare > 0 && d < stare) {
      const turn = this.row(V_VI_STARE_TURN);
      b.headTo = Math.max(-turn, Math.min(turn, wrap(Math.atan2(px - b.x, pz - b.z) - b.yaw))); b.head = toward(b.head, b.headTo, 2.5, dt);
    } else if (b.act <= 0) this.lookAbout(b, dt, this.row(V_VI_LOOK0), this.row(V_VI_LOOK0 + 1));
    b.flap = toward(b.flap, -0.05, 6, dt); b.fold = toward(b.fold, 1, 6, dt);
    b.timer -= dt;
    if (drum && b.act > 0) {
      b.act -= dt; b.hopT += dt * this.row(V_DR_RATE);
      b.peck = this.row(V_DR_PECK0) + this.row(V_DR_PECK0 + 1) * Math.abs(Math.sin(b.hopT * Math.PI));
    } else {
      const sway = this.row(V_VI_SWAY);
      b.peck = sway > 0 ? this.row(V_PO_PECK) + Math.sin(this.time * 0.7) * sway : toward(b.peck, this.row(V_PO_PECK), 6, dt);
      if (acts && b.timer <= 0) {
        b.timer = this.rng.range(this.row(V_AC_EVERY0), this.row(V_AC_EVERY0 + 1));
        const r = this.rng.next(), hitch = this.row(V_AC_HITCH0);
        if (r < hitch) b.y += this.row(V_AC_HITCH0 + 1);
        else if (r < hitch + this.row(V_AC_CALL)) { if (d < this.row(V_VI_WITHIN) && this.row(V_VI_CALL_CUE) >= 0) this.call(b.x, b.y, b.z, this.row(V_VI_CALL_CUE), this.row(V_VI_GAIN)); }
        else if (drum) {
          b.act = this.rng.range(this.row(V_DR_LENGTH0), this.row(V_DR_LENGTH0 + 1)); b.hopT = 0;
          if (d < this.row(V_DR_WITHIN)) { this.call(b.x, b.y, b.z, this.row(V_DR_CUE), this.row(V_VI_GAIN)); b.act = this.row(V_DR_VOICED); }
        }
      }
    }
    if (this.row(V_VC) == 1 && this.time >= b.peckT) {
      b.peckT = this.time + this.rng.range(this.row(V_VC_EVERY0), this.row(V_VC_EVERY0 + 1));
      if (d < this.row(V_VC_WITHIN)) this.call(b.x, b.y, b.z, this.row(V_VC_CUE), this.row(V_VI_GAIN));
    }
    if (night < this.row(V_VI_STAY0) || night > this.row(V_VI_STAY0 + 1) || d > this.row(V_VI_LEAVE)) {
      b.burst = 3; b.pitch = 0; this.depart(b); this.visitT = this.time + this.row(V_VI_LEAVE_WAIT); return;
    }
    if (d < this.row(V_VI_FLUSH)) {
      b.burst = 3; b.body = 0; b.pitch = 0; b.legs = this.row(V_VI_FLUSH_LEGS);
      if (this.row(V_VI_CALL_CUE) >= 0 && this.row(V_VI_FLUSH_CALL) == 1) this.call(b.x, b.y, b.z, this.row(V_VI_CALL_CUE), this.row(V_VI_GAIN));
      const aimed = this.row(V_VI_AIM) == 1 && guideTarget();
      const p = this.pickPerch(b.x, b.z, this.row(V_VI_RELOCATE0), this.row(V_VI_RELOCATE0 + 1), aimed, targetX, targetZ);
      if (p >= 0) this.settle(b, p); else { this.depart(b); this.visitT = this.time + this.row(V_VI_LEAVE_WAIT); }
    }
  }
  /** pageLife's packing: each shown bird into the wildlife draw at `n`, the next free copy */
  draw(matrices: usize, values: usize, n: i32): i32 {
    const scale = this.row(V_SCALE);
    for (let i = 0; i < this.nBirds && n < DRAW_CAPACITY; i++) {
      const b = this.bird(i);
      if (b.state == HIDDEN) continue;
      a0 = lane(b, this.row(V_LANE0)); a1 = lane(b, this.row(V_LANE0 + 1)); a2 = lane(b, this.row(V_LANE0 + 2)); a3 = lane(b, this.row(V_LANE0 + 3));
      b0 = lane(b, this.row(V_LANE0 + 4)); b1 = lane(b, this.row(V_LANE0 + 5)); b2 = lane(b, this.row(V_LANE0 + 6));
      // the library's fourth second lane: 1 when b1 > 0.5 or a1 < 0.5
      b3 = b1 > 0.5 || a1 < 0.5 ? 1 : 0;
      pack(matrices, values, n, b.x, b.y, b.z, b.pitch, b.yaw, b.roll, scale);
      n++;
    }
    return n;
  }
}

// ── the guide flock (AmbientFlock with a guide only): a pass toward the place, then gone ──
@unmanaged class Guides {
  nBirds: i32; pad: i32; rng: Rng; birdsAt: usize;
  px: f64; py: f64; pz: f64;
  bird(i: i32): Bird { return changetype<Bird>(this.birdsAt + <usize>i * offsetof<Bird>()); }
  row(k: i32): f64 { return unchecked(guideConfig()[k]); }
  init(at: usize): usize {
    const n = <i32>this.row(G_COUNT);
    this.nBirds = n; this.rng = changetype<Rng>(at); at += 16; this.rng.s = <u32>this.row(G_SEED);
    this.birdsAt = at; at += <usize>n * offsetof<Bird>();
    for (let i = 0; i < n; i++) {
      const b = this.bird(i);
      b.state = HIDDEN; b.x = 0; b.y = 0; b.z = 0; b.yaw = 0; b.pitch = 0; b.roll = 0; b.flap = 0.12; b.fold = 0; b.head = 0; b.legs = 1; b.peck = 0; b.body = 0;
      b.phase = this.rng.range(0, 6.28); b.t = 0; b.dur = 1; b.timer = 0; b.flapT = 0; b.burst = 0; b.glide = this.rng.range(1, 4); b.call = 0;
    }
    return at;
  }
  wings(b: Bird, dt: f64): void {
    let flap = b.flap, fold = b.fold;
    if (b.burst > 0) {
      let phase = dt; const n = <i32>this.row(G_PHASES);
      for (let k = 0; k < n; k++) phase *= this.row(G_PHASE0 + k);
      b.flapT += phase;
      flap = Math.sin(b.flapT) * this.row(G_AMPLITUDE); fold = Math.max(0, -Math.sin(b.flapT - this.row(G_FOLD_PHASE))) * this.row(G_FOLD_AMPLITUDE);
      if (b.flapT >= TAU) {
        b.flapT -= TAU; b.burst--;
        if (b.burst == 0) b.glide = this.row(G_GLIDE0) == this.row(G_GLIDE0 + 1) ? this.row(G_GLIDE0) : this.rng.range(this.row(G_GLIDE0), this.row(G_GLIDE0 + 1));
      }
    } else {
      flap += (this.row(G_REST0) - flap) * Math.min(1, dt * this.row(G_RATES0)); fold += (this.row(G_REST0 + 1) - fold) * Math.min(1, dt * this.row(G_RATES0 + 1));
      b.glide -= dt;
      if (b.glide <= 0) { b.burst = this.row(G_BEATS0) == this.row(G_BEATS0 + 1) ? this.row(G_BEATS0) : <f64>this.rng.int(this.row(G_BEATS0), this.row(G_BEATS0 + 1)); b.flapT = 0; }
    }
    b.flap = flap; b.fold = fold;
  }
  face(b: Bird, dx: f64, dy: f64, dz: f64, dt: f64, bank: f64): void {
    const dh = Math.hypot(dx, dz);
    if (dh < this.row(G_EPSILON)) return;
    const turn = Math.atan2(dx, dz) - b.yaw, dyaw = Math.atan2(Math.sin(turn), Math.cos(turn));
    b.yaw += dyaw;
    b.pitch += (Math.atan2(dy, dh) * this.row(G_PITCH) - b.pitch) * Math.min(1, dt * this.row(G_PITCH_RATE));
    const limit = this.row(G_BANK_LIMIT), turnBank = Math.max(-limit, Math.min(limit, dyaw / Math.max(dt, 1e-3) * bank));
    b.roll += (turnBank - b.roll) * Math.min(1, dt * this.row(G_BANK_RATE));
  }
  update(dt: f64): void {
    if (dt <= 0) return;
    for (let i = 0; i < this.nBirds; i++) {
      const b = this.bird(i);
      if (b.state != GUIDING) continue;
      b.t += dt;
      const u = Math.max(0, Math.min(1, b.t / b.dur)), v = 1 - u, w0 = v * v, w1 = 2 * v * u, w2 = u * u;
      this.px = b.ax * w0 + b.bx * w1 + b.tx * w2; this.py = b.ay * w0 + b.by * w1 + b.ty * w2; this.pz = b.az * w0 + b.bz * w1 + b.tz * w2;
      this.face(b, this.px - b.x, this.py - b.y, this.pz - b.z, dt, this.row(G_G_BANK)); b.x = this.px; b.y = this.py; b.z = this.pz;
      this.wings(b, dt);
      if (u >= 1) b.state = HIDDEN;
    }
  }
  /** AmbientFlock.guide: a pass toward (tx, tz) past the player; false when too few birds are free */
  guide(tx: f64, tz: f64): bool {
    let dx = tx - px, dz = tz - pz;
    const dist = Math.hypot(dx, dz);
    if (dist < 1) return false;
    dx /= dist; dz /= dist;
    const rx = dz, rz = -dx, gy = Math.max(py, heightAt(px, pz));
    const sx = px - dx * this.row(G_G_START0) + rx * this.row(G_G_START0 + 1), sz = pz - dz * this.row(G_G_START0) + rz * this.row(G_G_START0 + 1);
    const sy = Math.max(gy, heightAt(sx, sz)) + this.row(G_G_START0 + 2);
    const qx = px + dx * this.row(G_G_PASS0) + rx * this.row(G_G_PASS0 + 1), qz = pz + dz * this.row(G_G_PASS0) + rz * this.row(G_G_PASS0 + 1), qy = gy + this.row(G_G_PASS0 + 2);
    const L = Math.min(this.row(G_G_END_MAX), Math.max(this.row(G_G_END_MIN), dist));
    let floor = gy;
    for (let k = 1; k <= 6; k++) { const f = (L * <f64>k) / 6; floor = Math.max(floor, heightAt(px + dx * f, pz + dz * f)); }
    const ex = px + dx * L, ez = pz + dz * L, ey = floor + this.row(G_G_END_UP);
    const a = hypot3(qx - sx, qy - sy, qz - sz), c = hypot3(ex - qx, ey - qy, ez - qz);
    const t = Math.min(0.8, Math.max(0.2, a / (a + c))), k2 = 2 * t * (1 - t), s2 = (1 - t) * (1 - t);
    const cx = (qx - s2 * sx - t * t * ex) / k2, cy = Math.max(qy, (qy - s2 * sy - t * t * ey) / k2), cz = (qz - s2 * sz - t * t * ez) / k2;
    const dur = (a + c) / this.row(G_G_SPEED);
    const fs = formation(), nf = fs.length / 3;
    let free = 0;
    for (let i = 0; i < this.nBirds; i++) if (this.free(this.bird(i))) free++;
    if (free < nf) return false;
    for (let k = 0; k < nf; k++) {
      const back = fs[k * 3], side = fs[k * 3 + 1], up = fs[k * 3 + 2];
      let best = -1, bestScore = -FAR;
      for (let i = 0; i < this.nBirds; i++) {
        const b = this.bird(i);
        if (!this.free(b)) continue;
        const score = Math.hypot(b.x - px, b.z - pz) + 1e6;
        if (score > bestScore) { bestScore = score; best = i; }
      }
      if (best < 0) continue;
      const b = this.bird(best);
      const ox = -dx * back + rx * side, oz = -dz * back + rz * side;
      b.ax = sx + ox; b.ay = sy + up; b.az = sz + oz; b.bx = cx + ox; b.by = cy + up; b.bz = cz + oz; b.tx = ex + ox; b.ty = ey + up; b.tz = ez + oz;
      b.x = b.ax; b.y = b.ay; b.z = b.az; b.yaw = Math.atan2(dx, dz); b.pitch = 0; b.roll = 0; b.legs = 1; b.head = 0;
      b.state = GUIDING; b.t = -<f64>k * this.row(G_G_STAGGER); b.dur = dur; b.call = k == 0 ? 1 : 0; b.burst = 3 + <f64>k; b.flapT = <f64>k * 1.3; b.glide = 0;
    }
    return true;
  }
  /** no wheel and no perch: only a hidden bird is free */
  free(b: Bird): bool { return b.state == HIDDEN; }
  /** the guide flock's own draw: each shown bird, both attributes from its lanes */
  draw(record: usize, capacity: i32): void {
    const scale = this.row(G_SCALE), matrices = record + 16, values = matrices + <usize>capacity * 64;
    let n = 0;
    for (let i = 0; i < this.nBirds && n < capacity; i++) {
      const b = this.bird(i);
      if (b.state == HIDDEN) continue;
      a0 = lane(b, this.row(G_LANE0)); a1 = lane(b, this.row(G_LANE0 + 1)); a2 = lane(b, this.row(G_LANE0 + 2)); a3 = lane(b, this.row(G_LANE0 + 3));
      b0 = lane(b, this.row(G_LANE0 + 4)); b1 = lane(b, this.row(G_LANE0 + 5)); b2 = lane(b, this.row(G_LANE0 + 6)); b3 = lane(b, this.row(G_LANE0 + 7));
      pack(matrices, values, n, b.x, b.y, b.z, b.pitch, b.yaw, b.roll, scale);
      n++;
    }
    store<u32>(record, n); store<u32>(record + 4, 0); store<u32>(record + 8, n); store<u32>(record + 12, 0);
  }
}

// ── the carcasses (page life's actor.died tracking and behaviour/ambient.as's rules) ──
let carcassesAt: usize = 0;
let nCarcasses: i32 = 0;
let aliveAt: usize = 0;
/** per pool slot: its body dimmed (skinned), its body faded; both end when the slot's body goes or lives */
let dimmedAt: usize = 0;
let fadedAt: usize = 0;
function carcassAt(i: i32): Carcass { return changetype<Carcass>(carcassesAt + <usize>i * offsetof<Carcass>()); }
function crow(k: i32): f64 { return unchecked(carcass()[k]); }

let visitorsAt: usize = 0;
let guides: Guides = changetype<Guides>(0);
function visitors(i: i32): Visitors { return changetype<Visitors>(visitorsAt + <usize>i * offsetof<Visitors>()); }

/** each slot that was alive last frame and lies dead now is a new carcass, its arrival drawn from the page's random */
function deaths(): void {
  for (let kind = 0; kind < KINDS; kind++) for (let slot = 0; slot < SLOTS; slot++) {
    const was = load<u8>(aliveAt + <usize>(kind * SLOTS + slot)), present = slotValue(kind, slot, 0) > 0.5, alive = slotValue(kind, slot, 5) > 0.5;
    if (was == 1 && present && !alive && nCarcasses < MAX_CARCASSES) {
      const c = carcassAt(nCarcasses); nCarcasses++;
      const draw = Math.max(0, Math.min(1, pageRng.next()));
      c.kind = kind; c.slot = slot; c.killT = now; c.comeT = now + (crow(C_ARRIVAL0) + draw * (crow(C_ARRIVAL0 + 1) - crow(C_ARRIVAL0))); c.harvestT = -1; c.site = -1;
    }
    store<u8>(aliveAt + <usize>(kind * SLOTS + slot), present && alive ? 1 : 0);
    if (!present || alive) { store<u8>(dimmedAt + <usize>(kind * SLOTS + slot), 0); store<u8>(fadedAt + <usize>(kind * SLOTS + slot), 0); }
  }
}
/** whether a pool slot holds a dead body at the harvest's point */
function harvestedAt(kind: i32, slot: i32): bool {
  return slotValue(kind, slot, 0) > 0.5 && slotValue(kind, slot, 5) < 0.5
    && Math.abs(slotValue(kind, slot, 1) - harvestX) < 1e-3 && Math.abs(slotValue(kind, slot, 3) - harvestZ) < 1e-3;
}
/** a hold started (page life's harvest hook): its carcass is skinned now; one the page never tracked is tracked, aged
 *  and its ravens' arrival drawn at the harvest's share (drawn even for a body past the pools, as page life draws) */
let harvestSeen: bool = false;
function harvests(count: f64): void {
  if (!harvestSeen) { harvestSeen = true; harvestCount = count; return; }
  if (count == harvestCount) return;
  harvestCount = count;
  for (let i = 0; i < nCarcasses; i++) { const c = carcassAt(i); if (harvestedAt(c.kind, c.slot)) { c.harvestT = now; return; } }
  const draw = Math.max(0, Math.min(1, pageRng.next()));
  if (nCarcasses >= MAX_CARCASSES) return;
  for (let kind = 0; kind < KINDS; kind++) for (let slot = 0; slot < SLOTS; slot++) {
    if (!harvestedAt(kind, slot)) continue;
    const c = carcassAt(nCarcasses); nCarcasses++;
    c.kind = kind; c.slot = slot; c.killT = now - crow(C_UNTRACKED_AGE);
    c.comeT = now + (crow(C_ARRIVAL0) + draw * (crow(C_ARRIVAL0 + 1) - crow(C_ARRIVAL0))) * crow(C_HARVEST_DELAY); c.harvestT = now; c.site = -1;
    return;
  }
}
/** ambient.as's carcass rule, for one carcass; whether it is removed (`gather` set when it gathers; a skinned one
 *  dims, and fades as it goes when its ravens have left or given up) */
let gatherWanted: i32 = 0;
let dimWanted: bool = false, fadeWanted: bool = false;
function carcassRule(c: Carcass, present: bool, visit: i32, distance: f64): bool {
  gatherWanted = 0; dimWanted = false; fadeWanted = false;
  if (!present) return true;
  if (c.site == -1 && now >= c.comeT) gatherWanted = distance > crow(C_REACH) ? -2 : 1;
  const left = c.site == -2 || (c.site >= 0 && visit == 3);
  if (c.harvestT >= 0) {
    dimWanted = true;
    if (left || now - c.harvestT > crow(C_GIVE_UP)) { fadeWanted = true; return true; }
    return false;
  }
  return left && now - c.killT > crow(C_KEEP);
}
function updateCarcasses(): void {
  const ravens = visitors(0);
  for (let k = 0; k < 256; k++) {
    const i = nCarcasses - 1 - k; if (i < 0) break;
    const c = carcassAt(i);
    // a slot that now holds a live body (its carcass despawned and the slot rebound) or none: the carcass is gone
    const present = slotValue(c.kind, c.slot, 0) > 0.5 && slotValue(c.kind, c.slot, 5) < 0.5;
    const x = slotValue(c.kind, c.slot, 1), z = slotValue(c.kind, c.slot, 3), distance = Math.hypot(x - px, z - pz);
    let remove = carcassRule(c, present, ravens.siteVisit(c.site), distance);
    if (gatherWanted != 0) {
      c.site = gatherWanted == 1 ? ravens.gather(x, z, crow(C_WIDTH0 + c.kind), <i32>crow(C_VISITORS0 + c.kind)) : -2;
      if (c.site < 0) c.site = -2;
      remove = carcassRule(c, present, ravens.siteVisit(c.site), distance);
    }
    if (dimWanted) store<u8>(dimmedAt + <usize>(c.kind * SLOTS + c.slot), 1);
    if (fadeWanted) store<u8>(fadedAt + <usize>(c.kind * SLOTS + c.slot), 1);
    if (remove) {
      if (c.site >= 0) ravens.release(c.site);
      for (let j = i; j < nCarcasses - 1; j++) memory.copy(carcassesAt + <usize>j * offsetof<Carcass>(), carcassesAt + <usize>(j + 1) * offsetof<Carcass>(), offsetof<Carcass>());
      nCarcasses--;
    }
  }
}

// ── the frame ──
let credit: f64 = 0, elapsed: f64 = 0, decisionTime: f64 = 0;
/** the 30 Hz ambient tick (TickScheduler `fx` at the player): the time since its last step, or 0 between steps */
function ambientStep(dt: f64): f64 {
  elapsed += dt; credit += dt;
  if (credit + 1e-9 < 1.0 / 30) return 0;
  credit = Math.max(0, credit - Math.floor((credit + 1e-9) * 30) / 30);
  const out = elapsed; elapsed = 0; return out;
}

export function ws_abi(): i32 { return 2; }
export function ws_io(): i32 { return IO; }
export function ws_init(lo: i32, hi: i32, fuel: i32): i32 {
  if (visitorsAt != 0) return fuel;
  let at: usize = (__heap_base + 15) & ~15;
  visitorsAt = at; at += (<usize>VISITORS * offsetof<Visitors>() + 15) & ~15;
  guides = changetype<Guides>(at); at += (offsetof<Guides>() + 15) & ~15;
  pageRng = changetype<Rng>(at); at += 16; pageRng.s = <u32>crow(C_SEED);
  callsAt = at; at += <usize>MAX_CALLS * 40;
  carcassesAt = at; at += <usize>MAX_CARCASSES * offsetof<Carcass>();
  aliveAt = at; at += (<usize>(KINDS * SLOTS) + 15) & ~15;
  memory.fill(aliveAt, 0, <usize>(KINDS * SLOTS));
  dimmedAt = at; at += (<usize>(KINDS * SLOTS) + 15) & ~15;
  memory.fill(dimmedAt, 0, <usize>(KINDS * SLOTS));
  fadedAt = at; at += (<usize>(KINDS * SLOTS) + 15) & ~15;
  memory.fill(fadedAt, 0, <usize>(KINDS * SLOTS));
  for (let i = 0; i < VISITORS; i++) at = visitors(i).init(i, at);
  at = guides.init(at);
  if (at > <usize>PAGES * 65536) unreachable();
  return fuel;
}

function entry(kind: i32): usize { return <usize>(IO + HEADER + (kind - 1) * ENTRY); }
function region(kind: i32): usize { return <usize>IO + <usize>load<i32>(entry(kind) + 4); }

export function ws_view(dt: f64, alpha: f64, fuel: i32): i32 {
  const stamp = region(SAMPLE_DIRECTORY);
  if (load<i32>(stamp + 4) == 0 || visitorsAt == 0) return fuel;
  const c = <usize>IO + <usize>load<i32>(stamp + 20);
  px = load<f64>(c); py = load<f64>(c + 8); pz = load<f64>(c + 16); now = load<f64>(c + 24);
  night = load<f64>(c + 32); fighting = load<f64>(c + 40); fx = load<f64>(c + 48); fz = load<f64>(c + 56); fast = load<f64>(c + 64) > 0.5;
  const count = load<f64>(c + 72); harvestX = load<f64>(c + 80); harvestZ = load<f64>(c + 88);
  poolsAt = c + 96; placesAt = region(ARRAYS);
  calls = 0;
  if (!guideStarted) { guideStarted = true; guideNext = now + guideConfig()[G_GP_INITIAL]; }
  deaths();
  harvests(count);
  const ambientDt = ambientStep(dt);
  decisionTime += dt;
  if (ambientDt > 0 && decisionTime >= 0.1) { updateCarcasses(); decisionTime = 0; }
  // the channels: the draw's glow follows the night, then each slot's coat share (1 its own) and fade
  const bank = region(CHANNELS), g0 = crow(C_GLOW0), t = Math.min(1, Math.max(0, (night - g0) / (crow(C_GLOW1) - g0)));
  store<f64>(bank, t * t * (3 - 2 * t));
  const tint = crow(C_TINT), slots = KINDS * SLOTS;
  for (let i = 0; i < slots; i++) {
    store<f64>(bank + <usize>(1 + i) * 8, load<u8>(dimmedAt + <usize>i) == 1 ? tint : 1.0);
    store<f64>(bank + <usize>(1 + slots + i) * 8, load<u8>(fadedAt + <usize>i) == 1 ? 1.0 : 0.0);
  }
  store<i32>(entry(CHANNELS) + 16, 1 + 2 * slots); store<i32>(IO + 76, 1 + 2 * slots);
  // a gather's croak and a release's wings land in the ravens' calls, which their update clears unheard (pageLife's order)
  calls = 0;
  // the place guide on its period: a pass when it is not night and not a fight, and its call at the first guide bird
  if (ambientDt > 0 && now >= guideNext) {
    const row = guideConfig(), base = now;
    guideNext = base + pageRng.range(row[G_GP_PERIOD0], row[G_GP_PERIOD0 + 1]);
    if (night < 0.5 && fighting == 0 && guideTarget() && guides.guide(targetX, targetZ)) {
      const lead = guides.bird(0);
      call(lead.x, lead.y, lead.z, row[G_GP_CUE], row[G_GP_GAIN]);
    }
  }
  // the visitor flocks into the wildlife draw (batch 0), in page-life order
  const record = region(BATCHES), matrices = record + 16, values = matrices + <usize>DRAW_CAPACITY * 64;
  let n = 0;
  for (let i = 0; i < VISITORS; i++) { const f = visitors(i); f.update(ambientDt); n = f.draw(matrices, values, n); }
  store<u32>(record, n); store<u32>(record + 4, 0); store<u32>(record + 8, n); store<u32>(record + 12, 0);
  // the guide flock, every frame, into its own draw (batch 1)
  guides.update(dt);
  const capacity = <i32>guideConfig()[G_COUNT];
  guides.draw(record + <usize>(4 + DRAW_CAPACITY * (16 + VALUES)) * 4, capacity);
  // the calls as view sounds, at most the lent capacity
  const lent = load<i32>(entry(COMMANDS) + 12), out = region(COMMANDS), m = min(calls, lent);
  for (let i = 0; i < m; i++) {
    const at = out + <usize>i * 64, from = callsAt + <usize>i * 40;
    store<u32>(at, 0); store<u32>(at + 4, SOUND_OP); store<u32>(at + 8, <u32>load<f64>(from + 24)); store<u32>(at + 12, 0);
    store<f64>(at + 16, load<f64>(from)); store<f64>(at + 24, load<f64>(from + 8)); store<f64>(at + 32, load<f64>(from + 16));
    store<f64>(at + 40, load<f64>(from + 32)); store<f64>(at + 48, 1); store<f64>(at + 56, 0);
  }
  if (lent > 0) { store<i32>(entry(COMMANDS) + 16, m); store<i32>(IO + 56, m); }
  return fuel;
}
