// HOST-AUDIT HA18 (lane enc-home, switch `encounters`, format 0.120): the Antler King's ground fight host row, written
// as `server/boss`'s one row (off) or as his encounter row's `stand` (on): the same fields either way, so the engine
// stands the same fight. On, his roaming file is at its folder home (`combat/roaming/king.json`).
import { haPort } from './haPorts';
import { POPULATION_ROSTER } from './population';
import { KING_BRAIN, KING_BODY } from './kingDecision';
import { pinePhysicsOwners } from './physics';

/** The King's roaming combat file: its folder home with `encounters` on, else the old exact name. */
export function kingRoamingFile(): string {
  return haPort('encounters') ? 'combat/roaming/king.json' : 'combat/roaming.json';
}
/** The ground fight host's fields: its roaming encounter's read and its binding. */
export interface KingGroundFields { readonly encounter: { readonly file: string; readonly path: readonly string[] }; readonly binding: unknown }
export function kingGroundFields(): KingGroundFields {
  return { encounter: { file: kingRoamingFile(), path: ['projection', 'encounter'] },
    binding: { population: POPULATION_ROSTER.step, decision: KING_BRAIN.data, body: KING_BODY, weakPoint: { radius: pinePhysicsOwners().kingHit.radius }, reward: { inventory: 'pack', grants: [{ item: 'amber-resin', count: 3 }] } } };
}
/** `encounters` on: the King's encounter row's stand; off, none. */
export function kingStand(): { readonly stand?: { readonly kind: 'ground' } & KingGroundFields } {
  return haPort('encounters') ? { stand: { kind: 'ground', ...kingGroundFields() } } : {};
}
