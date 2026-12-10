// HOST-AUDIT HA15 hare distribution proof: with hares on the shared ai stream the forest is not tick-for-tick the old
// one, so play ~20 room seeds of the walk and three fights with the hares off and on and compare the spread.
//   node --experimental-transform-types tmp/ha/seeds.mjs <off product> <on product> <seeds> <out.json> <rows product>
// (<rows product>: a build of the herds as spawn rows, e.g. old-2, whose groups name each herd's members and home)
import '@wildshard/sdk/headless/scripts/sim-node-loader.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
const { loadHeadlessFolder } = await import('@wildshard/sdk/headless/host/headlessFolder');
const { outputDescriptor } = await import('@wildshard/sdk/headless/game/shardfile/outputDescriptor');
const { loadRapier } = await import('@wildshard/sdk/headless/physics/rapier');
const { openWorld } = await import('@wildshard/sdk/internal/engine/host/openWorld');
const { engineRequire } = await import('@wildshard/sdk/headless');
const engine = dirname(engineRequire.resolve('@wildshard/engine/package.json'));
const { leadPlayer } = await import(join(engine, 'src/shared/engine/sim/leadPlayer.ts'));
const { RngService } = await import(join(engine, 'src/shared/engine/core/rng.ts'));
const { Rng, fnv1a32 } = await import('@wildshard/format/seededRng');
const { execFileSync } = await import('node:child_process');
const git = (...a) => execFileSync('git', ['-C', engine, ...a], { encoding: 'utf8' }).trim();
const [offDir, onDir, seedCount = '20', outFile, rowsDir] = process.argv.slice(2);
// a room seed: every named stream salted with it (seed 0 is the room as it ships: the streams unsalted)
let SEED = 0;
const stream = RngService.prototype.stream;
RngService.prototype.stream = function (name) {
  if (SEED === 0) return stream.call(this, name);
  let rng = this.streams.get(name);
  if (rng === undefined) { rng = new Rng(fnv1a32(`${String(this.value)}:${name}:${String(SEED)}`)); this.streams.set(name, rng); }
  return rng;
};
const rapierBytes = readFileSync(engineRequire.resolve('@dimforge/rapier3d-simd/rapier_wasm3d_bg.wasm'));
const products = new Map();
async function load(dir) {
  const directory = resolve(dir);
  if (!products.has(directory)) {
    const product = await loadHeadlessFolder(directory), descriptor = outputDescriptor(product.shardfile);
    products.set(directory, { product, files: new Map(descriptor.index.files.map(file => [file.commons === true ? `commons:${file.hash}` : file.hash, readFileSync(join(directory, file.path))])) });
  }
  const { product, files } = products.get(directory);
  return { shard: product.shardfile, assets: new Map(files), product, rapier: await loadRapier(rapierBytes) };
}
async function open(dir) {
  const { resident } = await openWorld(await load(dir), { room: true }), host = resident.host, events = [];
  host.events.on('damage.dealt', ({ req, killed }) => { if (req.source !== 'env') events.push({ tick: host.state.tick, source: String(req.source.id), target: String(req.target?.id ?? '?'), killed: killed === true }); }, host.scope);
  host.events.on('actor.died', ({ actor }) => { events.push({ tick: host.state.tick, died: String(actor.id) }); }, host.scope);
  return { resident, host, events };
}
// herds: the old rows' declared groups (the camps keep their bodies' ids), each home the mean of its members' rows
const old = (await loadHeadlessFolder(resolve(rowsDir))).shardfile;
const herdRows = new Map();
for (const row of old.creatures.spawns) if (row.group !== undefined && row.group.startsWith('pine.herd.')) herdRows.set(row.group, [...herdRows.get(row.group) ?? [], row]);
const mean = values => values.length === 0 ? NaN : values.reduce((sum, value) => sum + value, 0) / values.length;
async function walk(dir) {
  const { resident, host } = await open(dir);
  // herd members: the bodies whose ids the herd rows (rows build) or camps (camps build) name
  const herds = [...herdRows.entries()].map(([id, rows]) => ({ id, members: rows.map(row => row.id), home: { x: mean(rows.map(row => row.at[0])), z: mean(rows.map(row => row.at[2])) } }));
  const home = [], spread = [];
  for (let tick = 0; tick < 1200; tick++) {
    resident.step([{ kind: 'player', moveX: Math.sin(tick / 200), moveZ: -1, yaw: tick / 300, ...(tick % 90 === 10 ? { jump: true } : {}) }]);
    if (tick % 60 !== 59) continue;
    for (const herd of herds) {
      const at = herd.members.map(id => host.entities.get(id)).filter(body => body?.alive === true).map(body => body.position);
      if (at.length === 0) continue;
      const cx = mean(at.map(p => p.x)), cz = mean(at.map(p => p.z));
      home.push(mean(at.map(p => Math.hypot(p.x - herd.home.x, p.z - herd.home.z)))); spread.push(mean(at.map(p => Math.hypot(p.x - cx, p.z - cz))));
    }
  }
  resident.dispose();
  return { home: mean(home), spread: mean(spread), herds: herds.length };
}
async function fight(dir, target) {
  const { resident, host, events } = await open(dir), lead = leadPlayer(host), body = host.entities.get(target);
  if (body === undefined) throw new Error(`No ${target}`);
  lead.resetPose({ x: body.position.x + 3, y: host.groundHeightAt(body.position.x + 3, body.position.z) + 0.2, z: body.position.z }, 0);
  const start = host.state.tick;
  for (let index = 0; index < 1500; index++) resident.step([]);
  const blows = events.filter(event => event.target === lead.id || event.target === 'actor.player' || String(event.target).startsWith('actor.'));
  const died = events.find(event => event.died !== undefined && String(event.died).startsWith('actor.'));
  const end = body.position, player = lead.position, away = Math.hypot(end.x - player.x, end.z - player.z);
  const out = { blows: blows.length, length: blows.length === 0 ? 0 : blows.at(-1).tick - blows[0].tick, firstBlow: blows[0]?.tick === undefined ? null : blows[0].tick - start,
    playerDied: died === undefined ? null : died.tick - start, targetAlive: body.alive, targetAway: Math.round(away * 10) / 10, by: blows.map(event => `${String(event.tick - start)} ${event.source}`) };
  resident.dispose();
  return out;
}
const FIGHTS = { bear: 'creature:158', boar: 'creature:8', elite: 'creature:164' };
// FROM=<seed>: resume a run, keeping the rows <out.json> already holds below that seed
const FROM = Number(process.env.FROM ?? 1), rows = FROM > 1 ? JSON.parse(readFileSync(outFile, 'utf8')).rows.filter(row => row.seed < FROM) : [];
const started = Date.now();
for (let seed = FROM; seed <= Number(seedCount); seed++) {
  SEED = seed;
  for (const [side, dir] of [['off', offDir], ['on', onDir]]) {
    const row = { seed, side, walk: await walk(dir) };
    for (const [name, id] of Object.entries(FIGHTS)) row[name] = await fight(dir, id);
    rows.push(row);
    console.log(JSON.stringify(row), `${Math.round((Date.now() - started) / 1000)} s`);
  }
  writeFileSync(outFile, JSON.stringify({ engine: `${git('rev-parse', '--short', 'HEAD')} diff: ${git('diff', '--stat').split('\n').at(-1) || 'none'}`, off: resolve(offDir), on: resolve(onDir), rows }, null, 1));
}
