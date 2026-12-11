// HOST-AUDIT HA15 (lane w2-tail-pd): the Imperial Bull's rivals stand unranked, as Pine authored them. r25 made them points
// of the bull's elite camp, whose rank is every point's: 1040 and 800 health and 27 a blow, where r21's roster made them
// ordinary bulls (260 and 200, 18). The play proof is `test/w1-proof/compare.mjs rivals` (w2-camp-stream.sh).
import { describe, expect, test } from 'vitest';
import type { Camp } from '@wildshard/format/population';
import { spawnGroupCamps } from '@wildshard/sdk/hostRows';
import { PINE_DECLARED_SPAWNS, PINE_ELITE_SPAWNS, PINE_KING_SPAWN, PINE_KING_THRALLS, PINE_NIGHT_SPAWNS, pageSeed } from '../src/generators/declaredRoster';
import { ELITE_FEATURE_ROWS } from '../src/generators/eliteFeatureRows';
import { NIGHT_SPAWN } from '../src/generators/nightSpawn';
import { RIVAL_CAMP, unrankedRivals } from '../src/generators/eliteRivals';

const spawns = [...PINE_DECLARED_SPAWNS, ...PINE_ELITE_SPAWNS, ...PINE_NIGHT_SPAWNS, PINE_KING_SPAWN, ...PINE_KING_THRALLS];
const grouped = spawnGroupCamps(spawns, { scripts: [NIGHT_SPAWN, ...ELITE_FEATURE_ROWS.fights.map(fight => fight.program)] });
const camped = unrankedRivals(grouped.camps, grouped.spawns, spawns);
const camp = camped.camps.find(row => row.id === RIVAL_CAMP) as Camp;

describe("the Imperial Bull's rivals are unranked (w2-tail-pd)", () => {
  test("the bull's camp holds its two rivals alone, on no rank, at r21's scales and seeds", () => {
    expect(camp.rank).toBeUndefined();
    expect(camp.points?.map(point => [point.id, point.variant, point.scale, point.seed])).toEqual([
      [`${RIVAL_CAMP}.rival0`, 'big-bull', 1.25, pageSeed(0.9088788048829883)],
      [`${RIVAL_CAMP}.rival1`, 'bull', 1.0828197829425334, pageSeed(0.9129394441843033)],
    ]);
    expect(camp.count).toEqual({ min: 2, max: 2 });
  });

  test('the bull is its own declared row in the group, on rank elite, first of the rows', () => {
    const bull = PINE_ELITE_SPAWNS.find(row => row.group === RIVAL_CAMP);
    expect(bull?.rank).toBe('elite');
    expect(camped.spawns[0]).toBe(bull);
    expect(camped.spawns.filter(row => row.group === RIVAL_CAMP)).toHaveLength(1);
  });

  test('every other camp is as spawnGroupCamps made it, the other elites still on rank elite', () => {
    expect(camped.camps.filter(row => row.id !== RIVAL_CAMP)).toEqual(grouped.camps.filter(row => row.id !== RIVAL_CAMP));
    for (const id of ['pine.elite.ironhide', 'pine.elite.ghost-stag', 'pine.elite.blackpaw'])
      expect(camped.camps.find(row => row.id === id)?.rank).toBe('elite');
  });
});
