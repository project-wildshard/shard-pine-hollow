import { afterEach, beforeEach, expect, test } from 'vitest';
// oxlint-disable-next-line import/no-nodejs-modules -- Compile the committed behaviour sources, as the build does.
import { readFileSync, writeFileSync } from 'node:fs';
import { compileReturnProjectionV2 } from '@wildshard/sdk/returnProjectionV2';
import { ReturnProgram } from '@wildshard/sdk/internal/engine/game/population/returnProgram';
import { Scope } from '@wildshard/sdk/headless/app/scope';
import { Rng } from '@wildshard/format/seededRng';
import { returnRegistries } from '../src/generators/returnPrograms';
import { LIFE_CONTRACTS_SOURCE, lifeContractsAuthored, lifeContractsGuest, lifeContractsSource } from '../src/generators/lifeContracts';
import { KING_LIFE_OUTPUTS, kingLifeAuthored, kingLifeGuest, kingLifeWritten } from '../src/generators/kingLife';
import { pineKingBrain, pineKingLawInputs } from '../src/generators/kingBoss';
import { QUEST_PROGRAM_SCRIPT, questStepDecision } from '../src/generators/questProgram';
import { pineRuntimeRows } from '../src/generators/questTablePieces';
import steps from '../src/data/questSteps.json' with { type: 'json' };

// HOST-AUDIT HA19 (lane quest-wasm): Pine's quest chain (`quest.as`) folds into the life module with `questWasm` on. Off,
// nothing changes. On, the folded module answers every life and contract signal as the unfolded one does, and each step
// signal as the step rows decide. The engine's own runner-vs-host proof runs on the module this test writes into the
// `WS_QUEST_WASM_OUT` folder (engine test/quest-step-decision-module.test.ts, fixtures test/fixtures/quest-wasm). The frame stays inside the caps with the King's law folded.
const read = (names: readonly string[]) => new Map(names.map(name => [name, readFileSync(`src/${name}`, 'utf8')]));
type Built = Awaited<ReturnType<typeof compileReturnProjectionV2>>;
const lend = (built: Built) => {
  const artifact = built.program.v2.artifact;
  return { id: built.program.script.id, module: built.program.script.module, side: 'sim' as const, abi: 2 as const, lane: 'project' as const, pages: artifact.pages,
    ioBytes: artifact.ioBytes, compilerRevision: artifact.compilerRevision, admissionRevision: artifact.admissionRevision };
};
function page(built: Built, owner: Scope): ReturnProgram {
  ReturnProgram.lendModules(owner, new Map([[built.program.v2.artifact.hash, built.binary]]), [lend(built)]);
  return ReturnProgram.page(built.program, owner);
}
/** The life module as it ships with `boss` on: life, the contracts, the King's law, and with `questWasm` the chain. */
const compile = async (): Promise<Built> => {
  const brain = pineKingBrain(), guest = kingLifeGuest(lifeContractsGuest(), brain), written = kingLifeWritten(guest.row, brain, pineKingLawInputs(), LIFE_CONTRACTS_SOURCE);
  return compileReturnProjectionV2(guest.row, returnRegistries(guest.row), kingLifeAuthored(lifeContractsAuthored(read(guest.sources), guest.row), written),
    { asLineCeiling: 2130, outputCapacity: KING_LIFE_OUTPUTS });
};
const ports = process.env['WS_HA_PORTS'];
const switchOn = (on: boolean): void => { process.env['WS_HA_PORTS'] = on ? 'questWasm' : ''; };
beforeEach(() => { switchOn(false); });
afterEach(() => { if (ports === undefined) delete process.env['WS_HA_PORTS']; else process.env['WS_HA_PORTS'] = ports; });

test('questWasm off: the life module and the step rules row are as before', () => {
  const merged = lifeContractsGuest();
  expect(merged.sources).not.toContain('behaviour/quest.as');
  expect(Object.values(merged.row.signals).filter(name => name.startsWith('quest.'))).toEqual([]);
  expect(lifeContractsSource()).not.toContain('quest');
  expect(pineRuntimeRows({}).stepRules).toEqual([{ id: 'pine', rules: steps }]);
});

test('questWasm on: the step rules row carries the decision, inside the frame caps', () => {
  switchOn(true);
  const [row] = pineRuntimeRows({ program: 1 }).stepRules as [{ decision?: unknown }];
  expect(row.decision).toEqual(questStepDecision({ program: 1 }));
  const merged = lifeContractsGuest(), king = kingLifeGuest(merged, pineKingBrain()).row;
  for (const kind of ['fields', 'signals', 'channels'] as const) for (const name of Object.values(QUEST_PROGRAM_SCRIPT[kind])) expect(Object.values(merged.row[kind])).toContain(name);
  expect(Object.keys(king.fields).length).toBeLessThanOrEqual(256);
  expect(Object.keys(king.channels).length).toBeLessThanOrEqual(256);
});

test('questWasm on: the folded module answers life, contracts and the chain', async () => {
  const off = await compile();
  switchOn(true);
  const on = await compile(), merged = kingLifeGuest(lifeContractsGuest(), pineKingBrain());
  const owners: Scope[] = [];
  const fresh = (built: Built): ReturnProgram => { const owner = new Scope(`pine.quest-wasm.${String(owners.length)}`); owners.push(owner); return page(built, owner); };
  const programs = { off: fresh(off), on: fresh(on) };
  const run = (program: ReturnProgram, signal: string, frame: Record<string, number>, seed: number) => {
    try { return program.project(signal, frame, new Rng(seed)); } catch (error) { return { refused: String(error) }; }
  };
  // every signal the module had answers as it did, on the same random frames
  const rng = new Rng(19), value = (): number => rng.chance(0.5) ? rng.int(-2, 12) : rng.range(-60, 60);
  const fields = Object.values(merged.row.fields).filter(name => !name.startsWith('quest.'));
  let compared = 0;
  for (const signal of Object.values(merged.row.signals).filter(name => !name.startsWith('quest.'))) for (let trial = 0; trial < 12; trial++) {
    const frame = Object.fromEntries(fields.map(field => [field, value()])), seed = rng.int(1, 1e6);
    const before = run(programs.off, signal, frame, seed), after = run(programs.on, signal, frame, seed);
    expect(after, `${signal} trial ${String(trial)}`).toEqual(before);
    compared++;
    if ('refused' in before) { programs.off = fresh(off); programs.on = fresh(on); }
  }
  expect(compared).toBeGreaterThan(100);
  // each step signal decides as the step rows' conditions do (the rows hold `all` and `none` only)
  const decision = questStepDecision(on.program), flags = ['errand:thanked', 'errand:paid', 'followed:stag'];
  for (const [signal, step] of Object.entries(decision.signals)) for (let mask = 0; mask < 1 << flags.length; mask++) {
    const held = new Set(flags.filter((_flag, i) => (mask & 1 << i) !== 0)), observed: Record<string, number> = {};
    for (const [field, row] of Object.entries(decision.observations)) if (row.on === signal) observed[field] = held.has(row.source.flag) ? 1 : 0;
    const answer = programs.on.project(signal, observed);
    const fired = Object.entries(decision.actions[signal] ?? {}).filter(([channel]) => (answer[channel] ?? 0) !== 0).flatMap(([, effects]) => effects);
    const expected = steps.steps.filter(row => row.kind === step.kind && row.target === step.target
      && (!('when' in row) || row.when.all.every(flag => held.has(flag)) && row.when.none.every(flag => !held.has(flag)))).flatMap(row => row.effects);
    expect(fired, `${signal} ${[...held].join(',')}`).toEqual(expected);
  }
  const out = process.env['WS_QUEST_WASM_OUT'];
  if (out !== undefined) {
    writeFileSync(`${out}/zone-steps.json`, `${JSON.stringify({ rules: steps, decision, lend: lend(on) })}\n`);
    writeFileSync(`${out}/zone-life.wasm`, on.binary);
  }
  for (const owner of owners) owner.dispose();
}, 300_000);
