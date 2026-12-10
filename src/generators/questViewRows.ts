/**
 * HOST-AUDIT HA16 (format 0.105; held until the sdk pins it): the quest page's views as generic rows, so the forest leaves
 * `quest.views` (engine questPageViews) and its server mirror (engine nativeSecret).
 *
 * - The hollow-log secret: the projection the page asked every half second (behaviour/life.as `secret`: within 2.2 m of
 *   the log's middle, the feet within 0.8 m of its rotted floor) becomes a `quests/quests` region trigger on the same disc
 *   with a `world.height` band, raising `secret:log` on the server for each player, and its `toast` is the line the
 *   chapter's `accept` showed. The `secrets` achievement already counts the flag (questInventory PINE_FLAG_FEATS).
 * - The beaver pool's level: the dam sluice's flag lowered a `WaterSurface` transition on the page (full to lowered over
 *   `seconds`, eased by `exponent`) and published it as the creek's live level. The creek's live level now has its own
 *   states driver: `lowered` while the flag holds, else `full`, the same curve on the water clock.
 */

/** The life.as secret's reach: the player within this of the log's middle, feet within `SECRET_FLOOR` of its floor. */
export const SECRET_REACH = 2.2;
export const SECRET_FLOOR = 0.8;

/** The quest-view secret's rows as the built `quest.views` file carries them. */
export interface QuestViewSecret { readonly mid: readonly [number, number, number]; readonly floorY: number }
/** A `quests/quests` region trigger (format 0.105: `toast`). */
export interface SecretTrigger {
  readonly id: string; readonly kind: 'region'; readonly flag: string; readonly x: number; readonly z: number; readonly radius: number;
  readonly when: { readonly world: { readonly height: { readonly min: number; readonly max: number } } }; readonly toast: string;
}

/** The hollow log's region trigger: life.as's 3D reach with its fixed height step is a disc of the same radius on the ground,
 *  and its floor test a height band. */
export function hollowSecretTrigger(secret: QuestViewSecret, story: { readonly flag: string; readonly text: string }): SecretTrigger {
  const [x, y, z] = secret.mid, dy = secret.floorY - y;
  if (Math.abs(dy) >= SECRET_REACH) throw new Error('The hollow log floor is out of the secret\'s reach');
  return { id: 'hollow-log', kind: 'region', flag: story.flag, x, z, radius: Math.sqrt(SECRET_REACH * SECRET_REACH - dy * dy),
    when: { world: { height: { min: secret.floorY - SECRET_FLOOR, max: secret.floorY + SECRET_FLOOR } } }, toast: story.text };
}

/** The pool surface's transition as the built `quest.views` file carries it. */
export interface PoolTransition { readonly full: number; readonly lowered: number; readonly seconds: number; readonly exponent: number }
/** A stream live level's states driver (format 0.105: `drivers`, a state's `when`). */
export interface PoolDriver {
  readonly kind: 'states'; readonly start: 'full'; readonly ease: number; readonly exponent: number;
  readonly states: readonly [{ readonly id: 'full'; readonly level: number }, { readonly id: 'lowered'; readonly level: number; readonly when: { readonly all: readonly string[] } }];
}

/** The creek's `drivers` row for its pool level: the sluice's flag lowers it along the surface transition's curve. */
export function poolLevelDrivers(level: string, flag: string, transition: PoolTransition): Record<string, PoolDriver> {
  return { [level]: { kind: 'states', start: 'full', ease: transition.seconds, exponent: transition.exponent,
    states: [{ id: 'full', level: transition.full }, { id: 'lowered', level: transition.lowered, when: { all: [flag] } }] } };
}

/** The quest page's wheel and pool look, as the built `quest.views` file carries them. */
export interface QuestViewLooks {
  readonly wheel: { readonly flag: string; readonly speed: number };
  readonly pool: { readonly level: { readonly look: string; readonly param: string }; readonly fade: { readonly look: string; readonly param: string } };
}
/** The pool surface's transition with its companion's reveal band. */
export interface PoolLook extends PoolTransition { readonly reveal: readonly [number, number] }

/** No puff pools: the module lands its four quest-look channels alone. */
const NO_PUFFS: QuestPuffs = { lead: { color: [0, 0, 0], count: 0, height: 0, appear: [0, 0, 0, 0], fade: [0, 0, 0, 0] },
  spawns: { color: [0, 0, 0], count: 0, height: 0, burst: [0, 0, 0, 0] } };
/** behaviour/questViews.as's constants (its `questViewsData` source). */
export function questViewsDataSource(views: QuestViewLooks, pool: PoolLook, puffs?: QuestPuffs): string {
  return questLookDataSource(views, pool) + questPuffsDataSource(puffs ?? NO_PUFFS);
}
function questLookDataSource(views: QuestViewLooks, pool: PoolLook): string {
  const f64 = (value: number): string => { if (!Number.isFinite(value)) throw new Error('Invalid quest view constant'); return String(value); };
  return [`export const WHEEL_SPEED: f64 = ${f64(views.wheel.speed)};`, `export const FULL: f64 = ${f64(pool.full)};`,
    `export const LOWERED: f64 = ${f64(pool.lowered)};`, `export const EXPONENT: f64 = ${f64(pool.exponent)};`,
    `export const REVEAL_FROM: f64 = ${f64(pool.reveal[0])};`, `export const REVEAL_TO: f64 = ${f64(pool.reveal[1])};`, ''].join('\n');
}

/** The module's view.program rows: the errand's flag and the pool level sampled, the wheel cell and the two look params
 *  written; it runs in its own update system. */
export interface QuestViewProgramRows {
  readonly system: string; readonly budget: { readonly pages: number; readonly ioBytes: number; readonly fuel: number; readonly targetMs: number };
  readonly samples: readonly ({ readonly kind: 'value'; readonly source: string; readonly field: string } | { readonly kind: 'clock' })[];
  readonly channels: readonly ({ readonly kind: 'cell'; readonly cell: string } | { readonly kind: 'look'; readonly look: string; readonly param: string }
    | { readonly kind: 'visible'; readonly object: string } | { readonly kind: 'uniform'; readonly object: string; readonly uniform: string })[];
  readonly transforms: readonly { readonly kind: 'object'; readonly object: string }[];
  readonly bounds: { readonly translation: number; readonly scale: readonly [number, number]; readonly shear: number };
  readonly arrays?: readonly { readonly id: string; readonly length: number }[];
  readonly puffs?: readonly { readonly id: string; readonly color: readonly [number, number, number]; readonly count: number }[];
}
/** the trickle's published id: the pool step's `trickle` part */
export const POOL_TRICKLE = 'pool.trickle';
/** HA19 (Wave 2): with `puffs`, the lead's and the night spawns' puff pools too (QUEST_VIEWS_WIRED). */
export function questViewProgram(views: QuestViewLooks, level: string, puffs?: QuestPuffs): QuestViewProgramRows {
  const base = questLookProgram(views, level);
  return puffs === undefined ? base : withQuestPuffs(base, puffs);
}
function questLookProgram(views: QuestViewLooks, level: string): QuestViewProgramRows {
  return { system: 'pine.quest-views', budget: { pages: 1, ioBytes: 4096, fuel: 100_000, targetMs: 0.5 },
    samples: [{ kind: 'value', source: 'quest.flags', field: views.wheel.flag }, { kind: 'value', source: 'water', field: level }],
    channels: [{ kind: 'cell', cell: 'buildings.wheelSpeed' }, { kind: 'look', look: views.pool.level.look, param: views.pool.level.param },
      { kind: 'look', look: views.pool.fade.look, param: views.pool.fade.param },
      // the trickle, an attached world-scene part (generators/worldScenes.ts `pool`), shown while it shows at all
      { kind: 'visible', object: POOL_TRICKLE }],
    transforms: [], bounds: { translation: 1, scale: [1, 1], shear: 0 } };
}

/**
 * HOST-AUDIT HA19 (Wave 2, QUEST_VIEWS_WIRED): what else `quest.views` drew, now this module's and the quest rows'.
 *
 * - The Ghost Stag lead: a `quests/quests` `guides` row (format 0.110), its walk the lead's numbers (data/questLead.json),
 *   its actor, motion and sound the lead page's, its gate the `stag` step and the night (the sky's night past half, the
 *   lead's own `nightAbove`), its appear and done the decision rows' effects (pageStory.ts `leadAppear` / `leadDone`).
 * - The puffs: two of the module's own puff pools (view.program `puffs`), burst from the page's moments, the guide's
 *   (`quest.guides.stag`: kind 1 stands, 2 fades) and the night spawn script's (`quest.spawns.pine.quest-spawns`: kind 1
 *   puffs), each swelling, fading and parking exactly as the engine's `DomePuffs` did.
 * - The journal: the `journal` achievement's `compendium` row (questInventory.ts), counted once the journal is filled.
 */

/** The guide's id and the night spawn owner's (the quest spawns capability), as their moment arrays name them. */
export const STAG_GUIDE = 'stag';
export const QUEST_SPAWNS_OWNER = 'pine.quest-spawns';
/** The moments each array holds after its count: more than any frame raises. */
export const MOMENT_ENTRIES = 16;
/** A guide's moment array's head: shown, x, y, z. */
export const GUIDE_HEAD = 4;

/** A puff burst: r0, r1, life, alpha (engine `DomePuffs.burst`). */
export type PuffBurst = readonly [number, number, number, number];
/** The lead's and the spawns' puff pools, as the quest runtime's lead and spawn pages carried them. */
export interface QuestPuffs {
  readonly lead: { readonly color: readonly number[]; readonly count: number; readonly height: number; readonly appear: readonly number[]; readonly fade: readonly number[] };
  readonly spawns: { readonly color: readonly number[]; readonly count: number; readonly height: number; readonly burst: readonly number[] };
}
const burst = (row: readonly number[]): PuffBurst => {
  const [r0, r1, life, alpha] = row;
  if (row.length !== 4 || r0 === undefined || r1 === undefined || life === undefined || alpha === undefined) throw new Error('A puff burst is r0, r1, life, alpha');
  return [r0, r1, life, alpha];
};
const colour = (row: readonly number[]): [number, number, number] => {
  const [r, g, b] = row;
  if (row.length !== 3 || r === undefined || g === undefined || b === undefined) throw new Error('A puff colour is r, g, b');
  return [r, g, b];
};

/** The module's rows with its puffs: the clock sampled (each sphere's `uTime`), both moment arrays read, each sphere's
 *  place and size a transform and its visibility, `uAlpha` and `uTime` channels, after the four quest-look channels. */
function withQuestPuffs(base: QuestViewProgramRows, puffs: QuestPuffs): QuestViewProgramRows {
  const spheres = [...Array.from({ length: puffs.lead.count }, (_, n) => `lead.${String(n)}`), ...Array.from({ length: puffs.spawns.count }, (_, n) => `spawn.${String(n)}`)];
  const radii = [burst(puffs.lead.appear), burst(puffs.lead.fade), burst(puffs.spawns.burst)].flatMap(row => [row[0], row[1]]);
  return { ...base, budget: { ...base.budget, ioBytes: 8192 },
    samples: [...base.samples, { kind: 'clock' }],
    channels: [...base.channels, ...spheres.flatMap(object => [{ kind: 'visible' as const, object }, { kind: 'uniform' as const, object, uniform: 'uAlpha' },
      { kind: 'uniform' as const, object, uniform: 'uTime' }])],
    transforms: spheres.map(object => ({ kind: 'object' as const, object })),
    // a puff stands anywhere on the island, swelling between its bursts' radii; never sheared
    bounds: { translation: 4096, scale: [Math.min(...radii), Math.max(...radii)], shear: 0 },
    arrays: [{ id: `quest.guides.${STAG_GUIDE}`, length: GUIDE_HEAD + 1 + 4 * MOMENT_ENTRIES }, { id: `quest.spawns.${QUEST_SPAWNS_OWNER}`, length: 1 + 4 * MOMENT_ENTRIES }],
    puffs: [{ id: 'lead', color: colour(puffs.lead.color), count: puffs.lead.count }, { id: 'spawn', color: colour(puffs.spawns.color), count: puffs.spawns.count }] };
}

/** behaviour/questViews.as's puff constants (appended to its `questViewsData` source). */
export function questPuffsDataSource(puffs: QuestPuffs): string {
  const f64 = (name: string, value: number): string => { if (!Number.isFinite(value)) throw new Error('Invalid quest puff constant'); return `export const ${name}: f64 = ${String(value)};`; };
  const i32 = (name: string, value: number): string => { if (!Number.isInteger(value)) throw new Error('Invalid quest puff count'); return `export const ${name}: i32 = ${String(value)};`; };
  const four = (name: string, row: PuffBurst): string[] => row.map((value, k) => f64(`${name}_${['R0', 'R1', 'LIFE', 'ALPHA'][k] ?? ''}`, value));
  return [i32('LEAD_COUNT', puffs.lead.count), i32('SPAWN_COUNT', puffs.spawns.count), i32('ENTRIES', MOMENT_ENTRIES), i32('GUIDE_HEAD', GUIDE_HEAD),
    f64('LEAD_HEIGHT', puffs.lead.height), f64('SPAWN_HEIGHT', puffs.spawns.height),
    ...four('APPEAR', burst(puffs.lead.appear)), ...four('FADE', burst(puffs.lead.fade)), ...four('SPAWN', burst(puffs.spawns.burst)), ''].join('\n');
}

/** A guide moment's flags and line (format quest-table `GuideMoment`). */
export interface GuideMomentRow { readonly sets?: readonly string[]; readonly toast?: string }
/** The stag lead as a `quests/quests` guide row (format 0.110). */
export interface StagGuideRow {
  readonly id: string; readonly quest: string; readonly step: string; readonly when: { readonly world: { readonly night: true } };
  readonly species: string; readonly variant: string; readonly path: readonly (readonly [number, number])[];
  readonly first: number; readonly near: number; readonly past: number; readonly trot: number; readonly gone: number;
  readonly motion: { readonly trotSpeed: number; readonly trotTurn: number; readonly faceTurn: number; readonly stopTurn: number };
  readonly sound: string; readonly appear: GuideMomentRow; readonly done: GuideMomentRow;
}
/** The effects a decision row committed, as a guide moment: its flags, then its one line. */
export function guideMoment(effects: readonly unknown[]): GuideMomentRow {
  const sets: string[] = [], toasts: string[] = [];
  for (const effect of effects) {
    const row = effect as { readonly kind?: unknown; readonly flag?: unknown; readonly text?: unknown };
    if (row.kind === 'flag' && typeof row.flag === 'string') sets.push(row.flag);
    else if (row.kind === 'toast' && typeof row.text === 'string') toasts.push(row.text);
    else throw new Error(`A guide moment cannot carry the effect ${JSON.stringify(effect)}`);
  }
  if (toasts.length > 1) throw new Error('A guide moment shows one line');
  return { ...(sets.length === 0 ? {} : { sets }), ...(toasts[0] === undefined ? {} : { toast: toasts[0] }) };
}
/** The lead's rows (the quest runtime's `leadPage` and `lead`) and its decision effects as the `stag` step's guide, its
 *  body the declared species `species` (whose kind is the lead page's actor kind). */
export function stagGuide(species: string, page: { readonly quest: string; readonly actor: { readonly kind: string; readonly variant: string }; readonly path: readonly (readonly number[])[];
  readonly motion: StagGuideRow['motion']; readonly sound: string },
walk: { readonly first: number; readonly near: number; readonly past: number; readonly trot: number; readonly gone: number; readonly nightAbove: number },
effects: { readonly appear: readonly unknown[]; readonly done: readonly unknown[] }): StagGuideRow {
  // the page reads a guide's night as its sky's night past half: the lead's own gate
  if (walk.nightAbove !== 0.5) throw new Error('The stag lead\'s night gate is no longer the sky\'s night past half');
  const path = page.path.map((point): [number, number] => { const [x, z] = point; if (point.length !== 2 || x === undefined || z === undefined) throw new Error('A lead point is x, z'); return [x, z]; });
  return { id: STAG_GUIDE, quest: page.quest, step: 'stag', when: { world: { night: true } }, species, variant: page.actor.variant, path,
    first: walk.first, near: walk.near, past: walk.past, trot: walk.trot, gone: walk.gone, motion: page.motion, sound: page.sound,
    appear: guideMoment(effects.appear), done: guideMoment(effects.done) };
}
