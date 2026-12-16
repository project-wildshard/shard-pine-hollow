import { NATIVE_COLLISION, pineNativeCollision, pinePhysicsOwners, pinePhysicsOwnersBytes, pinePhysicsSources, pineWorldPhysics } from './physics';
import { TREE_REST_FILE, TREE_SET } from './treeSet';
import { TREE_TAGS_WIRED, pineShelterTags } from './treeTags';
import { SHELTER_ROWS_WIRED, shelterDecisionRow } from './shelterRows';
import { CONTRACTS_IN_LIFE, LIFE_CONTRACTS_SOURCE, contractsGlueSource, lifeContractsAuthored, lifeContractsGuest, lifeContractsSource, questGlueSource } from './lifeContracts';
import forestWeather from '../data/forestWeather.json' with { type: 'json' };
import { forestStory } from './forestStory';
import { questPage, questPageBlob, questPageRows } from './pageComposition';
import { pineSpots } from './spots';
import { rangedPage } from './rangedPage';
import { forestPage } from './forestPage';
import { roamingCombatBlob } from './roamingCombat';
import { EXPLORER_CATALOGUE } from './explorerCatalogue';
import { catalogueWithGear, heldItemDocuments } from './heldItems';
import { CHAPTER_DIRECTOR } from './chapterDirector';
import { pageLife } from './pageLife';
import { pineAmbientPerches } from './perchInputs';
import { returnGuest, returnRegistries } from './returnPrograms';
import { PLACE_SETS } from './placeSets';
import coverAppearance from '../data/coverAppearance.json' with { type: 'json' };
import { pineKeyedSky } from './bake-keyed-sky.mjs';
import { ELITE_FEATURE_ROWS } from './eliteFeatureRows';
import { pineEliteRespawnPosts, PINE_ELITES_FILE, PINE_ELITES_PROGRAM, PINE_ELITES_ROWS, PINE_ELITES_SOURCE, pineElitesRow, pineElitesRowsSource } from './pineElites';
import { pineJournal } from './journal';
import { achievementCounterRows, coverAppearanceRows, nativeQuestServiceSpotRows, parseEliteFeature, questPageInteractionRows, questServiceRows, spawnRegistries, weatherProgramRows } from '@wildshard/sdk/rows';
import strings from '../data/strings.json' with { type: 'json' };
import clientPlan from '../data/clientPlan.json' with { type: 'json' };
import { appearanceFile, folderPlanRow, forestWeatherFiles, haPort, scenePlanRow } from './haPorts';
import { pagePlanRows, pineContractBoard, pinePageRows, pineQuestSection, pineRuntimeRows, pineTableSpawn } from './questTablePieces';
import { pineKingBrain, pineKingLawInputs } from './kingBoss';
import { KING_LIFE_OUTPUTS, kingLifeAuthored, kingLifeGuest, kingLifeWritten } from './kingLife';
import { pineDayRows } from './skyDays';
import { PINE_WAYPOINTS } from './declaredRoster';
import { worldScenes } from './worldScenes';
import { HELD_FINISHES, HELD_GEAR, HELD_TOOL_LIFETIME } from './heldGear';
import heldLoadout from '../data/loadout.json' with { type: 'json' };
import heldTuning from '../data/heldTuning.json' with {type:'json'};
import shelterLook from '../data/populationShelter.json' with { type: 'json' };
import { POPULATION_ROSTER } from './population';
import { NIGHT_SPAWN, nightRegistries } from './nightSpawn';
import { numericContract } from '@wildshard/format/numericFrameV2';
import { decisionContract } from '@wildshard/format/decisionFrameV2';
import { parseDecisionScripts } from '@wildshard/format/decisionScripts';
import { scriptV2Revisions } from '@wildshard/sdk/decisionScripts';
import persistence from '../data/persistence.json' with {type:'json'};
import { wildlifeDraw } from './wildlifeDraw';
import { pineBirds } from './birdInputs';
import directorData from '../data/director.json' with { type: 'json' };
import directorStages from '../data/watchStages.json' with { type: 'json' };
import { PINE_PANELS } from './panels';
import { TRADER_STALL as traderStall } from './questShop';
import { PINE_QUEST_PAYLOAD } from './questRuntime';
import { PAGE_STORY } from './pageStory';
import weatherProgram from '../data/weather.json' with { type: 'json' };
import { KING_DECISION, KING_MOVES, KING_BRAIN, KING_BODY } from './kingDecision';
import { PINE_LANES, PINE_STRIKES } from './strikes';
import { KNIFE_LOOK } from './knifeLook';
import { contractCatalogue } from './contractRows';
import { CONTRACT_PROGRAM_SCRIPT, contractProgramRegistries } from './contractProgram';
import { emitPlatformSections, type PlatformSectionName } from '@wildshard/sdk/platformSections';
import { parseSectionValue } from '@wildshard/sdk/sections';
import { PINE_LANTERN_PAGE } from './questPageInteractions';
import { PINE_QUEST_SERVICES, PINE_MILL_DOOR } from './questConsequences';
import {CabinSeedsSchema,parseFloorRows,PoolGroundSchema} from './sections';
import { NATIVE_ASSEMBLY_DATA_SCHEMA } from '@wildshard/format/nativeAssembly';
import { nameBlob, emitNamedBlobs, serverBlob, type BlobSourceOptions, type NamedBlobKind, type NativeAssemblyPlan, type ServerBlob } from '@wildshard/sdk/blobs';
import { pineTreeRest } from './bake-tree-rest.mjs';
import { NAVMESH_SOURCE, TERRAIN_SOURCE, type PineSources } from './pineSources';
import { readPineSources } from './programSources';
import { heroMaterialFiles, materialTier, materialVariantOf } from './heroMaterialFiles.mjs';
import type { ProjectOutput } from '@wildshard/sdk/projectOutput';
import { encodeCanonicalJson, hashImmutableBytes } from '@wildshard/sdk/immutable';
import { registeredJsonSchema } from '@wildshard/sdk/formatJsonSchema';
import { PINE_FEAT_COUNTERS } from './questInventory';
import { cabinScene, lendCabinPacking } from './cabinSceneContribution';
import { pineFigureCatalogue } from './figureCatalogue';
import { pineNpcSkins } from './npcSkinInputs';
import { timberWorld } from './timberWorldRows';
import { pineFloorLayout } from './bake-pine-floor.mjs';
import { PINE_OUTPUT, CROSSBOW_BLOB } from './outputInputs';
import { phoneBirdsAtlasOutput } from './birdAtlas';
import { pineClientBlobs } from './clientInputs';
import { pineKingKit } from './publicInputs';
import { NATIVE_VIEW } from './nativeView';
import { pineDensityBlob } from './forestRows';
import manifest from '../manifest.json' with { type: 'json' };
import publicInputs from '../data/publicInputs.json' with { type: 'json' };
import type { ProjectGenerationContext } from '@wildshard/sdk/projectGeneration';
import { cachedTreeRest, cachedCompactShapes } from './phoneGeometryCache';
import { pineQuestPolicy } from './nativeQuest';
import { POPULATION_ENVIRONMENT } from './populationEnvironment';
import { pineViewPrograms, viewClientPlan } from './viewPrograms';
import { PAGE_LIFE_VIEWS, QUEST_VIEWS_WIRED } from './viewSwitches';
import { viewSoundLoadout } from './viewSounds';
import TERRAIN from '../data/terrainBindings.json' with { type: 'json' };
import ENTRIES from '../data/entryWalk.json' with { type: 'json' };
/** HOST-AUDIT Wave 3: the plan rows a switched-on port stops writing (`haPorts.ts`). */
const keptPlanRow = (row: { readonly kind: string }): boolean => !(haPort('feel') && row.kind === 'held.ranged-feel') && !(haPort('debug') && row.kind === 'debug.expose');

// GR8: called, not read from a scheduler job's output
const spots = pineSpots();

/** Preserve logical names and tier selection while packing named geometry losslessly. */
function meshoptSource<T extends { kind: string; options?: BlobSourceOptions }>(row: T) {
  return row.kind === 'glb' ? { ...row, options: { ...row.options, meshopt: true } } : row;
}
/** The kinds a shard file names its source blobs by. */
const BLOB_KINDS: readonly NamedBlobKind[] = ['audio', 'bin', 'glb', 'image', 'json', 'ktx2', 'tile', 'wasm'];
/** A source blob with its kind checked (scene rows read from JSON carry it as a string). */
function sourceBlob<T extends { kind: string }>(row: T): Omit<T, 'kind'> & { kind: NamedBlobKind } {
  const kind = BLOB_KINDS.find(item => item === row.kind);
  if (kind === undefined) throw new Error(`Unknown Pine source blob kind ${row.kind}`);
  return { ...row, kind };
}

const counterRows = { ...PINE_FEAT_COUNTERS, feats: PINE_FEAT_COUNTERS.feats.map(row => Object.fromEntries(Object.entries(row).filter(([key]) => ['id', 'count', 'kind', 'event', 'variant'].includes(key)))) };
const paintedRows=PINE_OUTPUT.custom['custom/paintedTextures'];
const coverTextureIds=new Set([...coverAppearance.kinds.map(row=>row.texture),'endGrain','glow']);
const coverTextures=Object.fromEntries(Object.entries(paintedRows.textures).filter(([key])=>coverTextureIds.has(key)));
const forestDensity = pineDensityBlob(manifest);

const held = PINE_OUTPUT.custom;
const coatRow = (key:string) => { const row=held['custom/paintedTextures'].textures[key]; if(row===undefined)throw new Error(`Missing coat texture ${key}`);return row; };
const heldEquipment = { ...heldTuning,
 playback: held['custom/heldPlayback'], inputs: held['custom/heldInputs'], sights: held['custom/heldSights'], action: held['custom/leverPlayback'],
 firearm: { ...held['custom/leverDetails'], asset: { url:publicInputs.weapons.rifle, parts:['steel','forend','stock','lever','hammer','bolt'] } },
 launcher: held['custom/crossbowPool'], hands: held['custom/handsPool'],
 tool: { ...held['custom/heldToolPlayback'], ...HELD_TOOL_LIFETIME, look:KNIFE_LOOK, url:publicInputs.weapons.knife },
 coatTextures: { map:coatRow('coatMap'), normalMap:coatRow('coatNormal'), armMap:coatRow('coatArm') },
};

/** HOST-AUDIT HA14 (WS_HA_PORTS `items`): the one-zone held sections, which the item rows replace (heldItems.ts). */
function heldSections(): [PlatformSectionName, unknown][] {
  return haPort('items') ? [] : [['held/gear', HELD_GEAR], ['held/loadout', viewSoundLoadout(heldLoadout)], ['held/equipment', heldEquipment]];
}
/** HA14 (`items`): the crossbow's launcher document and the lever's firearm document, from the `held/equipment` rows. */
function heldItemFiles(): ReturnType<typeof emitNamedBlobs> {
  return emitNamedBlobs(haPort('items') ? heldItemDocuments(heldEquipment).map(([name, value]) => {
    const jsonSchema = registeredJsonSchema(name);
    return nameBlob(name, 'json', new TextEncoder().encode(encodeCanonicalJson(value)), jsonSchema === undefined ? {} : { jsonSchema });
  }) : []);
}

/** Pine's output before the program's producers add theirs (`prepareOutput`). */
/** FORMAT-PRUNE FP16c: the Antler King's ground fight, as the `server/boss` section holds it. */
const BOSS_SERVER = { version: 1, hosts: [
  { host: 'boss.ground', encounter: { file: 'combat/roaming.json', path: ['projection', 'encounter'] },
    binding: { population: POPULATION_ROSTER.step, decision: KING_BRAIN.data, body: KING_BODY, weakPoint: { radius: pinePhysicsOwners().kingHit.radius }, reward: { inventory: 'pack', grants: [{ item: 'amber-resin', count: 3 }] } } }] };
/** Format 0.115 registers `world/floor.json` no more (the floor delete); the off build still names it while 0.113's does. */
function floorSchema(): { jsonSchema?: Readonly<Record<string, unknown>> } { const jsonSchema = registeredJsonSchema('world/floor.json'); return jsonSchema === undefined ? {} : { jsonSchema }; }
export interface PineStaticOutput { platform: ReturnType<typeof emitPlatformSections>; namedFiles: ReturnType<typeof emitNamedBlobs>["files"]; assets: ReturnType<typeof emitNamedBlobs>["assets"]; blobs: NonNullable<ProjectOutput['blobs']>; late?: NonNullable<ProjectOutput['late']>; server?: readonly ServerBlob[];
  /** HOST-AUDIT HA6 (WS_HA_PORTS `sky`): the `world/days` row the shard file takes in place of `look/keyed-sky`; generate.ts
   *  moves it to the declaration's rows. */
  dayRows?: unknown[];
  /** HOST-AUDIT HA19 (`quests`): the quest table rows the program's producers make (generate.ts adds them) */
  questTable?: { spawns: unknown[]; contracts: unknown[] }; }

/** D65: the output rows over the program's sources (the scene, page and story rows, the props, the floor, the keyed sky);
 *  the platform rows go to `prepareOutput`, which adds the compiled return and spawn scripts. */
async function outputRows(sources: PineSources, readImagePixels: ProjectGenerationContext['readImagePixels'], encodeGainKey?: ProjectGenerationContext['encodeGainKey']): Promise<{ dayRows: unknown[] | undefined; output: PineStaticOutput; platformRows: Map<PlatformSectionName, unknown> }> {
  const { rows: keyedSky, blobs: skyKeys } = await pineKeyedSky(sources, readImagePixels, encodeGainKey);
  const world = timberWorld(sources), timbers = { cabinSeeds: world.cabins.seeds, poolGround: world.poolGround };
  parseSectionValue(CabinSeedsSchema, timbers.cabinSeeds);
  parseSectionValue(PoolGroundSchema, timbers.poolGround);
  const { FOREST_STORY_BLOB } = forestStory(sources), { PINE_QUEST_PAGE_BLOB } = questPage(sources), { RANGED_PAGE_BLOBS } = await rangedPage(sources), { FOREST_PAGE_BLOB } = await forestPage(sources);
  const { WORLD_SCENES, SCENE_BLOBS, SCENE_PACKED_MODELS } = await worldScenes(sources);
  // HOST-AUDIT HA16: the story file is quest.views' alone; it goes with the host (QUEST_VIEWS_WIRED)
  const clientJson: ReturnType<typeof emitNamedBlobs>=emitNamedBlobs([nameBlob(forestDensity.name, 'bin', forestDensity.bytes, { critical: true, decoded: forestDensity.decoded }), nameBlob('world/forest-weather.json', 'json', new TextEncoder().encode(encodeCanonicalJson({ ...forestWeather, files: forestWeatherFiles(forestWeather.files) })), { jsonSchema: registeredJsonSchema('world/forest-weather.json') }), ...(QUEST_VIEWS_WIRED ? [] : [FOREST_STORY_BLOB]), PINE_QUEST_PAGE_BLOB, CROSSBOW_BLOB, ...SCENE_PACKED_MODELS, ...skyKeys.map(([name, bytes]) => nameBlob(name, 'bin', bytes)), ...(haPort('doors') ? [] : [nameBlob('data/physics.generated.json', 'json', pinePhysicsOwnersBytes(), { jsonSchema: registeredJsonSchema('data/physics.generated.json') })]), ...(haPort('quests') ? [] : [nameBlob('quests/native-spots.json', 'json', new TextEncoder().encode(encodeCanonicalJson(nativeQuestServiceSpotRows({ rows: spots.rows, people: spots.people, board: spots.board, pickup: spots.rifle, cable: spots.zip, signals: spots.lanterns }))), { jsonSchema: registeredJsonSchema('quests/native-spots.json') })]), ...RANGED_PAGE_BLOBS, FOREST_PAGE_BLOB,
nameBlob(appearanceFile(),'json',new TextEncoder().encode(encodeCanonicalJson(coverAppearanceRows({...coverAppearance,textures:coverTextures}))),{jsonSchema:registeredJsonSchema('look/cover-appearance.json')}),...SCENE_BLOBS,nameBlob('quests/persistence.json','json',new TextEncoder().encode(encodeCanonicalJson(persistence)),{jsonSchema:registeredJsonSchema('quests/persistence.json')}),
  ...(haPort('quests') ? [] : [nameBlob('quests/chapter-director.json', 'json', new TextEncoder().encode(encodeCanonicalJson(CHAPTER_DIRECTOR)), { jsonSchema: registeredJsonSchema('quests/chapter-director.json') })]),
  nameBlob('directors/main.json', 'json', new TextEncoder().encode(encodeCanonicalJson({ declaration: directorData, module: { module: directorData.module, bytes: '', file: 'behaviour/director.wasm' }, stages: directorStages, bindings: null, seed: 357 })), { jsonSchema: registeredJsonSchema('directors/main.json') }),
  // HOST-AUDIT HA15 (`creatures`): the roster's bands are `actors/creatures` `schedule`; no roster file
  ...haPort('creatures') ? [] : [nameBlob('actors/roster.json', 'json', new TextEncoder().encode(encodeCanonicalJson(POPULATION_ROSTER)), { jsonSchema: registeredJsonSchema('actors/roster.json') })],
  ...(haPort('quests') ? [] : [nameBlob('quests/panels.json', 'json', new TextEncoder().encode(encodeCanonicalJson(PINE_PANELS)), { jsonSchema: registeredJsonSchema('quests/panels.json') })]),
  // HOST-AUDIT HA19 (`quests`, 0.117): the quest page's files are quest table rows (questTablePieces.ts pinePageRows)
  ...(haPort('quests') ? [] : [nameBlob('quests/stall.json', 'json', new TextEncoder().encode(encodeCanonicalJson(traderStall)), { jsonSchema: registeredJsonSchema('quests/stall.json') })]),
  nameBlob('world/weather.json','json',new TextEncoder().encode(encodeCanonicalJson(weatherProgramRows(weatherProgram))), { jsonSchema: registeredJsonSchema('world/weather.json') }),
  ...(haPort('quests') ? [] : [nameBlob('quests/services.json', 'json', new TextEncoder().encode(encodeCanonicalJson(questServiceRows(PINE_QUEST_SERVICES))), { jsonSchema: registeredJsonSchema('quests/services.json') })]),
  ...(haPort('quests') ? [] : [nameBlob('quests/story.json', 'json', new TextEncoder().encode(encodeCanonicalJson(PAGE_STORY)), { jsonSchema: registeredJsonSchema('quests/story.json') })]),
  nameBlob('quests/achievements.json', 'json', new TextEncoder().encode(encodeCanonicalJson(achievementCounterRows(counterRows))), { jsonSchema: registeredJsonSchema('quests/achievements.json') }),
  ...(haPort('quests') ? [] : [nameBlob('quests/mill-door.json', 'json', new TextEncoder().encode(encodeCanonicalJson(questPageInteractionRows(PINE_MILL_DOOR))), { jsonSchema: registeredJsonSchema('quests/mill-door.json') })]),
...(haPort('quests')?[]:[nameBlob('quests/lanterns.json','json',new TextEncoder().encode(encodeCanonicalJson(questPageInteractionRows(PINE_LANTERN_PAGE))),{jsonSchema:registeredJsonSchema('quests/lanterns.json')})]),...(haPort('floor')?[]:[nameBlob('world/floor.json','json',new TextEncoder().encode(JSON.stringify(parseFloorRows(pineFloorLayout(sources)), (key: string, value: unknown) => key === 'matrix' ? undefined : typeof value === 'number' ? Math.round(value * 1e5) / 1e5 : value)), floorSchema())])]);
  const PLATFORM_ROWS = new Map<PlatformSectionName, unknown>([['explore/catalogue', haPort('items') ? catalogueWithGear(EXPLORER_CATALOGUE, HELD_GEAR) : EXPLORER_CATALOGUE], ...(TREE_TAGS_WIRED ? [['world/tags', pineShelterTags()] as [PlatformSectionName, unknown]] : []),...(haPort('collision') ? [[NATIVE_COLLISION, pineNativeCollision()] as [PlatformSectionName, unknown]] : [['world/physics', pineWorldPhysics()] as [PlatformSectionName, unknown]]),['world/trees', TREE_SET], ...(haPort('respawn') ? [['world/waypoints', { posts: [...PINE_WAYPOINTS.posts, ...pineEliteRespawnPosts()] }] as [PlatformSectionName, unknown]] : []),...(haPort('sky') ? [] : [['look/keyed-sky', keyedSky] as [PlatformSectionName, unknown]]), ['client/plan', { ...clientPlan, features: [...pagePlanRows(clientPlan.features.filter(keptPlanRow).map(folderPlanRow).map(scenePlanRow)), { kind: 'audio.cues', id: 'roaming', stage: 'world', clock: 'owner', rows: NATIVE_VIEW.KING_CUES }, { kind: 'world.sets', rows: PLACE_SETS.map(({ id, place, name, x, z, r }) => ({ id, place, name, x, z, r, file: 'declared forest page', pois: [] })) }] }], ['ui/strings', strings], ['world/scenes', WORLD_SCENES], ['held/finishes', HELD_FINISHES], ...heldSections(), ...(pineQuestSection() === undefined ? [] : [['server/quest', pineQuestSection()] as [PlatformSectionName, unknown]]), ['server/boss', BOSS_SERVER], ['sim/scripts', SHELTER_ROWS_WIRED ? [...KING_DECISION, shelterDecisionRow()] : KING_DECISION], ['actors/moves', KING_MOVES], ['actors/strikes', [...Object.values(PINE_LANES), ...Object.values(PINE_STRIKES)]]]);
  return { dayRows: haPort('sky') ? pineDayRows(keyedSky) : undefined, platformRows: PLATFORM_ROWS, output: { platform: emitPlatformSections(PLATFORM_ROWS), namedFiles: clientJson.files, assets: clientJson.assets, blobs: pinePhysicsSources().map(meshoptSource).map(sourceBlob) } };
}

/** CLI-only: runtime config imports cannot reach section emission or Node services. */
export async function staticOutput(sources: PineSources, readImagePixels: ProjectGenerationContext['readImagePixels']): Promise<PineStaticOutput> {
  return (await outputRows(sources, readImagePixels)).output;
}


/** GR8 (B5, G20a): the contract guest from its authored sources, as the retired bake-contracts.mjs compiled it.
 *  WASM-HOST H13: it runs as its v2 projection; quests/contracts.json carries the program with no bytes, and the board
 *  borrows the loan through ownContractCatalogue. */
export async function contractModule(ctx: ProjectGenerationContext, folded?: ProjectedReturn['program']): Promise<{ program: ProjectedReturn['program']; files: ReturnType<typeof emitNamedBlobs> }> {
  // HOST-AUDIT HA15: folded into the life module (lifeContracts.ts), the board runs that programme and ships no module of its own
  if (folded !== undefined) return { program: folded, files: emitNamedBlobs([nameBlob('quests/contracts.json', 'json', new TextEncoder().encode(encodeCanonicalJson({ ...contractCatalogue(), program: folded })), { jsonSchema: registeredJsonSchema('quests/contracts.json') })]) };
  const projected = await projectedReturn(ctx, { id: 'contract', name: 'contracts', inputs: ['behaviour/contracts.as', 'behaviour/contractsRandom.as', 'behaviour/contractsRules.as'],
    row: CONTRACT_PROGRAM_SCRIPT, registries: contractProgramRegistries(), asLineCeiling: 256 });
  const catalogue = emitNamedBlobs([nameBlob('quests/contracts.json', 'json', new TextEncoder().encode(encodeCanonicalJson({ ...contractCatalogue(), program: projected.program })), { jsonSchema: registeredJsonSchema('quests/contracts.json') })]);
  return { program: projected.program, files: { files: [...projected.files.files, ...catalogue.files], assets: new Map([...projected.files.assets, ...catalogue.assets]) } };
}

/** GR8: the night population guest, compiled as the retired bake-pine-night-director.mjs did; its compiled row goes
 *  into actors/spawn-scripts with no bytes and its Wasm is the named critical module. */
async function nightModule(ctx: ProjectGenerationContext) {
  const compiler = ctx.compileDecisionRows;
  if (compiler === undefined) throw new Error('Pine night needs decision-row compilation');
  const files = await ctx.cached({ id: 'night-program', inputs: ['behaviour/night.as'] }, async inputs => {
    const authored = new Map([...inputs].map(([file, bytes]) => [file, new TextDecoder('utf-8', { fatal: true }).decode(bytes)]));
    const built = await compiler([NIGHT_SPAWN.script], nightRegistries(), authored, { asLineCeiling: 2130 });
    const row = built.rows[0], blob = built.blobs[0];
    if (row === undefined || blob === undefined || built.rows.length !== 1 || built.blobs.length !== 1 || blob.file.path !== row.module) throw new Error('Missing compiled Pine night programme');
    return new Map([['night.wasm', blob.bytes], ['night.json', new TextEncoder().encode(encodeCanonicalJson(row))]]);
  });
  const bytes = files.get('night.wasm'), row = files.get('night.json');
  if (bytes === undefined || row === undefined || files.size !== 2) throw new Error('Missing Pine night bytes');
  const script: unknown = JSON.parse(new TextDecoder().decode(row));
  const blob = nameBlob('behaviour/night.wasm', 'wasm', bytes, { critical: true, script: rowContract(script) });
  if (typeof script !== 'object' || script === null || !('module' in script) || script.module !== blob.file.path) throw new Error('Pine night module differs from its row');
  return { blob, row: { ...NIGHT_SPAWN, script, bytes: '' } };
}

/** The clock director's pages on ABI v2's numeric frame (WASM-HOST H13). */
const DIRECTOR_PAGES = 1;
/** GR8: the clock director, compiled against its declared module hash. WASM-HOST H13: an ABI v2 numeric script (its dawn
 *  clock a state slot), its contract declared in `sim/modules` (`directorModuleRow`). */
async function clockDirector(ctx: ProjectGenerationContext) {
  const files = await ctx.cached({ id: 'clock-director', inputs: ['behaviour/director.as'] }, async inputs => {
    const source = inputs.get('behaviour/director.as');
    if (source === undefined) throw new Error('Missing Pine clock director source');
    const bytes = await ctx.compileNumericScript('director', { 'director.ts': new TextDecoder('utf-8', { fatal: true }).decode(source) }, { pages: DIRECTOR_PAGES });
    return new Map([['director.wasm', bytes]]);
  });
  const bytes = files.get('director.wasm');
  if (bytes === undefined || files.size !== 1) throw new Error('Missing Pine clock director bytes');
  const blob = nameBlob('behaviour/director.wasm', 'wasm', bytes, { script: numericContract(DIRECTOR_PAGES) });
  if (blob.file.hash !== directorData.module) throw new Error(`Pine clock author module hash differs (built ${blob.file.hash}); update its declaration deliberately`);
  return blob;
}

/** A compiled decision row's module contract: ABI v2's decision frame (WASM-HOST H13; ABI 1 was retired, H26). */
function rowContract(script: unknown) {
  const [row] = parseDecisionScripts([script]);
  if (row === undefined) throw new Error('Missing compiled Pine decision row');
  if (row.abi !== '2.0') throw new Error(`Pine decision row ${row.id} is abi '${row.abi}'; build it as abi '2.0'`);
  return decisionContract(row);
}

/** The clock director's `sim/modules` row: its ABI v2 numeric contract, as pastel-plain declares its behaviour. */
function directorModuleRow(hash: string) {
  return { id: 'pine.clock', module: `blobs/wasm/${hash}.wasm`, side: 'sim' as const, ...numericContract(DIRECTOR_PAGES) };
}

/** A return program run as its v2 projection (WASM-HOST H13), as shard-nalati's kokpar and weather are. The program's
 *  script names the v2 module, the one module it ships; no ABI-1 witness ships (sdk 0.9.19). */
export interface ProjectedReturn {
  readonly program: { readonly script: { readonly id: string; readonly module: string }; readonly bytes: ''; readonly v2: { readonly artifact: { readonly hash: string; readonly pages: number; readonly ioBytes: number } } };
  readonly files: ReturnType<typeof emitNamedBlobs>;
}
export async function projectedReturn(ctx: ProjectGenerationContext, step: { id: string; name: string; inputs: readonly string[]; row: unknown; side?: 'sim' | 'view'; registries: Parameters<NonNullable<ProjectGenerationContext['compileReturnProjection']>>[1]; asLineCeiling: number; outputCapacity?: number; rewrite?: (authored: Map<string, string>) => Map<string, string> }): Promise<ProjectedReturn> {
  const project = ctx.compileReturnProjection;
  if (project === undefined) throw new Error(`Pine ${step.name} needs the injected projection compiler`);
  const files = await ctx.cached({ id: `${step.id}-projection`, inputs: step.inputs }, async inputs => {
    const read = new Map([...inputs].map(([file, bytes]) => [file, new TextDecoder('utf-8', { fatal: true }).decode(bytes)])), authored = step.rewrite?.(read) ?? read;
    const built = await project(step.row, step.registries, authored, { asLineCeiling: step.asLineCeiling, ...step.outputCapacity === undefined ? {} : { outputCapacity: step.outputCapacity } });
    return new Map([[`${step.name}.json`, new TextEncoder().encode(encodeCanonicalJson(built.program))], [`${step.name}.wasm`, built.binary]]);
  });
  const document = files.get(`${step.name}.json`), binary = files.get(`${step.name}.wasm`);
  if (files.size !== 2 || document === undefined || binary === undefined) throw new Error(`Missing Pine ${step.name} projection`);
  const program = JSON.parse(new TextDecoder().decode(document)) as ProjectedReturn['program'];
  const artifact = program.v2.artifact, module = `blobs/wasm/${hashImmutableBytes(binary)}.wasm`;
  if (program.script.module !== module || artifact.hash !== hashImmutableBytes(binary)) throw new Error(`Pine ${step.name} projection differs from its module`);
  const revisions = scriptV2Revisions();
  // every declared ABI-2 module is critical, view ones too (the build admits them only so)
  return { program, files: emitNamedBlobs([nameBlob(`behaviour/pine.${step.name}.wasm`, 'wasm', binary, { critical: true,
    script: { abi: 2, lane: 'project', pages: artifact.pages, ioBytes: artifact.ioBytes, compilerRevision: revisions.compiler, admissionRevision: revisions.admission } })]) };
}
/** Life's module: life and the contract guest; with `boss` on, the Antler King's law too (HOST-AUDIT HA18, kingLife.ts:
 *  a level runs nine sim modules at most, and Pine ships nine). Off, it builds as before, byte for byte. */
function lifeModule(ctx: ProjectGenerationContext): Promise<ProjectedReturn> {
  const base = CONTRACTS_IN_LIFE ? lifeContractsGuest() : returnGuest('life'), entry = CONTRACTS_IN_LIFE ? LIFE_CONTRACTS_SOURCE : 'behaviour/life.as';
  const lifeAuthored = (authored: Map<string, string>, row: typeof base.row): Map<string, string> => CONTRACTS_IN_LIFE ? lifeContractsAuthored(authored, row) : authored;
  const glue = (row: typeof base.row): string => CONTRACTS_IN_LIFE ? contractsGlueSource(row) + lifeContractsSource() + (haPort('questWasm') ? questGlueSource(row) : '') : '';
  if (!haPort('boss')) {
    return projectedReturn(ctx, { id: CONTRACTS_IN_LIFE ? `life-contracts-${hashImmutableBytes(new TextEncoder().encode(glue(base.row))).slice(0, 16)}` : 'life', name: 'life', inputs: base.sources,
      row: base.row, registries: returnRegistries(base.row), asLineCeiling: 2130, ...CONTRACTS_IN_LIFE ? { rewrite: (authored: Map<string, string>) => lifeAuthored(authored, base.row) } : {} });
  }
  const brain = pineKingBrain(), guest = kingLifeGuest(base, brain), written = kingLifeWritten(guest.row, brain, pineKingLawInputs(), entry);
  const key = hashImmutableBytes(new TextEncoder().encode(glue(guest.row) + [...written.values()].join('\n'))).slice(0, 16);
  return projectedReturn(ctx, { id: `king-life-${key}`, name: 'life', inputs: guest.sources, row: guest.row, registries: returnRegistries(guest.row), asLineCeiling: 2130,
    outputCapacity: KING_LIFE_OUTPUTS, rewrite: (authored: Map<string, string>) => kingLifeAuthored(lifeAuthored(authored, guest.row), written) });
}
/** A projection's `actors/return-scripts` row, as shard-nalati lists its projections. */
function projectionRow(id: string, program: ProjectedReturn['program'], side: 'sim' | 'view' = 'sim') {
  const revisions = scriptV2Revisions(), artifact = program.v2.artifact;
  return { id, module: `blobs/wasm/${artifact.hash}.wasm`, side, abi: 2 as const, lane: 'project' as const, pages: artifact.pages, ioBytes: artifact.ioBytes,
    compilerRevision: revisions.compiler, admissionRevision: revisions.admission };
}

/** HOST-AUDIT HA18, HA15 (`elites`, pineElites.ts): the four elite laws folded into one projection, `pine.elites`, over
 *  the engine's AS law and its generated rows; undefined with `elites` off. */
function elitesModule(ctx: ProjectGenerationContext): Promise<ProjectedReturn | undefined> {
  if (!haPort('elites')) return Promise.resolve(undefined);
  const { row, options } = pineElitesRow(), rows = pineElitesRowsSource();
  const key = hashImmutableBytes(new TextEncoder().encode(rows)).slice(0, 16);
  return projectedReturn(ctx, { id: `pine-elites-${key}`, name: 'elites', inputs: [PINE_ELITES_FILE], row, registries: returnRegistries(row), ...options,
    rewrite: authored => new Map([[PINE_ELITES_SOURCE, authored.get(PINE_ELITES_FILE) ?? ''], [PINE_ELITES_ROWS, rows]]) });
}

/** GR8: the four elite fights' guests, compiled as the retired bake-elite-behaviours.mjs did (one fight at a time, each
 *  with its program's spawn registries); actors/elites.json and actors/spawn-scripts carry the compiled rows, no bytes.
 *  HOST-AUDIT HA18 (`elites`): no guest is compiled and no spawn-script row is written (admission refuses a row whose
 *  module is no declared Wasm); each fight's program in actors/elites.json names no module (the zero hash, as a compile
 *  request does): the fight's own brain runs it, and the engine stands no guest for it. */
async function eliteModules(ctx: ProjectGenerationContext) {
  // HOST-AUDIT HA18, HA15 (lane pine-elites-5, format 0.119): with `elites` on, no actors/elites.json: the fights' rows ride
  // their encounters' `elite` pieces and the shard's `elites` row (pineElites.ts)
  if (haPort('elites')) return { files: emitNamedBlobs([]), programs: [] };
  const compiler = ctx.compileDecisionRows;
  if (compiler === undefined) throw new Error('Pine elites need decision-row compilation');
  const sources = ['common', 'ironhide', 'ghost', 'blackpaw', 'imperial'].map(name => `behaviour/elites/${name}.as`);
  const ids = ELITE_FEATURE_ROWS.fights.map(fight => fight.def.id);
  const files = await ctx.cached({ id: 'elite-programs', inputs: sources }, async inputs => {
    const authored = new Map([...inputs].map(([file, bytes]) => [file, new TextDecoder('utf-8', { fatal: true }).decode(bytes)]));
    const out = new Map<string, Uint8Array>();
    for (const fight of ELITE_FEATURE_ROWS.fights) {
      const rows = parseEliteFeature({ ...ELITE_FEATURE_ROWS, fights: [fight] }).fights[0];
      if (rows === undefined) throw new Error(`Missing Pine elite ${fight.def.id}`);
      const built = await compiler([rows.program.script], spawnRegistries(rows.program), authored, { asLineCeiling: 2130 });
      const row = built.rows[0], blob = built.blobs[0];
      if (row === undefined || blob === undefined || built.rows.length !== 1 || built.blobs.length !== 1 || blob.file.path !== row.module) throw new Error(`Missing compiled Pine elite ${fight.def.id}`);
      out.set(`${fight.def.id}.wasm`, blob.bytes).set(`${fight.def.id}.json`, new TextEncoder().encode(encodeCanonicalJson(row)));
    }
    return out;
  });
  if (files.size !== ids.length * 2) throw new Error('Pine elite program inventory differs');
  const blobs = [], fights = [];
  for (const fight of ELITE_FEATURE_ROWS.fights) {
    const bytes = files.get(`${fight.def.id}.wasm`), row = files.get(`${fight.def.id}.json`);
    if (bytes === undefined || row === undefined) throw new Error(`Missing Pine elite ${fight.def.id} bytes`);
    const script: unknown = JSON.parse(new TextDecoder().decode(row));
    const blob = nameBlob(`behaviour/elites/${fight.def.id}.wasm`, 'wasm', bytes, { critical: true, script: rowContract(script) });
    if (typeof script !== 'object' || script === null || !('module' in script) || script.module !== blob.file.path) throw new Error(`Pine elite ${fight.def.id} module differs from its row`);
    blobs.push(blob); fights.push({ ...fight, program: { ...fight.program, script, bytes: '' } });
  }
  const feature = parseEliteFeature({ ...ELITE_FEATURE_ROWS, fights });
  blobs.push(nameBlob('actors/elites.json', 'json', new TextEncoder().encode(encodeCanonicalJson(feature)), { jsonSchema: registeredJsonSchema('actors/elites.json') }));
  return { files: emitNamedBlobs(blobs), programs: feature.fights.map(fight => fight.program) };
}

/** P1-E3.1b (J90, J91): the plan a headless host builds Pine from, in the world's install order, and the files only it reads. */
const NATIVE_ASSEMBLY: NativeAssemblyPlan = { kind: 'native-assembly', level: { speed: 5, ground: { size: 500, height: 0 } },
  terrain: { kind: 'baked', file: 'server/terrain.bin', rows: { res: TERRAIN.res, size: TERRAIN.size, seed: TERRAIN.seed } }, navigation: { file: 'server/navmesh.bin' },
  // HOST-AUDIT HA11 (`collision`): the bake's floor and solids read from the generic collision bake section
  bake: { rows: { section: haPort('collision') ? NATIVE_COLLISION : 'world/physics' }, reader: { label: 'Pine', resolution: TERRAIN.res, size: TERRAIN.size, parked: true, rig: 'segments', shapes: [1, 2, 6, 9], provenance: 'piece' },
    // HOST-AUDIT HA12 (`doors`): no host reads the owners' King hit or shelter trees, and the doors no longer need the file
    ground: 'data/physics-ground.bin', colliders: ['data/physics-colliders.bin'], read: 'bake', ...(haPort('doors') ? {} : { owners: { file: 'data/physics.generated.json' }, pick: ['kingHit', 'shelterTrees'] }) },
  collision: { resolution: TERRAIN.res, provenance: { field: 'pineWorldOwner', step: 'pine.world-tags', fallback: 'wood' } },
  entries: { walk: ENTRIES, fresh: { omit: ['edge'] } },
  // FORMAT-PRUNE FP16c: no host row; the engine stands the plumbing with the quest family (server/quest), collision with the
  // bake read whole, the Antler King from server/boss
  features: [] };
/** FORMAT-PRUNE FP21: the native world's own settings (level, terrain, navigation, bake, collision, entries), as `server/world` holds them. */
const { kind: _kind, features: _features, ...PINE_WORLD } = NATIVE_ASSEMBLY;
const PINE_SERVER_WORLD = { version: 1, ...PINE_WORLD };
// ONE-FORMAT OF29e2: the plan names no population host; the engine stands the family (environment, shelter, roster, elites,
// the night director, elites ready) from the declared files below and `actors/spawn-scripts` (engine OF29e1)
/** The server-class files: named in `admission.server`, never in the client's files, packs or Shardfile. */
function serverFiles(sources: PineSources): ServerBlob[] {
  // FORMAT-PRUNE FP21: no plan file; the world's settings are the server/world section (PINE_SERVER_WORLD)
  // HOST-AUDIT HA19 (`questWasm`, lane quest-wasm-3): the frame is the quest table's `servers` row; no rows file
  const rows = new Map<string, unknown>([...(pineQuestSection() === undefined ? [] : [['server/quest-policy.json', pineQuestPolicy()] as [string, unknown]]), ['server/habitat.json', POPULATION_ENVIRONMENT]]);
  const binary = new Map([['server/terrain.bin', sources.bytes(TERRAIN_SOURCE)], ['server/navmesh.bin', sources.bytes(NAVMESH_SOURCE)]]);
  return [...[...rows].map(([name, value]) => serverBlob(name, { schema: NATIVE_ASSEMBLY_DATA_SCHEMA, value })), ...[...binary].map(([name, bytes]) => serverBlob(name, { bytes }))];
}

/** Preserve the original named inventory and its ordering while compiling both existing slots. */
export async function prepareOutput(ctx: ProjectGenerationContext): Promise<PineStaticOutput> {
  // the return modules need the build's compiler: refuse before the whole static output is built, not after it
  if (ctx.compileDecisionRows === undefined) throw new Error('Pine return modules need decision-row compilation');
  const sources = await readPineSources(ctx);
  lendCabinPacking(sources, shapes => cachedCompactShapes(ctx, shapes));
  const { output, platformRows, dayRows } = await outputRows(sources, ctx.readImagePixels, ctx.encodeGainKey);
  const life = await lifeModule(ctx), ambientGuest = returnGuest('ambient'), ambient = await projectedReturn(ctx, { id: 'ambient', name: 'ambient', inputs: ambientGuest.sources, row: ambientGuest.row, side: 'view', registries: returnRegistries(ambientGuest.row), asLineCeiling: 2130 }), birds = await phoneBirdsAtlasOutput(ctx), client = await pineClientBlobs(ctx), contracts = await contractModule(ctx, CONTRACTS_IN_LIFE ? life.program : undefined), night = await nightModule(ctx), clock = await clockDirector(ctx), elites = await eliteModules(ctx), pineElites = await elitesModule(ctx), journal = emitNamedBlobs((await pineJournal(ctx)).blobs), king = await pineKingKit(ctx), kingFiles = emitNamedBlobs([king.blob, roamingCombatBlob(king.rows)]), flock = await pineBirds(ctx), people = await pineNpcSkins(ctx);
  // GR8 G32: the forest trees' rest pool, a critical file in the shard file (was the pine-tree-rest job's public GLB)
  // iPhone downloads I2: the rest pool's 84 named shapes each on their own 16-bit grid (compactPhoneGlb `each`); the rest
  // pool reads every node back to identity-space float32 (identitySpaceGeometry)
  const trees = emitNamedBlobs([nameBlob(TREE_REST_FILE, 'glb', await cachedTreeRest(ctx, await pineTreeRest(sources)), { critical: true })]);
  // GR8: the hero material payloads, compacted (heroMaterialFiles.mjs), written at the paths the material aliases name;
  // opaque bytes (some carry ASTC KTX2 the shard file's GLB intake refuses), as uncharged as their retired public files were
  const heroMaterials = emitNamedBlobs(heroMaterialFiles(sources).map(([name, bytes, tier, variantOf]) => nameBlob(name, 'bin', bytes, { variantOf, ...(tier === undefined ? {} : { tier }) })));
  // GR8 G37: the timber world's prop and cabin material payloads, named as the aliases name them, each for its device tier
  const timberMaterials = emitNamedBlobs(Object.entries(timberWorld(sources).propMaterials).map(([url, name]) => {
    const tier = materialTier(sources, url);
    return nameBlob(name, 'bin', sources.bytes(name), { variantOf: materialVariantOf(url), ...(tier === undefined ? {} : { tier }) });
  }));
  const peopleFile = emitNamedBlobs([nameBlob('people/catalogue.json', 'json', new TextEncoder().encode(encodeCanonicalJson(pineFigureCatalogue(people.rows))), { jsonSchema: registeredJsonSchema('people/catalogue.json') })]);
  const drawFile = emitNamedBlobs([nameBlob('look/wildlife-draw.json', 'json', new TextEncoder().encode(encodeCanonicalJson(wildlifeDraw(flock.ranges))), {jsonSchema:registeredJsonSchema('look/wildlife-draw.json')})]);
  // WASM-HOST H13: the life row runs its v2 projection; every file that writes it carries v2
  const lifeProgram = life.program;
  // SERVER-PARITY SS11: page.life runs the ambient view row; the quest's lead and secret keep the sim row both sides run
  const ambientProgram = ambient.program;
  // D97: the quest page's chapter runs the compiled lead as the quest runtime does (the static page names its unset module)
  // HOST-AUDIT HA19 (`quests`, 0.117): the page rows are the quest table's `pages` row (pinePageRows), so no page file
  const pageRows = questPageRows(questPage(sources).PINE_QUEST_PAGE, lifeProgram);
  const page = emitNamedBlobs(haPort('quests') ? [] : [questPageBlob(questPage(sources).PINE_QUEST_PAGE, lifeProgram)]), stale = output.namedFiles.find(file => file.name === 'quests/page-composition.json');
  if (stale === undefined) throw new Error('Pine quest page is missing from the static output');
  // HOST-AUDIT HA19 (`quests`, 0.117): the runtime document's parts are quest table rows (questTablePieces.ts)
  const programs = emitNamedBlobs([...(haPort('quests') ? [] : [nameBlob('quests/runtime.json', 'json', new TextEncoder().encode(encodeCanonicalJson({ ...PINE_QUEST_PAYLOAD, lead: { ...PINE_QUEST_PAYLOAD.lead, program: lifeProgram } })), { jsonSchema: registeredJsonSchema('quests/runtime.json') })]),
    // HOST-AUDIT HA16: the page's life is Pine's own view programs (viewPrograms.ts) once PAGE_LIFE_VIEWS is on
    ...(PAGE_LIFE_VIEWS ? [] : [nameBlob('actors/page-life.json', 'json', new TextEncoder().encode(encodeCanonicalJson({ ...pageLife(await pineAmbientPerches(ctx)), program: ambientProgram })), { jsonSchema: registeredJsonSchema('actors/page-life.json') })]),
    // HOST-AUDIT HA15: with the shelter row wired the engine's herd shelter host (population.shelter) leaves: no file names it
    ...SHELTER_ROWS_WIRED ? [] : [nameBlob('actors/shelter.json', 'json', new TextEncoder().encode(encodeCanonicalJson({ step: 'pine.rain-shelter', environment: 'pine.habitat', roster: 'pine.roster', weather: 'pine.air', herdLimit: 512, look: shelterLook, program: lifeProgram })), { jsonSchema: registeredJsonSchema('actors/shelter.json') })]]);
  const views = await pineViewPrograms(ctx, sources), ambientFiles = PAGE_LIFE_VIEWS ? { files: [], assets: new Map<string, Uint8Array>() } : ambient.files;
  const heldFiles = heldItemFiles();
  const namedFiles = [...output.namedFiles.filter(file => file !== stale), ...views.files.files, ...page.files, ...trees.files, ...heroMaterials.files, ...timberMaterials.files, ...life.files.files, ...ambientFiles.files, ...birds.files, ...client.files, ...programs.files, ...(haPort('quests') ? [] : contracts.files.files), ...elites.files.files, ...pineElites?.files.files ?? [], ...journal.files, ...kingFiles.files, ...flock.files.files, ...drawFile.files, ...people.files.files, ...peopleFile.files, night.blob.file, clock.file, ...heldFiles.files].sort((a, b) => (a.name ?? '') < (b.name ?? '') ? -1 : (a.name ?? '') > (b.name ?? '') ? 1 : 0);
  const assets = new Map([...output.assets, ...views.files.assets, ...trees.assets, ...heroMaterials.assets, ...timberMaterials.assets, ...birds.assets, ...client.assets, ...programs.assets, ...(haPort('quests') ? [] : contracts.files.assets), ...elites.files.assets, ...pineElites?.files.assets ?? [], ...journal.assets, ...kingFiles.assets, ...flock.files.assets, ...drawFile.assets, ...people.files.assets, ...peopleFile.assets, [night.blob.file.hash, night.blob.bytes], [clock.file.hash, clock.bytes], ...heldFiles.assets]);
  for (const [hash, bytes] of life.files.assets) assets.set(hash, bytes);
  for (const [hash, bytes] of ambientFiles.assets) assets.set(hash, bytes);
  assets.delete(stale.hash); for (const [hash, bytes] of page.assets) assets.set(hash, bytes);
  const sortedAssets = [...assets].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
  const platform = emitPlatformSections(new Map<PlatformSectionName, unknown>([...platformRows, ...viewClientPlan(platformRows.get('client/plan'), views), ['server/world', PINE_SERVER_WORLD], ['actors/return-scripts', [projectionRow('pine.life.projection', life.program), ...(PAGE_LIFE_VIEWS ? [] : [projectionRow('pine.ambient.projection', ambient.program, 'view')]), ...CONTRACTS_IN_LIFE ? [] : [projectionRow('pine.contracts.projection', contracts.program)], ...pineElites === undefined ? [] : [projectionRow(PINE_ELITES_PROGRAM, pineElites.program)]]], ['sim/modules', [directorModuleRow(clock.file.hash)]], ['actors/spawn-scripts', [night.row, ...elites.programs]]]));
  // I2: the cabin weld builds after control (cabinSceneContribution.ts), so its node shapes leave the library fetched before it;
  // the keyed sky decodes only the keys around the clock's phase (game looks/keyedSky.ts), read on demand, so no key is prefetched
  const skyKeys = output.namedFiles.filter(file => file.name?.startsWith('look/sky/') === true && file.kind === 'bin').map(file => ({ hash: file.hash }));
  const late = [...(await cabinScene(sources)).CABIN_LATE, ...skyKeys];
  return { ...output, platform, namedFiles, assets: new Map(sortedAssets), late, server: serverFiles(sources), ...(dayRows === undefined ? {} : { dayRows }),
    ...(haPort('quests') ? { questTable: { spawns: [pineTableSpawn()], contracts: [pineContractBoard(contracts.program)], ...pineRuntimeRows(lifeProgram, forestStory(sources).FOREST_STORY.secret), ...pinePageRows(pageRows) } } : {}) };
}
