// HOST-AUDIT HA16: the beaver pool's still surface and dam trickle become plain world-scene pieces in their lent looks
// (the pool step, attached at the format pin) instead of the quest views' own water surfaces. This builds both from the
// same geometry and the same look material: the engine's WaterSurface draw (engine client/game/systems/looks
// waterSurface.ts, as client/game/quest/questPageViews.ts drew each) and the engine's world-scene recipe build (client/
// game/models/scene.ts createWorldScene, as the world builds the pool step), and every render state a frame reads must
// agree: the geometry's attributes and index, the material, name, draw order, shadows, culling, visibility and the world
// matrix. The pool's level, the trickle's fade and its visibility are the quest views module's channels
// (test/pine-quest-view-rows.test.ts).
import path from 'node:path';
import { expect, test } from 'vitest';
import { BufferAttribute, BufferGeometry, Group, Matrix4, Mesh, MeshStandardMaterial, type Object3D } from 'three';
import { enginePackagePath } from '@wildshard/sdk/headless';
import waterLook from '../src/data/waterLook.json' with { type: 'json' };
import { POOL_LOOK_MATERIALS, POOL_RECIPE, POOL_STEP_MATERIALS } from '../src/generators/worldScenes';

const engine = path.dirname(enginePackagePath);
const engineSrc = process.env['WS_VIEW_LANE'] === undefined ? path.join(engine, 'src') : path.resolve(path.dirname(process.env['WS_VIEW_LANE']), '../../..');
const { WaterSurface } = await import(path.join(engineSrc, 'client/game/systems/looks/waterSurface.ts')) as {
  WaterSurface: new (row: unknown, look: { material: unknown }) => { draw: (geometry: BufferGeometry) => { mesh: Mesh; group: Group } } };
const { createWorldScene } = await import(path.join(engineSrc, 'client/game/models/scene.ts')) as {
  createWorldScene: (input: unknown, ports: unknown) => { root: Group; parts: ReadonlyMap<string, Object3D> } };

/** a stand-in geometry with the pool models' attributes (position, uv, aWater, an index) */
function geometry(seed: number): BufferGeometry {
  const g = new BufferGeometry(), n = 6, at = (k: number): number => Math.sin(seed * 13.1 + k * 7.7) * 4;
  g.setAttribute('position', new BufferAttribute(Float32Array.from({ length: n * 3 }, (_, k) => at(k)), 3));
  g.setAttribute('uv', new BufferAttribute(Float32Array.from({ length: n * 2 }, (_, k) => at(k + 50)), 2));
  g.setAttribute('aWater', new BufferAttribute(Float32Array.from({ length: n * 4 }, (_, k) => at(k + 90)), 4));
  g.setIndex([0, 1, 2, 3, 4, 5]);
  return g;
}

test('the pool step draws the still surface and the trickle as the quest views drew them (HA16)', () => {
  const surfaces = { still: waterLook.surfaces.pool, trickle: waterLook.surfaces.trickle } as const;
  const looks = new Map<string, MeshStandardMaterial>(POOL_LOOK_MATERIALS.map(row => [row.look, new MeshStandardMaterial()]));
  const geometries = new Map([['still', geometry(1)], ['trickle', geometry(2)]]);
  // the world: the step's recipe ports bound to its look materials (each the look's own lent material)
  const material = (id: 'still' | 'trickle'): MeshStandardMaterial => {
    const row = POOL_LOOK_MATERIALS.find(entry => entry.id === POOL_STEP_MATERIALS[id]); const look = row === undefined ? undefined : looks.get(row.look);
    if (look === undefined) throw new Error(`no look for ${id}`); return look;
  };
  const world = createWorldScene(POOL_RECIPE, { geometry: geometries, materials: new Map([['still', material('still')], ['trickle', material('trickle')]]),
    model: () => null, baked: () => { throw new Error('no bake'); } });
  const root = new Group(); root.add(world.root); root.updateMatrixWorld(true);
  const oldScene = new Group();
  for (const id of ['still', 'trickle'] as const) {
    const surface = surfaces[id], look = looks.get(surface.look);
    if (look === undefined) throw new Error(`the ${id} surface's look is not a pool look`);
    // the quest views: the surface drawn on a clone of the scene's geometry, in the look's lent material
    const old = new WaterSurface(surface, { material: look }).draw((geometries.get(id) ?? new BufferGeometry()).clone());
    oldScene.add(old.group); oldScene.updateMatrixWorld(true);
    const drawn = world.parts.get(id);
    if (!(drawn instanceof Mesh)) throw new Error(`the pool step has no ${id} mesh`);
    const was = old.mesh, now = drawn;
    expect(now.material).toBe(was.material);
    expect({ name: now.name, renderOrder: now.renderOrder, receiveShadow: now.receiveShadow, castShadow: now.castShadow, frustumCulled: now.frustumCulled, visible: now.visible })
      .toEqual({ name: was.name, renderOrder: was.renderOrder, receiveShadow: was.receiveShadow, castShadow: was.castShadow, frustumCulled: was.frustumCulled, visible: was.visible });
    expect(now.matrixWorld.equals(was.matrixWorld)).toBe(true);
    expect(now.matrixWorld.equals(new Matrix4())).toBe(true);
    const a = now.geometry as BufferGeometry, b = was.geometry as BufferGeometry;
    expect(Object.keys(a.attributes).sort()).toEqual(Object.keys(b.attributes).sort());
    for (const name of Object.keys(b.attributes)) expect(Array.from(a.getAttribute(name).array)).toEqual(Array.from(b.getAttribute(name).array));
    expect(Array.from(a.index?.array ?? [])).toEqual(Array.from(b.index?.array ?? []));
  }
  // each part keeps its own draw order: the still surface under the trickle
  expect(world.parts.get('still')?.renderOrder).toBe(5);
  expect(world.parts.get('trickle')?.renderOrder).toBe(6);
});
