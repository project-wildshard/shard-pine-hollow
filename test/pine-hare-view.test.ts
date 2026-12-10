// HOST-AUDIT HA15: a shot hare vanishes at once, as page life's retired forager did. The hare view module
// (behaviour/hareViews.as) runs through a view lane over the hare pool: a slot whose body lies dead lands `hide` 1 the
// frame it died and every frame after; a living body and an empty slot land 0. The engine's species pool hides the body
// on 1 (engine speciesViewSlots `hide`, HA15). WS_VIEW_LANE names a view lane before the installed engine has one.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from 'vitest';
import { compileScriptV2 } from '@wildshard/sdk/compileScriptV2';
import { enginePackagePath } from '@wildshard/sdk/headless';
import { HARE_KIND, hareViewRows, hareViewsDataSource } from '../src/generators/hares';
import points from '../src/data/harePoints.json' with { type: 'json' };

interface Lane {
  frame: (dt: number, alpha: number, tick: number, samples: readonly { previousTick: number; currentTick: number; values: ArrayLike<number> }[], displayHz: number,
    now: () => number) => boolean;
}
const engine = path.dirname(enginePackagePath);
const lanePath = process.env['WS_VIEW_LANE'] ?? path.join(engine, 'src/shared/engine/script/viewLane.ts');
const { ViewLane } = await import(lanePath) as { ViewLane: new (bytes: Uint8Array, pages: number, rows: unknown, targets: unknown) => Lane };

test('the hare view rows pool every camp body and write one hide each', () => {
  const rows = hareViewRows(), slots = points.points.length;
  expect(rows.pools).toEqual([{ id: 'hare', group: `species:${HARE_KIND}`, count: slots, fields: [] }]);
  expect(rows.channels.length).toBe(slots);
  expect(new Set(rows.channels.map(row => row.field))).toEqual(new Set(['hide']));
});

test('a dead hare is hidden the frame it dies and after; a live one and an empty slot are not', async () => {
  const rows = hareViewRows(), slots = points.points.length, COLUMNS = slots * 7;
  const bytes = await compileScriptV2(readFileSync('src/behaviour/hareViews.as', 'utf8'), {
    lane: 'view', ioBytes: rows.budget.ioBytes, maximumPages: rows.budget.pages, sources: { 'hareViewsData.ts': hareViewsDataSource() },
  });
  const bank = new Float64Array(slots).fill(Number.NaN);
  const lane = new ViewLane(bytes, rows.budget.pages, {
    bindings: [{ handle: 1, columns: COLUMNS }], transforms: [], channels: slots, arrays: [], batches: [],
    commands: { capacity: 0, ops: [] }, bounds: rows.bounds, targetMs: 16, fuel: rows.budget.fuel,
  }, { write: () => undefined, upload: () => undefined, channels: (values: Float64Array) => { bank.set(values.subarray(0, slots)); },
    batch: () => undefined, command: () => undefined });
  const values = new Float64Array(2 * COLUMNS), current = new Float64Array(COLUMNS);
  // slot 0 lives, slot 1 dies at frame 10 (shot), slot 2 is empty, slot 3 dies at frame 20
  const dieAt = new Map([[1, 10], [3, 20]]);
  for (let f = 0; f < 40; f++) {
    for (let slot = 0; slot < slots; slot++) {
      const at = slot * 7, present = slot !== 2, alive = !((dieAt.get(slot) ?? Infinity) <= f);
      current.set([present ? 1 : 0, slot, 0, 0, 0, present && alive ? 1 : 0, 0], at);
    }
    values.copyWithin(0, COLUMNS, 2 * COLUMNS); values.set(current, COLUMNS);
    expect(lane.frame(1 / 60, 0, f + 1, [{ previousTick: f, currentTick: f + 1, values }], 60, () => 0)).toBe(true);
    // the page's forager: out of the draw from the frame it was hit (ForagerPopulation.kill), never back
    const want = (slot: number): number => (dieAt.get(slot) ?? Infinity) <= f ? 1 : 0;
    expect([0, 1, 2, 3].map(slot => bank[slot]), `frame ${String(f)}`).toEqual([0, 1, 2, 3].map(want));
  }
});
