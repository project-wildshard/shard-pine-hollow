import { expect, test } from 'vitest';
import * as v from 'valibot';
import { PINE as pine, PINE_PREPARED_OUTPUT as output } from '../fixtures/pine-emitted-product';
import { QuestDataSchema } from '@wildshard/format/quests';

// HOST-AUDIT HA19 (`quests` on, lane f114-pine): the contract board is the quest table's one `contracts` row, so no
// `quests/contracts.json` ships. The row is admitted with the quest section, before page or native board construction.
test('the actual contract file validates before page or native board construction', () => {
  expect(output.namedFiles.some(row => row.name === 'quests/contracts.json')).toBe(false);
  const catalogue = pine.quests.contracts?.[0];
  if (catalogue === undefined || pine.quests.contracts?.length !== 1) throw new Error('The board needs its one admitted contracts row');
  expect(v.parse(QuestDataSchema, pine.quests)).toEqual(pine.quests);
  expect(catalogue.rows).toHaveLength(11);
  expect(catalogue.program?.bytes).toBe('');
  const admits = (row: unknown): boolean => v.safeParse(QuestDataSchema, structuredClone({ ...pine.quests, contracts: [row] })).success;
  expect(admits(catalogue)).toBe(true);
  expect(admits({ ...catalogue, slots: 0 })).toBe(false);
  expect(admits({ ...catalogue, tags: [{ tag: 'unbound', any: [{}] }] })).toBe(false);
  expect(admits({ ...catalogue, runtimeHook: 'foreign' })).toBe(false);
});
