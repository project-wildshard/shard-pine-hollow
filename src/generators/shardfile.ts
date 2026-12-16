import { PINE_FEATS } from './questInventory';
import { PINE_PANEL_ROWS } from './panels';
import { pineQuestSpots } from './questSpots';
import { viewModulePages } from './viewPrograms';
import { PAGE_LIFE_VIEWS } from './viewSwitches';
import { PINE_KEPT } from './kept';
import { tradeEconomy } from './trades';
import plumbing from '../data/plumbing.json' with { type: 'json' };
import identity from '../data/identity.json' with { type: 'json' };
import { pineWeatherChannelSection, pineSkyChannelSection, pineAudio, pineItems } from './channelSections';
import { emptyShardfile } from '@wildshard/sdk/author';
import { parseShardfile, type Shardfile } from '@wildshard/format/shardSchema';
import { PINE_LEDGER } from './ledger';
import { parseQuestData } from '@wildshard/sdk/quests';
import { PINE_RUNTIME_SPAWNS } from './spawns';
import { PINE_STATE } from './state';
import slotMigrations from '../data/slotMigrations.json' with { type: 'json' };
import { PINE_EDGE_HEIGHTS } from './edges';
import PINE_RUNTIME_COST from '../data/runtimeCost.json' with { type: 'json' };
import { pineLookMaterials } from './lookMaterials';
import type { TimberWorld } from './timberWorldRows';
import { withPineGround, type PineGroundRows } from './groundTiles';
import { pineQuestNpcs } from './questNpcs';
import type { PineJournal } from './journal';
import { PINE_QUEST_HOST } from './questHost';
import { returnGuest } from './returnPrograms';
import { CONTRACT_PROGRAM_SCRIPT } from './contractProgram';
import type { PineSpeciesDeclaration } from './hullSpecies';
import { PINE_DECLARED_SPAWNS, PINE_ELITE_SPAWNS, PINE_KING_THRALLS, PINE_NIGHT_SPAWNS, PINE_KING_SPAWN, PINE_SPAWN } from './declaredRoster';
import { pineKingEncounter, pineKingStrikeRows } from './kingBoss';
import { pineEliteEncounters, pineElitesSharedRow } from './pineElites';
import { KING_LAW_PAGES } from './kingLaw';
import { spawnGroupCamps } from '@wildshard/sdk/hostRows';
import { ELITE_FEATURE_ROWS } from './eliteFeatureRows';
import { NIGHT_SPAWN } from './nightSpawn';
import { HARES_CREATURES, hareCamp } from './hares';
import { unrankedRivals } from './eliteRivals';
import { SHELTER_ROWS_WIRED, SHELTER_ROW_PAGES } from './shelterRows';
import { CONTRACTS_IN_LIFE, lifeContractsGuest } from './lifeContracts';
import { haPort } from './haPorts';
import { PINE_NATIVE_HUNT } from './nativeHunt';

/** HOST-AUDIT HA28 (WS_HA_PORTS `tabs`): the bag's five tabs as `ui/ui` tab rows, in the fixed bag's order (spaced by ten),
 *  as the format's `ha28-hud-rows` repair writes them. The manifest's `bag.tabs` goes with the switch's flip (src/manifest.json
 *  is read as is, so the generator cannot drop it); the engine still hides a tab with nothing in it. */
const PINE_BAG_TABS = (['map', 'gear', 'finds', 'pack', 'feats'] as const).map((panel, index) => ({ kind: 'tab' as const, id: `tab.${panel}`, panel, order: index * 10 }));

/** HOST-AUDIT HA15: whether the herds and the four elites stand as camps. On only with `SHELTER_ROWS_WIRED` (and so
 *  `CONTRACTS_IN_LIFE`): a shard of camps stands no herd shelter host, so the camps alone lose the rain beat. Needs an sdk
 *  that numbers decision handles as the room does (the point camps' bodies named first, engine 5eda19529; the sdk's
 *  campDecisionRegistries): with it the walk and the four fights play tick for tick with the old rows (hares off). */
export const CAMPS_WIRED = true;
// the camps, the shelter row and the life fold go on together (camps lose the old herd shelter without the row, and the
// row fits the cap only with the fold); the hares need the camps (a shard of camps stands no roster)
if (new Set([CAMPS_WIRED, SHELTER_ROWS_WIRED, CONTRACTS_IN_LIFE]).size !== 1 || (HARES_CREATURES && !CAMPS_WIRED)) throw new Error('Pine camps, shelter row and life fold switch together, and hares need the camps');


// GR8: called, not read from a scheduler job's output
const people = pineQuestNpcs();

// GR8: called, not read from a scheduler job's output
const weatherChannels = pineWeatherChannelSection();

// GR8: called, not read from a scheduler job's output
const skyChannels = pineSkyChannelSection();

// GR8: called, not read from a scheduler job's output
const AUDIO = pineAudio();

// GR8: called, not read from a scheduler job's output
const PINE_ITEMS = pineItems();

// GR8: called, not read from a scheduler job's output
const looks = pineLookMaterials();

// The trusted legacy entry keeps the live world; SF29 binds its existing audio to these rows.
// SF47-g edges (G93 / G99 / G103 / G131): the starter's four 8 m midpoint entryways (kind ground: Pine's terrain is the
// floor, flat at y = 0 through each canyon gap) stand on Pine's real boundary rows (./data/edges.ts, the committed bake's).
// The grid's terrain.bin reader paints no palette for Pine, so the colours stay its neutral grey.
// tile streaming P1: the ground's 80 splat tiles, the timber on its 12 L0 tiles after it
const base = emptyShardfile({ slug: 'pine-hollow', name: 'Pine Hollow', author: 'Wildshard', revision: 1, seed: identity.seed });
// The original seven one-page guests plus the admitted contract guest (G20a), with live and rewind copies (SERVER-PARITY
// SS11 folded the shelter guest into pine.life).
// HOST-AUDIT HA15: with the shelter row wired, its sim module's live and rewind copies too.
// HOST-AUDIT HA15: the contract guest folded into life (lifeContracts.ts) is no module of its own; the shelter row is one
const scriptMemory = 14 * 65536 + (CONTRACTS_IN_LIFE ? 0 : CONTRACT_PROGRAM_SCRIPT.pages * 65536 * 2) + (SHELTER_ROWS_WIRED ? SHELTER_ROW_PAGES * 65536 * 2 : 0)
  // HA18 (`boss`): the Antler King's law shares life's module (kingLife.ts), which grows to the pages his law needs
  + (haPort('boss') ? Math.max(0, KING_LAW_PAGES - (CONTRACTS_IN_LIFE ? lifeContractsGuest() : returnGuest('life')).row.pages) * 65536 * 2 : 0);
// SS11: the page's ambient guest, a view module the page alone runs, charged to the render library the same way.
// HOST-AUDIT HA16: once page life leaves, Pine's own view modules (viewPrograms.ts) in its place
const viewMemory = ((PAGE_LIFE_VIEWS ? 0 : returnGuest('ambient').row.pages) + viewModulePages()) * 65536 * 2;
const row = (heights: readonly number[]): { heights: number[]; colours: [number, number, number][]; roadHeight: 0 } =>
  ({ heights: [...heights], colours: heights.map((): [number, number, number] => [0.25, 0.25, 0.25]), roadHeight: 0 });
/** Pine's declaration, admitted with the journal and the timber world its program reads (GR8: `generate.ts`; no scheduler
 *  job writes it). */
export function pineShardfile(journal: PineJournal, ground: PineGroundRows, timbers: Pick<TimberWorld, 'props' | 'shardfile'>,
  species: PineSpeciesDeclaration): Shardfile {
  const criticalFiles = timbers.shardfile.files.filter(file => timbers.shardfile.critical.includes(file.hash));
  const world = withPineGround(timbers.props, timbers.shardfile, ground);
  const libraryFiles = [...world.shardfile.files.filter(file => world.shardfile.library.includes(file.hash)), ...journal.files, ...species.files];
  const spawns = [...PINE_DECLARED_SPAWNS, ...PINE_ELITE_SPAWNS, ...PINE_NIGHT_SPAWNS, PINE_KING_SPAWN, ...PINE_KING_THRALLS];
  // HOST-AUDIT HA15: the herds and the four elites are camps with a point per body (place, yaw, variant, scale, seed and
  // id kept; an elite is a one-point camp on rank elite, its rivals points of its own the fight stands); the night's
  // thralls and the King's bodies stay rows. The roster file stays: it keeps the bodies' clocks until the format has a
  // body scheduler row. No camp shelter: the rain shelter is Pine's own decision row (shelterRows.ts). The hares are a
  // camp of their own (hares.ts). The population's least wind-up is the quickest creature strike, so it slows none (HD40).
  const grouped = CAMPS_WIRED ? spawnGroupCamps(spawns, { scripts: [NIGHT_SPAWN, ...ELITE_FEATURE_ROWS.fights.map(fight => fight.program)] }) : { spawns, camps: [] };
  // the imperial bull's rivals stand unranked, as rows of its group (eliteRivals.ts)
  const camped = CAMPS_WIRED ? unrankedRivals(grouped.camps, grouped.spawns, spawns) : grouped;
  const camps = [...camped.camps, ...HARES_CREATURES ? [hareCamp()] : []];
  const windups = { ...base.rows, ...species.rows }.strikes.map(strike => strike.windup).filter(windup => windup > 0);
  const population = camps.length === 0 ? {} : { camps, population: { seed: 0, windup: { min: windups.length === 0 ? 0.05 : Math.min(...windups) } } };
  // HOST-AUDIT HA15 (`creatures`): the roster's body scheduler as the creatures' own row, so the roster file goes
  const schedule = haPort('creatures') ? { schedule: { states: [...PINE_NATIVE_HUNT.bands.states], scripted: PINE_NATIVE_HUNT.bands.scripted } } : {};
  return parseShardfile({
  ...base, ...world.shardfile, plumbing, props: world.props,
  // DL17 (G1000, G872): the level is complete at control: the entered cell attaches every fine tile before control and none
  // retires in play
  ring: 'cell',
  // OF23a: the species' rigs, maps, skins and variant tables load with the shard (the library)
  files: [...world.shardfile.files, ...journal.files, ...species.files],
  library: [...world.shardfile.library, ...journal.files.map(file => file.hash), ...species.library],
  budgets: { ...base.budgets, tier: 'large', sim: { resident: scriptMemory + criticalFiles.reduce((n, file) => n + file.decoded + file.gpu, 0), compressed: criticalFiles.reduce((n, file) => n + file.compressed, 0) }, library: { resident: viewMemory + libraryFiles.reduce((n, file) => n + file.decoded + file.gpu, 0), compressed: libraryFiles.reduce((n, file) => n + file.compressed, 0) } },
  // OF23c: the declared herds and the roster's own bodies share the roster's 512
  // ONE-FORMAT OF31h3: the awake cost, engine's measured SC8 table (v0.1.19): 1.594 ms per tick with one player
  serverBudget: { ...base.serverBudget, entities: 512, awakeMicros: 1594, memory: base.serverBudget.memory + scriptMemory + criticalFiles.reduce((n, file) => n + file.decoded, 0) },
  // OF23a: Pine's species and thralls as rows with hull looks (rows only: the native roster still stands the bodies)
  // OF23e3: the weather primitive runs Pine's weather program from its row (no native weather.program host)
  accent: 'moss', rows: { ...base.rows, ...species.rows, ...pineKingStrikeRows({ ...base.rows, ...species.rows }.strikes), weather: [{ id: 'pine.weather', program: 'world/weather.json' }], compendiums: [journal.row], loot: [{ id: 'barter', economy: tradeEconomy() }] },
  // the material graphs the runtime draws its own meshes in, built at build time (generators/lookMaterials.ts)
  look: { ...base.look, materials: { ...base.look.materials, ...Object.fromEntries(Object.entries(looks.graphs).map(([id, graph]) => [id, { family: 'graph' as const, graph }])),
    ...species.materials } },
  // OF23c: r6's herd bodies, its four elites (rank elite) and the night's thralls are declared spawns (declaredRoster.ts);
  // OF23d: so are the Antler King and his thralls, and his `boss` encounter row declares him (declaredRoster.ts)
  creatures: { ...base.creatures, spawns: camped.spawns, ...population, ...schedule },
  // HOST-AUDIT HA18 (`elites`): the four elite fights' encounters, each with its law's brain and its `elite` piece
  encounters: [pineKingEncounter(), ...pineEliteEncounters() as unknown as Shardfile['encounters']],
  // HOST-AUDIT HA18, HA15 (`elites`, format 0.119): the rows the four fights share (none with `elites` off)
  ...(pineElitesSharedRow() === undefined ? {} : { elites: pineElitesSharedRow() } as unknown as Partial<Shardfile>),
  edge: { north: row(PINE_EDGE_HEIGHTS.north), east: row(PINE_EDGE_HEIGHTS.east), south: row(PINE_EDGE_HEIGHTS.south), west: row(PINE_EDGE_HEIGHTS.west) },
  runtime: { kind: 'client-plan', cost: PINE_RUNTIME_COST, binds: ['terrain', 'props', 'quests', 'ledger', 'items', 'spawns', 'state', 'modes', 'movers', 'clientChannels'], spawns: PINE_RUNTIME_SPAWNS },
  clientChannels: [...weatherChannels.clientChannels, ...skyChannels.clientChannels],
  // HA19 `quests`: the composition's spots are table rows at world/tags points (questSpots.ts)
  quests: parseQuestData({ ...people.quests, achievements: PINE_FEATS, ...(haPort('quests') ? { spots: pineQuestSpots().spots } : {}) }),
  questHost: PINE_QUEST_HOST, questNpcs: people.rows, ledger: PINE_LEDGER,
  // OF23a: the species' drops name the kit's harvest items
  // OF31f4: the two kept guns are Pine's own rows, not the engine's `OWNED`
  items: { ...PINE_ITEMS, kept: PINE_KEPT, catalogue: [...PINE_ITEMS.catalogue ?? [], ...species.items.filter(drop => !(PINE_ITEMS.catalogue ?? []).some(item => item.id === drop.id))] }, state: PINE_STATE, migrations: slotMigrations, audio: AUDIO.audio, spawn: PINE_SPAWN,
  // HOST-AUDIT HA19 `quests` (HA28 S83): the board and count panels are `ui/ui` panel rows, so quests/panels.json goes
  ...(haPort('tabs') || haPort('quests') ? { widgets: [...(haPort('tabs') ? PINE_BAG_TABS : []), ...(haPort('quests') ? PINE_PANEL_ROWS : [])] } : {}),
  });
}
