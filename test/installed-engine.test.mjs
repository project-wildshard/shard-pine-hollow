// ci21-source was red from engine 0.1.102 (ci 46573349118): the engine release it installs, 0.1.117 now, was
// published with no gitHead, so the candidate step threw and the job uploaded nothing. A release engine's exact commit
// is its tag's.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { engineCommit } from '../src/scripts/installed-engine.mjs';

const head = 'a'.repeat(40), tagObject = 'b'.repeat(40), commit = 'c'.repeat(40);
const never = () => { throw new Error('no ls-remote when the package names its commit'); };

test('a package that names its gitHead is that commit', () => {
  assert.equal(engineCommit({ version: '0.1.100-next.922b9d45', gitHead: head }, never), head);
});

test('a release with no gitHead is its tag\'s commit, peeled when the tag is annotated', () => {
  const asked = [];
  const lsRemote = tag => { asked.push(tag); return `${tagObject}\trefs/tags/v0.1.117\n${commit}\trefs/tags/v0.1.117^{}\n`; };
  assert.equal(engineCommit({ version: '0.1.117' }, lsRemote), commit);
  assert.deepEqual(asked, ['v0.1.117']);
  assert.equal(engineCommit({ version: '0.1.117' }, () => `${commit}\trefs/tags/v0.1.117\n`), commit);
});

test('no gitHead and no tag, or a prerelease with none, refuses and asks for the engine input', () => {
  assert.throws(() => engineCommit({ version: '0.1.118' }, () => ''), /has no tag v0\.1\.118; pass the candidate/u);
  assert.throws(() => engineCommit({ version: '0.1.118-next.1' }, never), /is no release; pass the candidate/u);
});
