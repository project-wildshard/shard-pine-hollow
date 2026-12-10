# HA16: the skinning beat as Pine's own view module

HOST-AUDIT HA16's last page-life piece with a camera in it. The coordinator's call (decision 1): two generic engine
primitives, then Pine's beat on top. The engine now has a **timed harvest** (a species' `harvestTime`: `seconds`,
`tool`, `keep`; the hold stows the weapon, poses the shard's held tool, sounds the kneeling step and gives the drops at
the end) and a **`harvest` page value** for view modules (active, elapsed, seconds, the body's x, y, z, count). What is
left is Pine's: `src/behaviour/skinning.as` with its rows (`src/generators/skinningViews.ts`) carries the kneel and the
two cuts.

- **What it moves.** The camera down 0.55 m and tipped toward the carcass (at most 0.6 rad) under the beat's envelope,
  the two cuts' sounds (skinCut-a, then -b, unplaced, gain 0.85) and their camera kicks. The engine's CameraFX spring is
  linear, so the module springs its own kick beside it (K 190, damping 15, 120 Hz substeps) and the camera moves as the
  old kick moved it. The old tip read a camera that already held the kick's spring (the effects step in the player
  phase, before page life), so the module reads the lent pitch plus its own spring, integrated before the frame's kick.
- **The proof** (`test/pine-skinning-view.test.ts`): 1,400 uneven frames (jitter, a 144 Hz stretch, 0.12 s hitches), a
  moving, looking player, five holds (one started again mid-hold), the module through a view lane beside page life's
  `updateBeat` transcribed line for line and kicking the engine's own `CameraFX`. Pitch, height and roll agree to
  1.7e-16 every frame; the nine cuts heard are the same cues, gains and frames. It needs the HA16 lane (sound records):
  `WS_VIEW_LANE` names one until the installed engine has it, else it skips, as the birds' proof does.
- **The knife.** Its pose program read the beat's kneel, rise and cut times as observations; the engine's timed hold
  lends only the hold's clock and length, so those four reads are now constants (the beat row's own values, pinned by a
  test). The old host still passes them, unread: the knife poses the same on either engine.
- **Known differences.** The kneeling step's surface is the ground's own (the engine's step surface), not a fixed
  "litter". Under a hit-stop the module's spring steps on the frame's dt where CameraFX steps on the real one.
- **Held for the format pin.** Species `harvestTime` rows and the view row (format 0.107: `harvestTime`), audio routing
  rows for the cut cues, and the carcass's dim and fade (the ravens' module, a sibling lane today). Nothing is wired:
  the plan still ships `page.life`.
