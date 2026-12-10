# HA16: the forest's birds as Pine's own view module

HOST-AUDIT HA16 takes `page.life` (engine `pageLife.ts` over `AmbientVisitors`, `AmbientFlock`'s guide pass,
`PlaceGuide` and `ForagerPopulation`) out of the engine. This is the birds' half, done the way Driftwood did its
flocks: a SCRIPT-ABI v2 view module (`src/behaviour/wildlife.as`), its data and view-program rows
(`src/generators/wildlifeViews.ts`) and a proof (`test/pine-wildlife-view.test.ts`). Nothing is wired in yet: the
plan and output still ship `page.life`, and the rows need the HA16 engine lane (two attributes per batch, view
sounds).

- **What it moves.** The ravens (a carcass's arrival draw, gather, circling, landing, feeding, the flush, release),
  the owl and the woodpecker on the baked snags and bark (night windows, stare, drum, hitch, flush to a perch toward
  the unseen place), the guide flock's pass to the nearest unseen compendium place on its 25 s + 90..150 s period
  (not night, not combat), the glow, both draws and every call. Each is the engine law line for line, with the same
  seeds and draw order; `ambient.as`'s carcass and guide rules are inlined (no harvest branch: the skinning beat stays
  with the engine host).
- **The proof.** 12,000 frames (200 s, a slow frame every seventh) beside the engine's own `AmbientGroup`,
  `PlaceGuide`, `TickScheduler` and `Rng`: 31,362 drawn copies, matrices and both attributes within 7.6e-6; 30
  calls, all matching; one gathered deer (circled, fed, released when it despawned), one elk too far for the ravens,
  both guide passes, the owl's night visit and the woodpecker's day one.
- **Surprises.** The v2 finite guard traps on any non-finite store, and the engine marks a point perch's "no yaw" with
  `Infinity`: the module uses 1e300. A gather's croak and a release's wings land in the ravens' call list, which their
  update clears unheard, so the module drops them too. The ground is the bake's 256² posts as u16 centimetres
  (132 KB; f32 did not fit four pages), before the host's datum shift: whether Pine's runtime ground sits on it still
  wants checking.
- **Left.** The hares (`ForagerPopulation`) and wiring. The guide's place list skips a zero-radius place (the array
  before the compendium installs); the engine never sees one. Sites are capped at 512 (engine 4096).
