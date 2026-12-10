/**
 * HOST-AUDIT HA15: the forest's rain shelter as its own decision row (`behaviour/shelterRain.as`), in place of the
 * engine's herd shelter program (`population.shelter` over `behaviour/shelter.as`). The herds are camps; through a
 * shower each sheltering camp's herd walks in under a big tree and after it walks home, held there a while, then is its
 * own again. The row says so with `camp.goal` and `camp.centre` and reads the sky's rain with `weatherChannel`.
 *
 * The old program picked each shower's tree from where the herd's centre stood when the shower began (the mean of its
 * bodies), and sent it home to that centre after. A row cannot read a camp's centre (format 0.106 has no such read), so
 * each herd's home is its camp's home, the mean of its bodies' places, as it stands before its first shower, and its
 * spot is the old program's pick from there (the score `-(distance - heightBias*height - coverBias*cover)` over the big
 * trees within `reach`, the first best in forest order; the place `tree + (home - tree)/d * (radius + clear)`). Both are
 * baked into `behaviour/shelterSpots.as`; the row keeps only the home hold and its clock: every herd shelters on the
 * same clock, as the old program's did.
 */
import trees from '../data/physicsRows.json' with { type: 'json' };
import look from '../data/populationShelter.json' with { type: 'json' };
import { PINE_DECLARED_SPAWNS } from './declaredRoster';

/** Whether the shipped shardfile carries the row. On with `CAMPS_WIRED` and `CONTRACTS_IN_LIFE`: format's
 *  SCRIPT_LIMITS.instances is 9 (king, night, four elites, life, contracts, clock), so the row takes the module the
 *  contract guest gives up by folding into life. */
export const SHELTER_ROWS_WIRED = true;
/** The row's id, its authored source and the baked spots it imports. */
export const SHELTER_ROW_ID = 'pine.shelter';
export const SHELTER_SOURCE = 'behaviour/shelterRain.as';
export const SHELTER_SPOTS_SOURCE = 'behaviour/shelterSpots.as';
/** Commands a decision call may send (engine DecisionHost's pool). */
export const SHELTER_COMMANDS_PER_CALL = 32;
/** The row's pages (the shard file charges its live and rewind copies to the sim budget). */
export const SHELTER_ROW_PAGES = 1;

type Tree = readonly number[];
/** One sheltering herd: its camp id, the row's alias, its home and its spot (null: no big tree in reach). */
export interface ShelterHerd { readonly camp: string; readonly alias: string; readonly home: readonly [number, number]; readonly spot: readonly [number, number] | null }

/** The big trees, in forest order (the old program's `bigTree` filter). */
export function shelterTrees(): readonly Tree[] {
  return (trees.shelterTrees as Tree[]).filter(tree => (tree[3] ?? 0) >= look.bigTree);
}

/** The spot a herd centred at `c` shelters at, or null with no big tree in reach. */
export function shelterSpot(big: readonly Tree[], c: readonly [number, number]): [number, number] | null {
  let best: Tree | null = null, bestScore = 0;
  for (const tree of big) {
    const [x = 0, z = 0, , height = 0, cover = 0] = tree, distance = Math.hypot(x - c[0], z - c[1]);
    if (distance < 0 || distance > look.reach) continue;
    const score = -(distance - look.heightBias * height - look.coverBias * cover);
    if (best === null || score > bestScore) { best = tree; bestScore = score; }
  }
  if (best === null) return null;
  const [x = 0, z = 0, radius = 0] = best, d = Math.hypot(c[0] - x, c[1] - z) || 1, r = radius + look.clear;
  return [x + (c[0] - x) / d * r, z + (c[1] - z) / d * r];
}

/** Each sheltering herd (deer, elk, boar) in herd order, its home the mean of its bodies' places, and its spot. */
export function shelterHerds(): readonly ShelterHerd[] {
  const big = shelterTrees(), groups = new Map<string, { kind: string; at: [number, number][] }>();
  for (const row of PINE_DECLARED_SPAWNS) {
    if (row.group === undefined) continue;
    const kind = row.species.replace(/^pine\.creature\./u, ''), group = groups.get(row.group) ?? { kind, at: [] };
    group.at.push([row.at[0], row.at[2]]); groups.set(row.group, group);
  }
  return [...groups].filter(([, group]) => look.kinds.includes(group.kind)).map(([camp, group]) => {
    const home: [number, number] = [group.at.reduce((sum, [x]) => sum + x, 0) / group.at.length, group.at.reduce((sum, [, z]) => sum + z, 0) / group.at.length];
    return { camp, alias: camp.replace(/^pine\.herd\./u, 'herd'), home, spot: shelterSpot(big, home) };
  });
}

/** `behaviour/shelterSpots.as`: every herd's camp handle, home and spot, for `shelterRain.as`. */
export function shelterSpotsSource(herds: readonly ShelterHerd[] = shelterHerds()): string {
  const list = (values: readonly number[]): string => values.map(value => Object.is(value, -0) ? '-0.0' : Number.isInteger(value) ? `${String(value)}.0` : String(value)).join(',');
  const column = (name: string, pick: (herd: ShelterHerd) => number): string => `const ${name}: StaticArray<f64> = [${list(herds.map(pick))}];`;
  return [
    '// DO NOT EDIT: written by generators/shelterRows.ts (HOST-AUDIT HA15) for behaviour/shelterRain.as; a test pins it.',
    `import { Spawn } from './generated/${SHELTER_ROW_ID.replaceAll(/[._-]+([A-Za-z0-9])/gu, (_match, next: string) => next.toUpperCase())}';`,
    `export const HERDS: i32 = ${String(herds.length)};`,
    column('HOME_X', herd => herd.home[0]), column('HOME_Z', herd => herd.home[1]),
    // a herd with no big tree in reach shelters nowhere: its spot is its home, unused
    column('SPOT_X', herd => (herd.spot ?? herd.home)[0]), column('SPOT_Z', herd => (herd.spot ?? herd.home)[1]),
    `const SHELTERS: StaticArray<bool> = [${herds.map(herd => String(herd.spot !== null)).join(',')}];`,
    'export function homeX(i: i32): f64 { return unchecked(HOME_X[i]); }',
    'export function homeZ(i: i32): f64 { return unchecked(HOME_Z[i]); }',
    'export function spotX(i: i32): f64 { return unchecked(SPOT_X[i]); }',
    'export function spotZ(i: i32): f64 { return unchecked(SPOT_Z[i]); }',
    'export function shelters(i: i32): bool { return unchecked(SHELTERS[i]); }',
    `export function camp(i: i32): i32 { switch (i) { ${herds.map((herd, i) => `case ${String(i)}: return Spawn.${herd.alias};`).join(' ')} default: return 0; } }`,
    '',
  ].join('\n');
}

/** The row: one shard binding at 10 Hz, every sheltering camp in its spawns, the shower clock in its state. It binds no
 *  actor: the engine must hand a shard row on a shard with a runtime plan to the declared host (today the plan's keeper
 *  takes every actorless row and runs only the rows its brains name). */
export function shelterDecisionRow(herds: readonly ShelterHerd[] = shelterHerds()): Record<string, unknown> {
  const slot = (name: string, type: 'bool' | 'i32' | 'f64', value: number | boolean, min?: number, max?: number): Record<string, unknown> =>
    ({ name, type, default: value, scope: 'binding', ...(min === undefined ? {} : { min }), ...(max === undefined ? {} : { max }) });
  return {
    id: SHELTER_ROW_ID, abi: '2.0', side: 'sim', module: `blobs/wasm/${'0'.repeat(64)}.wasm`, source: SHELTER_SOURCE, binding: { shard: true },
    pages: SHELTER_ROW_PAGES, onFail: 'hold', tick: 10, on: ['start', 'tick'], reads: ['weatherChannel'], commands: ['camp.goal', 'camp.centre'],
    actors: {}, spawns: Object.fromEntries(herds.map(herd => [herd.alias, herd.camp])),
    stateVersion: 1,
    state: [slot('last', 'f64', 0, 0, 2 ** 52), slot('elapsed', 'f64', 0, 0, 1), slot('present', 'bool', false), slot('hold', 'f64', 0, 0, look.homeHold),
      slot('mode', 'i32', 0, 0, 2), slot('next', 'i32', herds.length, 0, herds.length), slot('turn', 'i32', 0, 0, Math.max(0, herds.length - 1))],
    params: { wet: look.wet, dry: look.dry, homeHold: look.homeHold, spotR: look.spotR, homeR: look.homeR, budget: SHELTER_COMMANDS_PER_CALL },
  };
}
