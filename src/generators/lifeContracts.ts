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
const prefixed = (names: Names): Record<string, string> =>
  Object.fromEntries(Object.entries(names).map(([alias, name]) => [`contract${alias.slice(0, 1).toUpperCase()}${alias.slice(1)}`, name]));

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
  return { sources: [...life.sources, ...CONTRACT_SOURCES], row };
}

/** A name's id in the merged module: its place among the kind's sorted names, from 1 (the SDK's numbering). */
function ids(row: ReturnScriptRow, kind: (typeof kinds)[number]): Map<string, number> {
  return new Map(Object.values(row[kind]).sort().map((name, index): [string, number] => [name, index + 1]));
}
const identifier = (alias: string): string => alias.replaceAll(/[._-]+([A-Za-z0-9])/gu, (_match, next: string) => next.toUpperCase());

/** `behaviour/contractsGlue.as`: the contract guest's own names over the merged numbering, its reads and writes the
 *  merged header's, and which signals are the contract's. */
export function contractsGlueSource(row: ReturnScriptRow = lifeContractsGuest().row): string {
  const lines = ['// DO NOT EDIT: written by generators/lifeContracts.ts (HOST-AUDIT HA15) for the merged life and contract module.',
    "export { Read, Do } from './generated/pineLife';"];
  for (const [kind, space] of [['fields', 'Field'], ['signals', 'Signal'], ['channels', 'Channel']] as const) {
    const numbered = ids(row, kind);
    lines.push(`export namespace ${space} {`, ...Object.entries(CONTRACT_PROGRAM_SCRIPT[kind]).map(([alias, name]) => {
      const id = numbered.get(name); if (id === undefined) throw new Error(`Missing merged ${kind} ${name}`);
      return `  export const ${identifier(alias)}: i32 = ${String(id)};`;
    }), '}');
  }
  const signals = ids(row, 'signals'), mine = Object.values(CONTRACT_PROGRAM_SCRIPT.signals).map(name => signals.get(name) ?? 0).sort((a, b) => a - b);
  lines.push(`export function contractSignal(signal: i32): bool { switch (signal) { ${mine.map(id => `case ${String(id)}:`).join(' ')} return true; default: return false; } }`, '');
  return lines.join('\n');
}

/** `behaviour/lifeContracts.as`: the merged entry. */
export function lifeContractsSource(): string {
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
  return new Map([...authored, [CONTRACT_SOURCES[0], main.replace(OWN_HEADER, GLUE_HEADER)], [CONTRACTS_GLUE_SOURCE, contractsGlueSource(row)], [LIFE_CONTRACTS_SOURCE, lifeContractsSource()]]);
}
