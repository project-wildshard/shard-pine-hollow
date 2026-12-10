import '@wildshard/sdk/headless/scripts/sim-node-loader.mjs';
import { resolve } from 'node:path';
const { loadHeadlessFolder } = await import('@wildshard/sdk/headless/host/headlessFolder');
const { outputDescriptor } = await import('@wildshard/sdk/headless/game/shardfile/outputDescriptor');
for (const dir of process.argv.slice(2)) {
  const p = await loadHeadlessFolder(resolve(dir)), s = p.shardfile, c = s.creatures, d = outputDescriptor(s);
  console.log('==', dir);
  console.log('spawns', c.spawns.length, 'camps', (c.camps ?? []).length, 'points', (c.camps ?? []).reduce((n, x) => n + (x.points?.length ?? 0), 0), 'population', JSON.stringify(c.population));
  console.log('camps', (c.camps ?? []).filter(x => !x.id.startsWith('pine.herd.')).map(x => `${x.id}:${x.points.length}${x.rank ? ':' + x.rank : ''}${x.keepAway ? ':keepAway' : ''}${x.respawn ? ':respawn' + x.respawn.after : ''}`).join(' '));
  for (const r of s.rows.species) console.log(' species', r.id, r.kind, JSON.stringify(r.harvestTime ?? null), (r.harvest ?? []).length);
  console.log('sections', [...d.sections.keys()].filter(k => /tags|scripts|modules/.test(k)).join(' '), 'tags points', d.sections.get('world/tags')?.points?.length);
  console.log('sim/scripts', (d.sections.get('sim/scripts') ?? []).map(r => r.id).join(' '), 'shelter.json', p.hasFile('actors/shelter.json'), 'roster', p.hasFile('actors/roster.json'));
}
