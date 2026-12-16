// HOST-AUDIT HA18, HA15 (lane pine-elites-4, WS_HA_PORTS `elites`): Pine's four elite laws folded into one module,
// `pine.elites` (pineElites.ts). The AS law is the engine's fixture byte for byte; with a format that knows 0.118's
// `script` piece (the scratch toolchain until an sdk ships it), the generated rows and the brains are the engine's own
// (engine plan/pine-elites-3 c28d4a8a6, test/helpers/scriptElitesFold.ts over the pinned r37's params), and the four
// encounter rows pass the format. The play proof is `test/w1-proof/w3-ports.sh elites` and the engine's product test.
// oxlint-disable-next-line import/no-nodejs-modules -- the law's bytes are a source file.
import { createHash } from 'node:crypto';
// oxlint-disable-next-line import/no-nodejs-modules -- the law's bytes are a source file.
import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { safeParse } from 'valibot';
import { EncountersSchema } from '@wildshard/format/encounters';
import { EncounterEliteSchema } from '@wildshard/format/eliteFeature';
import { haPort } from '../src/generators/haPorts';
import { pineEliteEncounters, pineEliteFeature, pineElitesRowsSource, pineElitesShared, pineElitesSharedRow, pinePageElites } from '../src/generators/pineElites';

const sha = (text: string): string => createHash('sha256').update(text).digest('hex');
/** The engine's fixture `test/fixtures/encounter-brain/scriptElitesFold.as` at c28d4a8a6. */
const ENGINE_LAW = '9381992cea2fc7ef0f7e933739f710ec003df2f836d6b6c8caa38927ca84ef07';
/** The engine's `pineElitesRowsSource(pinned r37 params)` and `pineElitesShared().brains` (JSON) at c28d4a8a6. */
const ENGINE_ROWS = '520cc9bd1000ba27c7979235cd4214dcf029023e14ad6d09a9a0e834b67f34a1';
const ENGINE_BRAINS = '3ce325065ef567b1c50a892165cbb91496601e1f614c8ee9d1fcd29fa6dabddc';
// lane zone-on: the elite piece carries its fight's `program` from format 0.119 (pine-elites-5's home); int-0118 knows
// `script.self` but refuses `elite.program`, so the four encounters pass the format only on 0.119.
const knows119 = 'program' in (EncounterEliteSchema as unknown as { readonly entries: object }).entries;

afterEach(() => { vi.unstubAllEnvs(); });

// lane f114-zones: `elites` is in ON (sdk 0.10.16, format 0.119.1), so a build that names no switch writes the fold;
// the off half went, as pine-ship's `boss` did.
test('elites is on: four elite encounters, the shared row, no elites file', () => {
  expect(haPort('elites')).toBe(true);
  expect(pineEliteEncounters()).toHaveLength(4);
  // on: the shared row, and the pages name no elites file
  expect(pineElitesSharedRow()).toBeDefined();
  expect(pinePageElites()).toEqual({});
});

test('the fold\'s law is the engine\'s, byte for byte', () => {
  expect(sha(readFileSync('src/elites/pineElites.as', 'utf8'))).toBe(ENGINE_LAW);
});

test.skipIf(!knows119)('on (format 0.119): the rows and brains are the engine\'s, and the four encounters pass the format', () => {
  vi.stubEnv('WS_HA_PORTS', 'elites');
  expect(sha(pineElitesRowsSource())).toBe(ENGINE_ROWS);
  expect(sha(JSON.stringify(pineElitesShared().brains))).toBe(ENGINE_BRAINS);
  const rows = pineEliteEncounters();
  // each encounter's entity is its fight's id (in the fights' order, lane pine-elites-5), as the engine's productEliteBrains matches it; the roster ids stand
  expect(rows.map(row => [row.id, row.entity, row.kind, row.brain.program])).toEqual(['ironhide', 'ghost-stag', 'blackpaw', 'imperial-bull']
    .map(id => [`pine.elite.${id}`, id, 'elite', 'pine.elites']));
  expect(rows.every(row => row.brain.elite && row.brain.script.bank === 'guest' && row.brain.views[0] === 'strike')).toBe(true);
  const parsed = safeParse(EncountersSchema, rows);
  expect(parsed.issues?.map(issue => issue.message) ?? []).toEqual([]);
});

/** Whether Pine's format knows 0.119's elites home (`eliteFeatureOf`). */
const eliteHome = (await import('@wildshard/format/eliteFeature') as { eliteFeatureOf?: (shard: unknown) => unknown }).eliteFeatureOf;

test.skipIf(eliteHome === undefined)('on (format 0.119, lane pine-elites-5): the encounters and the elites row are actors/elites.json\'s rows', () => {
  vi.stubEnv('WS_HA_PORTS', 'elites');
  const { bounds: _bounds, ...file } = pineEliteFeature();
  expect(eliteHome?.({ elites: pineElitesSharedRow(), encounters: pineEliteEncounters() })).toEqual(JSON.parse(JSON.stringify(file)));
  // the pages name no elites file: the shard's row is the home
  expect(pinePageElites()).toEqual({});
});
