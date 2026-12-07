// WASM-HOST H13: the clock director runs on ABI v2's numeric frame. Built from the authored source as the build builds
// it, it is the declared module, exports ws_step and never ABI v0's on_tick, and through the real DirectorLane it
// publishes the night request by flag and by event, the dawn and its four beats, and the same lines across a snapshot
// and restore in the middle of the dawn. H26: ABI v0's compiler is gone, so the v0 build it once matched tick for tick
// is retired; the beat sequence below is what that build published.
import '@wildshard/sdk/headless/scripts/sim-node-loader.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const { compileNumericScriptV2 } = await import('@wildshard/sdk/numericScriptV2');
const { hashImmutableBytes } = await import('@wildshard/format/immutable');
const { parseDirector } = await import('@wildshard/format/director');
const { DirectorLane } = await import('@wildshard/sdk/internal/engine/game/plugin/director');

const raw = JSON.parse(readFileSync('src/data/director.json', 'utf8'));
const declaration = parseDirector(raw);
const v2 = await compileNumericScriptV2('director', { 'director.ts': readFileSync('src/behaviour/director.as', 'utf8') }, { pages: 1 });
const lane = bytes => new DirectorLane({ ...declaration, module: hashImmutableBytes(bytes) }, bytes, 77);

/** Night by flag at 10 (dark already, so no night.start), night by event at 40 (light), dawn at 70, seen dawn refused. */
function observation(tick) {
  return { 'night-request': tick === 10 ? 1 : 0, 'dawn-request': tick === 70 || tick === 300 ? 1 : 0, seen: 0, 'has-clock': 1, night: tick < 30 ? 1 : 0 };
}
function play(director, from, to) {
  const out = [];
  for (let tick = from; tick < to; tick++) {
    if (tick === 40) director.enqueue('night.request');
    out.push(...director.step(tick, observation(tick), tick === 0 ? 0 : 1 / 10));
    if (tick === 50) out.push(...director.dispatch(observation(tick)));
  }
  return out.map(row => `${row.tick} ${row.key} ${row.value}`);
}

test('the director is the declared ABI v2 numeric module', () => {
  assert.equal(hashImmutableBytes(v2), declaration.module);
  const exported = WebAssembly.Module.exports(new WebAssembly.Module(Uint8Array.from(v2))).map(row => row.name);
  assert.ok(exported.includes('ws_step'));
  assert.ok(!exported.includes('on_tick'));
});

test('the v2 director publishes its beats, and the same lines across a snapshot and restore', () => {
  const [a, b] = [lane(v2), lane(v2)];
  const first = play(a, 0, 100);
  assert.deepEqual(play(b, 0, 100), first);
  const restored = lane(v2);
  restored.restore(b.snapshot());
  const rest = play(a, 100, 500);
  assert.deepEqual(play(restored, 100, 500), rest);
  assert.deepEqual([...first, ...rest].map(line => line.split(' ')[1]), ['night.consume', 'night.consume', 'night.start', 'dawn.start',
    'dawn.sunrise', 'dawn.lanterns', 'dawn.caption', 'dawn.finish', 'dawn.start', 'dawn.sunrise', 'dawn.lanterns', 'dawn.caption', 'dawn.finish']);
});
