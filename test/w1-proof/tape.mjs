// The proof tape (src/proof.json) on a built folder, as sharddev main's `wildshard check` prove step plays it (the
// installed @wildshard/dev 0.10.5 still sends a native shard to proveAuthorSimulation, which refuses it).
import '@wildshard/sdk/headless/scripts/sim-node-loader.mjs';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
const { engineRequire } = await import('@wildshard/sdk/headless');
const engine = dirname(engineRequire.resolve('@wildshard/engine/package.json'));
const git = (...a) => execFileSync('git', ['-C', engine, ...a], { encoding: 'utf8' }).trim();
console.log(`engine ${engine} ${existsSync(join(engine, '.git')) ? `${git('rev-parse', '--short', 'HEAD')} diff: ${git('diff', '--stat').split('\n').at(-1) || 'none'}` : `release ${JSON.parse(readFileSync(join(engine, 'package.json'), 'utf8')).version}`}`);
const { validateOutputProduct } = await import(join(engine, 'src/server/host/outputProduct.ts')).catch(() => ({}));
const { loadHeadlessFolder } = await import('@wildshard/sdk/headless/host/headlessFolder');
const { outputDescriptor } = await import('@wildshard/sdk/headless/game/shardfile/outputDescriptor');
const { proveWalkSimulation } = await import(join(engine, 'src/server/host/headless.ts'));
const plan = JSON.parse(readFileSync('src/proof.json', 'utf8'));
for (const dir of process.argv.slice(2)) {
  const folder = resolve(dir), product = await loadHeadlessFolder(folder), shard = product.shardfile, d = outputDescriptor(shard);
  const assets = new Map(d.index.files.map(file => [file.commons === true ? `commons:${file.hash}` : file.hash, readFileSync(join(folder, file.path))]));
  const t0 = Date.now();
  try {
    const walk = await proveWalkSimulation(shard, assets, plan, { sections: d.sections, product: folder });
    console.log(dir, `PASS walk tape: ${walk.ticks} ticks, ${walk.moved.toFixed(1)} m walked, checkpoint ${walk.checkpointTick} replayed ${walk.replay.suffixTicks} ticks exactly, facts ${walk.facts.length}, ${Date.now() - t0} ms`);
  } catch (error) { console.log(dir, 'FAIL', error?.message ?? error); }
}
process.exit(0);
