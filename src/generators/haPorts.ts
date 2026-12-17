// HOST-AUDIT Wave 3 (lane pine-w3): Pine's generator stops writing an old row once its generic row stands, one switch per
// port, so main keeps building and uploading the live build until each port is proven tick-equal and its reader is live.
// A switch is on when `WS_HA_PORTS` (comma separated) names it, or when it is in ON below. ON grows at the upload that
// carries the port. Pine's older per-file switches (CAMPS_WIRED, SHELTER_ROWS_WIRED, ...) stay where they are.
//
// - `feel`: drop the `held.ranged-feel` plan row (format 0.110 deprecates it; every ranged row carries `rangedFeel`).
// - `debug`: drop the `debug.expose` plan row (HA21; production refuses it, nothing replaces it).
// - `respawn`: write `world/waypoints` (the start post and the King's respawn post) and drop the encounter's `respawn`
//   (HA29); the sdk derived the same posts from `respawn` until now.
// - `collision`: write the collision bake (floor, solids and, for one wave, the parked recipes) as `world/native-collision`
//   and read the bake from there; stop writing `world/physics` (HA11). Needs format 0.112.
// - `ammo`: each ranged item row says how it loads (`ammo.kind`); the lever's `magazine` flag stays while its legacy
//   `touch` does (the format asks the two to agree) (HA14).
// - `verbs`: each item row says its touch buttons (`verbs`), as the format's `ha14-item-templates` repair fills them; the
//   legacy `touch` stays until the format deletes it (0.111 still requires it, and the engine reads it first) (HA14).
// - `slots`: the items section declares its slot table (`slots`) and each row the slot it equips to (`equip`); the
//   runtime owners stay until the engine's loadout reads the table (HA14).
// - `tabs`: the bag's tabs are `ui/ui` tab rows, and the manifest's `bag.tabs` goes (HA28).
// - `sky`: the day clock and the photo sky are a `world/days` row, and `look/keyed-sky` goes (HA6).
// - `floor`: place the forest floor's six kinds as `world/scenes` models (owned GLBs, mapped surfaces, instanced
//   placements per tier) and stop writing the forest page's `ground` and `world/floor.json` (HA12). Needs format 0.112.
// - `doors`: the cabin doors are winch door movers in `world/movers` (doorMovers.ts; the engine stands each old baked
//   leaf off), and `data/physics.generated.json` (the engine read only the doors' hinges from it) goes (HA12). Needs the
//   format's door mode (0.113) and the engine's door host (v0.1.146).
// - `boss`: the Antler King's fight is an in-step encounter brain (HA18): the encounter row carries `brain` and its law
//   (`behaviour/kingLaw.as`, kingLaw.ts) is a return-scripts module; the engine then stands the ground brain in place of
//   `boss.ground`. Needs format 0.115 and an engine with the ground brain (sdk 0.10.14).
// - `quests`: the quest composition's spots are quest table `spots` at `world/tags` points (questSpots.ts), and
//   `quests/native-spots.json` goes (HA19). Needs format 0.116 and an engine whose composition reads `placed`.
// - `questWasm`: Pine's quest chain is its own decision (`behaviour/quest.as`, questProgram.ts), folded into the life
//   module, and the quest table's step rules row carries it, so the engine's generic step host asks Pine's program
//   (HA19, lane quest-wasm). Needs `quests`, format 0.118 and an engine with the step host (QuestStepDecision).
// - `creatures` (HA15, lane ha15): the bodies' clocks are `actors/creatures` `schedule` (the body scheduler, format
//   0.102), so `actors/roster.json` goes: a shard of camps stood no roster bodies from it, only its `hunt.bands`.
//   Off by default: it is not in PORTS until Pine's next upload.
// - `names` (HA22, lane ha22-2): the model rows under `models/world-scenes/<id>` (bookFiles.ts). Needs format 0.117.
// - `elites`: the four elite fights are in-step encounter brains (HA18, HA15): one `pine.elites` return-scripts module
//   (`behaviour/pineElites.as`, pineElites.ts) answers all four laws, each fight's encounter row carries its `brain` and
//   its `elite` piece, and the four spawn-script guests are not compiled (9 script instances to 6). Needs format 0.118
//   (`script`, the encounter `elite` piece) and an engine with the brain-run fight (engine plan/pine-elites-3). Off: not
//   in ON until an sdk carries both.
// - `items`: the crossbow and lever rows name their held documents (`items/held/launcher/`, `items/held/firearm/`), the
//   items carry `loadout.ranged` and the Explorer's equipment row the gear cards; `held/equipment`, `held/gear` and
//   `held/loadout` go (HA14, heldItems.ts). Needs format 0.118 and an engine whose held readers take the rows.
// - `names` (lane gaps-2, off; one switch with ha22-2's `names`): the rain presentation and the weather observations ship under format 0.117's folder
//   families (`world/rains/<id>`, `world/weather-observations/<id>`), and the forest weather row's `files` names them (HA9).
// - `folders` (lane ha12-2, off): the forest page, its building sites and the cave's two files ship under the format's
//   folder families (`world/biome-pages/<id>`, `world/building-sites/<id>`, `world/interior-shells/<id>`,
//   `world/interiors/<id>`); the plan row's `file` and `cave.file`, the page's `buildings.sites` and the cave interior's
//   `file` name them (HA12). Needs those folders (format 0.117 or 0.118, lane ha12-2). Lane ha11-pine widens it: the cover
//   appearance book ships as `look/appearances/<id>` (HA11), named by every surface `map.appearance` and the page's
//   `ground` and `lanterns`; needs format plan/ha11-pine's folder (on ha12-2's).
// - `scenes` (lane ha12-3, off): the client plan writes the generic `world.scene-page` row in place of
//   `world.forest-page`, its `cave` named `interior`; the page and its files are unchanged (HA12). Needs format 0.118
//   (the row) and an engine that installs it (lane ha12-3).
// - `encounters` (HA18, lane enc-home): the Antler King's ground fight host rides his encounter row as its `stand`
//   (kingStand.ts), `server/boss` goes and `combat/roaming.json` moves to `combat/roaming/king.json` (the same bytes).
//   Needs format 0.120.0 (the stand) and an engine that stands the host from it (0.1.152).
export type HaPort = 'feel' | 'debug' | 'respawn' | 'collision' | 'ammo' | 'verbs' | 'slots' | 'tabs' | 'sky' | 'floor' | 'doors' | 'boss' | 'quests' | 'questWasm' | 'creatures'
  | 'names' | 'elites' | 'items' | 'folders' | 'scenes' | 'encounters';

const PORTS: readonly HaPort[] = ['feel', 'debug', 'respawn', 'collision', 'ammo', 'verbs', 'slots', 'tabs', 'sky', 'floor', 'doors', 'boss', 'quests', 'questWasm', 'elites', 'items', 'folders', 'scenes', 'names',
  'creatures', 'encounters'];
// Z1 (lane pine-ship, sdk 0.10.10, engine 0.1.143): every port with a generic home on format 0.111. Round 2 (lane
// pine-r2, sdk 0.10.11, format 0.112, engine 0.1.144): `collision` and `sky` join them. `floor` joins them on engine
// 0.1.145 (lane floor-play, engine ec7fa940f): a forest page with no ground now tiles the celled floor placements, which
// no host placed on 0.1.144, so a play page drew none of them. `doors` (lane cabin-doors) landed off on sdk 0.10.12
// (format 0.113, engine 0.1.146) and went on in lane ship-146, once its proof and the cabin door's one leaf passed.
// `boss` (lane pine-boss-2) waited for format 0.115 and the engine's ground brain; lane pine-ship turns it on with
// sdk 0.10.14 (format 0.115, engine 0.1.148). `quests` (lane pine-ship) waits for an sdk on format 0.116,
// `items` (lane ha14-3) for one on format 0.118.
// Lane zone-on (0.118, built ahead on a scratch sdk): `names`, `creatures`, `quests`, `folders`, `scenes` and `items`
// join them, each proven tick-equal against the build before it (W4-zone-int.md "zone-on"). Lane zone-fix: `questWasm`
// joins them on an engine whose save check reads a quest fold's names and the servers row as no decision state (engine
// plan/zone-fix): a save from a build without it restores on one with it, tick-equal. Lane f114-zones: `elites` joins
// them at sdk 0.10.16 (format 0.119.1, engine 0.1.151), so every port is on. Lane f114-pine2: `encounters` joins
// them at sdk 0.10.17 (format 0.120.0, engine 0.1.152).
const ON: ReadonlySet<HaPort> = new Set<HaPort>(PORTS);
/** Every switch a proof build may name: the ports in ON and those still off. */
const KNOWN: readonly HaPort[] = PORTS;

/** Whether a HOST-AUDIT port is switched on for this build. */
export function haPort(port: HaPort): boolean {
  if (ON.has(port)) return true;
  return namedPorts().includes(port);
}

/** The names `WS_HA_PORTS` lists, read at each call (tests stub the variable). Destructured: sdk 0.10.10's type-aware
 *  lint refuses `process.env['WS_HA_PORTS']` (dot-notation), as in Glowfen's. */
function namedPorts(): string[] {
  const { WS_HA_PORTS = '' } = process.env;
  return WS_HA_PORTS.split(',').map(word => word.trim()).filter(word => word !== '');
}

/** Refuse a misspelt switch name: a typo would silently build the old row. */
for (const name of namedPorts()) {
  if (!(KNOWN as readonly string[]).includes(name)) throw new Error(`WS_HA_PORTS names no Pine port ${name} (${KNOWN.join(', ')})`);
}

/** HOST-AUDIT HA9 (switch `names`, lane gaps-2): the rain presentation's file, `world/rains/<id>` with `names` on. */
export function rainFile(): string {
  return haPort('names') ? 'world/rains/pine-hollow.json' : 'world/rain.json';
}
/** HOST-AUDIT HA9 (switch `names`, lane gaps-2): the weather observations' file, `world/weather-observations/<id>` with
 *  `names` on. */
export function weatherObservationsFile(): string {
  return haPort('names') ? 'world/weather-observations/pine-hollow.json' : 'world/weather-observations.json';
}
/** The forest weather row's `files`, naming the two files where `names` puts them (key order kept). */
export function forestWeatherFiles<Files extends { readonly observations: string; readonly rain: string }>(files: Files): Files {
  return { ...files, observations: weatherObservationsFile(), rain: rainFile() };
}

/** HOST-AUDIT HA12 (switch `folders`, lane ha12-2): the forest page's file, its building sites, the cave's shell and its
 *  interior, each under its format folder with `folders` on. */
export function forestFiles(): { page: string; sites: string; shell: string; interior: string } {
  return haPort('folders')
    ? { page: 'world/biome-pages/pine-hollow.json', sites: 'world/building-sites/pine-hollow.json', shell: 'world/interior-shells/pine-hollow.json', interior: 'world/interiors/pine-hollow.json' }
    : { page: 'world/forest-page.json', sites: 'world/building-sites.json', shell: 'world/crag-cave.json', interior: 'world/cave-interior.json' };
}
/** HOST-AUDIT HA11 (switch `folders`, lane ha11-pine): the cover appearance book's file, `look/appearances/<id>` with
 *  `folders` on. Every row that samples it names this. */
export function appearanceFile(): string {
  return haPort('folders') ? 'look/appearances/pine-hollow.json' : 'look/cover-appearance.json';
}
/** The client plan's forest page row naming its two files where `folders` puts them (key order kept; the row itself off). */
export function folderPlanRow<Row extends { readonly kind: string }>(row: Row): Row {
  if (!haPort('folders') || row.kind !== 'world.forest-page' || !('file' in row)) return row;
  const files = forestFiles();
  const cave = 'cave' in row && typeof row.cave === 'object' && row.cave !== null ? { cave: { ...row.cave, file: files.interior } } : {};
  return { ...row, file: files.page, ...cave };
}
/** HOST-AUDIT HA12 (switch `scenes`, lane ha12-3): the forest page row as the generic scene-page row, its cave as its
 *  `interior` (key order kept: kind, file, interior). */
export function scenePlanRow<Row extends { readonly kind: string }>(row: Row): Row {
  if (!haPort('scenes') || row.kind !== 'world.forest-page') return row;
  const { kind: _kind, cave, ...rest } = row as Row & { cave?: unknown };
  // the row's own shape moves to its successor kind; Row stays the plan row type the caller spreads into the plan
  return { kind: 'world.scene-page', ...rest, ...(cave === undefined ? {} : { interior: cave }) } as unknown as Row;
}
