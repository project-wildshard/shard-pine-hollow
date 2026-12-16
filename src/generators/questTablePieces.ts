// HOST-AUDIT HA19 (`quests`, format 0.117): the quest composition's spawns and contract board as quest table rows, so
// `quests/contracts.json` goes and the page's `quest.spawns` row reads no runtime file. The night script's page side is
// the runtime's `spawns` less the puff look, which has no home (the coordinator's call): its puff cue stays a page
// moment, which Pine's view module (questViews.as) already draws. The board is the contracts file's catalogue and program.
import { contractCatalogue } from './contractRows';
import { PINE_QUEST_PAYLOAD, PINE_QUEST_RUNTIME } from './questRuntime';
import { TRADER_STALL } from './questShop';
import { PINE_MILL_DOOR, PINE_QUEST_SERVICES } from './questConsequences';
import { questPageInteractionRows, questServiceRows } from '@wildshard/sdk/rows';
import { CHAPTER_DIRECTOR } from './chapterDirector';
import { PAGE_STORY } from './pageStory';
import { PINE_LANTERN_PAGE } from './questPageInteractions';
import { questStepDecision } from './questProgram';
import { haPort } from './haPorts';
import { pineQuestServers, questServed, type PineViewSecret } from './nativeQuest';
import clientPlan from '../data/clientPlan.json' with { type: 'json' };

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

// HOST-AUDIT HA19 (lane ha19-2, format 0.117): the runtime document's executable parts as quest table rows, one each,
// so `quests/runtime.json` goes. The step rules, deaths, readings, lead and interactables are the document's own parts;
// `policy`, `events`, `pageDeaths` and `content` had no reader (the page composition carries its own events and
// deaths), so they need no home. The interactables' words (`lever`, `sluice`) stay in this data: the table names none.
/** The runtime rows' one id. */
const RUNTIME_ROW = 'pine';
/** The step rules row's id, which the page's talks name with `questWasm` on (pageComposition.ts). */
export const STEP_RULES_ROW = RUNTIME_ROW;
/** Where the server composition reads each runtime part: the quest table's one row of it. */
export const TABLE_RUNTIME = {
  table: { section: 'quests/quests', path: ['quests', 'interactions', '0'] },
  steps: { section: 'quests/quests', path: ['quests', 'stepRules', '0'] },
  deaths: { section: 'quests/quests', path: ['quests', 'deaths', '0'] },
  readings: { section: 'quests/quests', path: ['quests', 'readings', '0'] },
  lead: { section: 'quests/quests', path: ['quests', 'leads', '0'] },
} as const;

/** FORMAT-PRUNE FP16 (ONE-FORMAT OF17b3): the quest family's row, as the `server/quest` section holds it; the engine stands
 *  it after the plan's hosts, where the plan stood it. HOST-AUDIT HA19 (`questWasm`, lane quest-wasm-3, format 0.118): no
 *  section when the quest table serves the quest, its `servers` row carrying the frame (the engine stands the row). */
export function pineQuestSection(): { readonly version: 1; readonly hosts: readonly Record<string, unknown>[] } | undefined {
  if (questServed()) return undefined;
  return { version: 1, hosts: [
    { host: 'quest.composition', rows: { file: 'server/quest-policy.json' }, ...(haPort('quests') ? { spots: { section: 'quests/quests', path: ['quests', 'spots'] }, placed: true } : { spots: { file: 'quests/native-spots.json' } }), counters: { file: 'quests/achievements.json' },
      ...(haPort('quests') ? TABLE_RUNTIME : { document: { file: 'quests/runtime.json' } }), contracts: haPort('quests') ? TABLE_CONTRACTS : { file: 'quests/contracts.json' }, barter: true, director: true }] };
}

/** The runtime parts as quest table rows; the lead walks the compiled life program, as the runtime file's did. */
export function pineRuntimeRows(program: unknown, secret?: PineViewSecret): Record<string, readonly unknown[]> {
  const { steps, deaths, readings, lead, leadPage, table } = PINE_QUEST_PAYLOAD;
  // HOST-AUDIT HA19 (`questWasm`, format 0.118): the rows' conditions are Pine's own program, folded into life
  return { stepRules: [{ id: RUNTIME_ROW, rules: steps, ...haPort('questWasm') ? { decision: questStepDecision(program) } : {} }], deaths: [{ id: RUNTIME_ROW, rows: deaths }], readings: [{ id: RUNTIME_ROW, ...readings }],
    leads: [{ id: RUNTIME_ROW, walk: { ...lead, program }, page: leadPage }], interactions: [{ id: RUNTIME_ROW, ...table }],
    // HOST-AUDIT HA19 (`questWasm`, lane quest-wasm-2): the server owners' rows (nativeQuest.ts)
    ...pineQuestServers(program, secret).length === 0 ? {} : { servers: pineQuestServers(program, secret) } };
}

// HOST-AUDIT HA19 (lane ha19-3, format 0.117): the quest page's named files as quest table rows, one per file, each the
// file's rows under an id, so the page's files go. The page names each row by id; the rows' words (the stall's goods,
// the actions, the owners) stay in this data: the table names none.
/** The page rows' one id. */
const PAGE_ROW = 'pine';
/** The quest table rows the page rows name in place of their files (`table`). */
export const PAGE_TABLE = { stall: PAGE_ROW, services: PAGE_ROW, director: PAGE_ROW, story: PAGE_ROW } as const;
/** The page interaction programs' table rows, which the page's `pages` name by `row`. */
export const PAGE_PROGRAMS = { door: 'mill-door', signals: 'lanterns' } as const;

/** The quest page's files as quest table rows. */
export function pinePageRows(page: { readonly id: string }): Record<string, readonly unknown[]> {
  return { pages: [{ id: page.id, rows: page, ...haPort('questWasm') ? { entry: pinePageEntry() } : {} }], stalls: [{ id: PAGE_ROW, stall: TRADER_STALL }], serviceActions: [{ id: PAGE_ROW, actions: questServiceRows(PINE_QUEST_SERVICES) }],
    directors: [{ id: PAGE_ROW, director: CHAPTER_DIRECTOR }], stories: [{ id: PAGE_ROW, story: PAGE_STORY }],
    pageInteractions: [{ id: PAGE_PROGRAMS.signals, page: questPageInteractionRows(PINE_LANTERN_PAGE) }, { id: PAGE_PROGRAMS.door, page: questPageInteractionRows(PINE_MILL_DOOR) }] };
}

/** HOST-AUDIT HA19 (`quests`): the page's spawn row names the quest table's night spawn, not the runtime file. */
function tableSpawnRow<Row extends { kind: string }>(row: Row): Row {
  if (!haPort('quests')) return row;
  // HOST-AUDIT HA19 (lane ha19-3, 0.117): the composition row names the quest table's page row, not the page file
  if (row.kind === 'quest.composition') {
    const { file: _file, ...page } = row as Row & { file?: string; id: string };
    return { ...page, table: page.id } as unknown as Row;
  }
  if (row.kind !== 'quest.spawns') return row;
  const { source: _source, ...rest } = row as Row & { source?: string };
  return { ...rest, spawn: PINE_SPAWN } as unknown as Row;
}

// HOST-AUDIT HA19 (`questWasm`, lane quest-page, format 0.118): the page's `quest.composition` and `quest.spawns` plan
// rows go, and the page's table row carries what they held as its `entry` (the equipment it lends, the table spawn it
// draws under its owner id), which the engine installs from with no plan row. Read from the plan rows, so the two agree.
const ENTRY_KINDS: ReadonlySet<string> = new Set(['quest.composition', 'quest.spawns']);
interface PagePlanRow { readonly kind: string; readonly id?: string; readonly equipment?: unknown }
/** The page row's entry: the composition row's equipment and its spawn rows, each drawing the night spawn. */
function pinePageEntry(): Record<string, unknown> {
  const rows: readonly PagePlanRow[] = clientPlan.features, page = rows.find(row => row.kind === 'quest.composition');
  if (page?.equipment === undefined) throw new Error('Pine\'s quest page lends no equipment');
  return { equipment: page.equipment, spawns: rows.filter(row => row.kind === 'quest.spawns').map(row => ({ id: row.id, spawn: PINE_SPAWN })) };
}
/** The client plan's rows as the quest switches write them: the table names (`quests`), then no page rows (`questWasm`). */
export function pagePlanRows<Row extends { kind: string }>(features: readonly Row[]): Row[] {
  return features.flatMap(row => haPort('questWasm') && ENTRY_KINDS.has(row.kind) ? [] : [tableSpawnRow(row)]);
}
