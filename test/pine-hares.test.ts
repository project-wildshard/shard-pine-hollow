// HOST-AUDIT HA15: the forest's hares as creatures (generators/hares.ts). Always: the rows are the old forager's numbers,
// one bolt kills and nothing is harvested, the body is the wildlife bake's whole hare, and every camp point is ground the
// old forager could stand on. With a built product whose creatures speak camps (WS_HARE_PRODUCT names its folder: a
// format 0.101 build with a population row), the old page-life hares and the camp's play the same walk side by side.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from 'vitest';
import { enginePackagePath } from '@wildshard/sdk/headless';
import { parseBakedTerrain } from '@wildshard/format/bakedTerrainBytes';
import { bakedSamplers } from '@wildshard/format/bakedTerrainSampling';
import { Rng } from '@wildshard/format/seededRng';
import { PINE_LIFE } from '../src/generators/ambientLife';
import { pineGeographyRows } from '../src/generators/geographyRows';
import { HARE_RESPAWN, HARE_SPECIES, HARE_TUNING, HARES_CREATURES, hareBody, hareCamp, pineHareDeclaration } from '../src/generators/hares';
import { pineNativeSpecies } from '../src/generators/speciesRows';
import { PINE_ITEMS } from '../src/generators/items';
import { wildlifeGeometry } from '../src/generators/wildlife';
import { KIND } from '../src/generators/wildlifeKinds';
import bindings from '../src/data/terrainBindings.json' with { type: 'json' };
import physics from '../src/data/physicsRows.json' with { type: 'json' };
import { runHareProof } from './fixtures/hareProof';

/* oxlint-disable typescript/no-explicit-any -- the installed engine's modules, loaded by path */
type Any = any;
const forager = PINE_LIFE.forager, policy = forager.policy;

test("the hare's numbers are the old forager's, and it is not wired yet", () => {
  expect(HARES_CREATURES, 'flipped at the format pin, with page life').toBe(false);
  expect(pineNativeSpecies().map(row => row.id)).not.toContain(HARE_SPECIES);
  expect(HARE_TUNING.panicDist, 'walking scare radius: bolts at once').toBe(policy.scare[0]);
  expect(HARE_TUNING.hearSprint, 'sprinting scare radius').toBe(policy.scare[1]);
  expect(HARE_TUNING.runSpeed, "the flight's bound").toBeCloseTo(policy.escape.length / policy.escape.duration, 12);
  expect(HARE_TUNING.lookBack, "the flight's pause").toBeCloseTo((policy.escape.pause[0] + policy.escape.pause[1]) / 2, 12);
  expect(HARE_RESPAWN).toBeGreaterThan(0);
});

test('one bolt kills a hare and it is never harvested', () => {
  const { rows } = pineHareDeclaration(), [species] = rows.species;
  const crossbow = PINE_ITEMS.rows[0], least = Math.min(...(crossbow?.ranged.ammunition ?? []).map(ammo => ammo.damage));
  expect(least).toBeGreaterThan(0);
  expect(species?.variants.every(variant => (variant.hp ?? HARE_TUNING.hp) <= least)).toBe(true);
  expect(HARE_TUNING.hp).toBeLessThanOrEqual(least);
  expect(species?.harvest).toBeUndefined();
  expect(species?.lockable).toBe(false);
});

test("the hare's body is the wildlife bake's whole hare, a bone per swinging part", () => {
  const bake = wildlifeGeometry(KIND.hare), triangles = (bake.getIndex()?.count ?? 0) / 3;
  bake.dispose();
  const { body, clips } = hareBody();
  let skinned = 0;
  body.traverse(node => { const geometry = (node as Any).geometry; if (geometry !== undefined) skinned += (geometry.getIndex()?.count ?? 0) / 3; });
  expect(skinned, 'every bake triangle lands on one bone').toBe(triangles);
  expect(clips.map(clip => clip.name).sort()).toEqual(['die', 'hit', 'idle', 'idle.alert', 'run', 'walk']);
  const { files } = pineHareDeclaration();
  expect(files.find(file => file.kind === 'glb')?.triangles).toBe(triangles);
});

test("every camp point stands on ground the old forager could stand on", async () => {
  const engine = path.dirname(enginePackagePath), E = async (file: string): Promise<Any> => import(path.join(engine, 'src', file));
  const [{ setTerrainHeight }, H, { configureLevel }, { declaredGround }, { installDeclaredBakedTerrain }, { AmbientForager }] = await Promise.all([
    'shared/engine/world/terrainHeight.ts', 'shared/engine/world/Heightfield.ts', 'shared/engine/level/selection.ts', 'client/game/shard/manifest.ts',
    'shared/engine/world/bakedTerrainField.ts', 'shared/engine/ai/ambientForager.ts'].map(E));
  const ground = declaredGround(pineGeographyRows().ground);
  installDeclaredBakedTerrain(ground.terrain, { seed: bindings.seed, ...bakedSamplers(parseBakedTerrain(readFileSync(bindings.terrain))) });
  configureLevel({ id: 'pine-hollow', ground });
  setTerrainHeight((x: number, z: number) => H.heightAt(x, z));
  const trees = physics.shelterTrees.map(([x = 0, z = 0, r = 0]) => ({ x, z, r }));
  const brain = new AmbientForager(policy, new Rng(1), trees), camp = hareCamp();
  expect(camp.points?.length).toBe(44);
  for (const point of camp.points ?? []) {
    const [x, y, z] = point.at;
    expect(brain.canStep(x, z), `${point.id ?? ''} on forager ground`).toBe(true);
    expect(y).toBeCloseTo(H.heightAt(x, z), 2);
  }
});

const product = process.env['WS_HARE_PRODUCT'];
test.skipIf(product === undefined)('the camp plays the old hares over the same walk', async () => {
  const proof = await runHareProof(product ?? '');
  expect(proof.rules, 'the grafted product keeps the format rules').toEqual([]);
  expect(proof.bodies).toBe(44);
  // count near the player: the camp holds the old roam's five within 95 m on average (the old is exactly five)
  expect(proof.old.near95.mean).toBeCloseTo(forager.count, 2);
  expect(Math.abs(proof.new.near95.mean - proof.old.near95.mean), `new ${JSON.stringify(proof.new.near95)}`).toBeLessThan(0.5);
  // a startle: it bolts at the walking scare radius and runs on to where the old one stood
  for (const room of [proof.old, proof.new]) {
    expect(Math.abs(room.boltAt.p50 - policy.scare[0])).toBeLessThan(0.5);
    expect(room.off.p50, 'runs straight away').toBeLessThan(0.35);
  }
  expect(Math.abs(proof.new.end.mean - proof.old.end.mean), 'the run ends as far from the player').toBeLessThan(4);
  expect(Math.abs(proof.new.ran.mean - proof.old.ran.mean), 'as far run').toBeLessThan(4);
  // one hit kills on both sides; the camp's comes back unseen
  expect(proof.old.killed).toBe(true);
  expect(proof.new.killed).toBe(true);
  expect(proof.respawned).toBe(true);
  const out = process.env['WS_HARE_OUT'];
  if (out !== undefined) writeFileSync(out, JSON.stringify(proof, null, 1));
}, 600_000);
