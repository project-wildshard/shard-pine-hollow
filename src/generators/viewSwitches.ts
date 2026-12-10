/**
 * HOST-AUDIT HA16, at the format pin: the switches that move Pine's page views off the engine's old hosts onto its own
 * view programs. Each reproduces the build before it when off. Proven on (all four) against engine eef2a69d6 and format
 * 0.109; shipped off where the piece is one fix short.
 *
 * - `PAGE_LIFE_VIEWS`: the wildlife and skinning view programs (behaviour/wildlife.as, skinning.as) in place of
 *   `page.life` (and `actors/page-life.json` and the ambient return projection only it ran). The old host also roamed
 *   the hares and ran the skinning beat: flip it with the camp half's `HARES_CREATURES` and the species' `harvestTime`
 *   rows, or the hares go and a harvest is instant.
 * - `HARE_VIEWS`: the hare view program (behaviour/hareViews.as), which hides a shot camp hare. It follows
 *   `HARES_CREATURES` (hares.ts): its pool is empty until the hare species stands.
 * - `VIEW_SOUNDS_ROUTED`: the view programs' sounds (the birds' calls, the cuts) as audio-bus cue routes, each playing its
 *   bank shot at the record's point and gain, as page life played it. The held page's voice owner is named `sfx` so one
 *   set of voice bindings binds on both the held router and the page's audio router.
 * - `QUEST_VIEWS_WIRED`: the quest views program (behaviour/questViews.as: the wheel, the pool's look, the trickle), the
 *   hollow log's region trigger, the creek's driven pool level and the attached pool scene (`POOL_ATTACHED`) in place of
 *   `quest.views` (and `quests/forest-story.json`). HA19 (Wave 2): with the chapter lead as the `stag` step's guide, the
 *   lead's and the night spawns' puffs as the module's own puff pools, and the journal achievement as a compendium row
 *   (questViewRows.ts, viewPrograms.ts `questViewQuests`).
 */
import { HARES_CREATURES } from './hares';

/** On: engine `plan/w1-engine` (23dcc4feb, `installPageCues`) routes a runtime page's audio-bus cues, so the birds and
 *  cuts sound. Page life also roamed the hares and timed the kneel: they stand again with
 *  `HARES_CREATURES` and `HARVEST_TIME_WIRED`. A cut that page life could not shot fell back to the sword hit; a view
 *  sound has no fallback (every cue is a bank shot). */
export const PAGE_LIFE_VIEWS = true;
/** With the hare species (its camp, look and body files). */
export const HARE_VIEWS: boolean = HARES_CREATURES;
/** With the modules that sound them. */
export const VIEW_SOUNDS_ROUTED: boolean = PAGE_LIFE_VIEWS;
/** Off on engine v0.1.138: format 0.110's guides, compendium achievements and view puffs carry it, but its hollow-log
 *  region trigger is Pine's first, and the engine's decision observer (`decisions.ts` `observe`) asks every region of
 *  every decision actor's place, throwing `Decision world: absent actor` the first step a declared body is not standing
 *  (test/ci/king-declared.test.mjs). It goes on once the observer counts an absent body outside. */
export const QUEST_VIEWS_WIRED = false;
