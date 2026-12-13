# Pine's floor on, to production (lane pine-floor)

Written by: Claude (agent), lane pine-floor (HOST-AUDIT). Follows floor-play's journal (2026-12-13-floor-play.md).

## The ground-shade check

floor-play's board looked like the floor build lost the tree and grass shadows on the ground (gate left, ridge). I shot
r31 against the floor build again, at the same six cameras, on the released v0.1.145 client (engine a4448fc6c, dev
pages on 4481). The shadows hold. At every camera the ground band's mean grey is within 1 of base, while floor-play's
floor frames were 27 to 29 brighter. Both builds have the same shadow casters, receivers and cascades. floor-play's
frames came from its pre-landing worktree build, not from the floor. No engine fix was needed.

## Proofs

These ran on the installed engine 0.1.144: main's build (floor off) against f09b52d (floor on), using
`test/w1-proof/w3-ports.sh`. The tape replays exactly on both. The walk matched over 1440 rows. The four fights
(creature 8, 4, 158, 164) matched over 1500 rows each, with identical events. Rain matched. The rivals matched over
1000 rows, with 22 identical events. The tick-900 old save restored on both, with identical bodies over 900 ticks.
Only three sections differ between the builds, and all three are render data: `look/look.json`, `look/map.json` and
`world/scenes.json`.

## Uploads

Staging is 0.0.31, catalogue 32 (8aad4f8c), source 1ad6c68, prepared on v0.1.145
(`WILDSHARD_PREPARATION_CLIENT_URL`). The upload's hero-stamp commit hit the 8 s commit budget on a loaded machine,
so I committed it by hand with SKIP_BUDGET=1 (8bf1919).

The staging walk used one headless browser and walked by keys from the spawn up the path to the cabin, about 180 m.
- The page was in play in 30 s, with no page errors.
- Every leg drew the floor's kinds (fern 594 to 753, litter, pebbles, moss).
- The path, the cabin and the ground showed no holes.
- The shadows reach the ground: with every caster switched off, the ground band brightens by 14 to 18 grey.

A dark box at the spawn turned out to be two guest players standing there (the camera was inside one of them). On
staging, a harness pose only turns the view; it does not move the player.

Production is 0.0.32, catalogue 33 (5a7e5855), source 2775210. As in pine-r2, production refuses staging's bytes, so
273bac0 raises the version by hand. Production refuses agent browsers (J205), so there was no walk there.

## The pin

shard-pin run 49079798699 wrote 1c68e5f2e on `plan/pin-pine-hollow-r33`. I made a fresh engine clone of that branch,
ran `pnpm pins` and `host-ruler.mjs --feed` (file families 64 to 63), then ran the pin and floor readers alone (16
files, 92 tests). main-push 8572c8400 carried the pin (ALLOW_CARRY=1, named in its body), with engine's journal
`2026-12-13-pine-floor.md`. Pine r33 is now both the pin and the production head, which frees HA12's floor delete.
