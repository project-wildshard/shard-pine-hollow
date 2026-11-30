// A Ring 3 candidate engine must carry every path it exports (meta BUG-FIX BF1).
// Run 46453505299 installed raw engine main commit facfe5e9f, whose boot stamps
// Git ignores, and `pnpm build:shards` failed to resolve
// @wildshard/engine/game/boot/audio.generated. select-candidate now refuses such
// a commit up front and names the packed ring3/<sha> commit to send instead.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { missingExports, unpackedRefusal } from '../src/scripts/select-candidate.mjs';

const exports = {
  '.': './src/index.ts',
  './game/boot/audio.generated': './src/client/game/boot/audio.generated.ts',
  './audio': { types: './src/audio.d.ts', default: './src/audio.ts' },
  './parts/*': './src/parts/*.ts',
};
const source = new Set(['src/index.ts', 'src/audio.d.ts', 'src/audio.ts', 'src/parts/one.ts']);

test('a raw source commit lacks the ignored stamp it exports; the packed commit has it', () => {
  assert.deepEqual(missingExports(exports, source), ['src/client/game/boot/audio.generated.ts']);
  assert.deepEqual(missingExports(exports, new Set([...source, 'src/client/game/boot/audio.generated.ts'])), []);
});

test('a wildcard export needs one tracked match, and conditions are read', () => {
  assert.deepEqual(missingExports({ './parts/*': './src/parts/*.ts' }, new Set(['src/other.ts'])), ['src/parts/*.ts']);
  assert.deepEqual(missingExports({ './a': { types: './a.d.ts', default: './a.js' } }, new Set(['a.d.ts'])), ['a.js']);
});

test('the refusal names the missing paths and the commit to send', () => {
  const sha = 'f'.repeat(40);
  const missing = ['a.generated.ts', 'b.generated.ts', 'c.generated.ts', 'd.generated.ts'];
  const packed = unpackedRefusal(sha, missing, 'e'.repeat(40));
  assert.match(packed, /lacks 4 exported path\(s\)/u);
  assert.match(packed, /a\.generated\.ts, b\.generated\.ts, c\.generated\.ts, and 1 more/u);
  assert.match(packed, new RegExp(`ring3/${sha} is ${'e'.repeat(40)}`, 'u'));
  assert.match(unpackedRefusal(sha, missing.slice(0, 1), undefined), /ring-3 workflow with engine=f{40}/u);
});
