# HA16: the beaver pool as plain scene pieces

Decision 3 of the HA16 brief: the pool meshes the quest views still drew become plain world-scene pieces wearing their
lent looks, generic. The engine half is a world/scenes step `attach: true` (format 0.107): the world adds the step's
root to the scene and lends each object part it publishes to the page's view programs by its published id.

- **The rows.** The pool step's recipe now gives each part its own surface's look (`pine-water-pool`,
  `pine-water-trickle`, two `look` scene materials), name, draw order (5, 6) and shadows, as the quest views' water
  surfaces drew them. `POOL_ATTACHED` is false until the format pin: nothing draws the step today (the world adds no
  step root here: no `models` library), and the quest views still clone its geometry, so nothing on screen moves.
- **The trickle.** The quest views module (`questViews.as`) lands a fourth channel, `visible` on `pool.trickle`: shown
  while its reveal is above a thousandth, the old `trickle.visible`. Its proof checks it every frame away from the edge.
- **The proof** (`test/pine-pool-scene.test.ts`): the engine's own WaterSurface draw (the old path) and the engine's
  own world-scene build of `POOL_RECIPE` over the same geometry and look material: material, name, draw order,
  shadows, culling, visibility, world matrix, attributes and index all equal. The surfaces write no per-frame params
  (no clock, half-extent or lent uniforms), so the render is the same.
- **Held for the pin.** `POOL_ATTACHED = true`, then drop `quest.views` with `page.life`. A frame before the module's
  first landing shows the trickle (the old views hid it at install): a frame at most, only on a page whose sluice is
  shut.
