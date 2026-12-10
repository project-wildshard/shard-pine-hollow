# The herds on camps: prep on engine main, not landed

HOST-AUDIT HA15, lane ha-sdk. The port is `tmp/pine-camps-shelter.patch`: the draft `tmp/pine-camps.patch`
(`spawnGroupCamps` turns the herds and the four elites into camps, a point per body), plus `generators/shelterCamps.ts`.
That file gives the deer, elk and boar camps the old herd shelter's rows as a camp shelter (rain from `wet` 0.3,
`reach` 90, spread `spotR` 3.5) and makes every big tree (`bigTree` 20 and up, 435 trunks) a `world/tags` `crown`
point. It's the same move engine's camp-port-pine-shelter test makes. I built and played it in a scratch clone
(`tmp/ha-sdk-camps/`) installed on engine ring3/2928a5568, which has the goal-based shelter and the camp skin rigs.
The old rows were built there too.

## What holds

- **Proof tape plus a 1200-tick walk:** the same 164 bodies, no blows either side, and every body in the same place
  until tick 78. After that the herds' wander parts by up to 7.6 m. That is engine's own bar for Pine (camp-port-pine:
  "bodies first part" after tick 60). The elites' rivals are camp points parked under the world, and their brains draw
  on the shared ai stream, which the rows build's roster never did. If engine skipped a parked body's brain, the walk
  could match tick for tick, as Driftwood's does.
- **Herd fights, standing 3 m off for 1500 ticks:** a boar herd and an elite land the same blows on the same ticks.
  An elk herd lands none either side. A bear herd matches for 11 blows, then drifts with the wander (50 blows old,
  43 new).

## What doesn't, yet

- **Format 0.101 refuses the shelter band:** "camp pine.herd.0 shelter: weather channel rain is not declared". Pine's
  sky is a weather program row, and the format only counted a states row's channels. Fixed on shard-format main
  (31268792, a program row declares the built-in five). Pine gets it once engine and the sdk pin a format that
  carries it. Until then the scratch build skips the band (`PINE_NO_SHELTER=1`), and the compare adds it in memory.
- **The rain beat** (`compare.mjs rain`, herd 29, as the engine test plays it):
  - Old: through two minutes of rain the herd stands 1.8 to 4.2 m from a big trunk. A blow sends the struck deer
    6.4 m in 3 s. A minute after the rain the herd is 4.4 m from home.
  - Camps: the herd gets in under trees (3.2 to 4.8 m). But the struck deer flees on the spot (0.1 m in 3 s), and
    after the rain the herd ends 15.8 m from home, farther out than it stood under the trees (10.9 m).
  - So the beat fails on flee and on the walk home. Grafting the camps onto the old build's bytes gives the same
    numbers, so it isn't the build.
  - Engine's test asserts both on its own product. I couldn't run it here: the engine checkout's `out/pine-hollow` is
    stale and won't load. That needs a look on engine's side.
- **Pine's own shelter tuning in WASM v2 rows** (which tree by height 0.8 and cover 12, rain on 0.3 / off 0.05, the
  90 s home hold, the 2.2 m trunk gap, the herd centre, the saved shelter) has nothing to write to. A decision row's
  commands (move, strike, field, ...) can't set a camp's place or a body's wander goal. That needs an F and E step,
  a goal command or a camp-place hook, before Pine can carry the rules itself. The stuck flee may be rule 4: the camp
  centres its goal on the trunk, where the old program kept 2.2 m off it.

Nothing is committed to `src/` and nothing is uploaded. The port lands once the format fix is pinned, the rain beat
holds, and v0.1.135 is live on both channels.
