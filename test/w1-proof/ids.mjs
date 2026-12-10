import '@wildshard/sdk/headless/scripts/sim-node-loader.mjs';
import { resolve } from 'node:path';
const { loadHeadlessFolder } = await import('@wildshard/sdk/headless/host/headlessFolder');
const s = (await loadHeadlessFolder(resolve(process.argv[2]))).shardfile;
const seen = new Map();
for (const r of s.creatures.spawns) { const k = `${r.species}|${r.group?.startsWith('pine.herd') ? 'herd' : r.group ?? '-'}|${r.rank ?? ''}`; if (!seen.has(k)) seen.set(k, `${r.id} group=${r.group} variant=${r.variant}`); }
for (const [k, v] of seen) console.log(k, '->', v);
