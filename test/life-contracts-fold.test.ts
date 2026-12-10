import { expect, test } from 'vitest';
// oxlint-disable-next-line import/no-nodejs-modules -- Compile the committed behaviour sources, as the build does.
import { readFileSync, writeFileSync } from 'node:fs';
import { compileReturnProjectionV2 } from '@wildshard/sdk/returnProjectionV2';
import { ReturnProgram } from '@wildshard/sdk/internal/engine/game/population/returnProgram';
import { Scope } from '@wildshard/sdk/headless/app/scope';
import { Rng } from '@wildshard/format/seededRng';
import { CONTRACT_PROGRAM_SCRIPT, contractProgramRegistries } from '../src/generators/contractProgram';
import { contractCatalogue } from '../src/generators/contractRows';
import { contractKill, ownContractCatalogue } from '@wildshard/sdk/internal/engine/game/quest/contracts';
import { ContractBoard } from '@wildshard/sdk/internal/engine/game/quest/contractBoard';
import { returnGuest, returnRegistries } from '../src/generators/returnPrograms';
import { CONTRACT_SOURCES, lifeContractsAuthored, lifeContractsGuest } from '../src/generators/lifeContracts';

// HOST-AUDIT HA15: the contract guest folded into the life guest answers every signal of each guest as that guest did,
// signal for signal: the same channels, the same values (or the same refusal), on the same random frames.
const read = (names: readonly string[]) => new Map(names.map(name => [name, readFileSync(`src/${name}`, 'utf8')]));
type Built = Awaited<ReturnType<typeof compileReturnProjectionV2>>;
function page(built: Built, owner: Scope): ReturnProgram {
  const artifact = built.program.v2.artifact;
  ReturnProgram.lendModules(owner, new Map([[artifact.hash, built.binary]]), [{ id: built.program.script.id, module: built.program.script.module, side: 'sim',
    abi: 2, lane: 'project', pages: artifact.pages, ioBytes: artifact.ioBytes, compilerRevision: artifact.compilerRevision, admissionRevision: artifact.admissionRevision }]);
  return ReturnProgram.page(built.program, owner);
}
const run = (program: ReturnProgram, signal: string, frame: Record<string, number>, seed: number, candidates: Record<string, number>[]) => {
  try { return program.project(signal, frame, new Rng(seed), candidates); } catch (error) { return { refused: String(error) }; }
};

test('the merged life and contract module answers each guest\'s signals as that guest did', async () => {
  const life = returnGuest('life'), merged = lifeContractsGuest();
  const lifeBuilt = await compileReturnProjectionV2(life.row, returnRegistries(life.row), read(life.sources), { asLineCeiling: 2130 });
  const contractBuilt = await compileReturnProjectionV2(CONTRACT_PROGRAM_SCRIPT, contractProgramRegistries(), read(CONTRACT_SOURCES), { asLineCeiling: 256 });
  const mergedBuilt = await compileReturnProjectionV2(merged.row, returnRegistries(merged.row), lifeContractsAuthored(read(merged.sources), merged.row), { asLineCeiling: 2130 });
  expect(mergedBuilt.program.script.id).toBe('pine.life');
  // one owner a module (a scope lends one asset map); a program refuses for good after SCRIPT_STRIKES faults, so a
  // refusal on either side starts both again
  const owners: Scope[] = [];
  const fresh = (built: Built) => { const owner = new Scope(`pine.fold.${String(owners.length)}`); owners.push(owner); return page(built, owner); };
  const programs = { life: fresh(lifeBuilt), contract: fresh(contractBuilt), merged: fresh(mergedBuilt) };
  const rng = new Rng(7);
  // small integers (catalogue ids, counts, flags) and plain coordinates, so each handler's branches all run; the life
  // guest's shelter scores up to four candidate trees a call (projectedSites batchSize), the board never lends candidates
  const value = (): number => rng.chance(0.5) ? rng.int(-2, 12) : rng.range(-60, 60);
  let compared = 0, answered = 0;
  for (const [name, row, built] of [['life', life.row, lifeBuilt], ['contract', CONTRACT_PROGRAM_SCRIPT, contractBuilt]] as const) {
    const fields = Object.values(row.fields);
    for (const signal of Object.values(row.signals)) for (let trial = 0; trial < 60; trial++) {
      const frame = () => Object.fromEntries(fields.map(field => [field, value()]));
      const observed = frame(), candidates = name === 'contract' ? [] : Array.from({ length: rng.int(0, 4) }, frame), seed = rng.int(1, 1e6);
      const program = name === 'life' ? programs.life : programs.contract, before = run(program, signal, observed, seed, candidates), after = run(programs.merged, signal, observed, seed, candidates);
      expect(after, `${name} ${signal} trial ${String(trial)}`).toEqual(before);
      compared++; if (!('refused' in before)) answered++;
      if ('refused' in before) { programs[name] = fresh(built); programs.merged = fresh(mergedBuilt); }
    }
  }
  if (process.env['WS_FOLD_OUT'] !== undefined) writeFileSync(process.env['WS_FOLD_OUT'], JSON.stringify({ compared, answered, signals: Object.keys(merged.row.signals).length, module: mergedBuilt.candidate.artifact }));
  expect(answered).toBeGreaterThan(compared / 2);
  for (const owner of owners) owner.dispose();
}, 600_000);

// The board on the merged module plays as on the contract guest: the same offers, kills, claims and saves, hunt by hunt.
test('the contract board on the merged module keeps the board the contract guest kept', async () => {
  const merged = lifeContractsGuest();
  const boards = await Promise.all([
    compileReturnProjectionV2(CONTRACT_PROGRAM_SCRIPT, contractProgramRegistries(), read(CONTRACT_SOURCES), { asLineCeiling: 256 }),
    compileReturnProjectionV2(merged.row, returnRegistries(merged.row), lifeContractsAuthored(read(merged.sources), merged.row), { asLineCeiling: 2130 }),
  ].map(async (compiling, index) => {
    const built = await compiling, owner = new Scope(`pine.fold.board.${String(index)}`);
    page(built, owner);
    const contracts = ownContractCatalogue({ ...contractCatalogue(), program: built.program }, owner);
    return { contracts, board: new ContractBoard({ contracts, prompt: { x: 4, y: 2, z: 9 }, radius: 3 }) };
  }));
  const [old, folded] = boards as [(typeof boards)[number], (typeof boards)[number]];
  const kinds = [{ kind: 'deer', variant: 'ordinary', rarity: 'common' }, { kind: 'boar', variant: 'ordinary', rarity: 'common' },
    { kind: 'elk', variant: 'ordinary', rarity: 'common' }, { kind: 'bear', variant: 'ordinary', rarity: 'rare' }, { kind: 'deer', variant: 'ghost', rarity: 'legendary' }];
  const rng = new Rng(11);
  let claimed = 0;
  for (let step = 0; step < 400; step++) {
    const pick = rng.int(0, 12);
    const both = <T>(act: (side: typeof old) => T): [T, T] => [act(old), act(folded)];
    let results: [unknown, unknown];
    if (pick < 6) { const killed = kinds[rng.int(0, kinds.length - 1)]; results = both(side => { side.board.killed(contractKill(side.contracts, killed as never)); return null; }); }
    else if (pick < 9) { const value = rng.int(-1, 30), at = { x: 4 + rng.range(-3.5, 3.5), y: 2, z: 9 }; results = both(side => side.board.use(value, at)); }
    else if (pick < 11) { const slot = rng.int(-1, 3); results = both(side => side.board.claim(slot)); }
    else if (pick < 12) { const slot = rng.int(0, 2); results = both(side => { side.board.tear(slot); return null; }); }
    else { results = both(side => { const saved = side.board.snapshot(); side.board.restore(saved); return saved; }); }
    expect(results[1], `step ${String(step)}`).toEqual(results[0]);
    expect(folded.board.snapshot(), `step ${String(step)}`).toEqual(old.board.snapshot());
    claimed = old.board.current.claimed;
  }
  if (process.env['WS_FOLD_BOARD_OUT'] !== undefined) writeFileSync(process.env['WS_FOLD_BOARD_OUT'], JSON.stringify({ steps: 400, claimed, snapshot: old.board.snapshot() }));
  expect(claimed).toBeGreaterThan(0);
}, 600_000);
