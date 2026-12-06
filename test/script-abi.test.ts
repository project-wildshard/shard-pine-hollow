// WASM-HOST H13 (R2-09): every Pine decision row ships on ABI v2, and its AssemblyScript source still compiles and admits
// under ABI v1 and v2 alike until v1 leaves, so the port changes the host under the script and never the script.
// oxlint-disable-next-line import/no-nodejs-modules -- The check reads the authored sources the build reads.
import { readFileSync, readdirSync } from 'node:fs';
import { expect, test } from 'vitest';
import { SCRIPT_V1_REFERENCE_KINDS } from '@wildshard/format/decisionScripts';
import { compileDecisionScripts } from '@wildshard/sdk/buildDecisionScripts';
import { parseEliteFeature, spawnRegistries } from '@wildshard/sdk/rows';
import { KING_DECISION } from '../src/generators/kingDecision';
import { NIGHT_SPAWN, nightRegistries } from '../src/generators/nightSpawn';
import { ELITE_FEATURE_ROWS } from '../src/generators/eliteFeatureRows';

type Registries = Record<string, ReadonlyMap<string, number>>;
interface Row { readonly id: string; readonly abi: string; readonly source: string }

/** A row's own alias targets, numbered: the names it binds, standing in for the shard's catalogues. */
function ownRegistries(row: object): Registries {
  const fields = row as Readonly<Record<string, unknown>>;
  return Object.fromEntries(SCRIPT_V1_REFERENCE_KINDS.flatMap(kind => {
    const aliases = fields[kind];
    if (aliases === undefined || aliases === null || typeof aliases !== 'object') return [];
    return [[kind, new Map([...new Set(Object.values(aliases as Record<string, string>))].map((target, index) => [target, index + 1]))]];
  }));
}

const elites = parseEliteFeature(ELITE_FEATURE_ROWS).fights.map(fight => ({ row: fight.program.script as Row, registries: spawnRegistries(fight.program) as Registries }));
const ROWS: readonly { readonly row: Row; readonly registries: Registries }[] = [
  ...KING_DECISION.map(row => ({ row: row as Row, registries: ownRegistries(row) })),
  { row: NIGHT_SPAWN.script as Row, registries: nightRegistries() as Registries },
  ...elites,
];
const authored = new Map([
  ...readdirSync('src/behaviour').filter(name => name.endsWith('.as')).map(name => `behaviour/${name}`),
  ...readdirSync('src/behaviour/elites').filter(name => name.endsWith('.as')).map(name => `behaviour/elites/${name}`),
].map(path => [path, readFileSync(`src/${path}`, 'utf8')]));

test('every decision row ships on ABI v2', () => {
  expect(ROWS.map(({ row }) => `${row.id} ${row.abi}`)).toEqual(ROWS.map(({ row }) => `${row.id} 2.0`));
});

for (const { row, registries } of ROWS) for (const abi of ['1.0', '2.0'] as const) test(`${row.id} admits under ABI ${abi}`, async () => {
  const built = await compileDecisionScripts([{ ...row, abi }], registries, authored, { asLineCeiling: 10_000 });
  expect(built.blobs.map(blob => blob.script?.abi)).toEqual([abi === '2.0' ? 2 : 1]);
}, 120_000);
