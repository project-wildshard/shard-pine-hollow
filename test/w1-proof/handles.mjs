// the shelter row's herd handles as the sdk compiles them (format registries over the authored shard) and as the room
// installs them (engine decisions.ts: the point camps' bodies named as actors ahead of the spawn groups)
import '@wildshard/sdk/headless/scripts/sim-node-loader.mjs';
import { resolve } from 'node:path';
const { loadHeadlessFolder } = await import('@wildshard/sdk/headless/host/headlessFolder');
const { outputDescriptor } = await import('@wildshard/sdk/headless/game/shardfile/outputDescriptor');
const { buildDecisionRegistries } = await import('@wildshard/format/decisionBindings');
const { campBodyRows } = await import('@wildshard/format/campParts');
const { parseDecisionScripts } = await import('@wildshard/format/decisionScripts');
const { nativeRuntimeActorIds } = await import('@wildshard/format/nativeRuntimePlan');
const p = await loadHeadlessFolder(resolve(process.argv[2])), s = p.shardfile, d = outputDescriptor(s);
const rows = parseDecisionScripts(d.sections.get('sim/scripts')), plan = d.sections.get('sim/runtime-plan');
const nativeActors = s.runtime === null && plan !== undefined ? nativeRuntimeActorIds(plan) : [];
const named = campBodyRows(s.creatures.camps ?? []).map(row => row.id);
const sdk = buildDecisionRegistries(s, [], undefined, [], rows, nativeActors), room = buildDecisionRegistries(s, [], undefined, [], rows, [...nativeActors, ...named]);
const herds = [...sdk.spawns.keys()].filter(id => id.startsWith('pine.herd.'));
const moved = herds.filter(id => sdk.spawns.get(id) !== room.spawns.get(id));
console.log(`named camp bodies ${named.length}; herd handles ${herds.length}, moved ${moved.length}; e.g. ${moved.slice(0, 3).map(id => `${id} sdk ${sdk.spawns.get(id)} room ${room.spawns.get(id)}`).join(', ')}`);
