import type { Brain } from '@wildshard/format/encounterBrain';
import type { Shardfile } from '@wildshard/format/shardSchema';
import identity from '../data/identity.json' with { type: 'json' };
import { PINE_KING_ENCOUNTER } from './declaredRoster';
import { haPort } from './haPorts';
import { kingBrain, kingLane, type KingLawInputs } from './kingLaw';
import { kingSharing } from './kingLife';
import { CONTRACTS_IN_LIFE, lifeContractsGuest } from './lifeContracts';
import { returnGuest } from './returnPrograms';
import { NATIVE_VIEW } from './nativeView';
import { pinePhysicsOwners } from './physics';
import { PINE_LANES, PINE_STRIKES } from './strikes';
import type { StrikeData } from '@wildshard/sdk/species';

/**
 * HOST-AUDIT HA18 (lane pine-boss-2, WS_HA_PORTS `boss`): the Antler King's brain as Pine writes it: his encounter row
 * carries the brain (`kingBrain` over his roaming row and the level's seed), and kingLife.ts folds his law into Pine's
 * life module over the numbers here (his roaming row, his weak point's radius, his and his thralls' lane rows).
 */
export function pineKingLawInputs(): KingLawInputs {
  const row = NATIVE_VIEW.BOSS_ENCOUNTER, lane = (id: string) => {
    const data = [PINE_LANES.king, PINE_LANES.thrall].find(strike => strike.id === id);
    if (data === undefined) throw new Error(`The Antler King has no lane ${id}`);
    return kingLane(data);
  };
  return { row, weak: pinePhysicsOwners().kingHit.radius, lanes: { boss: lane(row.lanes.boss), add: lane(row.lanes.add) } };
}

/** The King's brain row, sharing Pine's life module (kingLife.ts). */
export function pineKingBrain(): Brain {
  return kingSharing(kingBrain(NATIVE_VIEW.BOSS_ENCOUNTER, identity.seed), (CONTRACTS_IN_LIFE ? lifeContractsGuest() : returnGuest('life')).row);
}

/** The King's encounter row: with his brain when `boss` is on. */
export function pineKingEncounter(): Shardfile['encounters'][number] {
  return haPort('boss') ? { ...PINE_KING_ENCOUNTER, brain: pineKingBrain() } : PINE_KING_ENCOUNTER;
}

type ShardStrike = Shardfile['rows']['strikes'][number];
/** A strike row as the shard's own rows hold one (a constant weight, a reach for its range, a lane's speed). */
function shardStrike(data: StrikeData): ShardStrike {
  const { shape } = data, reach = shape.kind === 'ring' ? shape.outer : shape.kind === 'lane' || shape.kind === 'wedge' ? shape.length : shape.radius;
  if (data.weight.kind !== 'constant') throw new Error(`The Antler King's strike ${data.id} weighs by distance`);
  // the rows' shapes are stricter than `actors/strikes`' (the engine reads those): a ring starts at 0 at most inward, a
  // lead lane (length 0, it runs to its target) takes its range
  const own: ShardStrike['shape'] = shape.kind === 'arc' ? { kind: 'arc', radius: shape.radius, halfAngle: shape.halfAngle } : shape.kind === 'point' ? { kind: 'point', radius: shape.radius }
    : shape.kind === 'ring' ? { kind: 'ring', inner: Math.max(0, shape.inner), outer: shape.outer } : shape.kind === 'lane' ? { kind: 'lane', length: Math.max(shape.length, data.range ?? shape.width), width: shape.width } : shape;
  return { id: data.id, shape: own, windup: data.windup, active: data.active, recover: data.recover, cooldown: data.cooldown, range: data.range ?? reach,
    damage: data.damage, tags: [...data.tags], weight: data.weight.value, speed: data.motion?.speed ?? 0,
    ...data.motion?.overshoot === undefined ? {} : { overshoot: data.motion.overshoot }, ...data.units === undefined ? {} : { units: data.units } };
}

/** With `boss` on, the shard's strike rows also hold the five its brain names (the shard file's own rules check a brain's
 *  strikes against its rows, as Nalati's King's are); the engine still resolves them from `actors/strikes`. */
export function pineKingStrikeRows(strikes: readonly ShardStrike[]): { strikes?: ShardStrike[] } {
  if (!haPort('boss')) return {};
  const own = [PINE_STRIKES.sweep, PINE_STRIKES.roots, PINE_STRIKES.lantern, PINE_LANES.king, PINE_LANES.thrall];
  return { strikes: [...strikes, ...own.filter(row => !strikes.some(kept => kept.id === row.id)).map(shardStrike)] };
}
