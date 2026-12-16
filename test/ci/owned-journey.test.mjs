// J186: actual built products, real player input and authored route data.
// Explicit CI proof only; no teleports, forced quest flags or fake host.
import '@wildshard/sdk/headless/scripts/sim-node-loader.mjs';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
const { questSource } = await import('./quest-source.mjs');

const { loadHeadlessFolder } = await import('@wildshard/sdk/headless/host/headlessFolder');
const { openWorldAdapter } = await import('@wildshard/sdk/internal/engine/host/openWorld');
const { HeadlessSimulation } = await import('@wildshard/sdk/headless/host/headless');
const { folderHeadlessSections } = await import('@wildshard/sdk/headless/host/headlessSections');
const { outputDescriptor } = await import('@wildshard/sdk/headless/game/shardfile/outputDescriptor');
const { serverInputFiles } = await import('@wildshard/sdk/internal/engine/game/shardfile/serverSkinRigs');
const { loadRapier } = await import('@wildshard/sdk/headless/physics/rapier');
const { manifestFolders, builtShardFolders } = await import('@wildshard/sdk/headless/scripts/shard-outputs.mjs');
import { engineRequire } from '@wildshard/sdk/headless';
const routes = JSON.parse(readFileSync('test/ci/walk-routes.json', 'utf8'));
/** The quest table's part rows `quests` adds beside the authored inventory (sorted). */
const QUEST_TABLE_ROWS = ['contracts', 'deaths', 'directors', 'interactions', 'leads', 'pageInteractions', 'pages', 'readings', 'servers',
  'serviceActions', 'spawns', 'spots', 'stalls', 'stepRules', 'stories'];
const products = builtShardFolders(process.cwd(), manifestFolders(process.cwd())).map(row => row.slug).sort();
assert.ok(products.length);
assert.deepEqual(readdirSync('out', {withFileTypes:true}).filter(row => row.isDirectory() && !row.name.startsWith('.') && row.name !== 'tars').map(row=>row.name).sort(), products);

function routeFor(slug, spawn) {
  if (routes[slug] === 'spawn-square') return {name:'spawn-square',points:[{x:spawn.x,z:spawn.z},{x:spawn.x+5,z:spawn.z},{x:spawn.x+5,z:spawn.z+5},{x:spawn.x,z:spawn.z+5}]};
  const candidates = routes[slug].filter(row => row.inside === undefined && row.start.hover !== true);
  candidates.sort((a,b)=>Math.hypot(a.start.x-spawn.x,a.start.z-spawn.z)-Math.hypot(b.start.x-spawn.x,b.start.z-spawn.z));
  const nearest = candidates[0]; assert.ok(nearest, `No authored spawn route for ${slug}`);
  return {name:nearest.name,points:[{x:nearest.start.x,z:nearest.start.z},...nearest.waypoints]};
}

for (const slug of products) test(`${slug}: enters and walks 1800 actual authored-route ticks`, {timeout:9500}, async () => {
  const started = performance.now(), directory = resolve('out', slug), product = await loadHeadlessFolder(directory), shard = product.shardfile;
  // HOST-AUDIT HA19 (`quests` on, lane f114-zones): the quest table's part rows (questTablePieces.ts, and the spots
  // shardfile.ts adds) ride beside the authored inventory; every authored key is still the author's, and nothing else
  // is added.
  const authored = questSource(slug,shard.quests), table = Object.keys(shard.quests).filter(key => !(key in authored)).sort();
  assert.deepEqual(table,QUEST_TABLE_ROWS,'The quest table adds only its part rows');
  assert.deepEqual(Object.fromEntries(Object.entries(shard.quests).filter(([key]) => key in authored)),authored,'The real product must preserve its authored quest inventory');
  const descriptor = outputDescriptor(shard); assert.ok(descriptor);
  const declared = shard.runtime === null && !product.has('sim/runtime-plan');
  const assets = new Map((declared ? descriptor.index.files : serverInputFiles(descriptor.index.files, shard)) // a room's reads, the declared herds' skin rigs too (OF23c)
    .map(file=>[file.commons === true ? `commons:${file.hash}` : file.hash,readFileSync(join(directory,file.path))]));
  const rapier = declared ? undefined : await loadRapier(readFileSync(engineRequire.resolve('@dimforge/rapier3d-simd/rapier_wasm3d_bg.wasm')));
  const runtime = declared
    ? await HeadlessSimulation.create(shard,assets,undefined,{deadline:'advisory',sections:folderHeadlessSections(product)})
    : await openWorldAdapter({shard,assets,product,rapier});
  try {
    const route = routeFor(slug,shard.spawn), report = await runtime.journey({ticks:1800,points:route.points});
    assert.equal(report.ticks,1800); assert.equal(report.settledTicks,60);
    assert.ok(report.distance>0); assert.ok(report.visited>1, `The real journey must reach multiple route points: ${JSON.stringify(report)}`);
    assert.equal(report.final.grounded,true); assert.ok(report.final.position.every(Number.isFinite));
    if (declared) assert.equal(runtime.quarantined,false);
    console.log(`owned-journey ${slug} ${JSON.stringify({route:route.name,...report,elapsedMs:performance.now()-started})}`);
  } finally { await runtime.dispose(); }
  await assert.rejects(async () => runtime.step([]));
  assert.ok(performance.now()-started<9500,'The complete journey must remain under the quick proof budget');
});
