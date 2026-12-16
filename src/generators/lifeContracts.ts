/**
 * HOST-AUDIT HA15: the contract guest folded into the life guest, one sim module for both. Format admits nine sim
 * modules a shard (`SCRIPT_LIMITS.instances`); Pine ships nine (the King, the night, four elites, life, contracts, the
 * clock), and the forest's rain shelter row (`shelterRows.ts`) is a tenth. Life and contracts are both stateless return
 * projections answering signals, so one module answers both, as SERVER-PARITY SS11 folded the old shelter guest into
 * life: the merged row is life's with the contract guest's names beside its own (the contract's aliases prefixed
 * `contract`, their registered names already `contract.*`), and its entry hands each contract signal to `contracts.as`
 * and every other to `life.as`, both as authored. The contract sources read their own names through
 * `behaviour/contractsGlue.as`, written here over the merged module's numbering; the one line that imported the
 * contract guest's own generated header imports the glue instead. The board, the quest's lead and the secret run the one
 * programme (`quests/contracts.json` and `quests/runtime.json` name the same).
 */
import { CONTRACT_PROGRAM_SCRIPT } from './contractProgram';
import { returnGuest, type ReturnScriptRow } from './returnPrograms';
import { QUEST_PROGRAM_SCRIPT, QUEST_SOURCES } from './questProgram';
import { haPort } from './haPorts';

/** Whether life and contracts ship as one module. On with `CAMPS_WIRED` and `SHELTER_ROWS_WIRED`: the shelter row takes
 *  the freed module. Off, both guests ship as before, byte for byte. */
export const CONTRACTS_IN_LIFE = true;
/** The merged module's entry and the contract sources' glue, written in memory (never authored files). */
export const LIFE_CONTRACTS_SOURCE = 'behaviour/lifeContracts.as';
export const CONTRACTS_GLUE_SOURCE = 'behaviour/contractsGlue.as';
/** The contract guest's authored sources. */
export const CONTRACT_SOURCES = ['behaviour/contracts.as', 'behaviour/contractsRandom.as', 'behaviour/contractsRules.as'] as const;
/** The import line the contract guest's main source reads its own header by, and what the merged module reads instead. */
const OWN_HEADER = "from './generated/pineContracts';", GLUE_HEADER = "from './contractsGlue';";

type Names = Readonly<Record<string, string>>;
const kinds = ['fields', 'signals', 'channels'] as const;
const prefixed = (names: Names, prefix = 'contract'): Record<string, string> =>
  Object.fromEntries(Object.entries(names).map(([alias, name]) => [`${prefix}${alias.slice(0, 1).toUpperCase()}${alias.slice(1)}`, name]));

/** HOST-AUDIT HA19 (`questWasm`, lane quest-wasm): Pine's quest chain (questProgram.ts) folds into the same module, a third
 *  guest beside life and the contracts: its signals go to `quest.as`, which reads its names through `questGlue.as`. Off,
 *  the module and every written file are as before. */
export const QUEST_GLUE_SOURCE = 'behaviour/questGlue.as';
const QUEST_HEADER = "from './generated/pineQuest';", QUEST_GLUE_HEADER = "from './questGlue';";
const questFolded = (): boolean => haPort('questWasm');

/** The merged row (life's id, params and binding; both guests' names) and the authored sources it compiles from (the
 *  written entry and glue join them in memory, `lifeContractsAuthored`). */
export function lifeContractsGuest(): { sources: string[]; row: ReturnScriptRow } {
  const life = returnGuest('life'), contract = CONTRACT_PROGRAM_SCRIPT, row = { ...life.row, source: LIFE_CONTRACTS_SOURCE, pages: Math.max(life.row.pages, contract.pages) };
  for (const kind of kinds) {
    const own = life.row[kind], theirs = prefixed(contract[kind]);
    if (Object.keys(theirs).some(alias => Object.hasOwn(own, alias)) || Object.values(theirs).some(name => Object.values(own).includes(name))) throw new Error(`Life and contract ${kind} collide`);
    row[kind] = { ...own, ...theirs };
  }
  if (contract.reads.some(read => !row.reads.includes(read)) || contract.commands.some(command => !row.commands.includes(command)) || Object.keys(contract.params).length > 0)
    throw new Error('The contract guest reads or does what life does not');
  if (!questFolded()) return { sources: [...life.sources, ...CONTRACT_SOURCES], row };
  const quest = QUEST_PROGRAM_SCRIPT;
  for (const kind of kinds) {
    // the chain answers on life's own channels (the frame's 256 are full); its fields and signals are its own
    const own = row[kind], present = new Set(Object.values(own)), shared = kind === 'channels';
    const theirs = prefixed(Object.fromEntries(Object.entries(quest[kind]).filter(([, name]) => !(shared && present.has(name)))), 'quest');
    if (Object.keys(theirs).some(alias => Object.hasOwn(own, alias)) || Object.values(theirs).some(name => present.has(name))) throw new Error(`Life and quest ${kind} collide`);
    row[kind] = { ...own, ...theirs };
  }
  if (quest.reads.some(read => !row.reads.includes(read)) || quest.commands.some(command => !row.commands.includes(command)) || Object.keys(quest.params).length > 0)
    throw new Error('The quest guest reads or does what life does not');
  return { sources: [...life.sources, ...CONTRACT_SOURCES, ...QUEST_SOURCES], row };
}

/** A name's id in the merged module: its place among the kind's sorted names, from 1 (the SDK's numbering). */
function ids(row: ReturnScriptRow, kind: (typeof kinds)[number]): Map<string, number> {
  return new Map(Object.values(row[kind]).sort().map((name, index): [string, number] => [name, index + 1]));
}
const identifier = (alias: string): string => alias.replaceAll(/[._-]+([A-Za-z0-9])/gu, (_match, next: string) => next.toUpperCase());

/** `behaviour/contractsGlue.as`: the contract guest's own names over the merged numbering, its reads and writes the
 *  merged header's, and which signals are the contract's. */
export function contractsGlueSource(row: ReturnScriptRow = lifeContractsGuest().row): string {
  return glueSource(row, CONTRACT_PROGRAM_SCRIPT, '// DO NOT EDIT: written by generators/lifeContracts.ts (HOST-AUDIT HA15) for the merged life and contract module.', 'contractSignal');
}
/** `behaviour/questGlue.as`: the quest guest's names over the merged numbering, as the contract guest's glue. */
export function questGlueSource(row: ReturnScriptRow = lifeContractsGuest().row): string {
  return glueSource(row, QUEST_PROGRAM_SCRIPT, '// DO NOT EDIT: written by generators/lifeContracts.ts (HOST-AUDIT HA19, `questWasm`) for the merged life module.', 'questSignal');
}
function glueSource(row: ReturnScriptRow, guest: typeof CONTRACT_PROGRAM_SCRIPT, banner: string, test: string): string {
  const lines = [banner, "export { Read, Do } from './generated/pineLife';"];
  for (const [kind, space] of [['fields', 'Field'], ['signals', 'Signal'], ['channels', 'Channel']] as const) {
    const numbered = ids(row, kind);
    lines.push(`export namespace ${space} {`, ...Object.entries(guest[kind]).map(([alias, name]) => {
      const id = numbered.get(name); if (id === undefined) throw new Error(`Missing merged ${kind} ${name}`);
      return `  export const ${identifier(alias)}: i32 = ${String(id)};`;
    }), '}');
  }
  const signals = ids(row, 'signals'), mine = Object.values(guest.signals).map(name => signals.get(name) ?? 0).sort((a, b) => a - b);
  lines.push(`export function ${test}(signal: i32): bool { switch (signal) { ${mine.map(id => `case ${String(id)}:`).join(' ')} return true; default: return false; } }`, '');
  return lines.join('\n');
}

/** `behaviour/lifeContracts.as`: the merged entry. */
export function lifeContractsSource(): string {
  if (questFolded()) return ['// DO NOT EDIT: written by generators/lifeContracts.ts (HOST-AUDIT HA15, HA19): a contract signal to the contract guest, a quest signal to the quest, any other to life.',
    "import { onSignal as lifeSignal } from './life';",
    "import { onSignal as contractSignalRun } from './contracts';",
    "import { onSignal as questSignalRun } from './quest';",
    "import { contractSignal } from './contractsGlue';",
    "import { questSignal } from './questGlue';",
    'export function onSignal(signal: i32, value: f64, source: i32): void {',
    '  if (contractSignal(signal)) contractSignalRun(signal, value, source); else if (questSignal(signal)) questSignalRun(signal, value, source); else lifeSignal(signal, value, source);',
    '}', ''].join('\n');
  return ['// DO NOT EDIT: written by generators/lifeContracts.ts (HOST-AUDIT HA15): a contract signal to the contract guest, any other to life.',
    "import { onSignal as lifeSignal } from './life';",
    "import { onSignal as contractSignalRun } from './contracts';",
    "import { contractSignal } from './contractsGlue';",
    'export function onSignal(signal: i32, value: f64, source: i32): void {',
    '  if (contractSignal(signal)) contractSignalRun(signal, value, source); else lifeSignal(signal, value, source);',
    '}', ''].join('\n');
}

/** The merged module's authored sources from the guests' own: the two written files added, and the contract guest's
 *  header import pointed at the glue. */
export function lifeContractsAuthored(authored: ReadonlyMap<string, string>, row: ReturnScriptRow = lifeContractsGuest().row): Map<string, string> {
  const main = authored.get(CONTRACT_SOURCES[0]);
  if (main?.split(OWN_HEADER).length !== 2) throw new Error('The contract guest reads its header once');
  const merged = new Map([...authored, [CONTRACT_SOURCES[0], main.replace(OWN_HEADER, GLUE_HEADER)], [CONTRACTS_GLUE_SOURCE, contractsGlueSource(row)], [LIFE_CONTRACTS_SOURCE, lifeContractsSource()]]);
  if (!questFolded()) return merged;
  const quest = authored.get(QUEST_SOURCES[0]);
  if (quest?.split(QUEST_HEADER).length !== 2) throw new Error('The quest guest reads its header once');
  return new Map([...merged, [QUEST_SOURCES[0], quest.replace(QUEST_HEADER, QUEST_GLUE_HEADER)], [QUEST_GLUE_SOURCE, questGlueSource(row)]]);
}
