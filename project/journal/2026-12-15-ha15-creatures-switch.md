# Pine's roster file goes: the `creatures` switch (lane ha15)

Written by: Claude (agent), lane ha15.

Pine kept `actors/roster.json` "until the format has a body scheduler row". It has one: `actors/creatures` `schedule`
(format 0.102). A shard of camps stood no roster bodies from the file, only its `hunt.bands`; the engine skips those
when `schedule` is declared and stands the schedule itself. So the `creatures` switch (off) writes
`schedule: { states: ['sidestep'], scripted: true }` (what the bands said) and drops the roster file.

## Proof (engine 0.1.148, the installed sdk; both builds from this tree, 1m47s each)

- Off against on: the products differ only in `actors/roster.json` (gone) and `sections/actors/creatures.json`
  (`schedule`); every other named file has the same hash.
- `test/w1-proof/w3-ports.sh off on`: tape passes on both; walk 1440 rows, 208 bodies identical; four fights
  (creature 8, 4, 158, 164) 1500 rows each, every blow on the same tick; rain identical; rivals 1000 rows, 22 blows
  identical; old save (tick 900) restores on both, identical over 900 ticks.
- Engine `test/camp-port-elites.test.ts` proved the same on Pine's pin (schedule, no roster file: same bodies and
  blows over 1200 ticks).

Turn it on at Pine's next upload (no reader waits: engine 0.1.148 reads `schedule`). `src/scripts/pine-economy-proof.mjs`
still reads the roster file; it already failed under camps (no roster service stands), so it is not a gate.
Merge order: quest-page's plan branch touches other files; this branch touches only haPorts, shardfile, sourceOutput
and its test, so either order merges clean.
