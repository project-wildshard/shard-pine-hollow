/**
 * HOST-AUDIT HA18 (lane pine-boss-2, WS_HA_PORTS `boss`): the Antler King's law folded into Pine's life module. A level
 * runs at most nine sim modules (`SCRIPT_LIMITS.instances`, a real budget) and Pine ships nine, so the King's law takes
 * no module of its own: as Nalati's King shares its admission module, Pine's King shares life (with the contract guest
 * already in it, lifeContracts.ts). His brain's `shares` names the module's other fields, channels and signals and its
 * output room, so the brain's frame is the module's frame. The merged row is life's with the King's names beside its own
 * (a name both read is one), its entry hands each of the brain's signals to `kingLaw.as` and every other to the life
 * and contract entry; the law and its rows read their own names through `behaviour/kingLawGlue.as`, written here over
 * the merged module's numbering, so `kingLaw.as` stays the engine's fixture byte for byte.
 */
import { brainChannels, brainEntries, brainFields, type Brain } from '@wildshard/format/encounterBrain';
import { KING_LAW_PAGES, kingLawNames, kingLawRowsSource, type KingLawInputs } from './kingLaw';
import type { ReturnScriptRow } from './returnPrograms';

/** The law, its generated rows and glue, and the merged entry. */
export const KING_LAW_SOURCE = 'behaviour/kingLaw.as';
const KING_ROWS_SOURCE = 'behaviour/kingLawRows.as', KING_GLUE_SOURCE = 'behaviour/kingLawGlue.as', KING_LIFE_SOURCE = 'behaviour/kingLife.as';
/** The header the law reads its names from as a module of its own, and the glue it reads them from here. */
const OWN_HEADER = "from './generated/kingLaw';", GLUE_HEADER = "from './kingLawGlue';";
/** The shared module's output room: the most a projection has, which the King's memory and verbs need. */
export const KING_LIFE_OUTPUTS = 128;
/** What the King's law reads and does. */
const KING_READS = ['field', 'random', 'groundHeight'], KING_COMMANDS = ['channel'];

const kinds = ['fields', 'channels', 'signals'] as const;
type Kind = (typeof kinds)[number];
const sorted = (names: Iterable<string>): string[] => [...new Set(names)].sort();
const own = (brain: Brain, kind: Kind): string[] => kind === 'fields' ? brainFields(brain) : kind === 'channels' ? brainChannels(brain) : brainEntries(brain);

/** The King's brain sharing the module `row` declares (its names beyond the brain's own, and the shared output room). */
export function kingSharing(brain: Brain, row: ReturnScriptRow): Brain {
  const { shares: _old, ...alone } = brain, beyond = (kind: Kind): string[] => sorted(Object.values(row[kind])).filter(name => !own(alone, kind).includes(name));
  return { ...alone, shares: { fields: beyond('fields'), channels: beyond('channels'), signals: beyond('signals'), outputCapacity: KING_LIFE_OUTPUTS } };
}

/** The merged row (life's id, params and binding; the King's names, reads and pages beside its own) and its sources. */
export function kingLifeGuest(base: { sources: readonly string[]; row: ReturnScriptRow }, brain: Brain): { sources: string[]; row: ReturnScriptRow } {
  const names = kingLawNames(brain), row: ReturnScriptRow = { ...base.row, source: KING_LIFE_SOURCE, pages: Math.max(base.row.pages, KING_LAW_PAGES),
    reads: sorted([...base.row.reads, ...KING_READS]), commands: sorted([...base.row.commands, ...KING_COMMANDS]) };
  for (const kind of kinds) {
    const merged = { ...base.row[kind] }, present = new Set(Object.values(merged));
    for (const [alias, name] of Object.entries(names[kind])) {
      if (present.has(name)) continue;
      const key = `king${alias.slice(0, 1).toUpperCase()}${alias.slice(1)}`;
      if (Object.hasOwn(merged, key)) throw new Error(`The King's ${kind} alias ${key} is life's`);
      merged[key] = name; present.add(name);
    }
    row[kind] = merged;
  }
  return { sources: [...base.sources, KING_LAW_SOURCE], row };
}

/** A name's id in the merged module: its place among the kind's sorted names, from 1 (the SDK's numbering). */
function ids(row: ReturnScriptRow, kind: Kind): Map<string, number> {
  return new Map(sorted(Object.values(row[kind])).map((name, index): [string, number] => [name, index + 1]));
}

/** `behaviour/kingLawGlue.as`: the law's own names over the merged numbering, the merged header's reads and writes, and
 *  which signals are the brain's. */
export function kingLawGlueSource(row: ReturnScriptRow, brain: Brain): string {
  const names = kingLawNames(brain), lines = ['// DO NOT EDIT: written by generators/kingLife.ts (HOST-AUDIT HA18) for the King\'s law in the life module.',
    "export { Read, Do, List } from './generated/pineLife';"];
  for (const [kind, space] of [['fields', 'Field'], ['channels', 'Channel'], ['signals', 'Signal']] as const) {
    const numbered = ids(row, kind);
    lines.push(`export namespace ${space} {`, ...Object.entries(names[kind]).map(([alias, name]) => {
      const id = numbered.get(name); if (id === undefined) throw new Error(`Missing merged ${kind} ${name}`);
      return `  export const ${alias}: i32 = ${String(id)};`;
    }), '}');
  }
  const signals = ids(row, 'signals'), mine = brainEntries(brain).map(name => signals.get(name) ?? 0).sort((a, b) => a - b);
  lines.push(`export function kingSignal(signal: i32): bool { switch (signal) { ${mine.map(id => `case ${String(id)}:`).join(' ')} return true; default: return false; } }`, '');
  return lines.join('\n');
}

/** `behaviour/kingLife.as`: the merged entry. */
export function kingLifeSource(lifeEntry: string): string {
  const from = `./${lifeEntry.replace(/^behaviour\//u, '').replace(/\.as$/u, '')}`;
  return ['// DO NOT EDIT: written by generators/kingLife.ts (HOST-AUDIT HA18): a brain signal to the King\'s law, any other to life.',
    `import { onSignal as lifeSignal } from '${from}';`,
    "import { onSignal as kingSignalRun } from './kingLaw';",
    "import { kingSignal } from './kingLawGlue';",
    'export function onSignal(signal: i32, value: f64, source: i32): void {',
    '  if (kingSignal(signal)) kingSignalRun(signal, value, source); else lifeSignal(signal, value, source);',
    '}', ''].join('\n');
}

/** The generated sources the merged module adds (rows, glue, entry), for the cache key and the compile. */
export function kingLifeWritten(row: ReturnScriptRow, brain: Brain, inputs: KingLawInputs, lifeEntry: string): Map<string, string> {
  const rows = kingLawRowsSource(inputs, brain);
  if (rows.split(OWN_HEADER).length !== 2) throw new Error('The King\'s rows read their header once');
  return new Map([[KING_ROWS_SOURCE, rows.replace(OWN_HEADER, GLUE_HEADER)], [KING_GLUE_SOURCE, kingLawGlueSource(row, brain)], [KING_LIFE_SOURCE, kingLifeSource(lifeEntry)]]);
}

/** The merged module's authored sources: life's (as `rewrite` gives them), the law's header import pointed at the glue,
 *  and the written files. */
export function kingLifeAuthored(authored: ReadonlyMap<string, string>, written: ReadonlyMap<string, string>): Map<string, string> {
  const law = authored.get(KING_LAW_SOURCE);
  if (law?.split(OWN_HEADER).length !== 2) throw new Error('The King\'s law reads its header once');
  return new Map([...authored, [KING_LAW_SOURCE, law.replace(OWN_HEADER, GLUE_HEADER)], ...written]);
}
