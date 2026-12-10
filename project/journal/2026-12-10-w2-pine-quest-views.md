# HOST-AUDIT Wave 2: quest.views goes (lane w2-pine)

> Written by: Claude (w2-pine). State: held on `plan/w2-pine` for the Wave 2 window: it needs format 0.110 (quest
> `guides`, achievement `compendium`, view `puffs`) and engine `plan/w2-pine` (quest guides, page moments).

Wave 1 left `QUEST_VIEWS_WIRED` off. `quest.views` still did three things that had no generic home: it stepped the
Ghost Stag lead, it burst the lead's and the night spawns' puffs, and it counted the journal achievement. Each one now
has a home:

- The lead is the `stag` step's guide, a `quests/quests` `guides` row (questViewRows.ts `stagGuide`). It takes its walk
  from data/questLead.json, its actor, motion and sound from the lead page, and its appear and done from the chapter
  decision's `leadAppear` and `leadDone` effects. Its gate is the step plus `world.night`: the page reads that as the
  sky's night past half, which is the lead's own `nightAbove` (the build refuses if that number moves).
- The puffs belong to behaviour/questViews.as. The module has two puff pools (`lead`, `spawn`) and reads two page moment
  arrays: the guide's and the quest spawn owner's. It runs `DomePuffs` update-then-burst, number for number. That
  includes the stale `uAlpha`/`uTime` on a burst frame and the round-robin next sphere.
- The journal is the `journal` achievement's `compendium` row (`pine.journal`, reached `seen`), counted once.

What proves it (test/pine-quest-guides.test.ts, on engine `plan/w2-pine` ac12eefe7, format `plan/w2-format-pine` f990ad65):

- stag.as, compiled into the life guest and run through the engine's return program, matches the engine's
  `guideStep` over the guide row on all 60,000 decisions of 120 random dusk walks. Every event came up: 607 stands,
  432 stands-again, 520 fades, 570 cancels and 6 dones.
- The module's puffs match `DomePuffs` fed the same moments for 7,200 frames: 619 bursts and 20,156 shown sphere-frames.
  Visibility, uAlpha and uTime match exactly, and the radius exactly at f32. The worst place is 3.8e-6 m, one f32 step,
  because the moment arrays are f32.
- The built product (valid, 1158 files) drops `quest.views` and carries the guide, the journal's `compendium` and the
  module's puff pools. The engine's guide, compendium and puff readers read it.

Differences from the old host:

- The journal now counts on the frame the journal fills, not on the next half-second poll.
- A perf lap no longer pauses the spawn puffs.
