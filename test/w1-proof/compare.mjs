// Pine camps port proof (HOST-AUDIT HA15, lane ha-sdk): play two built products (old rows, new camps) side by side.
// From the scratch Pine clone (its node_modules carry the candidate engine):
//   node --experimental-transform-types ../compare.mjs walk <old> <new> [walk ticks]   proof tape + walk, every body, every tick
//   node --experimental-transform-types ../compare.mjs fight <old> <new> <body id>     stand 3 m from a body for 1500 ticks
//   node --experimental-transform-types ../compare.mjs rain <old> <new> [herd]         the rain shelter beat on both
//   node --experimental-transform-types ../compare.mjs rivals <old> <new> [ticks]      the Imperial Bull at dusk with its rivals
import '@wildshard/sdk/headless/scripts/sim-node-loader.mjs';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { Vector3 } from 'three';

const { loadHeadlessFolder } = await import('@wildshard/sdk/headless/host/headlessFolder');
const { outputDescriptor } = await import('@wildshard/sdk/headless/game/shardfile/outputDescriptor');
const { loadRapier } = await import('@wildshard/sdk/headless/physics/rapier');
const { openWorld } = await import('@wildshard/sdk/internal/engine/host/openWorld');
const { engineRequire } = await import('@wildshard/sdk/headless');
const engine = dirname(engineRequire.resolve('@wildshard/engine/package.json'));
const { actRoutes } = await import(join(engine, 'src/shared/engine/sim/actRoutes.ts'));
const { leadPlayer } = await import(join(engine, 'src/shared/engine/sim/leadPlayer.ts'));
const campShelterGoal = (await import(join(engine, 'src/server/game/shardfile/campShelter.ts'))).campShelterGoal ?? (() => undefined);
const { campGoal } = await import(join(engine, 'src/server/game/shardfile/campGoals.ts'));
// the goal a camp body follows: the in-memory band's (RAIN_BAND=1), else the one the shelter row gave its camp
const goalOf = (host, id) => BAND ? campShelterGoal(host, id) : campGoal(host, host.__shard, id);

const [mode, oldDir, newDir, arg] = process.argv.slice(2);
// every run names the engine it ran on (the linked engine checkout's sha and its uncommitted diff)
{ const { execFileSync } = await import('node:child_process'); const git = (...a) => execFileSync('git', ['-C', engine, ...a], { encoding: 'utf8' }).trim();
  console.log(`engine ${engine} ${existsSync(join(engine, '.git')) ? `${git('rev-parse', '--short', 'HEAD')} diff: ${git('diff', '--stat').split('\n').at(-1) || 'none'}` : `release ${JSON.parse(readFileSync(join(engine, 'package.json'), 'utf8')).version}`}`); }
// RAIN_BAND=1 adds the camps' in-memory shelter band on the new side (ha-sdk's draft); off, the new side's shelter is its own row
const BAND = process.env.RAIN_BAND === '1';
const rapierBytes = readFileSync(engineRequire.resolve('@dimforge/rapier3d-simd/rapier_wasm3d_bg.wasm'));
const shelterLook = JSON.parse(readFileSync('src/data/populationShelter.json', 'utf8'));
const trees = JSON.parse(readFileSync('src/data/physicsRows.json', 'utf8')).shelterTrees.filter(tree => tree[3] >= shelterLook.bigTree);

/** `shelter`: the camps take the shelter band in memory (what the format can't admit yet: Pine's weather is a program row). */
async function load(dir, shelter = false) {
  const directory = resolve(dir), product = await loadHeadlessFolder(directory), shard = product.shardfile;
  const descriptor = outputDescriptor(shard); if (descriptor === undefined) throw new Error(`${dir}: no output`);
  if (shelter && process.env.GRAFT !== undefined) {
    // the camps and tree points of the camps build, on this (old) product's every other byte
    const graft = (await loadHeadlessFolder(resolve(process.env.GRAFT))).shardfile;
    shard.creatures = graft.creatures;
    descriptor.sections.set('world/tags', outputDescriptor(graft).sections.get('world/tags'));
  }
  if (shelter) {
    const kinds = new Map(shard.rows.species.map(row => [row.id, row.kind]));
    shard.creatures.camps = (shard.creatures.camps ?? []).map(camp => shelterLook.kinds.includes(kinds.get(camp.species) ?? '')
      ? { ...camp, shelter: { weather: [{ channel: 'rain', min: shelterLook.wet }], tags: ['crown'], reach: shelterLook.reach, spread: shelterLook.spotR } } : camp);
  }
  // DROP_CAMP=<id>: play the product without that camp (e.g. the hares), to see what it alone changes
  if (process.env.DROP_CAMP !== undefined && shard.creatures.camps !== undefined) shard.creatures.camps = shard.creatures.camps.filter(camp => camp.id !== process.env.DROP_CAMP);
  const assets = new Map(descriptor.index.files.map(file => [file.commons === true ? `commons:${file.hash}` : file.hash, readFileSync(join(directory, file.path))]));
  return { shard, assets, product, rapier: await loadRapier(rapierBytes) };
}
const round = n => n.toFixed(4);
// a camp's parked point (an elite's rival, stood dead under the world until its fight) is no body yet: the rows build has none
const standing = body => body.alive || body.position.y > -9000;
// SKIP=<prefix>: leave bodies whose id starts with it out of the trace (the new side's hares: the old side has none)
const SKIP = process.env.SKIP;
const snapshot = host => [...host.entities.entries()].filter(([id, body]) => standing(body) && (SKIP === undefined || !String(id).startsWith(SKIP))).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)
  .map(([id, body]) => `${id}:${round(body.position.x)},${round(body.position.y)},${round(body.position.z)}:${round(body.hp)}:${body.alive ? 1 : 0}`).join(' ');

async function open(dir, shelter = false) {
  const { resident } = await openWorld(await load(dir, shelter), { room: true });
  const events = [];
  resident.host.events.on('damage.dealt', ({ req, killed }) => {
    const target = req.target === undefined ? '?' : String(req.target.id ?? '?');
    events.push(`${resident.host.state.tick} blow ${req.source === 'env' ? 'env' : String(req.source.id)}>${target} ${round(req.amount)}${killed ? ' killed' : ''}`);
  }, resident.host.scope);
  resident.host.events.on('actor.died', ({ actor }) => { events.push(`${resident.host.state.tick} died ${String(actor.id)}`); }, resident.host.scope);
  return { resident, events };
}

function report(a, b) {
  console.log(`bodies old ${a.count} new ${b.count}, events old ${a.events.length} new ${b.events.length}`);
  const firstEvent = a.events.findIndex((row, i) => row !== b.events[i]);
  console.log(firstEvent === -1 && a.events.length === b.events.length ? `events: identical (${a.events.slice(0, 6).join('; ')})` : `events: first differ at #${firstEvent}: old ${a.events[firstEvent]} new ${b.events[firstEvent]}`);
  const firstBody = a.bodies.findIndex((row, i) => row !== b.bodies[i]);
  if (firstBody === -1 && a.bodies.length === b.bodies.length) { console.log(`bodies: identical over ${a.bodies.length} rows`); return; }
  const oa = (a.bodies[firstBody] ?? '').split(' '), ob = (b.bodies[firstBody] ?? '').split(' ');
  const cells = row => new Map(row.split(' ').slice(1).map(cell => { const parts = cell.split(':'); parts.pop(); parts.pop(); const at = parts.pop(); return [parts.join(':'), at.split(',').map(Number)]; }));
  let worst = [0, '', 0], differing = 0;
  for (let index = 0; index < Math.min(a.bodies.length, b.bodies.length); index++) {
    if (a.bodies[index] === b.bodies[index]) continue; differing++;
    const ra = cells(a.bodies[index]), rb = cells(b.bodies[index]);
    for (const [id, p] of ra) { const q = rb.get(id); const gap = q === undefined ? Infinity : Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (gap > worst[0]) worst = [gap, id, index]; }
  }
  console.log(`${differing} of ${a.bodies.length} rows differ; the widest gap ${worst[0].toFixed(3)} m (${worst[1]}, row ${worst[2]})`);
  const last = Math.min(a.bodies.length, b.bodies.length) - 1, ca = cells(a.bodies[last]), cb = cells(b.bodies[last]);
  const gaps = [...ca].map(([id, p]) => [id, cb.has(id) ? Math.hypot(p[0] - cb.get(id)[0], p[2] - cb.get(id)[2]) : Infinity]).filter(([, gap]) => gap > 1e-3).sort((x, y) => y[1] - x[1]);
  console.log(`at the last row ${gaps.length} bodies differ; largest ${gaps.slice(0, 6).map(([id, gap]) => `${id} ${gap.toFixed(2)} m`).join(', ')}`);
  console.log(`bodies: first differ at row ${firstBody}: old ${oa.filter(c => !ob.includes(c)).slice(0, 4).join(' ')} | new ${ob.filter(c => !oa.includes(c)).slice(0, 4).join(' ')}`);
}

async function walk(dir) {
  const proof = JSON.parse(readFileSync('src/proof.json', 'utf8')).tape;
  const steps = Array.from({ length: Number(arg ?? 1200) }, (_, tick) => [{ kind: 'player', moveX: Math.sin(tick / 200), moveZ: -1, yaw: tick / 300, ...(tick % 90 === 10 ? { jump: true } : {}) }]);
  const { resident, events } = await open(dir), bodies = [];
  for (const commands of [...proof, ...steps]) { resident.step([...commands]); bodies.push(`${resident.host.state.tick} ${snapshot(resident.host)}`); }
  const count = [...resident.host.entities.entries()].filter(([id, body]) => standing(body) && (SKIP === undefined || !String(id).startsWith(SKIP))).length; resident.dispose();
  return { bodies, events, count };
}

async function fight(dir) {
  const { resident, events } = await open(dir), host = resident.host, bodies = [];
  const lead = leadPlayer(host), body = host.entities.get(arg); if (body === undefined) throw new Error(`No ${arg}`);
  lead.resetPose({ x: body.position.x + 3, y: host.groundHeightAt(body.position.x + 3, body.position.z) + 0.2, z: body.position.z }, 0);
  for (let index = 0; index < 1500; index++) { resident.step([]); bodies.push(`${host.state.tick} ${snapshot(host)}`); }
  const count = [...host.entities.entries()].filter(([id, body]) => standing(body) && (SKIP === undefined || !String(id).startsWith(SKIP))).length; resident.dispose();
  return { bodies, events, count };
}

// the Imperial Bull's fight at dusk, the player 3 m off hitting it for 3% of its health a second, so it bugles and calls its
// rivals (lane w2-tail-pd: r25 stood them on the camp's rank elite, 1040 and 800 health and 27 a blow). The rows build's
// roster makes them at the call as creature:168 and 169; they're traced under the camp's names. Past the player's death
// (tick 955) the three wander on their own memories (a camp body out of the world draws its own, HA15), so the trace
// ends at 1000.
const RIVAL_NAMES = { 'creature:168': 'pine.elite.imperial-bull.rival0', 'creature:169': 'pine.elite.imperial-bull.rival1' };
const renamed = row => row.replace(/creature:16[89]\b/gu, id => RIVAL_NAMES[id]);
const named = row => { const [tick, ...cells] = row.split(' '); return [tick, ...cells.map(renamed).sort((a, b) => a < b ? -1 : a > b ? 1 : 0)].join(' '); };
async function rivals(dir) {
  const { resident, events } = await open(dir), host = resident.host, bodies = [];
  const lead = leadPlayer(host), bull = host.entities.get('creature:167'); if (bull === undefined) throw new Error('No Imperial Bull');
  lead.resetPose({ x: bull.position.x + 3, y: host.groundHeightAt(bull.position.x + 3, bull.position.z) + 0.2, z: bull.position.z }, 0);
  host.dayClock.phase = 0.95;
  host.onStep('proof.hit', () => { if (bull.alive && host.state.tick % 60 === 0) host.combat.hit({ source: lead.health, sourceTags: ['actor.player'],
    target: bull.combatActor(), amount: bull.maxHp * 0.03, point: bull.position.clone(), dir: new Vector3(0, 0, 1) }); });
  for (let index = 0; index < Number(arg ?? 1000); index++) { resident.step([]); bodies.push(named(`${host.state.tick} ${snapshot(host)}`)); }
  const rival = id => { const body = host.entities.get(Object.entries(RIVAL_NAMES).find(([, name]) => name === id)?.[0]) ?? host.entities.get(id); return `${body?.maxHp}`; };
  console.log(`${dir}: rivals' health ${Object.values(RIVAL_NAMES).map(rival).join('/')}`);
  const count = [...host.entities.entries()].filter(([id, body]) => standing(body) && (SKIP === undefined || !String(id).startsWith(SKIP))).length; resident.dispose();
  return { bodies, events: events.map(renamed), count };
}

// the rain beat, as engine's camp-port-pine-shelter test plays it: the herd's members, the player held out of sight
const HERD = arg ?? 'pine.herd.29', PLAYER = [12, 57];
const nearestTree = p => Math.min(...trees.map(([x, z]) => Math.hypot(x - p.x, z - p.z)));
const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length;
async function rain(dir, camped) {
  const { resident } = await open(dir, camped), host = resident.host; host.__shard = resident.shard ?? (await loadHeadlessFolder(resolve(dir))).shardfile;
  // the herd's rows on a rows build (old-3); on a camps build (r25+) the herd is a camp and its bodies are the camp's points
  const oldCreatures = (await loadHeadlessFolder(resolve(oldDir))).shardfile.creatures, rows = oldCreatures.spawns.filter(row => row.group === HERD);
  const old = rows.length > 0 ? rows : (oldCreatures.camps ?? []).find(camp => camp.id === HERD)?.points ?? [];
  if (old.length === 0) throw new Error(`rain: ${HERD} is neither a herd of rows nor a camp`);
  const herd = old.map(row => row.id), home = { x: mean(old.map(row => row.at[0])), z: mean(old.map(row => row.at[2])) };
  const hold = () => { const player = leadPlayer(host), [x, z] = PLAYER; player.position.set(x, host.groundHeightAt(x, z), z); player.velocity.set(0, 0, 0); player.impulse.set(0, 0, 0); player.health.attributes.health = player.health.attributes.maxHealth; };
  const step = n => { for (let i = 0; i < n; i++) { hold(); resident.step([]); } };
  const where = () => herd.map(id => host.entities.get(id)).filter(Boolean).map(body => ({ x: body.position.x, z: body.position.z }));
  const climate = mode => actRoutes(host).climate({ op: 'mode', name: mode, at: -1 });
  const out = { adapter: host.adapters.has('pine.rain-shelter'), row: (host.adapters.has('decisions') ? 'decisions host' : 'no decisions host'), herd: herd.length };
  const before = where(); out.dryTrees = before.map(nearestTree).map(n => n.toFixed(1)).join(' ');
  climate('rain'); step(120 * 60);
  const wet = where(); out.rainTrees = wet.map(nearestTree).map(n => n.toFixed(1)).join(' '); out.rainHome = mean(wet.map(p => Math.hypot(p.x - home.x, p.z - home.z))).toFixed(1);
  if (process.argv[2] === 'rain' && camped !== undefined && dir === newDir) out.goal = JSON.stringify(goalOf(host, herd[0]));
  const body = host.entities.get(herd[0]), lead = leadPlayer(host), from = { x: body.position.x, z: body.position.z }, states = new Set();
  host.combat.hit({ source: lead.health, sourceTags: ['actor.player'], target: body.combatActor(), amount: 1, point: body.position.clone(), dir: new Vector3(0, 0, 1) });
  const path = [];
  for (let i = 0; i < 180; i++) { step(1); states.add(body.state); if (i % 30 === 0) path.push(`${body.state}@${body.position.x.toFixed(1)},${body.position.z.toFixed(1)}`); }
  out.path = path.join(' ');
  out.blow = `states ${[...states].join(',')}, moved ${Math.hypot(body.position.x - from.x, body.position.z - from.z).toFixed(1)} m in 3 s`;
  climate('clear'); const trail = [];
  for (let i = 0; i < 6; i++) { step(600); trail.push(where().map(p => `${p.x.toFixed(0)},${p.z.toFixed(0)}`).join('/')); }
  out.trail = trail.join(' | ');
  const dry = where(); out.afterHome = mean(dry.map(p => Math.hypot(p.x - home.x, p.z - home.z))).toFixed(1);
  if (dir === newDir) out.goalsAfter = herd.map(id => goalOf(host, id)).map(goal => goal == null ? 'none' : Math.hypot(goal.x - home.x, goal.z - home.z) < 1 ? 'home' : 'tree').join(' ');
  resident.dispose();
  return out;
}

// trace: every draw on the shared `ai` stream through install and the walk, by tick, and which body's step drew it
async function trace(dir) {
  const { Rng } = await import('@wildshard/format/seededRng');
  const counts = new WeakMap(), next = Rng.prototype.next; let log = null, tick = -1, live = null, who = '?';
  const { HuntingStalkerCore } = await import(join(engine, 'src/shared/engine/ai/huntPattern.ts'));
  const decide = HuntingStalkerCore.prototype.decideHunt;
  HuntingStalkerCore.prototype.decideHunt = function (a, ...rest) { who = String(a.entityId ?? a.id ?? '?'); try { return decide.call(this, a, ...rest); } finally { who = '?'; } };
  Rng.prototype.next = function () { counts.set(this, (counts.get(this) ?? 0) + 1); const value = next.call(this);
    if (log !== null && this === live) { const frame = (new Error().stack ?? '').split('\n').slice(2, 7).map(line => line.trim().replace(/^at /, '').replace(/\(.*\/(src\/[^)]*)\)/, '($1)')).join(' < '); log.push(`${tick} ${value.toFixed(6)} body=${who} ${frame.slice(0, 120)}`); } return value; };
  try {
    const { resident } = await open(dir), host = resident.host; live = host.rng.stream('ai');
    const install = counts.get(live) ?? 0; log = [];
    const proof = JSON.parse(readFileSync('src/proof.json', 'utf8')).tape;
    for (const commands of [...proof].slice(0, Number(arg ?? 120))) { tick = host.state.tick; resident.step([...commands]); }
    resident.dispose();
    return { install, log };
  } finally { Rng.prototype.next = next; HuntingStalkerCore.prototype.decideHunt = decide; }
}
if (mode === 'trace') { const a = await trace(oldDir), b = await trace(newDir);
  console.log(`ai stream draws at install: old ${a.install} new ${b.install}`);
  const first = a.log.findIndex((row, i) => row.split(' ').slice(0, 2).join(' ') !== (b.log[i] ?? '').split(' ').slice(0, 2).join(' '));
  console.log(`draws after install: old ${a.log.length} new ${b.log.length}; first differing draw #${first}`);
  for (const [name, side] of [['old', a], ['new', b]]) for (const row of side.log.slice(Math.max(0, first - 1), first + 3)) console.log(name, row.slice(0, 400));
}
else if (mode === 'walk') report(await walk(oldDir), await walk(newDir));
else if (mode === 'fight') report(await fight(oldDir), await fight(newDir));
else if (mode === 'rivals') report(await rivals(oldDir), await rivals(newDir));
else if (mode === 'rain') { console.log('old', JSON.stringify(await rain(oldDir, false))); console.log('camp', JSON.stringify(await rain(newDir, BAND))); }
else throw new Error('usage: compare.mjs walk|fight|rivals|rain <old> <new> [arg]');
