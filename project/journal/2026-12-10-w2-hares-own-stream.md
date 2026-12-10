# Wave 2: the hares on their camp's own ai stream (lane w2-pine)

> Written by: Claude (w2-pine). Held on `plan/w2-pine-camp` (from `plan/w1-pine`); needs format 0.110 (`camps[].stream`,
> shard-format `plan/w2-format-pine`) and the engine reader on engine `plan/w2-pine-camp`.

Wave 1 turned the hares into creatures (a 44-point camp) and accepted that they moved the forest's shared `ai` stream:
132 more draws at install and every hunt decision after, so the walk parted at tick 78 and the bear fight went 50 blows
to 44. The camp now says `stream: 'own'` (`hares.ts`, under `HARES_CREATURES`), so its brains draw from `camp:pine.hares`
and the shared stream rolls as on the old rows.

Proof in the scratch clone (`test/w1-proof/w2-camp-stream.sh`), engine `plan/w2-pine-camp` 70b93bbcd linked (clean), old = every port switch
off (`tmp/ha-pine/products/old-3`), new = this branch built with hares on, hare bodies left out of the trace (the old
build has none):

- tape: 240 ticks, 17.0 m, checkpoint 120 replays exactly, both builds.
- walk: 1440 rows, 164 bodies, identical.
- fights: boar 2 blows, elk 0, bear 50, ironhide 3: every row of 1500 identical, events identical.
- hares (`test/pine-hares.test.ts`, 5 of 5): within 60 m 0.98 old / 0.96 new, 95 m 5.00 / 4.81, startles 2 / 10 (as
  Wave 1 left them), a shot hare stays gone.
