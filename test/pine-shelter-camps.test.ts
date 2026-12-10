// HOST-AUDIT HA15: the forest's rain shelter as its own decision row (behaviour/shelterRain.as over the baked homes and
// spots in behaviour/shelterSpots.as, generators/shelterRows.ts) in place of the engine's herd shelter program. Always:
// the spots file is the generator's and each spot is the old program's pick from its herd's home. With an engine
// whose decision rows speak to camps (WS_CAMP_ENGINE names its checkout, and that checkout's out/ holds the forest's
// built product, and whose native assembly hands a shard-bound row with no actors to the declared host rather than the
// plan's keeper), the old room (the shipped rows, the old program) and the camped room (the herds as camps with no
// shelter of their own, this row in sim/scripts) play the same rain beat side by side.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from 'vitest';
import look from '../src/data/populationShelter.json' with { type: 'json' };
import { SHELTER_ROWS_WIRED, SHELTER_SPOTS_SOURCE, shelterHerds, shelterSpot, shelterSpotsSource, shelterTrees } from '../src/generators/shelterRows';
import { runShelterBeat } from './fixtures/shelterBeat';
import { CONTRACTS_IN_LIFE } from '../src/generators/lifeContracts';

const SPOTS = path.join('src', SHELTER_SPOTS_SOURCE);

test('the baked shelter spots are the generator\'s, each the old program\'s pick from its herd\'s home', () => {
  const herds = shelterHerds(), big = shelterTrees();
  if (process.env['WS_WRITE_SHELTER'] === '1') writeFileSync(SPOTS, shelterSpotsSource(herds));
  expect(readFileSync(SPOTS, 'utf8'), 'regenerate with WS_WRITE_SHELTER=1').toBe(shelterSpotsSource(herds));
  expect(herds.length, 'every deer, elk and boar herd').toBe(50);
  expect(SHELTER_ROWS_WIRED, 'on with the camps, in the module the contract guest gives up folding into life (format SCRIPT_LIMITS.instances 9)').toBe(CONTRACTS_IN_LIFE);
  for (const herd of herds) {
    expect(herd.spot, herd.camp).toEqual(shelterSpot(big, herd.home));
    if (herd.spot !== null) expect(Math.hypot(herd.spot[0] - herd.home[0], herd.spot[1] - herd.home[1]), herd.camp).toBeLessThanOrEqual(look.reach + 8);
  }
});

const engine = process.env['WS_CAMP_ENGINE'];
test.skipIf(engine === undefined)('the shelter row plays the old herd shelter\'s rain beat', async () => {
  const git = (...args: string[]): string => execFileSync('git', ['-C', engine ?? '', ...args], { encoding: 'utf8' }).trim();
  console.log(`engine ${String(engine)} ${git('rev-parse', '--short', 'HEAD')} diff: ${git('diff', '--stat').split('\n').at(-1) ?? ''}`);
  const beat = await runShelterBeat(engine ?? '');
  const out = process.env['WS_SHELTER_OUT'];
  if (out !== undefined) writeFileSync(out, JSON.stringify({ engine: `${git('rev-parse', '--short', 'HEAD')} diff: ${git('diff', '--stat').split('\n').at(-1) ?? ''}`, old: process.env['WS_SHELTER_OLD'] ?? 'engine out', new: process.env['WS_SHELTER_NEW'] ?? 'graft', beat }, null, 1));
  for (const room of [beat.old, beat.camped]) {
    // through the rain every member stands in under a big tree (the spot's 2.2 m clearance plus its 3.5 m wander)
    expect(Math.max(...room.underTrees), `${room.name} ${room.underTrees.join(' ')}`).toBeLessThan(look.clear + look.spotR);
    // a struck sheltering deer bolts and runs
    expect(room.fled, room.name).toBeGreaterThan(4);
    // after the rain every member comes inside the home hold within the minute
    expect(Math.max(...room.homeNearest), `${room.name} ${room.homeNearest.join(' ')}`).toBeLessThan(look.homeR);
  }
  // across the forest the camps go where the old herds went: under their trees, home after, and under them again (the
  // mean gap over the herds each room simulates; the old program's second spot is picked from wherever its herd stood)
  expect(beat.camped.forest.awake).toEqual(beat.old.forest.awake);
  const mean = (values: number[]): number => { const awake = values.filter((_, i) => beat.old.forest.awake[i]); return awake.reduce((sum, gap) => sum + gap, 0) / awake.length; };
  for (const phase of ['rain', 'home', 'again'] as const) expect(mean(beat.camped.forest[phase]), phase).toBeLessThanOrEqual(mean(beat.old.forest[phase]) + 1);
}, 600_000);
