// HOST-AUDIT HA15 (lane w2-tail-pd): the imperial bull's two rivals are unranked, as Pine authored them (eliteFeatureRows:
// "a rival is unranked"). `spawnGroupCamps` made them points of the bull's elite camp, and a camp's rank is every point's,
// so on r25 they stood elite: 4x the health (260 and 200 became 1040 and 800), 1.5x the blow (18 became 27), scale 1.2.
// A camp point can't say a rank of its own, so the rank leaves the camp: the camp keeps its id (a camp's bodies are its
// spawn group, which the fight's program borrows) and holds the rivals alone, unranked, out of the world until the program
// calls them (a camp body out of the world draws from its own stream, so the world rolls as if they weren't there); the
// bull stands as its own declared row in that group on rank elite, the row it was before camps (PINE_ELITE_SPAWNS),
// first of the rows, so it steps where it did. Each rival keeps the scale and seed the roster gave it on r21's first call.
import type { Camp } from '@wildshard/format/population';
import { pageSeed } from './declaredRoster';

interface Spawn { id: string; group?: string }

const RIVALS: Readonly<Record<string, { scale: number; seed: number }>> = {
  rival0: { scale: 1.25, seed: pageSeed(0.9088788048829883) },
  rival1: { scale: 1.0828197829425334, seed: pageSeed(0.9129394441843033) },
};
export const RIVAL_CAMP = 'pine.elite.imperial-bull';

/** The bull's camp as its rivals alone, unranked, and the bull's own row (from `authored`) first of `spawns`. */
export function unrankedRivals<S extends Spawn>(camps: readonly Camp[], spawns: readonly S[], authored: readonly S[]): { camps: Camp[]; spawns: S[] } {
  const camp = camps.find(row => row.id === RIVAL_CAMP);
  if (camp === undefined) return { camps: [...camps], spawns: [...spawns] };
  const points = camp.points ?? [], rivals = points.filter(point => point.id?.startsWith(`${RIVAL_CAMP}.rival`) === true);
  const mains = points.filter(point => !rivals.includes(point));
  const bull = authored.find(row => row.group === RIVAL_CAMP && row.id === mains[0]?.id);
  if (rivals.length !== 2 || mains.length !== 1 || bull === undefined) throw new Error(`The imperial bull's camp holds ${String(mains.length)} mains and ${String(rivals.length)} rivals, not 1 and 2`);
  const { rank: _rank, ...unranked } = camp;
  const kept = rivals.map(point => {
    const drawn = RIVALS[(point.id ?? '').slice(RIVAL_CAMP.length + 1)];
    if (drawn === undefined) throw new Error(`Unknown rival ${point.id ?? ''}`);
    return Object.assign(structuredClone(point), { scale: drawn.scale, seed: drawn.seed });
  });
  const rivalCamp = { ...unranked, points: kept, count: { min: kept.length, max: kept.length } } as Camp;
  return { camps: camps.map(row => row === camp ? rivalCamp : row), spawns: [bull, ...spawns] };
}
