// WASM-HOST H13: the SF24 night watch and dawn on ABI v2 (the numeric frame); sky interpolation, lanterns and reward
// views remain trusted G51 recipes. The dawn clock, a global under ABI v0, is state slot 0 as dawn + 1 (a fresh slot is
// 0, the clock's -1). Inputs: [tick, dt, 0, self, 0, 0, nightRequest, dawnRequest, seen, hasClock, night]. Parameters
// (query 410, six): sunriseAt, lanternsAt, captionAt, finishAt, nightValue, sunriseValue.
import * as n from './sdk/as/wsNumeric';
function event(type: f64, value: f64 = 0): void { n.effect(3, type, n.input(3), value, 0); }
export function onTick(): void {
  const answered = n.query(410);
  if (answered == 0) return; // a miss: the host answers and steps again
  if (answered != 6) unreachable();
  let nightRequest = n.input(6) == 1, dawnRequest = n.input(7) == 1;
  for (let i = 0; i < n.events(); i++) {
    const kind = n.eventType(i);
    if (kind == 9181) nightRequest = true;
    else if (kind == 9182) dawnRequest = true;
  }
  const hasClock = n.input(9) == 1;
  let dawn = n.state(0) - 1;
  if (nightRequest) { event(9161); if (n.input(10) < 0.5 && hasClock) event(9162, n.reply(4)); }
  if (dawnRequest && dawn < 0 && n.input(8) == 0) { dawn = 0; event(9163); }
  if (n.input(0) != 0 && dawn >= 0) {
    const was = dawn; dawn += n.input(1);
    if (was < n.reply(0) && dawn >= n.reply(0) && hasClock) event(9164, n.reply(5));
    if (was < n.reply(1) && dawn >= n.reply(1)) event(9165);
    if (was < n.reply(2) && dawn >= n.reply(2)) event(9166);
    if (was < n.reply(3) && dawn >= n.reply(3)) { event(9167); dawn = -1; }
  }
  n.setState(0, dawn + 1);
}
