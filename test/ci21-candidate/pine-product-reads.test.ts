import { parseCoverAppearance } from '@wildshard/format/coverAppearance';
import { HeldFirearmRowsDocumentSchema, HeldLauncherDocumentSchema } from '@wildshard/format/heldClassDocuments';
import { outputPlatformPayloads } from '@wildshard/sdk/outputProduct';
import { expect, test } from 'vitest';
import * as v from 'valibot';
import { pineEmittedProduct as readPineProject } from '../fixtures/pine-emitted-product';
import { RangedPageSchema } from '@wildshard/format/rangedPage';
import { appearanceFile, forestFiles } from '../../src/generators/haPorts';

// The Pine client's product reads (sp-o270): every custom section and named blob runtime/ asks the built output for is
// emitted, with the shapes the readers convert (skin pickups, wildlife voices, mount packs).
// Generation is fixture preparation (readPineProject: the CLI's declared roots); the 30 s case only reads the output.
const pine = await readPineProject();

test('Pine client reads resolve against the emitted output', () => {
  const loaded = pine;
  expect(Object.hasOwn(loaded.output, 'custom')).toBe(false);
  const rows = loaded.shard.items.pickups ?? {};
  expect(Object.keys(rows).sort()).toEqual(['blackpaw', 'ghost-stag', 'hollow-ash', 'imperial', 'ironhide', 'scarback-furnace', 'warden']);
  expect(loaded.shard.quests.achievements?.length).toBeGreaterThan(0);
  expect(loaded.shard.items.catalogue?.length).toBeGreaterThan(0);
  expect(loaded.output.namedFiles?.some(row => row.name === 'custom/questInventory')).toBe(false);
  const shots = loaded.shard.audio.bank?.shots;
  if(shots===undefined)throw new Error('Pine admitted voice identities absent');
  // HOST-AUDIT HA16 (Wave 2): page life ships as view modules, no ambient page; each module's sounds are its voices
  expect(loaded.output.namedFiles?.some(row => row.name === 'actors/page-life.json')).toBe(false);
  const plan = v.parse(v.object({ features: v.array(v.looseObject({ kind: v.string(), id: v.optional(v.string()),
    rows: v.optional(v.looseObject({ sounds: v.optional(v.nullable(v.looseObject({ cues: v.array(v.string()) }))) })) })) }),
    outputPlatformPayloads(loaded.output.platform, ['client/plan']).get('client/plan'));
  const views = plan.features.filter(row => row.kind === 'view.program');
  // HOST-AUDIT Z1 (Pine 0.0.26): quest views ships as a view module too (QUEST_VIEWS_WIRED)
  expect(views.map(row => row.id ?? '').sort()).toEqual(['hares', 'quest-views', 'skinning', 'wildlife']);
  const voices = views.flatMap(row => row.rows?.sounds?.cues ?? []);
  expect([...voices].sort()).toEqual(['owl_hoot', 'raven_caw', 'raven_flap', 'raven_pair', 'skinCut-a', 'skinCut-b', 'woodpecker_call', 'woodpecker_drum']);
  for (const voice of voices) expect(shots.includes(voice), voice).toBe(true);
  expect(loaded.output.namedFiles?.some(row => row.name === 'custom/ambientLife')).toBe(false);
  expect(shots.length).toBe(new Set(shots).size);
  const rangedFile = loaded.output.namedFiles?.find(row => row.name === 'client/ranged-page.json');
  const rangedBytes = rangedFile === undefined ? undefined : loaded.assets.get(rangedFile.hash);
  if (rangedBytes === undefined) throw new Error('Pine defining ranged page absent');
  const ranged = v.parse(RangedPageSchema, JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(rangedBytes)));
  for (const geometry of ranged.collection.pack.rows.geometries) expect(geometry.own).toBeNull();
  const names = new Set(loaded.output.namedFiles?.map(row => row.name));
  const coverFile = loaded.output.namedFiles?.find(row => row.name === appearanceFile());
  const coverBytes = coverFile === undefined ? undefined : loaded.assets.get(coverFile.hash);
  if (coverBytes === undefined) throw new Error('Pine output has no cover appearance');
  const appearance = parseCoverAppearance(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(coverBytes)));
  expect(Object.keys(appearance.textures).sort()).toEqual(['endGrain', 'ferns', 'glow', 'litter', 'moss', 'reeds', 'shrubs', 'stones']);
  // HOST-AUDIT HA14 (`items` on): no `held/equipment` section; the crossbow and lever rows name their held class
  // documents, and the launcher's carries the held rig (the coat). HA18 (`elites` on): the four elite fights are one
  // `pine.elites` module, and no `actors/elites.json` or per-elite guest ships.
  expect(outputPlatformPayloads(loaded.output.platform, ['held/equipment']).has('held/equipment')).toBe(false);
  const heldDocument = (id: string): unknown => {
    const name = loaded.shard.items.rows.find(row => row.id === id)?.held;
    const file = name === undefined ? undefined : loaded.output.namedFiles?.find(row => row.name === name);
    const bytes = file === undefined ? undefined : loaded.assets.get(file.hash);
    if (bytes === undefined) throw new Error(`Pine held document absent: ${id}`);
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  };
  const launcher = v.parse(HeldLauncherDocumentSchema, heldDocument('weapon.crossbow')), firearm = v.parse(HeldFirearmRowsDocumentSchema, heldDocument('weapon.lever'));
  const coat = launcher.rig?.coatTextures;
  if (coat === undefined) throw new Error('Pine held rig has no coat');
  const textures = {coatArm:coat.armMap,coatMap:coat.map,coatNormal:coat.normalMap,chalk:ranged.collection.texture};
  expect(Object.keys(textures).sort()).toEqual(['chalk', 'coatArm', 'coatMap', 'coatNormal']);
  expect(names.has('actors/elites.json')).toBe(false);
  const wanted = [firearm.firearm.pool.url, launcher.launcher.pool.url, ranged.collection.pack.url,
    ...Object.values(textures).map(row => row.url),
    ...Object.values(appearance.textures).map(row => row.url),
    forestFiles().page, ...['night', 'director', 'pine.elites'].map(stem => `behaviour/${stem}.wasm`)];
  for (const name of wanted) expect(names.has(name), name).toBe(true);
}, 30000);
