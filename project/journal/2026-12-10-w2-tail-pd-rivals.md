# The Imperial Bull's rivals are ordinary bulls again (lane w2-tail-pd)

r25 played the Imperial Bull's fight differently from r21. HA15 made the bull's two rivals points of the bull's elite
camp, and a camp's rank applies to every point in it. So both rivals stood on rank elite. Pine wrote them unranked
(eliteFeatureRows: "a rival is unranked"), and r21's roster made them that way when the bull called them.

What the change did, in a repro (bull at dusk, player 3 m off, hitting it for 3% of its health a second):

| | r21 | r25 | now |
|---|---|---|---|
| rival health | 260 / 200 | 1040 / 800 | 260 / 200 |
| a rival's blow | 18 | 27 | 18 |
| scale | 1.25 / 1.08 | 1.2 / 1.2 | 1.25 / 1.08 |
| player dies | tick 955 | tick 937 | tick 955 |

A camp point can't take a rank of its own. The format has no field for that, so the fix is in the shard
(`eliteRivals.ts`). The camp keeps its id: its bodies are the spawn group the fight's program borrows. It now holds
the two rivals alone, with no rank and r21's scales and seeds. The bull goes back to being its own declared row in
that group, on rank elite. That's the row it was before camps (PINE_ELITE_SPAWNS), and it comes first among the rows.
The other three elites are untouched.

The first try went the other way: the rivals became rows and the bull stayed in its camp. That made the bull's fight
right, but it broke the walk from tick 78. A row that stands out of the world draws from the shared `ai` stream at
install. A camp body out of the world draws from its own stream (HA15). So the rivals have to stay camp bodies.

Proof (`test/w1-proof/w2-camp-stream.sh`, old-3 rows build vs this one):
- Tape, walk (1440 rows) and the four fights (boar, elk, bear, ironhide) are still identical.
- The new `rivals` case, the bull at dusk with its rivals, is identical over 1000 rows and 22 events. Against r25
  it goes red at tick 664 with a 27 blow.
- After the player dies the three elk wander on their own memories, and they drift by centimetres from r21 from
  tick 1001. That's the camp-body stream rule again, so the case stops at 1000.

`test/pine-elite-rivals.test.ts` holds the camp's shape in the ordinary suite. Fixtures that move with it:
- The ci21 population case counts the bull as its row (still 164 day bodies, elk fallen 10).
- The witness is re-recorded. Only the state and snapshot hashes move; every clock and effect is unchanged.
- The 0.1.138 checkpoint baselines are re-recorded on darwin. Linux gets the same digests, as ad91fd8 did.

Not this change: `pine-population-contract`'s population job was already red on main (8b0bebb). The population
journey reads `actors/shelter.json`, which r25 no longer ships.

## Uploaded

Pine 0.0.25 (catalogue 26, shard file 5be8c561) went to staging and production by `wildshard upload --channel prod`
from a14210a, on engine v0.1.138, the engine both channels run. It's recorded by hand in published.json (tag r26),
as 0.0.24 was. Engine main still pins r25, so the shard-pin run for r26 is dispatched by hand.
