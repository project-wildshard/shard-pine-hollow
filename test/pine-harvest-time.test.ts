// HOST-AUDIT HA16: the skinning beat's timed harvest on the server's bodies (speciesPorts.ts `HARVEST_TIME_WIRED`). With a
// built product (WS_HARVEST_PRODUCT, its folder) and an engine checkout (WS_HARVEST_ENGINE), headless: a deer and a boar
// killed beside the player, harvested through the engine's own hold (`TimedHold`, the page's) over the shipped row's
// `harvestTime`, stepping the room each 60th: the hold runs the beat's 1.5 s, then the claim pays the species' drops.
// WS_HARVEST_OLD (the shipped build) plays the same kills: no time on its rows, its drops at once (page life's beat held
// them on the page, `PAGE_LIFE.harvest.len`).
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { Vector3 } from 'three';
import { expect, test } from 'vitest';
import { PAGE_LIFE } from '../src/generators/pageLife';
import { HARVEST_KINDS, HARVEST_TIME_WIRED } from '../src/generators/speciesPorts';

/* oxlint-disable typescript/no-explicit-any -- an engine checkout's modules, loaded by path */
type Any = any;
const product = process.env['WS_HARVEST_PRODUCT'], engine = process.env['WS_HARVEST_ENGINE'], oldProduct = process.env['WS_HARVEST_OLD'];
const PLAYER = 'actor.player', DT = 1 / 60;

test('the timed harvest is for the four skinned kinds (wired with the format 0.109 pin)', () => {
  expect(typeof HARVEST_TIME_WIRED).toBe('boolean');
  expect(HARVEST_KINDS).toEqual(['deer', 'boar', 'elk', 'bear']);
});

interface Harvested { readonly kind: string; readonly id: string; readonly time: unknown; readonly frames: number; readonly seconds: number; readonly drops: Record<string, number>; readonly steps: string[] }
async function harvestIn(folder: string, root: string, kinds: readonly string[]): Promise<Harvested[]> {
  const load = async (file: string): Promise<Any> => import(path.join(root, file));
  const [{ loadHeadlessFolder }, { outputDescriptor }, { loadRapier }, { createNativeHeadlessResident }, { actRoutes }, { nativeInventories }, { TimedHold }, { holdReading }, { Scope }] = await Promise.all([
    'src/server/host/headlessFolder.ts', 'src/shared/game/shardfile/outputDescriptor.ts', 'src/shared/engine/physics/rapier.ts', 'src/server/host/headlessRuntime.ts',
    'src/shared/engine/sim/actRoutes.ts', 'src/shared/game/inventoryLaw.ts', 'src/client/game/population/timedHarvest.ts', 'src/client/game/population/timedHarvestBook.ts',
    'src/shared/engine/app/scope.ts'].map(load));
  const built: Any = await loadHeadlessFolder(folder), shard = built.shardfile, descriptor: Any = outputDescriptor(shard);
  const assets = new Map<string, Uint8Array>(descriptor.index.files.map((file: Any) => [file.commons === true ? `commons:${file.hash}` : file.hash, Uint8Array.from(readFileSync(path.join(folder, file.path)))]));
  const rapier = await loadRapier(readFileSync(path.join(root, 'public/assets/physics/rapier.wasm')));
  const live = await createNativeHeadlessResident({ shard, assets, rapier, product: built }, undefined, { room: true });
  const out: Harvested[] = [];
  try {
    const host = live.host, routes = actRoutes(host), player = host.players.get(PLAYER);
    live.step([]);
    for (const kind of kinds) {
      const body = [...host.entities.values()].find((b: Any) => b.kind === kind && b.alive && b.position.y > -9000);
      if (body === undefined) throw new Error(`No ${kind} standing in ${folder}`);
      const row = (shard.rows.species as Any[]).find(s => s.id === body.speciesId || s.id === body.species) ?? (shard.rows.species as Any[]).find(s => s.kind === kind);
      player.position.set(body.position.x + 1, body.position.y, body.position.z); player.motor.resetAt(player.position);
      const dealt = host.combat.hit({ source: 'env', sourceTags: ['dmg.legacy', 'cover.checked'], target: body.combatActor(), amount: body.maxHp * 10, point: body.position.clone(), dir: new Vector3(0, 0, 1) });
      if (dealt?.killed !== true) throw new Error(`${kind} not killed`);
      live.step([]);
      const before = { ...nativeInventories(host)['pack'] }, claim = routes.claims.get(`harvest.${body.entityId}`);
      if (claim === undefined) throw new Error(`${kind} offers no harvest`);
      // the page's own hold over the row's time: the weapon stowed, the step sounded, the claim when the seconds are up
      const scope = new Scope('pine-harvest-time'), steps: string[] = [], weapons = { enabled: true, visible: true, setEnabled(on: boolean) { this.enabled = on; } };
      const hold = new TimedHold(holdReading({}, scope), { weapons, retained: false, swimming: () => false, tool: null,
        step: (surface?: string) => { steps.push(surface ?? 'ground'); } });
      let given = -1, frame = 0;
      const carcass = { harvestTime: row?.harvestTime, position: body.position, fadeOut: () => undefined };
      hold.harvest(carcass, () => { claim(PLAYER); given = frame; });
      while (given < 0 && frame < 600) { frame++; hold.update(DT); live.step([]); }
      if (given === 0) live.step([]);
      const after = nativeInventories(host)['pack'] ?? {}, drops = Object.fromEntries(Object.entries(after).map(([item, n]) => [item, (n as number) - ((before as Record<string, number>)[item] ?? 0)]).filter(([, n]) => (n as number) > 0));
      out.push({ kind, id: String(body.entityId), time: row?.harvestTime ?? null, frames: given, seconds: Math.round(given * DT * 1000) / 1000, drops, steps });
      scope.dispose();
    }
  } finally { live.dispose?.(); }
  return out;
}

test.skipIf(product === undefined || engine === undefined)('a shot deer and boar hold the beat, then pay their drops', async () => {
  const git = (...args: string[]): string => execFileSync('git', ['-C', engine ?? '', ...args], { encoding: 'utf8' }).trim();
  const fresh = await harvestIn(product ?? '', engine ?? '', ['deer', 'boar']);
  const old = oldProduct === undefined ? [] : await harvestIn(oldProduct, engine ?? '', ['deer', 'boar']);
  const out = process.env['WS_HARVEST_OUT'];
  if (out !== undefined) writeFileSync(out, JSON.stringify({ engine: `${git('rev-parse', '--short', 'HEAD')} diff: ${git('diff', '--stat').split('\n').at(-1) ?? ''}`,
    product, oldProduct, new: fresh, old }, null, 1));
  for (const row of fresh) {
    expect(row.time, row.kind).toEqual({ seconds: PAGE_LIFE.harvest?.len, tool: true, keep: true, step: 'litter' });
    expect(row.seconds, `${row.kind} holds the beat`).toBeCloseTo(PAGE_LIFE.harvest?.len ?? 0, 1);
    expect(row.steps, 'one kneel on the litter').toEqual(['litter']);
    expect(Object.keys(row.drops).length, `${row.kind} pays its drops`).toBeGreaterThan(0);
  }
  for (const row of old) expect(row.frames, `${row.kind} old: no time, at once`).toBe(0);
  if (old.length > 0) expect(fresh.map(row => Object.keys(row.drops).sort())).toEqual(old.map(row => Object.keys(row.drops).sort()));
}, 600_000);
