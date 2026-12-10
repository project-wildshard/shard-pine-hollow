// HOST-AUDIT HA15: the forest's rain shelter on its camps, the old herd shelter program (behaviour/shelter.as under the
// engine's population.shelter) as the zone's own decision row. Through a shower (rain over `wet`) every sheltering
// herd's wanders go to its spot under a big tree (`spotR` round it) and its centre is stood there; once the rain is under
// `dry` the herds walk home (`homeR` round their home) for `homeHold` seconds, then are their own again. Rain between
// `dry` and `wet` holds the clock and sends them home meanwhile. Every herd shelters on one clock, as the old program's
// herds did, stepped every tenth of a second on the sim's sixtieths. Homes and spots are baked (shelterSpots.as,
// generators/shelterRows.ts). The camps' goals are the engine's and saved there; a change of goal reaches the herds in
// order, at most `budget` commands a call, and what budget is left while it rains stands centres, a few herds a call.
import { State, Params, Clock, Read, Do } from './generated/pineShelter';
import { HERDS, homeX, homeZ, spotX, spotZ, shelters, camp } from './shelterSpots';

/** the rain's index among the weather channels (overcast, rain, wet, wind, fog) */
const RAIN: i32 = 1;
const STEP: f64 = 1.0 / 60.0;
const NONE: i32 = 0, SHELTER: i32 = 1, HOME: i32 = 2;

/** one tenth of a second of the old program's shelter step */
function sample(dt: f64, rain: f64): void {
  const wet = rain > Params.wet, present = State.present;
  let hold = State.hold, keep = present;
  if (wet) { hold = Params.homeHold; keep = true; }
  else if (present && rain < Params.dry) { hold -= dt; keep = hold > 0; }
  if (!keep) { State.present = false; State.hold = 0; }
  else { State.present = true; State.hold = Math.max(0, hold); }
  const mode = !State.present ? NONE : wet ? SHELTER : HOME;
  if (mode != State.mode) { State.mode = mode; State.next = 0; State.turn = 0; }
}

/** the goal herd `i` is owed now */
function goal(i: i32, mode: i32): void {
  const id = camp(i);
  if (mode == SHELTER && shelters(i)) Do.campGoal(id, spotX(i), spotZ(i), Params.spotR);
  else if (mode == HOME && shelters(i)) Do.campGoal(id, homeX(i), homeZ(i), Params.homeR);
  else Do.campGoal(id, 0, 0, 0);
}

/** send the herds still owed the current goal, in herd order; while it rains, stand centres with what is left */
function flush(): void {
  const mode = State.mode;
  let budget = i32(Params.budget), i = State.next;
  for (; i < HERDS && budget > 0; i++, budget--) goal(i, mode);
  State.next = i;
  if (mode != SHELTER) return;
  let turn = State.turn;
  for (let seen = 0; seen < HERDS && budget > 0; seen++) {
    if (shelters(turn)) { Do.campCentre(camp(turn), spotX(turn), spotZ(turn)); budget--; }
    turn = turn + 1 < HERDS ? turn + 1 : 0;
  }
  State.turn = turn;
}

export function onStart(): void { State.last = f64(Clock.tick); }

export function onTick(_dt: f64): void {
  const tick = f64(Clock.tick);
  let steps = i32(Math.min(600, Math.max(0, tick - State.last)));
  State.last = tick;
  if (steps > 0) {
    const rain = Read.weatherChannel(RAIN);
    let elapsed = State.elapsed;
    for (; steps > 0; steps--) {
      elapsed += STEP;
      if (elapsed + 1e-9 < 0.1) continue;
      sample(elapsed, rain); elapsed = 0;
    }
    State.elapsed = elapsed;
  }
  if (State.next < HERDS || State.mode == SHELTER) flush();
}
