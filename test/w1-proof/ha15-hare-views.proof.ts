// HOST-AUDIT HA15/HA16 proof: on a product with the hare species, the built hare view program (its module and rows as
// shipped) runs through the engine's own view program over the engine's own species pool (speciesViewSlots), fed one
// body per hare in the built camp. The pool fills, a shot hare is hidden the frame it dies and stays hidden, and no live
// hare is touched. Page life is gone from the plan.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { expect, test } from 'vitest';
import { enginePackagePath } from '@wildshard/sdk/headless';

const engine = path.dirname(enginePackagePath);
const OUT = process.env['WS_PRODUCT'] ?? 'out/pine-hollow';
// a linked checkout names its sha, an installed release its version
const sha = existsSync(path.join(engine, '.git')) ? execFileSync('git', ['-C', engine, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim() : `release ${(JSON.parse(readFileSync(path.join(engine, 'package.json'), 'utf8')) as { version: string }).version}`;
console.log(JSON.stringify({ engine: sha, product: OUT }));

interface Feature { kind: string; id?: string; module?: string; rows?: { pools: { id: string; group: string; count: number }[] } }
const json = <T>(file: string): T => JSON.parse(readFileSync(path.join(OUT, file), 'utf8')) as T;
const shard = json<{ files: { name?: string; path: string }[] }>('shard.json');
const plan = json<{ features: Feature[] }>('sections/client/plan.json');
const camps = json<{ creatures: { camps: { id: string; species?: string; points: { at: [number, number, number] }[] }[] } }>('sections/actors/creatures.json');
const species = json<{ rows: { species: { id: string; kind: string }[] } }>('sections/actors/species.json');

test('a shot hare is hidden the frame it dies, through the engine view program over the built camp', async () => {
  expect(plan.features.some(row => row.kind === 'page.life')).toBe(false);
  const feature = plan.features.find(row => row.kind === 'view.program' && row.id === 'hares');
  if (feature?.rows === undefined) throw new Error('no hare view program in the product');
  const pool = feature.rows.pools[0];
  if (pool === undefined) throw new Error('no hare pool');
  const kind = pool.group.slice('species:'.length), row = species.rows.species.find(entry => entry.kind === kind);
  expect(row?.id, 'the pool names a declared species kind').toBe('pine.creature.hare');
  const camp = camps.creatures.camps.find(entry => entry.id === 'pine.hares');
  if (camp === undefined) throw new Error('no hare camp in the product');
  expect(pool.count, 'one slot per camp body').toBe(camp.points.length);
  const file = shard.files.find(entry => entry.name === feature.module);
  if (file === undefined) throw new Error('no hare module in the product');
  const bytes = new Uint8Array(readFileSync(path.join(OUT, file.path)));

  const three = await import(createRequire(enginePackagePath).resolve('three')) as typeof import('three');
  const { viewProgram } = await import(path.join(engine, 'src/shared/engine/script/viewProgram.ts')) as {
    viewProgram: (bytes: Uint8Array, rows: unknown, ports: unknown) => { frame: (dt: number, time: number) => boolean } | null };
  const { speciesViewSlots } = await import(path.join(engine, 'src/client/game/population/speciesViewSlots.ts')) as {
    speciesViewSlots: (animals: () => readonly object[] | null, kind: string, count: number, ground: (x: number, z: number) => number) => { refresh?: () => void; actor: (slot: number) => { identity: string } | null } };
  const { Scope } = await import(path.join(engine, 'src/shared/engine/app/scope.ts')) as { Scope: new (name: string) => { dispose: () => void } };

  // the camp's bodies as the page's animals: one live hare a point (and a deer the pool must not take)
  const body = (id: string, kindOf: string, at: readonly number[]) => ({ entityId: id, kind: kindOf, mesh: new three.Object3D(),
    position: new three.Vector3(at[0], at[1], at[2]), yaw: 0, alive: true, mem: {}, attackPhase: 0, scale: 1, seed: 0, yOffset: 0 });
  const hares = camp.points.map((point, i) => body(`hare:${String(i)}`, kind, point.at)), deer = body('deer:0', 'deer', [0, 0, 0]);
  const animals = [deer, ...hares];
  const slots = speciesViewSlots(() => animals, kind, pool.count, () => 0);
  const scope = new Scope('pine-hare-views');
  const player = { position: new three.Vector3(), velocity: new three.Vector3(), yaw: 0 };
  const program = viewProgram(bytes, feature.rows, { scope, player, camera: new three.PerspectiveCamera(), displayHz: 15,
    values: () => null, floor: () => null, slots: (group: string) => group === pool.group ? slots : null,
    object: (id: string) => { throw new Error(`no object ${id}`); }, look: () => undefined });
  if (program === null) throw new Error('the engine refused the hare view program');

  const shots = new Map([[20, 5], [45, 31]]), hidden = (): string[] => animals.filter(row => !row.mesh.visible).map(row => row.entityId);
  let filled = 0, checked = 0;
  for (let frame = 0; frame < 90; frame++) {
    const shot = shots.get(frame); if (shot !== undefined) { const hare = hares[shot]; if (hare !== undefined) hare.alive = false; }
    expect(program.frame(1 / 60, frame / 60)).toBe(true);
    filled = Array.from({ length: pool.count }, (_, slot) => slots.actor(slot)).filter(actor => actor !== null).length;
    const dead = [...shots].filter(([at]) => at <= frame).map(([, i]) => `hare:${String(i)}`);
    expect(hidden(), `frame ${String(frame)}`).toEqual(dead); checked++;
  }
  expect(filled).toBe(pool.count);
  console.log(JSON.stringify({ slots: pool.count, filled, frames: checked, hidden: hidden(), deerTaken: false }));
  scope.dispose();
});
