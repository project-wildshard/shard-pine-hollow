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

/** behaviour/questViews.as's constants (its `questViewsData` source). */
export function questViewsDataSource(views: QuestViewLooks, pool: PoolLook): string {
  const f64 = (value: number): string => { if (!Number.isFinite(value)) throw new Error('Invalid quest view constant'); return String(value); };
  return [`export const WHEEL_SPEED: f64 = ${f64(views.wheel.speed)};`, `export const FULL: f64 = ${f64(pool.full)};`,
    `export const LOWERED: f64 = ${f64(pool.lowered)};`, `export const EXPONENT: f64 = ${f64(pool.exponent)};`,
    `export const REVEAL_FROM: f64 = ${f64(pool.reveal[0])};`, `export const REVEAL_TO: f64 = ${f64(pool.reveal[1])};`, ''].join('\n');
}

/** The module's view.program rows: the errand's flag and the pool level sampled, the wheel cell and the two look params
 *  written; it runs in its own update system. */
export interface QuestViewProgramRows {
  readonly system: string; readonly budget: { readonly pages: number; readonly ioBytes: number; readonly fuel: number; readonly targetMs: number };
  readonly samples: readonly { readonly kind: 'value'; readonly source: string; readonly field: string }[];
  readonly channels: readonly ({ readonly kind: 'cell'; readonly cell: string } | { readonly kind: 'look'; readonly look: string; readonly param: string }
    | { readonly kind: 'visible'; readonly object: string })[];
  readonly transforms: readonly never[]; readonly bounds: { readonly translation: number; readonly scale: readonly [number, number]; readonly shear: number };
}
/** the trickle's published id: the pool step's `trickle` part */
export const POOL_TRICKLE = 'pool.trickle';
export function questViewProgram(views: QuestViewLooks, level: string): QuestViewProgramRows {
  return { system: 'pine.quest-views', budget: { pages: 1, ioBytes: 4096, fuel: 100_000, targetMs: 0.5 },
    samples: [{ kind: 'value', source: 'quest.flags', field: views.wheel.flag }, { kind: 'value', source: 'water', field: level }],
    channels: [{ kind: 'cell', cell: 'buildings.wheelSpeed' }, { kind: 'look', look: views.pool.level.look, param: views.pool.level.param },
      { kind: 'look', look: views.pool.fade.look, param: views.pool.fade.param },
      // the trickle, an attached world-scene part (generators/worldScenes.ts `pool`), shown while it shows at all
      { kind: 'visible', object: POOL_TRICKLE }],
    transforms: [], bounds: { translation: 1, scale: [1, 1], shear: 0 } };
}
