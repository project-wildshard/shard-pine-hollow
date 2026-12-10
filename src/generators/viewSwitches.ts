/**
 * HOST-AUDIT HA16, at the format pin: the switches that move Pine's page views off the engine's old hosts onto its own
 * view programs. Each reproduces the build before it when off. Proven on (all four) against engine eef2a69d6 and format
 * 0.109; shipped off where the piece is one fix short.
 *
 * - `PAGE_LIFE_VIEWS`: the wildlife and skinning view programs (behaviour/wildlife.as, skinning.as) in place of
 *   `page.life` (and `actors/page-life.json` and the ambient return projection only it ran). The old host also roamed
 *   the hares and ran the skinning beat: flip it with the camp half's `HARES_CREATURES` and the species' `harvestTime`
 *   rows, or the hares go and a harvest is instant.
 * - `HARE_VIEWS`: the hare view program (behaviour/hareViews.as), which hides a shot camp hare. Its pool is empty until
 *   the hare species stands (`HARES_CREATURES`).
 * - `VIEW_SOUNDS_ROUTED`: the view programs' sounds (the birds' calls, the cuts) as audio-bus cue routes, each playing its
 *   bank shot at the record's point and gain, as page life played it. The held page's voice owner is named `sfx` so one
 *   set of voice bindings binds on both the held router and the page's audio router.
 * - `QUEST_VIEWS_WIRED`: the quest views program (behaviour/questViews.as: the wheel, the pool's look, the trickle), the
 *   hollow log's region trigger, the creek's driven pool level and the attached pool scene (`POOL_ATTACHED`) in place of
 *   `quest.views` (and `quests/forest-story.json`).
 */
/** Off: one fix short. Without the engine's audio-bus router on a runtime page (tmp/ha-pine/views-engine-audio.patch) the
 *  birds and cuts are silent; and it needs the camp half's hares and harvestTime rows. */
export const PAGE_LIFE_VIEWS = false;
/** Off until the hare species stands: flip with the camp half's hares.ts `HARES_CREATURES`. */
export const HARE_VIEWS = false;
/** With the modules that sound them. */
export const VIEW_SOUNDS_ROUTED: boolean = PAGE_LIFE_VIEWS;
/** Off: quest.views also steps the chapter lead (the Ghost Stag the `stag` step follows), the lead and spawn puffs and
 *  the journal achievement, none of which has a generic home yet. */
export const QUEST_VIEWS_WIRED = false;
