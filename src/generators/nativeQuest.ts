
import { nativeQuestCompositionRows as parseNativeQuestComposition } from '@wildshard/sdk/quests';
import authored from '../data/nativeStory.json' with { type: 'json' };
import { NATIVE_CHAPTER_DIRECTOR } from './chapterDirector';
import { PINE_QUEST_RUNTIME, PINE_QUEST_PAYLOAD } from './questRuntime';
import { haPort } from './haPorts';

const touchIds = Array.from({ length: PINE_QUEST_RUNTIME.policy.resinCount }, (_unused, i) => `${authored.touch.prefix}${i + 1}`);
for (const id of touchIds) {
  const row = PINE_QUEST_PAYLOAD.table.rows.find(candidate => candidate.id === id);
  if (row?.kind !== 'pickup' || row.touch !== true || row.item !== authored.touch.item) throw new Error('Story needs its declared touch pickup law');
}
/** Existing native owners, their exact phases and original saved envelope. */
export const PINE_NATIVE_QUEST: ReturnType<typeof parseNativeQuestComposition> = parseNativeQuestComposition({
  step: authored.step, cable: authored.cable, eye: authored.eye, counts: 'all',
  phases: ['commands', 'reading', 'cable', 'transitions', 'chapter', 'lead'],
  saved: { names: authored.savedNames,
    snapshot: ['lead', 'clock', 'fast', 'cable', 'pickup', 'counts', 'pack', 'dialogue', 'board', 'rewardOwned', 'trader', 'ammunition'],
    restore: ['clock', 'lead', 'fast', 'cable', 'pickup', 'counts', 'pack', 'dialogue', 'board', 'trader', 'ammunition', 'rewardOwned'],
    optional: ['pack', 'dialogue', 'board', 'rewardOwned', 'trader', 'ammunition'],
  },
  transitions: { ids: [...touchIds, authored.latch], rowLimit: touchIds.length + 1, flagLimit: 16, touch: 'direct', pickup: 'walk-in' },
  reading: { primary: authored.primary, delay: PINE_QUEST_RUNTIME.policy.readingDelay }, effects: { pack: authored.pack },
  board: { finish: authored.finish.id, claims: authored.finish.claims, ids: authored.finish.ids },
  trade: { pack: authored.pack, finish: authored.finish.id, speaker: authored.trader }, ammunition: { launcher: authored.launcher },
  bench: { id: authored.benchRow, pose: authored.bench }, pickup: authored.pickup, boss: { id: authored.boss },
  chapter: NATIVE_CHAPTER_DIRECTOR, lead: { step: authored.lead.step, target: authored.lead.target },
});

// HOST-AUDIT HA19 (`questWasm`, lane quest-wasm-2, format 0.118): the server owners' rows (a reading's pace, the board's
// finish, the trader's counter, the lead's follow) are the quest table's `servers` row, and the server's chapter director
// is the page's (`director: true`, the engine keeps its output events' flag and phase effects, as
// NATIVE_CHAPTER_DIRECTOR did). This file keeps the frame. Only with `quests` on, where the engine reads the table.
const tableServed = (): boolean => haPort('quests') && haPort('questWasm');
/** HOST-AUDIT HA19 (lane quest-wasm-3): the quest table serves the whole server quest (frame, owners and secret). */
export const questServed: () => boolean = tableServed;
/** The quest views' secret as the forest story authors it (`quest.views`). */
export interface PineViewSecret { readonly projection: string; readonly mid: readonly [number, number, number]; readonly floorY: number }
/** The quest table's server row, with `quests` and `questWasm` on: the owners' rows, the frame (lane quest-wasm-3) and the
 *  views' secret on the page's story row, asked on `program` (the page composition's chapter program). */
export function pineQuestServers(program?: unknown, secret?: PineViewSecret): readonly Record<string, unknown>[] {
  if (!tableServed()) return [];
  const { reading, board, trade, lead } = PINE_NATIVE_QUEST;
  return [{ id: 'pine', reading, board, trade, lead, director: true, frame: pineQuestPolicy(),
    ...secret === undefined ? {} : { secret: { story: 'pine', signal: secret.projection, at: secret.mid, floorY: secret.floorY, ...program === undefined ? {} : { program } } } }];
}
/** `server/quest-policy.json`: every row off; the frame alone when the table serves the owners (lane quest-wasm-3: then it
 *  is the `servers` row's `frame`, and no file is written). */
export function pineQuestPolicy(): Record<string, unknown> {
  if (!tableServed()) return PINE_NATIVE_QUEST;
  const { reading: _reading, board: _board, trade: _trade, lead: _lead, chapter: _chapter, ...frame } = PINE_NATIVE_QUEST;
  return frame;
}
