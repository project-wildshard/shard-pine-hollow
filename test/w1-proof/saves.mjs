// lane pine-w3 (HOST-AUDIT Wave 3): an old save on a switch's build. Play main's build 900 ticks (a walk south-east at a run), save it, restore
// that save on both builds, then step both 900 more ticks; every body on every tick must match, and so must the saves.
import '@wildshard/sdk/headless/scripts/sim-node-loader.mjs';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
const { loadHeadlessFolder } = await import('@wildshard/sdk/headless/host/headlessFolder');
const { openWorld } = await import('@wildshard/sdk/internal/engine/host/openWorld');
const { outputDescriptor } = await import('@wildshard/sdk/headless/game/shardfile/outputDescriptor');
const { serverInputFiles } = await import('@wildshard/sdk/internal/engine/game/shardfile/serverSkinRigs');
const { loadRapier } = await import('@wildshard/sdk/headless/physics/rapier');
const { serializeSimSnapshot, snapshotSimHostBytes } = await import('@wildshard/sdk/headless/sim/snapshot');
const { engineRequire } = await import('@wildshard/sdk/headless');
const rapierBytes = readFileSync(engineRequire.resolve('@dimforge/rapier3d-simd/rapier_wasm3d_bg.wasm'));
async function boot(dir, snapshot) {
  const directory = resolve(dir), product = await loadHeadlessFolder(directory), shard = product.shardfile, descriptor = outputDescriptor(shard);
  const assets = new Map(serverInputFiles(descriptor.index.files, shard).map(file => [file.commons === true ? `commons:${file.hash}` : file.hash, readFileSync(join(directory, file.path))]));
  return openWorld({ shard, assets, product, rapier: await loadRapier(rapierBytes) }, { room: true, ...(snapshot === undefined ? {} : { snapshot }) });
}
const run = (resident, ticks) => { for (let t = 0; t < ticks; t++) resident.step([{ kind: 'player', moveX: 0.6, moveZ: 0.8, yaw: 0, commandVersion: 1, sprint: true, steer: { keyX: 0, keyY: 1, stickX: 0, stickY: 0 } }]); };
const trace = host => [...host.entities.entries()].sort(([a], [b]) => a < b ? -1 : 1).map(([id, b]) => `${id}:${b.alive ? 1 : 0}:${b.hp}:${b.position.x.toFixed(4)},${b.position.y.toFixed(4)},${b.position.z.toFixed(4)}`).join(' ');
const [oldDir, newDir] = process.argv.slice(2);
const first = await boot(oldDir); run(first.resident, 900);
const save = serializeSimSnapshot(snapshotSimHostBytes(first.resident.host)); first.dispose();
const a = await boot(oldDir, save), b = await boot(newDir, save);
let firstDiff = -1;
for (let t = 0; t < 900; t++) {
  run(a.resident, 1); run(b.resident, 1);
  if (firstDiff === -1 && trace(a.resident.host) !== trace(b.resident.host)) firstDiff = t;
}
const sa = serializeSimSnapshot(snapshotSimHostBytes(a.resident.host)), sb = serializeSimSnapshot(snapshotSimHostBytes(b.resident.host));
console.log(`old save (${save.length} bytes at tick 900) restored on both: ${firstDiff === -1 ? 'bodies identical over 900 ticks' : `bodies differ from tick ${firstDiff}`}; saves after ${sa === sb ? 'identical' : 'differ'} (${a.resident.host.entities.size} bodies)`);
a.dispose(); b.dispose();
