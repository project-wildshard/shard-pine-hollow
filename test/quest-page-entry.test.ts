import { afterEach, expect, test } from 'vitest';
// oxlint-disable-next-line import/no-nodejs-modules -- Write the engine's fixture, as quest-wasm.test.ts does.
import { mkdirSync, writeFileSync } from 'node:fs';
import clientPlan from '../src/data/clientPlan.json' with { type: 'json' };
import { PINE_SPAWN, pagePlanRows, pinePageRows } from '../src/generators/questTablePieces';

// HOST-AUDIT HA19 (lane quest-page, format 0.118): with `questWasm` on, the page's `quest.composition` and `quest.spawns`
// plan rows go, and the quest table's page row carries them as its `entry`; the engine installs the page from the row
// (engine withTablePages). Off, the rows are as before. The engine's own proof (test/quest-page-entry-pine.test.ts)
// reads the plan rows off and on and the page row this test writes into `WS_QUEST_PAGE_OUT`, and checks the row stands
// for the very rows the plan dropped.
const ports = process.env['WS_HA_PORTS'];
const switchTo = (names: string): void => { process.env['WS_HA_PORTS'] = names; };
afterEach(() => { if (ports === undefined) delete process.env['WS_HA_PORTS']; else process.env['WS_HA_PORTS'] = ports; });
const PAGE = { id: 'pine.quest-page' };
const kinds = (rows: readonly { readonly kind: string }[]): string[] => rows.map(row => row.kind).filter(kind => kind.startsWith('quest.'));
const pageRow = (): Record<string, unknown> => (pinePageRows(PAGE)['pages'] ?? [])[0] as Record<string, unknown>;

test('quest-page: off, the page keeps its plan rows and its table row has no entry', () => {
  switchTo('quests');
  expect(kinds(pagePlanRows(clientPlan.features))).toEqual(['quest.composition', 'quest.spawns', 'quest.views']);
  expect(pageRow()['entry']).toBeUndefined();
});

test('quest-page: on, the page row carries the plan rows\' owners and the night spawn', () => {
  switchTo('quests,questWasm');
  expect(kinds(pagePlanRows(clientPlan.features))).toEqual(['quest.views']);
  expect(pageRow()['entry']).toEqual({ equipment: { ranged: 'pine.ranged', animals: 'pine.animals', sounds: 'pine.quest-sounds' }, spawns: [{ id: 'pine.quest-spawns', spawn: PINE_SPAWN }] });
  const out = process.env['WS_QUEST_PAGE_OUT'];
  if (out === undefined) return;
  const on = pagePlanRows(clientPlan.features);
  switchTo('quests');
  const off = pagePlanRows(clientPlan.features);
  switchTo('quests,questWasm');
  mkdirSync(out, { recursive: true });
  writeFileSync(`${out}/pine-plan.json`, `${JSON.stringify({ off, on, section: { quests: { spawns: [{ id: PINE_SPAWN }], pages: [{ id: PAGE.id, entry: pageRow()['entry'] }] } } }, null, 1)}\n`);
});
