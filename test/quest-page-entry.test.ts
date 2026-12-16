import { afterEach, expect, test } from 'vitest';
import clientPlan from '../src/data/clientPlan.json' with { type: 'json' };
import { PINE_SPAWN, pagePlanRows, pinePageRows } from '../src/generators/questTablePieces';

// HOST-AUDIT HA19 (lane quest-page, format 0.118): with `questWasm` on, the page's `quest.composition` and `quest.spawns`
// plan rows go, and the quest table's page row carries them as its `entry`; the engine installs the page from the row
// (engine withTablePages). Off, the rows are as before. The engine's own proof (test/quest-page-entry-zone.test.ts)
// reads the plan rows off and on and the page row this test writes into `WS_QUEST_PAGE_OUT`, and checks the row stands
// for the very rows the plan dropped. Lane zone-fix put `questWasm` in ON: that fixture is frozen at the flip.
const ports = process.env['WS_HA_PORTS'];
const switchTo = (names: string): void => { process.env['WS_HA_PORTS'] = names; };
afterEach(() => { if (ports === undefined) delete process.env['WS_HA_PORTS']; else process.env['WS_HA_PORTS'] = ports; });
const PAGE = { id: 'pine.quest-page' };
const kinds = (rows: readonly { readonly kind: string }[]): string[] => rows.map(row => row.kind).filter(kind => kind.startsWith('quest.'));
const pageRow = (): Record<string, unknown> => (pinePageRows(PAGE)['pages'] ?? [])[0] as Record<string, unknown>;

test('quest-page: questWasm is on (lane zone-fix), so with no switch named the page row carries the entry', () => {
  switchTo('');
  expect(kinds(pagePlanRows(clientPlan.features))).toEqual(['quest.views']);
  expect(pageRow()['entry']).toBeDefined();
});

test('quest-page: on, the page row carries the plan rows\' owners and the night spawn', () => {
  switchTo('quests,questWasm');
  expect(kinds(pagePlanRows(clientPlan.features))).toEqual(['quest.views']);
  expect(pageRow()['entry']).toEqual({ equipment: { ranged: 'pine.ranged', animals: 'pine.animals', sounds: 'pine.quest-sounds' }, spawns: [{ id: 'pine.quest-spawns', spawn: PINE_SPAWN }] });
  // lane zone-fix: `questWasm` is in ON, so the off rows are no longer built; engine's zone-plan.json keeps them as frozen
  if (process.env['WS_QUEST_PAGE_OUT'] !== undefined) throw new Error('zone-plan.json is frozen: questWasm is in ON, so its off rows are no longer built');
});
