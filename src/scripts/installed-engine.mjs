// SHARD-COMPAT PR6: the ci21-source candidate defaults to the engine this shard's SDK installs, so an engine or SDK
// bump moves it with no workflow edit. Prints that engine's exact commit: its published package's gitHead, or, for a
// release published with none (engine 0.1.102 on: ci 46573349118), its release tag's commit.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

export const ENGINE_REPO = 'https://github.com/project-wildshard/engine';
const EXACT = /^[a-f0-9]{40}$/u;

/** The engine package's exact commit: its gitHead, else the commit its release tag `v<version>` names (peeled), read
 *  from `lsRemote(tag)`'s `git ls-remote` lines. Throws when neither names one. */
export function engineCommit(engine, lsRemote) {
  if (EXACT.test(engine.gitHead ?? '')) return engine.gitHead;
  const refusal = `@wildshard/engine ${engine.version} names no exact commit (gitHead)`;
  if (!/^\d+\.\d+\.\d+$/u.test(engine.version ?? '')) throw new Error(`${refusal} and is no release; pass the candidate as the engine input`);
  const tag = `refs/tags/v${engine.version}`;
  const rows = lsRemote(`v${engine.version}`).split('\n').map(line => line.trim().split(/\s+/u));
  const commit = (rows.find(([, ref]) => ref === `${tag}^{}`) ?? rows.find(([, ref]) => ref === tag))?.[0];
  if (commit === undefined || !EXACT.test(commit)) throw new Error(`${refusal} and ${ENGINE_REPO} has no tag v${engine.version}; pass the candidate as the engine input`);
  return commit;
}

const lsRemote = tag => execFileSync('git', ['ls-remote', ENGINE_REPO, `refs/tags/${tag}`, `refs/tags/${tag}^{}`], { encoding: 'utf8' });

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const fromSdk = createRequire(createRequire(import.meta.url).resolve('@wildshard/sdk/package.json'));
  console.log(engineCommit(JSON.parse(readFileSync(fromSdk.resolve('@wildshard/engine/package.json'), 'utf8')), lsRemote));
}
