import path from 'node:path';
const engine = process.env.E;
const { loadHeadlessFolder } = await import(path.join(engine, 'src/server/host/headlessFolder.ts'));
const { outputDescriptor } = await import(path.join(engine, 'src/shared/game/shardfile/outputDescriptor.ts'));
for (const dir of process.argv.slice(2)) { const p = await loadHeadlessFolder(dir); const d = outputDescriptor(p.shardfile); console.log(dir, typeof d, d && Object.keys(d)); }
