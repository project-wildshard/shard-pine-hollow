// HOST-AUDIT HA19 (`quests`, format 0.117): the quest composition's spawns and contract board as quest table rows, so
// `quests/contracts.json` goes and the page's `quest.spawns` row reads no runtime file. The night script's page side is
// the runtime's `spawns` less the puff look, which has no home (the coordinator's call): its puff cue stays a page
// moment, which Pine's view module (questViews.as) already draws. The board is the contracts file's catalogue and program.
import { contractCatalogue } from './contractRows';
import { PINE_QUEST_RUNTIME } from './questRuntime';

/** The night spawn's table id, which the page's `quest.spawns` row names. */
export const PINE_SPAWN = 'night';
/** Where the server composition reads the board: the quest table's one contracts row. */
export const TABLE_CONTRACTS = { section: 'quests/quests', path: ['quests', 'contracts', '0'] } as const;

/** The night script's page side as a quest table spawn. */
export function pineTableSpawn(): Record<string, unknown> {
  const { puffs: _puffs, cues, ...spawn } = PINE_QUEST_RUNTIME.spawns;
  return { id: PINE_SPAWN, ...spawn, cues: cues.map(cue => cue.kind === 'sound' && cue.name !== undefined ? { id: cue.id, sound: cue.name } : { id: cue.id }) };
}

/** The contract board as a quest table row: the catalogue and the program that deals it. */
export function pineContractBoard(program: unknown): Record<string, unknown> {
  return { ...contractCatalogue(), program };
}
