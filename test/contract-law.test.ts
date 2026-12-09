import { beforeAll, expect, test } from 'vitest';
import mainSource from '../src/behaviour/contracts.as?raw';
import randomSource from '../src/behaviour/contractsRandom.as?raw';
import rulesSource from '../src/behaviour/contractsRules.as?raw';
import { compileReturnProjectionV2 } from '@wildshard/sdk/returnProjectionV2';
import { ReturnProgram } from '@wildshard/sdk/internal/engine/game/population/returnProgram';
import { Scope } from '@wildshard/sdk/headless/app/scope';
import { CONTRACT_PROGRAM_SCRIPT, contractProgramRegistries } from '../src/generators/contractProgram';
import { contractCatalogue } from '../src/generators/contractRows';
import { contractKill, ownContractCatalogue } from '@wildshard/sdk/internal/engine/game/quest/contracts';
import { ContractBoard } from '@wildshard/sdk/internal/engine/game/quest/contractBoard';
import type { ContractCatalogue } from '@wildshard/format/contracts';

let contracts: ContractCatalogue;
beforeAll(async () => {
  const sources = new Map([['behaviour/contracts.as', mainSource], ['behaviour/contractsRandom.as', randomSource], ['behaviour/contractsRules.as', rulesSource]]);
  // HA27: the board runs the contract guest as its v2 projection, as the build ships it (sourceOutput contractModule);
  // ABI 1 inline programs were deleted, so the module is lent to the board's owner
  const built = await compileReturnProjectionV2(CONTRACT_PROGRAM_SCRIPT, contractProgramRegistries(), sources, { asLineCeiling: 256 });
  const artifact = built.program.v2.artifact, owner = new Scope('pine.contract-law');
  ReturnProgram.lendModules(owner, new Map([[artifact.hash, built.binary]]), [{ id: built.program.script.id, module: built.program.script.module, side: 'sim',
    abi: 2, lane: 'project', pages: artifact.pages, ioBytes: artifact.ioBytes, compilerRevision: artifact.compilerRevision, admissionRevision: artifact.admissionRevision }]);
  contracts = ownContractCatalogue({ ...contractCatalogue(), program: built.program }, owner);
});
const prompt = { x: 4, y: 2, z: 9 };
function board(): ContractBoard { return new ContractBoard({ contracts, prompt, radius: 3 }); }

test('a Pine hunt resumes its progress and claims a completed offer once', () => {
  const hunt = board(), offer = hunt.current.slots[0];
  if (offer === undefined) throw new Error('Missing authored opening hunt');
  expect(offer).toMatchObject({ kind: 'species', target: 'deer' });
  const kill = contractKill(contracts, { kind: 'deer', variant: 'ordinary', rarity: 'common' });
  hunt.killed(kill);
  const saved = hunt.snapshot(), resumed = board(); resumed.restore(saved);
  expect(resumed.snapshot()).toEqual(saved);
  for (let count = 1; count < offer.need; count++) resumed.killed(kill);
  expect(resumed.use(10, prompt)).toBeNull();
  resumed.use(0, prompt);
  expect(resumed.use(10, prompt)?.reward).toEqual(offer.reward);
  expect(resumed.current.claimed).toBe(1);
  expect(resumed.use(10, prompt)).toBeNull();
  const finished = resumed.snapshot(), reloaded = board(); reloaded.restore(finished);
  expect(reloaded.snapshot()).toEqual(finished);
  expect(reloaded.use(10, prompt)).toBeNull();
});

test('the real board enforces prompt range and rejects corrupt continuation atomically', () => {
  const hunt = board(); hunt.use(0, { ...prompt, x: prompt.x + 3 });
  expect(hunt.active).toBe(false);
  hunt.use(0, { ...prompt, x: prompt.x + 2.9 }); expect(hunt.active).toBe(true);
  const saved = hunt.snapshot();
  expect(() => hunt.restore({ ...saved, board: { ...saved.board, slots: [...saved.board.slots, saved.board.slots[0]] } })).toThrow();
  expect(hunt.snapshot()).toEqual(saved);
});
