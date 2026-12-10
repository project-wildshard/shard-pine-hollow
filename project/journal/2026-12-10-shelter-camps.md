# Rain shelter as Pine's own decision row (HA15)

HOST-AUDIT, ha-pine lane, work item 4. The engine's herd shelter program (population.shelter over
behaviour/shelter.as, populationShelter.json, physicsRows.shelterTrees) is now Pine's own WASM v2 row:
`behaviour/shelterRain.as`, with its generator and row in `generators/shelterRows.ts`. It is **not wired**
(`SHELTER_ROWS_WIRED = false`). It waits for the format 0.106 pin and the camps port.

- One shard-bound row at 10 Hz. It reads rain with `weatherChannel(1)` and keeps the old step: one clock for all
  herds, sampled every 0.1 s on the sim's sixtieths; wet 0.3, dry 0.05, a 90 s home hold, and mid-band rain holds the
  clock. Through a shower, `camp.goal` sends each herd to its spot with r 3.5. After it, the goal is home with r 10
  until the hold runs out, then r 0 lets go. While it rains, any budget left over re-stands centres round-robin with
  `camp.centre`. At most 32 commands per call (the DecisionHost pool).
- Homes and spots are baked into `behaviour/shelterSpots.as`; a test pins that file to the generator. A row cannot
  read a camp's centre: no 0.106 read gives a group's mean. So a herd's home is its spawn mean, and its spot is the
  old pick from there: the score -(d - 0.8h - 12c) over big trees within 90 m, placed 2.2 m off the trunk. The old
  program picked from wherever the herd stood when the shower started. My first cut baked "chains" (spot of spot)
  and that was wrong: the herd centre is recomputed every tick as its bodies' mean, so it never stays on the spot.
- Engine gap found: on a shard with a runtime plan, `assemblyKeeper` gives every actorless row to the plan's keeper.
  The keeper only runs rows its brains name, so a shard-bound row never runs. The proof patched that in engine scratch
  only (`ids.length === 0 && !('shard' in binding)`); this is held for the engine lane.
- SDK glue gap: sdk 0.10.5's v2 glue has no `campGoal`, `campCentre` or `weatherChannel`. The proof fixture splices
  the three methods in (ops 29, 30, read 31) and builds registries from `countedShard`, because camps stand as spawn
  rows.
- Proof (`WS_CAMP_ENGINE=<engine>` runs `test/pine-shelter-camps.test.ts`), old room vs camped room, same seed.
  Herd 29 under its trees: old 2.19–3.79 m, new 1.76–3.10 m. Struck deer fled in 3 s: old 7.03 m, new 7.19 m.
  Nearest home within the minute: old 0.64–5.84 m, new 0.26–2.92 m. Over the 20 herds the room simulates, mean
  centre gap: rain 2.82 → 2.36, home 4.76 → 4.22, second shower 3.79 → 2.81.
