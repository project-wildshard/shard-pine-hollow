# HA16: the quest page's secret, pool and wheel as generic rows

HOST-AUDIT HA16 takes the `quest.views` host (engine `questPageViews`) and its server mirror (engine `nativeSecret`) out
of the engine. Three of its jobs here move to generic rows, proven against the old hosts in
`test/pine-quest-view-rows.test.ts`. The rows are in `src/generators/questViewRows.ts` and the module is
`src/behaviour/questViews.as`. None of it is wired yet: the rows need format 0.105.0 (a trigger's `toast`, a stream's
`drivers`, a state's `when`) and an sdk and engine that carry it.

- **The hollow-log secret.** `life.as` accepted within 2.2 m of the log's middle with the feet within 0.8 m of its
  floor. The middle sits at the floor's height, so that is a 2.2 m disc on the ground and a ±0.8 m height band: a region
  trigger with `when.world.height`, raising `secret:log` on the server for every seat, with the chapter's line as its
  `toast`. Over 48,535 sampled points around the log, the two disagree on none. The `secrets` achievement already counts
  the flag.
- **The pool's level.** The sluice flag lowered a page-only `WaterSurface` transition and published it as the creek's
  live level. The creek's live level now has its own states driver (`lowered` while `open:dam-sluice` holds), on the
  same curve. Through a 22 s walk of the flag (open, closed mid-way, open again), and again from a load with the sluice
  already open, the driven level stays within 2.8 mm of the old surface, the one frame's lag where a move turns. Engine
  main's driver stands at once on load, as `setLowered(flag, true)` did.
- **The wheel and the pool's look.** A small view module samples the errand flag and the pool level (the page's
  `quest.flags` and `water` values) and writes the wheels' speed cell and the two look params. The fade is read back from
  the level on its curve. Through 30 s of the engine's view lane it lands what the quest views set, to 3e-15.

Still with the old host: the two pool meshes (`pool.still`, `pool.trickle`) are drawn by the quest views, and nothing
generic draws a scene mesh in a water-surface look yet. The chapter lead, the quest-spawn puffs and the journal
achievement are HA19's.
