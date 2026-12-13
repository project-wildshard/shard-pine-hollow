# The floor switch, on (lane floor-play)

Written by: Claude (agent), lane floor-play.

On engine 0.1.144 a play page drew none of `floor`'s placements (pine-r2). The cause was in the engine: no host placed
them. The forest page tiles only the landmarks and props it names, and `world.scenes` steps aside for a forest page.
The note that Explore drew them doesn't hold on today's engine: an Explore of the floor build had no undergrowth mesh
either. Engine ec7fa940f (main, rides 0.1.145): a forest page with no `ground` also tiles the placements nobody else
placed that cull by cells. Those are this switch's floor kinds.

A local play page on that engine, `WS_HA_PORTS=floor` against the r31 pin (base). Pine's first-person cameras: gate
front and left, cabin front, ridge front, plus the hamlet and the pond spots. Every camera draws the same copies of
each kind, base and floor, count for count (gate front: fern 626, shrub 375, litter 559, pebbles 317, moss 288; pond
reeds 1500). The terrain ground is kept. Frame triangles with the floor are at or under base: hamlet 5.53 against
5.55 M, gate front 5.43 against 6.83 M. The ground shade differs in a few frames (gate left, ridge). Check that at the
next look before upload.

The ground-shade check (lane pine-floor, 2026-12-13): shot again on the released v0.1.145 client (a4448fc6c), r31
against this build, the same six cameras. The tree and grass shadows hold on the floor build: the ground band's mean
grey is within 1 of base at every camera (gate left 100.0 against 99.9, ridge 84.2 against 83.6), where floor-play's
frames were 27 to 29 brighter. The scene's shadow casters and receivers are the same list in both. Those frames came
from the pre-landing worktree build, not from the floor. No engine fix; frames in engine
`.worktrees/pine-floor/tmp/pine-floor/frames/board.jpg`.

This commit turns `floor` on in `ON`. Land it only once the pinned engine is 0.1.145 or later. On 0.1.144 the floor
vanishes again.
