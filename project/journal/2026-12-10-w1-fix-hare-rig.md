# Wave 1 fix: the hare is posed by its clips, not the quadruped kit (lane w1-fix)

The w1 upload stopped in prepare (phone WebKit, engine v0.1.137): "Missing quadruped pose joint: neck1". The hare
species declared `skeleton: 'quadruped'`, and the client builds a `quadruped` body with the kit's pose
(`QuadrupedRigPose`: body, neck1, neck2, head, tail and twelve leg joints), where the hare's own rig is the wildlife
bake split at its pivots (body, head, ear.L/R, hind.L/R, fore.L/R). The old hare never had a quadruped pose: page
life's `ForagerPopulation` posed model 4 of the wildlife draw in its vertex stage (hind legs, fore legs, head pitch,
ears; `wildlifeLook.ts`), and HA15's clips sample that hop. So the shard was wrong, not the engine:

- The hare's body names no skeleton (format: "omit for a GLB with its own rig"), so the client plays its clips
  (`rig: custom`) and its death is the rigid ragdoll plus `die`.
- It keeps what the quadruped contract gave the server, written out: the 0.35 m body capsule and the 0.3 m head sphere
  (x2), and the lock at the body's origin (`lock: ['body']`, the contract's `chest` socket). The hare's hits play as
  the camps proofs ran.
- Its clips now pose every bone: a skin's clip plays over the last frame, so a bone a clip left out kept the last
  clip's pose (the idle graze kept the hop's lift and legs). A bone a clip leaves out holds its rest, as the old hop
  posed every part every frame.

Proof, on the released engine v0.1.137 (the sdk's installed engine), old = main 047d4de, new = this commit:

- `wildshard prepare` on the new build: entered in 8 s, 107 programs, no error card.
- `compare.mjs walk` (tape plus 1440 ticks): 208 bodies, all 44 hares included, identical every row, no events
  either side. `fight` at creature:8, 4, 158 and 164 (1500 ticks each): bodies and every blow identical.
- The hare's server hit volumes and lock point built from the old body and from the new: identical at three roots
  (`tmp/w1fix/volumes.mjs`, scratch).
- `wildshard check .`: pass, tape checkpoint 120 replays exactly. `test/pine-hares.test.ts` has a case for all three.
- Browser look (one Chromium, dev page, camera at camp point 2): the hare stands grazing with its legs at rest, brown
  in the sun. Against the sun it reads near black (the skin's `pbr` material), darker than the deer beside it. Not a
  frame match with the shipped forager, which wore the wildlife draw's own material; that is HA15's look and a call
  for Wave 2 (`w2-pine`), not this fix.

Why nothing caught it: every proof is headless (sim tapes, the view lane, the hare walk) and none builds a creature's
client pose, and `wildshard check` does not run prepare. The cheap generic check is format's: a body naming a fixed
skeleton must have that contract's chain bones in its skin's rig, at build. That is a row for the format lane in
Wave 2, not needed for this upload.

Uploaded 0.0.22 (catalogue 23, shard file 13344f15) to staging and production, both on engine v0.1.137. Upload's
hero commit failed in its hands on this clone's hooks, so I made it by hand. The pin run (shard-pin r23) is
dispatched by hand: a local upload writes no published.json, so the sweep would not see it.
