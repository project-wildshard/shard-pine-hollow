// HOST-AUDIT HA15: the forest's hares as creatures (generators/hares.ts). Always: the rows are the old forager's numbers,
// one bolt kills and nothing is harvested, the body is the wildlife bake's whole hare, and every camp point is ground the
// old forager could stand on. With a built product whose creatures speak camps (WS_HARE_PRODUCT names its folder: a
// format 0.101 build with a population row), the old page-life hares and the camp's play the same walk side by side.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from 'vitest';
import { enginePackagePath } from '@wildshard/sdk/headless';
import { parseBakedTerrain } from '@wildshard/format/bakedTerrainBytes';
import { bakedSamplers } from '@wildshard/format/bakedTerrainSampling';
import { Rng } from '@wildshard/format/seededRng';
import { PINE_LIFE } from '../src/generators/ambientLife';
import { pineGeographyRows } from '../src/generators/geographyRows';
import { HARE_KEEP, HARE_RESPAWN, HARE_SPECIES, HARE_TUNING, HARES_CREATURES, hareBody, hareCamp, pineHareDeclaration } from '../src/generators/hares';
import { pineNativeSpecies } from '../src/generators/speciesRows';
import { PINE_ITEMS } from '../src/generators/items';
import { wildlifeGeometry } from '../src/generators/wildlife';
import { KIND } from '../src/generators/wildlifeKinds';
import bindings from '../src/data/terrainBindings.json' with { type: 'json' };
import physics from '../src/data/physicsRows.json' with { type: 'json' };
import { runHareProof } from './fixtures/hareProof';
import { SHELTER_ROWS_WIRED } from '../src/generators/shelterRows';

/* oxlint-disable typescript/no-explicit-any -- the installed engine's modules, loaded by path */
type Any = any;
const forager = PINE_LIFE.forager, policy = forager.policy;

test("the hare's numbers are the old forager's, and it stands only with the camps", () => {
  // shardfile.ts refuses hares without the camps (and so the shelter row): a shard of camps stands no roster beside them
  expect(!HARES_CREATURES || SHELTER_ROWS_WIRED, 'hares only with CAMPS_WIRED').toBe(true);
  expect(pineNativeSpecies().map(row => row.id)).not.toContain(HARE_SPECIES);
  expect(HARE_TUNING.panicDist, 'walking scare radius: bolts at once').toBe(policy.scare[0]);
  expect(HARE_TUNING.hearSprint, 'sprinting scare radius').toBe(policy.scare[1]);
  expect(HARE_TUNING.runSpeed, "the flight's bound").toBeCloseTo(policy.escape.length / policy.escape.duration, 12);
  expect(HARE_TUNING.lookBack, "the flight's pause").toBeCloseTo((policy.escape.pause[0] + policy.escape.pause[1]) / 2, 12);
  expect(HARE_TUNING.zig.every, 'a zig-zag turn each bound').toBe(policy.escape.duration);
  expect([HARE_TUNING.zig.spreadMin, HARE_TUNING.zig.spreadMax]).toEqual(policy.escape.spread);
  expect(HARE_KEEP.far, "within the old roam's sight").toBeLessThanOrEqual(forager.place.visibleRange);
  expect(hareCamp().respawn, 'back long after, unseen, out of the old sight, as on the next page').toEqual(HARE_RESPAWN);
  expect(HARE_RESPAWN.away).toBe(forager.place.visibleRange);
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

// W1 fix: engine v0.1.137's prepare refused the hare ("Missing quadruped pose joint: neck1"): a `quadruped` body is posed
// by the kit's joints, which the hare's own rig has none of, and no headless proof poses a body. The hare names no
// skeleton, keeps the quadruped contract's hit volumes and lock point (the sim plays as proven), and its clips pose every
// bone, as the old forager's hop posed every part.
test('the hare is posed by its clips, not the quadruped kit', () => {
  const { rows } = pineHareDeclaration(), body = rows.species[0]?.body;
  expect(body?.skeleton).toBeUndefined();
  expect(body?.volumes?.map(row => [row.part, row.bone, row.shape, row.radius, row.halfLength, row.axis, row.multiplier]))
    .toEqual([['body', 'body', 'capsule', 0.35, 0.5, 'z', 1], ['head', 'head', 'sphere', 0.3, 0, 'y', 2]]);
  expect(body?.lock).toEqual(['body']);
  const { body: rig, clips } = hareBody(), bones: string[] = [];
  rig.traverse(node => { if (node.children.some(child => (child as Any).isMesh === true)) bones.push(node.name); });
  for (const clip of clips) for (const bone of bones) expect(clip.tracks.map(track => track.name), `${clip.name} poses ${bone}`).toContain(`${bone}.quaternion`);
  for (const clip of clips) expect(clip.tracks.map(track => track.name), `${clip.name} places the body`).toContain('body.position');
});

// hare-look: 0.0.22's hare wore the pbr family's defaults (metal 1, one side), so it showed only reflections, brown in
// the sun and near black against it. It wears the old forager's surface: vertex colour, no metal, the fur's roughness,
// both faces, its colours over the creature draw's 0.9 tint.
test("the hare wears the old forager's surface", () => {
  const { assets } = pineHareDeclaration(), skin = JSON.parse(new TextDecoder().decode(assets[1]));
  expect(skin.binding.material).toEqual({ family: 'pbr', vertexColours: true, metalness: 0, roughness: 0.95, doubleSided: true });
  const bake = wildlifeGeometry(KIND.hare), colour = bake.getAttribute('color');
  let mean = 0; for (let i = 0; i < colour.count; i++) mean += colour.getX(i) / colour.count;
  bake.dispose();
  const { body } = hareBody(); let drawn = 0, n = 0;
  body.traverse(node => { const c = (node as Any).geometry?.getAttribute('color'); if (c !== undefined) for (let i = 0; i < c.count; i++) { drawn += c.getX(i); n++; } });
  expect(drawn / n * 0.9).toBeCloseTo(mean, 2);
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
  // and every keep-away place the camp's hares may move to
  for (const [x = 0, y = 0, z = 0] of camp.keepAway?.places ?? []) {
    expect(brain.canStep(x, z), `keep-away place ${String(x)},${String(z)} on forager ground`).toBe(true);
    expect(y).toBeCloseTo(H.heightAt(x, z), 2);
  }
});

// WS_HARE_ENGINE: an engine checkout with the keep-away and the zig-zag flight, its format a 0.109 one (the camp's
// `keepAway` needs it); WS_HARE_PRODUCT: a camps build
const product = process.env['WS_HARE_PRODUCT'], engineRoot = process.env['WS_HARE_ENGINE'];
test.skipIf(product === undefined || engineRoot === undefined)('the camp plays the old hares over the same walk', async () => {
  const proof = await runHareProof(product ?? '', engineRoot);
  const out = process.env['WS_HARE_OUT'];
  const git = (...args: string[]): string => execFileSync('git', ['-C', engineRoot ?? '', ...args], { encoding: 'utf8' }).trim();
  if (out !== undefined) writeFileSync(out, JSON.stringify({ engine: `${git('rev-parse', '--short', 'HEAD')} diff: ${git('diff', '--stat').split('\n').at(-1) ?? ''}`, product, ...proof }, null, 1));
  expect(proof.rules, 'the grafted product keeps the format rules').toEqual([]);
  expect(proof.bodies).toBe(44);
  // count near the player: the camp holds the old roam's five within 95 m on average (the old is exactly five)
  expect(proof.old.near95.mean).toBeCloseTo(forager.count, 2);
  expect(Math.abs(proof.new.near95.mean - proof.old.near95.mean), `new ${JSON.stringify(proof.new.near95)}`).toBeLessThan(0.5);
  // out of a walker's way: as few near and as few startled as the old ring kept them
  expect(Math.abs(proof.new.near60.mean - proof.old.near60.mean), `near 60 ${JSON.stringify([proof.old.near60, proof.new.near60])}`).toBeLessThan(0.5);
  // startles: a 600 s walk startles the old ring's hares twice and the kept camp's about ten (its fixed points alone,
  // about twenty-four): a hare out of a walker's sight keeps away, one in sight stays, and a turn brings some into view
  expect(proof.new.startles, `startles ${String(proof.old.startles)} ${String(proof.new.startles)}`).toBeLessThanOrEqual(12);
  expect(proof.kept, 'the camp kept away').toBeGreaterThan(0);
  // a startle: it bolts at the walking scare radius and runs on to where the old one stood
  for (const room of [proof.old, proof.new]) {
    expect(Math.abs(room.boltAt.p50 - policy.scare[0])).toBeLessThan(0.5);
    expect(room.off.p50, 'runs away').toBeLessThan(0.35);
  }
  // the run zig-zags as the old bounds did
  expect(Math.abs(proof.new.weave.p50 - proof.old.weave.p50), `weave ${JSON.stringify([proof.old.weave, proof.new.weave])}`).toBeLessThan(0.1);
  expect(Math.abs(proof.new.end.mean - proof.old.end.mean), 'the run ends as far from the player').toBeLessThan(4);
  expect(Math.abs(proof.new.ran.mean - proof.old.ran.mean), 'as far run').toBeLessThan(4);
  // one hit kills on both sides, and the shot hare stays gone (the old one for the page); the camp's comes back long after
  for (const room of [proof.old, proof.new]) { expect(room.killed).toBe(true); expect(room.stayedGone).toBe(true); }
  expect(proof.respawned, 'back after HARE_RESPAWN, unseen').toBe(true);
}, 600_000);
