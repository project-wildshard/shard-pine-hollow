# Wave 1: Pine's ports wired, every switch off (lane w1-pine)

HOST-AUDIT Wave 1. Pine's port off its engine hosts is in the build now, each piece behind its own switch, all off:
`CAMPS_WIRED` (shardfile.ts), `SHELTER_ROWS_WIRED`, `HARES_CREATURES`, `TREE_TAGS_WIRED` (treeTags.ts),
`HARVEST_TIME_WIRED` (speciesPorts.ts), `PAGE_LIFE_VIEWS`, `HARE_VIEWS`, `QUEST_VIEWS_WIRED` (viewSwitches.ts, which
also carry `POOL_ATTACHED` and the view sounds' routing). Off, the build is today's to the byte but for the source
hashes. On, they need format 0.109 and an sdk compiled on it, so they flip in the pin commit on `plan/w1-pine`.

Proven in scratch clones linked to engine `plan/w1-engine` (eef2a69d6, clean), shard-format 0.109 main and sharddev main
recompiled against 0.109 (sdk 0.10.5's `build.mjs` bundles format 0.101 and refuses a 0.109 build). Harnesses in
`test/w1-proof/`; each prints the engine sha.

- Tape: 240 ticks, 17.0 m, checkpoint 120 replays exactly, old and new.
- Camps: walk identical to tick 78 then the herds' wander parts (13.7 m widest in 1200 ticks); fights boar 2/2 on the
  same ticks, elk 0/0, bear 50/44, elite 3/3.
- Shelter row grafted on the camps build: herd 29 under trees 1.55-4.00 m (old 2.19-3.79), mean gaps rain 2.32 (2.82),
  home 4.13 (4.76), second shower 3.20 (3.79).
- Hares: within 60 m 0.98/0.91, 95 m 5.00/5.10, bolt 11.94 m both, startles 2/10 (accepted), respawn after 600 s.
- Timed harvest: a shot deer and boar hold 1.517 s, one kneel step on the litter, then the old drops.
- Views: wildlife 12,000 frames worst 7.6e-6, skinning 9 cuts 2.2e-16, quest views 2.6e-15, secret 48,535 points, pool
  2.8 mm; the built plan has the four `view.program` features, the engine admits them, every cue ends in page life's shot.

What keeps the rest off:
- Camps, shelter and hares: format's nine-module cap (`SCRIPT_LIMITS.instances`). Pine ships nine sim modules; the
  shelter row is the tenth and the build refuses. Camps without the row lose the shelter (no host runs it once camps
  stand), and a hare camp beside rows ends the roster. Needs a cap of ten (format) or the row merged into another.
- Page life views: engine `runtimeAudio.ts` installs the audio-bus cue router only with `gameplay.cues`, so view sounds
  are silent on Pine. A generic `else` branch fixes it (handed to the engine lane).
- Quest views: dropping `quest.views` loses the chapter lead, its puffs and the journal emitter (no generic home yet).

## On the branch: everything that proves equal

`plan/w1-pine` turns on camps, the shelter row, the contracts-into-life fold, hares, tree tags, the timed harvest and
the page-life views (with their sounds and the hare view); quest views stay on the old host until Wave 2's guides and
compendium achievements. Proven on engine `plan/w1-engine` f6ee1a60a and sdk `plan/w1-sdk` f4ec599c, both clean:

- With hares off, the walk (1440 rows) and the four fights (boar 2, elk 0, bear 50, ironhide 3 blows, 1500 rows each)
  play tick for tick with the old rows, and the tape replays. The shelter beat on the built product: herd 29 under
  trees 1.76-3.10 m (old 2.19-3.79), the struck deer flees 7.19 m (7.03).
- The fold: 1260 projections signal for signal, a 400-step board run identical (9 claims, 37 draws).
- Hares move the shared ai stream (Wave 2: a camp's own stream), so with them on the proof is 40 seeds: herd distance
  to home 3.52 both, spread 3.47 both, bear blows 34.9 (1.7) vs 34.6 (1.3), bear length 1440 vs 1437 ticks, every mean
  inside 0.32 sd. One seed of 40 has a third boar blow (a herd boar wandering back).
- Views: every cue through the engine's own `installPageCues` ends in page life's shot; the hare pool fills 44/44 and
  a shot hare hides on its frame.

The pin commit bumps to format 0.109.0, engine 0.1.137 and sdk 0.10.7 (not 0.1.136 as 8ff2cab says: v0.1.136 is fix-only on format 0.101; the 0.109 pin ships as v0.1.137), then refreshes the hero and the proof tape.

## The pin commit (for the upload lane, once engine v0.1.137 and sdk 0.10.7 are out)

Merged code 30830a7 proven as one build (`products/w1-30830a7` on engine f6ee1a60a, sdk f4ec599c): tape exact, shelter
beat 4.00/3.09/3.08/1.55 m (old 3.43/3.38/3.79/2.19), hares 5/5, views 5/5, harvest 1.517 s. Steps, in a
`.worktrees/w1-pine` worktree of this branch:

1. **Bump** `package.json`: `@wildshard/{build,cli,dev,kit,sdk,upload}` to 0.10.7 (dependencies and `pnpm.overrides`),
   every `@wildshard/format` to `npm:@wildshard/shard-format@0.109.0` (`kit>@wildshard/shard-format` to `0.109.0`), the
   overrides' `@wildshard/engine` to `0.1.137`. Then `pnpm install` (the lock moves) and `pnpm check`.
2. **Rebuild:** `pnpm build` (no refusal; only the draft warning). The shardfile should match `products/w1-30830a7` but
   for source-identity hashes (`map.json`, `shard.json`, `validation.json`); any other named file differing is a
   regression to chase, not a golden to refresh.
3. **Goldens** (the `wildshard-goldens` skill): `src/hero.json` is stale for this content (the build re-stamps it). The
   look of the world is unchanged (tags, rows and view modules draw what page life drew), so
   `wildshard hero . --stamp-existing`; recapture (`wildshard hero . --base <url>`) only if check says the images
   moved. The tape (`src/proof.json`) needs no edit: 240 ticks and checkpoint 120 replay exactly on the new build.
4. **Check:** `wildshard check .` must pass (sdk 0.10.7's dev proves a native shard with `proveWalkSimulation`; 0.10.5
   refused it). Lint holds two old findings in `hares.ts` (lines ~169, ~195) on main's check; fix them there if it
   fails on them.
5. **Commit** by pathspec (package.json, pnpm-lock.yaml, src/hero.json and its images, a journal line), push the branch,
   land it on main, and hand to the upload lane (Pine uploads with Driftwood on that cut).

Proof harnesses for any re-proof: `test/w1-proof/` (`tape.mjs`, `compare.mjs walk|fight|rain <old> <new>`, `seeds.mjs`,
`proofs.sh`, `*.proof.ts` with `--config test/w1-proof/vitest.config.ts` and `WS_PRODUCT`); each prints the engine sha.
Wave 2 (lane `w2-pine`): quest views off the old host (format `guides` and compendium achievements on shard-format
`plan/w2-format-pine`, the engine readers, lent guide positions and puff cues), and a camp's own ai stream.
