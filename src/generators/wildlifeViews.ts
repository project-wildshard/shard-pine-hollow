import { JOURNAL } from './journalContent';
import type { PageLifeRows } from '@wildshard/sdk/rows';

/**
 * HOST-AUDIT HA16: the forest's wildlife as its own view module (`behaviour/wildlife.as`), in place of the engine's
 * page-life host (`page.life` over `actors/page-life.json`). This writes the module's data file (`wildlifeData.ts`:
 * each flock's row in the layout wildlife.as reads, its perches, the guide's formation and policy, the carcass rules'
 * numbers, and the ground grid the birds read) from the same page-life rows, and the view program's rows: the
 * wildlife posed draw and the guide flock's draw (both from `look/wildlife-draw.json`, each copy's matrix and its
 * two pose attributes), the player, the clock, the sky's night, combat, the camera's flat forward and sprinting,
 * the page's timed harvest (its count and last body), the four carcass species' pools and the compendium's places as
 * samples, the draw's glow as a look channel, each carcass slot's coat share and fade as field channels (a skinned
 * carcass dims, then fades when the ravens leave it or give up), and the birds' calls as view sounds.
 */

type Life = PageLifeRows;
type FlockRow = Life['flocks'][number]['row'];

/** the visitor flocks in draw order (packed into the wildlife draw), then the guide flock (its own draw) */
export const VISITOR_FLOCKS = ['scavengers', 'sentinel', 'trunk-forager'] as const;
export const GUIDE_FLOCK_ID = 'guide';
/** the carcass species, in pool order */
export const CARCASS_KINDS = ['deer', 'boar', 'elk', 'bear'] as const;
/** slots a carcass species' pool reports (its live and dead bodies on the page) */
export const CARCASS_SLOTS = 32;
/** the posed library both draws come from, and its look name and glow parameter */
export const WILDLIFE_LIBRARY = 'look/wildlife-draw.json';
export const WILDLIFE_LOOK = 'pine-wildlife';
export const WILDLIFE_DRAW = 'pine.wildlife';
export const GUIDE_DRAW = 'pine.wildlife.guide';
/** the ground grid the birds read: every post of the forest's baked terrain (256 a side over 500 m, before the host's
 *  datum shift), in centimetres above `base` (u16) */
export const WILDLIFE_GROUND = { x0: -250, z0: -250, step: 500 / 255, nx: 256, nz: 256, base: -100, unit: 0.01 } as const;
export const WILDLIFE_PAGES = 4;
/** the most calls one frame plays */
export const WILDLIFE_CALLS = 16;

const LANE_CODES: Readonly<Record<string, number>> = { flap: 0, fold: 1, head: 2, legs: 3, peck: 4, body: 5 };
/** a pose lane: a bird field's code, or 10 plus a constant */
const lane = (value: unknown): number => typeof value === 'number' ? 10 + value : LANE_CODES[String(value)] ?? -1;

/** a visitor flock's row, in wildlife.as's layout (the keys name its indices) */
export const VISITOR_KEYS = [
  'SEED', 'COUNT', 'SCALE', 'PITCH', 'PITCH_RATE', 'BANK', 'BANK_LIMIT', 'BANK_RATE', 'EPSILON', 'WAVE', 'AMPLITUDE_FLIGHT',
  'PHASES', 'PHASE0', 'PHASE1', 'PHASE2', 'AMPLITUDE', 'FOLD_PHASE', 'FOLD_AMPLITUDE', 'REST0', 'REST1', 'RATES0', 'RATES1', 'GLIDE0', 'GLIDE1', 'BEATS0', 'BEATS1',
  'LANE0', 'LANE1', 'LANE2', 'LANE3', 'LANE4', 'LANE5', 'LANE6',
  'SC', 'AR_FAR0', 'AR_FAR1', 'AR_UP0', 'AR_UP1', 'AR_NEAR', 'AR_HEIGHT', 'AR_SPEED', 'AR_LIFT',
  'CI_RADIUS0', 'CI_RADIUS1', 'CI_LOW0', 'CI_LOW1', 'CI_HIGH0', 'CI_HIGH1', 'CI_SPEED0', 'CI_SPEED1', 'CI_TIMER0', 'CI_TIMER1', 'CI_BEAT', 'CI_CALL',
  'LA_SPEED', 'LA_LIFT', 'LA_RING0', 'LA_RING1', 'LA_STAND', 'LA_PAUSE0', 'LA_PAUSE1', 'LA_PITCH',
  'FE_PECKS0', 'FE_PECKS1', 'FE_PAUSE0', 'FE_PAUSE1', 'FE_HOP', 'FE_SQUABBLE', 'FE_RATE', 'FE_TIME0', 'FE_TIME1', 'FE_LEAVE', 'FE_RELAND',
  'FE_LOOK0', 'FE_LOOK1', 'FE_WINGS0', 'FE_WINGS1', 'FE_PECK0', 'FE_PECK1', 'FE_PECK2', 'FE_HOP_TIME', 'FE_HOP_HEIGHT',
  'FLUSH0', 'FLUSH1', 'LI_UP0', 'LI_UP1', 'LI_SIDE', 'LI_SPEED', 'LI_LIFT',
  'VO_CALL', 'VO_PAIR', 'VO_FLAP', 'VO_GAIN', 'VO_FLAP_GAIN', 'VO_GAP0', 'VO_GAP1', 'VO_FLAP_GAP',
  'DEPART', 'DE_DISTANCE', 'DE_UP0', 'DE_UP1', 'DE_SPEED', 'DE_LIFT', 'DE_SPREAD',
  'VI', 'VI_ENTER0', 'VI_ENTER1', 'VI_STAY0', 'VI_STAY1', 'VI_NEAR0', 'VI_NEAR1', 'VI_FROM', 'VI_BACK', 'VI_UP',
  'PO_PITCH', 'PO_BODY', 'PO_LEGS', 'PO_STAND', 'PO_PECK', 'VI_SWAY', 'VI_STARE', 'VI_STARE_TURN', 'VI_LOOK0', 'VI_LOOK1',
  'VC', 'VC_CUE', 'VC_EVERY0', 'VC_EVERY1', 'VC_FIRST0', 'VC_FIRST1', 'VC_WITHIN',
  'VI_FLUSH', 'VI_FLUSH_LEGS', 'VI_RELOCATE0', 'VI_RELOCATE1', 'VI_AIM', 'VI_LEAVE', 'VI_LEAVE_WAIT', 'VI_EVERY', 'VI_SPEED', 'VI_LIFT',
  'VI_APPROACH0', 'VI_APPROACH1', 'VI_CLING', 'VI_SAG', 'VI_WITHIN', 'VI_CALL_CUE', 'VI_FLUSH_CALL', 'VI_GAIN',
  'AC', 'AC_FIRST0', 'AC_FIRST1', 'AC_EVERY0', 'AC_EVERY1', 'AC_HITCH0', 'AC_HITCH1', 'AC_CALL',
  'DR', 'DR_CUE', 'DR_LENGTH0', 'DR_LENGTH1', 'DR_VOICED', 'DR_WITHIN', 'DR_RATE', 'DR_PECK0', 'DR_PECK1',
] as const;
/** the guide flock's row, in wildlife.as's layout */
export const GUIDE_KEYS = [
  'SEED', 'COUNT', 'SCALE', 'PITCH', 'PITCH_RATE', 'BANK', 'BANK_LIMIT', 'BANK_RATE', 'EPSILON',
  'PHASES', 'PHASE0', 'PHASE1', 'PHASE2', 'AMPLITUDE', 'FOLD_PHASE', 'FOLD_AMPLITUDE', 'REST0', 'REST1', 'RATES0', 'RATES1', 'GLIDE0', 'GLIDE1', 'BEATS0', 'BEATS1',
  'LANE0', 'LANE1', 'LANE2', 'LANE3', 'LANE4', 'LANE5', 'LANE6', 'LANE7',
  'G_SPEED', 'G_BORROW', 'G_START0', 'G_START1', 'G_START2', 'G_PASS0', 'G_PASS1', 'G_PASS2', 'G_END_MIN', 'G_END_MAX', 'G_END_UP', 'G_STAGGER', 'G_BANK',
  'GP_CENTRE', 'GP_MIN', 'GP_MAX', 'GP_INITIAL', 'GP_PERIOD0', 'GP_PERIOD1', 'GP_CUE', 'GP_GAIN',
] as const;
/** the page's carcass rules' numbers (its `carcasses` row and the ambient program's): a skinned carcass's coat share
 *  (`TINT`), the age an untracked one is given and the share of the arrival draw the ravens take to come to it */
export const CARCASS_KEYS = ['SEED', 'ARRIVAL0', 'ARRIVAL1', 'REACH', 'GIVE_UP', 'KEEP', 'GLOW0', 'GLOW1', 'WIDTH0', 'WIDTH1', 'WIDTH2', 'WIDTH3', 'VISITORS0', 'VISITORS1', 'VISITORS2', 'VISITORS3',
  'TINT', 'UNTRACKED_AGE', 'HARVEST_DELAY'] as const;

type Pair = readonly [number, number] | readonly number[];
const pair = (value: Pair | undefined): [number, number] => [value?.[0] ?? 0, value?.[1] ?? 0];

/** the values in the keys' order; a key without a finite number (a row the layout does not cover) refuses */
function laid(keys: readonly string[], values: Readonly<Record<string, number | undefined>>, what: string): number[] {
  const out = keys.map(key => values[key] ?? Number.NaN);
  if (out.some(value => !Number.isFinite(value))) throw new Error(`${what} is not the module's layout`);
  return out;
}
function wingbeat(row: FlockRow): Record<string, number> {
  const beat = row.wingbeats[row.wingbeat];
  if (beat === undefined) throw new Error('Flock lacks its wingbeat');
  const [rest0, rest1] = pair(beat.rest), [rates0, rates1] = pair(beat.rates), [glide0, glide1] = pair(beat.glide), [beats0, beats1] = pair(beat.beats);
  return { PHASES: beat.phase.length, PHASE0: beat.phase[0] ?? 1, PHASE1: beat.phase[1] ?? 1, PHASE2: beat.phase[2] ?? 1, AMPLITUDE: beat.amplitude, FOLD_PHASE: beat.foldPhase,
    FOLD_AMPLITUDE: beat.foldAmplitude, REST0: rest0, REST1: rest1, RATES0: rates0, RATES1: rates1, GLIDE0: glide0, GLIDE1: glide1, BEATS0: beats0, BEATS1: beats1 };
}
function flight(row: FlockRow): Record<string, number> {
  const f = row.flight;
  return { SEED: row.seed, COUNT: row.count, SCALE: row.scale, PITCH: f.pitch, PITCH_RATE: f.pitchRate, BANK: f.bank, BANK_LIMIT: f.bankLimit, BANK_RATE: f.bankRate,
    EPSILON: f.directionEpsilon ?? 1e-5, WAVE: f.wave, AMPLITUDE_FLIGHT: f.amplitude };
}

/** One visitor flock's row in wildlife.as's layout. */
export function visitorConfig(row: FlockRow, cues: readonly string[]): number[] {
  const cue = (id: string | null | undefined): number => { if (id === null || id === undefined) return -1; const at = cues.indexOf(id); if (at === -1) throw new Error(`Unknown wildlife cue ${id}`); return at; };
  const [a, b] = row.channels, sc = row.scavenge, vi = row.visit, de = sc?.depart ?? vi?.depart;
  if (b === null || b === undefined) throw new Error('A wildlife flock poses both attributes');
  const lanes = [...a, ...b.slice(0, 3)].map(lane);
  if (lanes.length !== 7 || lanes.some(code => code < 0)) throw new Error('A wildlife flock lane is not a pose field');
  const acts = vi?.acts ?? null, drum = acts?.drum ?? null, vc = vi?.call ?? null;
  return laid(VISITOR_KEYS, {
    ...flight(row), ...wingbeat(row), ...Object.fromEntries(lanes.map((code, i) => [`LANE${String(i)}`, code])),
    SC: sc === null ? 0 : 1, AR_FAR0: pair(sc?.arrive.far)[0], AR_FAR1: pair(sc?.arrive.far)[1], AR_UP0: pair(sc?.arrive.up)[0], AR_UP1: pair(sc?.arrive.up)[1],
    AR_NEAR: sc?.arrive.near ?? 0, AR_HEIGHT: sc?.arrive.height ?? 0, AR_SPEED: sc?.arrive.speed ?? 1, AR_LIFT: sc?.arrive.lift ?? 0,
    CI_RADIUS0: pair(sc?.circle.radius)[0], CI_RADIUS1: pair(sc?.circle.radius)[1], CI_LOW0: pair(sc?.circle.low)[0], CI_LOW1: pair(sc?.circle.low)[1],
    CI_HIGH0: pair(sc?.circle.high)[0], CI_HIGH1: pair(sc?.circle.high)[1], CI_SPEED0: pair(sc?.circle.speed)[0], CI_SPEED1: pair(sc?.circle.speed)[1],
    CI_TIMER0: pair(sc?.circle.timer)[0], CI_TIMER1: pair(sc?.circle.timer)[1], CI_BEAT: sc?.circle.beat ?? 0, CI_CALL: sc?.circle.call ?? 0,
    LA_SPEED: sc?.land.speed ?? 1, LA_LIFT: sc?.land.lift ?? 0, LA_RING0: pair(sc?.land.ring)[0], LA_RING1: pair(sc?.land.ring)[1], LA_STAND: sc?.land.stand ?? 0,
    LA_PAUSE0: pair(sc?.land.pause)[0], LA_PAUSE1: pair(sc?.land.pause)[1], LA_PITCH: sc?.land.pitch ?? 0,
    FE_PECKS0: pair(sc?.feed.pecks)[0], FE_PECKS1: pair(sc?.feed.pecks)[1], FE_PAUSE0: pair(sc?.feed.pause)[0], FE_PAUSE1: pair(sc?.feed.pause)[1], FE_HOP: sc?.feed.hop ?? 0,
    FE_SQUABBLE: sc?.feed.squabble ?? 0, FE_RATE: sc?.feed.rate ?? 0, FE_TIME0: pair(sc?.feed.time)[0], FE_TIME1: pair(sc?.feed.time)[1], FE_LEAVE: sc?.feed.leave ?? 0,
    FE_RELAND: sc?.feed.reland ?? 0, FE_LOOK0: pair(sc?.feed.look)[0], FE_LOOK1: pair(sc?.feed.look)[1], FE_WINGS0: pair(sc?.feed.wings)[0], FE_WINGS1: pair(sc?.feed.wings)[1],
    FE_PECK0: sc?.feed.peck[0] ?? 0, FE_PECK1: sc?.feed.peck[1] ?? 0, FE_PECK2: sc?.feed.peck[2] ?? 0, FE_HOP_TIME: sc?.feed.hopTime ?? 1, FE_HOP_HEIGHT: sc?.feed.hopHeight ?? 0,
    FLUSH0: pair(sc?.flush)[0], FLUSH1: pair(sc?.flush)[1], LI_UP0: pair(sc?.lift.up)[0], LI_UP1: pair(sc?.lift.up)[1], LI_SIDE: sc?.lift.side ?? 0, LI_SPEED: sc?.lift.speed ?? 1, LI_LIFT: sc?.lift.lift ?? 0,
    VO_CALL: cue(sc?.voices.call), VO_PAIR: cue(sc?.voices.pair), VO_FLAP: cue(sc?.voices.flap), VO_GAIN: sc?.voices.gain ?? 1, VO_FLAP_GAIN: sc?.voices.flapGain ?? 1,
    VO_GAP0: pair(sc?.voices.gap)[0], VO_GAP1: pair(sc?.voices.gap)[1], VO_FLAP_GAP: sc?.voices.flapGap ?? 0,
    DEPART: de === undefined ? 0 : 1, DE_DISTANCE: de?.distance ?? 0, DE_UP0: pair(de?.up)[0], DE_UP1: pair(de?.up)[1], DE_SPEED: de?.speed ?? 1, DE_LIFT: de?.lift ?? 0, DE_SPREAD: de?.spread ?? 0,
    VI: vi === null ? 0 : 1, VI_ENTER0: pair(vi?.enter)[0], VI_ENTER1: pair(vi?.enter)[1], VI_STAY0: pair(vi?.stay)[0], VI_STAY1: pair(vi?.stay)[1],
    VI_NEAR0: pair(vi?.near)[0], VI_NEAR1: pair(vi?.near)[1], VI_FROM: vi?.from.kind === 'beyond' ? 1 : 0, VI_BACK: vi?.from.back ?? 0, VI_UP: vi?.from.up ?? 0,
    PO_PITCH: vi?.pose.pitch ?? 0, PO_BODY: vi?.pose.body ?? 0, PO_LEGS: vi?.pose.legs ?? 0, PO_STAND: vi?.pose.stand ?? 0, PO_PECK: vi?.pose.peck ?? 0,
    VI_SWAY: vi?.sway ?? 0, VI_STARE: vi?.stare ?? 0, VI_STARE_TURN: vi?.stareTurn ?? 0, VI_LOOK0: pair(vi?.look)[0], VI_LOOK1: pair(vi?.look)[1],
    VC: vc === null ? 0 : 1, VC_CUE: cue(vc?.cue), VC_EVERY0: pair(vc?.every)[0], VC_EVERY1: pair(vc?.every)[1], VC_FIRST0: pair(vc?.first)[0], VC_FIRST1: pair(vc?.first)[1], VC_WITHIN: vc?.within ?? 0,
    VI_FLUSH: vi?.flush ?? 0, VI_FLUSH_LEGS: vi?.flushLegs ?? 0, VI_RELOCATE0: pair(vi?.relocate)[0], VI_RELOCATE1: pair(vi?.relocate)[1], VI_AIM: vi?.aim === true ? 1 : 0,
    VI_LEAVE: vi?.leave ?? 0, VI_LEAVE_WAIT: vi?.leaveWait ?? 0, VI_EVERY: vi?.every ?? 0, VI_SPEED: vi?.speed ?? 1, VI_LIFT: vi?.lift ?? 0,
    VI_APPROACH0: pair(vi?.approach)[0], VI_APPROACH1: pair(vi?.approach)[1], VI_CLING: vi?.cling ?? 0, VI_SAG: vi?.sag ?? 0, VI_WITHIN: vi?.within ?? 0,
    VI_CALL_CUE: cue(vi?.callCue), VI_FLUSH_CALL: vi?.flushCall === true ? 1 : 0, VI_GAIN: vi?.gain ?? 1,
    AC: acts === null ? 0 : 1, AC_FIRST0: pair(acts?.first)[0], AC_FIRST1: pair(acts?.first)[1], AC_EVERY0: pair(acts?.every)[0], AC_EVERY1: pair(acts?.every)[1],
    AC_HITCH0: pair(acts?.hitch)[0], AC_HITCH1: pair(acts?.hitch)[1], AC_CALL: acts?.call ?? 0,
    DR: drum === null ? 0 : 1, DR_CUE: cue(drum?.cue), DR_LENGTH0: pair(drum?.length)[0], DR_LENGTH1: pair(drum?.length)[1], DR_VOICED: drum?.voiced ?? 0, DR_WITHIN: drum?.within ?? 0,
    DR_RATE: drum?.rate ?? 0, DR_PECK0: pair(drum?.peck)[0], DR_PECK1: pair(drum?.peck)[1],
  }, 'A visitor flock row');
}

/** The guide flock's row and the place guide's policy in wildlife.as's layout. */
export function guideConfig(life: Life, cues: readonly string[]): number[] {
  const entry = life.flocks.find(row => row.id === GUIDE_FLOCK_ID), guide = life.guide;
  if (entry === undefined || guide === undefined) throw new Error('Pine page life lacks its guide');
  const row = entry.row, gd = row.guide, [a, b] = row.channels, policy = guide.policy;
  if (gd === null || b === null || b === undefined) throw new Error('The guide flock lacks its guide or second attribute');
  if (policy.schedule.kind !== 'periodic') throw new Error('The wildlife module flies a periodic place guide');
  const lanes = [...a, ...b].map(lane);
  return laid(GUIDE_KEYS, {
    ...flight(row), ...wingbeat(row), ...Object.fromEntries(lanes.map((code, i) => [`LANE${String(i)}`, code])),
    G_SPEED: gd.speed, G_BORROW: gd.borrow, G_START0: gd.start[0], G_START1: gd.start[1], G_START2: gd.start[2], G_PASS0: gd.pass[0], G_PASS1: gd.pass[1], G_PASS2: gd.pass[2],
    G_END_MIN: gd.end.min, G_END_MAX: gd.end.max, G_END_UP: gd.end.up, G_STAGGER: gd.stagger, G_BANK: gd.bank,
    GP_CENTRE: policy.distance === 'centre' ? 1 : 0, GP_MIN: policy.min, GP_MAX: policy.max ?? 1e9, GP_INITIAL: policy.schedule.initial,
    GP_PERIOD0: policy.schedule.period[0], GP_PERIOD1: policy.schedule.period[1], GP_CUE: cues.indexOf(guide.cue), GP_GAIN: guide.gain,
  }, 'The guide flock row');
}

/** The carcass rules' numbers. */
export function carcassConfig(life: Life): number[] {
  const c = life.carcasses;
  if (c === undefined || life.draw === null) throw new Error('Pine page life lacks its carcasses or draw');
  const width = (kind: string): number => c.bodyWidths[kind] ?? c.defaultWidth, visitors = (kind: string): number => c.visitors[kind] ?? c.defaultVisitors;
  return laid(CARCASS_KEYS, { SEED: life.seed, ARRIVAL0: c.arrival[0], ARRIVAL1: c.arrival[1], REACH: c.reach, GIVE_UP: c.giveUp, KEEP: 900,
    GLOW0: life.draw.glow[0], GLOW1: life.draw.glow[1], WIDTH0: width('deer'), WIDTH1: width('boar'), WIDTH2: width('elk'), WIDTH3: width('bear'),
    VISITORS0: visitors('deer'), VISITORS1: visitors('boar'), VISITORS2: visitors('elk'), VISITORS3: visitors('bear'),
    TINT: c.tint, UNTRACKED_AGE: c.untrackedAge, HARVEST_DELAY: c.harvestDelay }, 'The carcass rules');
}

/** The cues the birds call with, by index. */
export function wildlifeCues(life: Life): string[] {
  const out = new Set<string>();
  for (const entry of life.flocks) {
    const sc = entry.row.scavenge, vi = entry.row.visit;
    if (sc !== null) for (const cue of [sc.voices.call, sc.voices.pair, sc.voices.flap]) out.add(cue);
    if (vi !== null) for (const cue of [vi.call?.cue, vi.callCue, vi.acts?.drum?.cue]) if (typeof cue === 'string') out.add(cue);
  }
  if (life.guide !== undefined) out.add(life.guide.cue);
  return [...out];
}

/** the compendium's places, in entry order (the `compendium.places` array: x, z, r, seen each) */
export const WILDLIFE_PLACES: readonly { readonly id: string; readonly x: number; readonly z: number; readonly r: number }[] =
  JOURNAL.entries.flatMap(entry => 'place' in entry && entry.place !== undefined ? [{ id: entry.id, ...entry.place }] : []);

const list = (values: readonly number[]): string => values.map(value => Object.is(value, -0) ? '0.0' : Number.isInteger(value) ? `${String(value)}.0` : String(value)).join(', ');
const f64Array = (name: string, values: readonly number[]): string => `const ${name}: StaticArray<f64> = [${list(values.length === 0 ? [0] : values)}];\n`;
const keys = (prefix: string, names: readonly string[]): string => names.map((name, i) => `export const ${prefix}${name}: i32 = ${String(i)};\n`).join('');

/** The ground grid the module samples (bilinear between its posts), from the forest's height law: each post's code
 *  (centimetres above the grid's base); the module reads `base + code * unit`. */
export function wildlifeGround(heightAt: (x: number, z: number) => number): number[] {
  const g = WILDLIFE_GROUND, out: number[] = [];
  for (let k = 0; k < g.nz; k++) for (let i = 0; i < g.nx; i++) {
    const code = Math.round((heightAt(g.x0 + i * g.step, g.z0 + k * g.step) - g.base) / g.unit);
    if (!(code >= 0 && code <= 65535)) throw new Error('The forest ground leaves the wildlife grid\'s range');
    out.push(code);
  }
  return out;
}
/** a post's height, as the module reads it */
export const groundHeight = (code: number): number => WILDLIFE_GROUND.base + code * WILDLIFE_GROUND.unit;

/** wildlifeData.ts: the rows wildlife.as imports (a virtual source beside its main file). */
export function wildlifeDataSource(life: Life, ground: readonly number[]): string {
  const g = WILDLIFE_GROUND, cues = wildlifeCues(life);
  if (ground.length !== g.nx * g.nz) throw new Error('The wildlife ground grid has the wrong size');
  const flocks = VISITOR_FLOCKS.map(id => { const entry = life.flocks.find(row => row.id === id); if (entry === undefined) throw new Error(`Pine page life lacks ${id}`); return entry; });
  const guide = life.flocks.find(row => row.id === GUIDE_FLOCK_ID);
  let source = '// DO NOT EDIT: written by generators/wildlifeViews.ts (HOST-AUDIT HA16) for behaviour/wildlife.as\n';
  source += `export const VISITORS: i32 = ${String(flocks.length)};\nexport const SOUND_OP: u32 = 103;\nexport const PAGES: i32 = ${String(WILDLIFE_PAGES)};\n`;
  source += `export const MAX_CALLS: i32 = ${String(WILDLIFE_CALLS)};\nexport const KINDS: i32 = ${String(CARCASS_KINDS.length)};\nexport const SLOTS: i32 = ${String(CARCASS_SLOTS)};\n`;
  source += `export const PLACES: i32 = ${String(WILDLIFE_PLACES.length)};\nexport const DRAW_CAPACITY: i32 = ${String(life.draw?.capacity ?? 0)};\n`;
  source += `export const GROUND_X0: f64 = ${list([g.x0])};\nexport const GROUND_Z0: f64 = ${list([g.z0])};\nexport const GROUND_STEP: f64 = ${list([g.step])};\n`;
  source += `export const GROUND_NX: i32 = ${String(g.nx)};\nexport const GROUND_NZ: i32 = ${String(g.nz)};\n`;
  source += `export const GROUND_BASE: f64 = ${list([g.base])};\nexport const GROUND_UNIT: f64 = ${list([g.unit])};\n`;
  source += `const GROUND: StaticArray<u16> = [${ground.join(', ')}];\nexport function ground(i: i32): f64 { return GROUND_BASE + <f64>unchecked(GROUND[i]) * GROUND_UNIT; }\n`;
  source += keys('V_', VISITOR_KEYS) + keys('G_', GUIDE_KEYS) + keys('C_', CARCASS_KEYS);
  for (const [i, entry] of flocks.entries()) {
    source += f64Array(`CONFIG_${String(i)}`, visitorConfig(entry.row, cues));
    // a perch: x, y, z, its bark radius (-1: a point perch) and its weight
    source += f64Array(`PERCHES_${String(i)}`, entry.perches.flatMap(p => [p.x, p.y, p.z, 'r' in p && typeof p.r === 'number' ? p.r : -1, 'w' in p && typeof p.w === 'number' ? p.w : 1]));
  }
  for (const name of ['config', 'perches']) {
    const upper = name.toUpperCase();
    source += `export function ${name}(i: i32): StaticArray<f64> {\n${flocks.map((_, i) => `  if (i == ${String(i)}) return ${upper}_${String(i)};\n`).join('')}  return ${upper}_0;\n}\n`;
  }
  source += `${f64Array('GUIDE_CONFIG', guideConfig(life, cues))}export function guideConfig(): StaticArray<f64> { return GUIDE_CONFIG; }\n`;
  source += `${f64Array('FORMATION', (guide?.row.guide?.formation ?? []).flat())}export function formation(): StaticArray<f64> { return FORMATION; }\n`;
  source += `${f64Array('CARCASS', carcassConfig(life))}export function carcass(): StaticArray<f64> { return CARCASS; }\n`;
  return source;
}

/** a carcass slot's two written fields (HA16, the skinning beat's carcass): its coat share, then its fade */
export const CARCASS_FIELDS = ['tint', 'fade'] as const;
/** The view program's rows. */
export function wildlifeViewRows(life: Life): {
  system: string; before: string[]; budget: { pages: number; ioBytes: number; fuel: number; targetMs: number };
  pools: { id: string; group: string; count: number; fields: never[] }[];
  samples: ({ kind: 'player'; field: 'x' | 'y' | 'z' } | { kind: 'clock' } | { kind: 'value'; source: string; field: string } | { kind: 'pool'; pool: string })[];
  channels: ({ kind: 'look'; look: string; param: string } | { kind: 'field'; pool: string; slot: number; field: string })[]; transforms: never[]; arrays: { id: string; length: number }[];
  draws: { id: string; library: string; capacity: number }[];
  batches: { draw: string; capacity: number; attributes: { name: string; itemSize: number }[] }[];
  bounds: { translation: number; scale: [number, number]; shear: number }; sounds: { cues: string[]; capacity: number };
} {
  const guide = life.flocks.find(row => row.id === GUIDE_FLOCK_ID), capacity = life.draw?.capacity ?? 0;
  const attributes = [{ name: 'aAnim', itemSize: 4 }, { name: 'aAnim2', itemSize: 4 }];
  return {
    system: life.system.id, before: [...life.system.before], budget: { pages: WILDLIFE_PAGES, ioBytes: 32768, fuel: 4_000_000, targetMs: 1 },
    pools: CARCASS_KINDS.map(kind => ({ id: kind, group: `species:${kind}`, count: CARCASS_SLOTS, fields: [] })),
    samples: [{ kind: 'player', field: 'x' }, { kind: 'player', field: 'y' }, { kind: 'player', field: 'z' }, { kind: 'clock' },
      { kind: 'value', source: 'sky', field: 'night' }, { kind: 'value', source: 'combat', field: 'fighting' },
      { kind: 'value', source: 'viewer', field: 'fx' }, { kind: 'value', source: 'viewer', field: 'fz' }, { kind: 'value', source: 'viewer', field: 'sprinting' },
      // the page's timed harvest (HA16): how many holds have started, and the last one's body
      { kind: 'value', source: 'harvest', field: 'count' }, { kind: 'value', source: 'harvest', field: 'x' }, { kind: 'value', source: 'harvest', field: 'z' },
      ...CARCASS_KINDS.map(kind => ({ kind: 'pool' as const, pool: kind }))],
    // the glow, then each carcass slot's coat share (pool by pool, slot by slot), then each one's fade
    channels: [{ kind: 'look', look: WILDLIFE_LOOK, param: 'glow' },
      ...CARCASS_FIELDS.flatMap(field => CARCASS_KINDS.flatMap(kind => Array.from({ length: CARCASS_SLOTS }, (_, slot) => ({ kind: 'field' as const, pool: kind, slot, field }))))],
    transforms: [],
    arrays: [{ id: 'compendium.places', length: Math.max(4, WILDLIFE_PLACES.length * 4) }],
    draws: [{ id: WILDLIFE_DRAW, library: WILDLIFE_LIBRARY, capacity }, { id: GUIDE_DRAW, library: WILDLIFE_LIBRARY, capacity: guide?.row.count ?? 1 }],
    batches: [{ draw: WILDLIFE_DRAW, capacity, attributes }, { draw: GUIDE_DRAW, capacity: guide?.row.count ?? 1, attributes }],
    bounds: { translation: 2000, scale: [0.5, 2], shear: 0.01 }, sounds: { cues: wildlifeCues(life), capacity: WILDLIFE_CALLS },
  };
}
