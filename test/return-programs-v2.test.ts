import { expect, test } from 'vitest';
// oxlint-disable-next-line import/no-nodejs-modules -- Read the committed writer source, as the build does.
import { readFileSync } from 'node:fs';
import { compileReturnProjectionV2 } from '@wildshard/sdk/returnProjectionV2';
import { contractModule } from '../src/generators/sourceOutput';
import { projectionContext } from './fixtures/projectionContext';

// WASM-HOST H13: the life and contract guests run their v2 projections, and each programme's script names its v2 module:
// no ABI-1 witness ships (sdk 0.9.19). Every file that writes one must carry its v2 (Nalati's timed-encounters writer once
// dropped it, so the night ran the witness while the weather ran v2).

test('the written contract catalogue runs its programme on its v2 module', async () => {
  const contracts = await contractModule(projectionContext(compileReturnProjectionV2));
  const file = contracts.files.files.find(row => row.name === 'quests/contracts.json'), bytes = file === undefined ? undefined : contracts.files.assets.get(file.hash);
  if (bytes === undefined) throw new Error('Missing quests/contracts.json');
  const written = (JSON.parse(new TextDecoder().decode(bytes)) as { program: typeof contracts.program }).program;
  expect(written.v2).toEqual(contracts.program.v2);
  expect(contracts.files.files.map(row => row.name)).toContain(`behaviour/pine.contracts.wasm`);
  expect(contracts.program.script.module).toBe(`blobs/wasm/${contracts.program.v2.artifact.hash}.wasm`);
  expect(contracts.files.files.map(row => row.name).filter(name => name.endsWith('-witness.bin'))).toEqual([]);
}, 600_000);

test('the build writes the life programme only as the projected programme', () => {
  const output = readFileSync('src/generators/sourceOutput.ts', 'utf8');
  expect(output).toContain('const lifeProgram = life.program;');
  expect(output).not.toMatch(/\{ script: life\.script/u);
  // the quest runtime, the shelter and the quest page each write `lifeProgram`
  expect(output.match(/program: lifeProgram/gu)?.length).toBe(2);
  expect(output).toContain('questPageBlob(questPage(sources).PINE_QUEST_PAGE, lifeProgram)');
});
