# Texture cut to the 100 MB zone cap (DT3f, D8)

- Jake's pick D8: cut Pine's textures to fit engine 0.1.117's 100 MB
  zone cap; the cap does not move. D11: the cut waits on his look, so
  it sits on the branch `texture-cut-d8` and does not land on main.
- First pass (28bb041): every `tex/` JPEG at most 1024 px, quality 88.
  Most were Poly Haven files saved at quality 99, and the forest-ground
  and wood-wall sets were 2048 px. The kit filled leafy_grass,
  rock_ground and stony_dirt_path's full-size role images at 2048 px;
  Pine now holds its own 1024 px copies, which the build reads before
  the kit's. Desktop whole set 160.6 to 124.8 MB, phone 156.5 to
  120.7 MB: still over.
- Second pass, least visible first:
  - `baked/prop-materials/` held 15 hash-named GLBs that nothing reads.
    Nine are the hand-made KTX2 GPU twins SF5f retired (UASTC
    and ASTC 6x6 copies of the stump, dead trunk and mossy rocks); six
    are byte copies of the blobs the timber bake makes from the models'
    `_lod.glb` files, which the scenes read by their blob names. The
    product's only reference was the mount list. All 15 go, with their
    `mounts.json` rows: about 22 MB on each set, no pixel changes.
  - The creature coat pages (about 17 MB of PNG) could not be
    recompressed: the build gives generators only a lossless PNG
    writer, and the SDK keeps Sharp out of the author bundle. Smaller
    coats would change the creatures more than the JPEG step below.
  - Every `tex/` JPEG re-encoded from its original bytes (main or the
    kit) at quality 72, still at most 1024 px: 70,058,569 B of
    originals to 9,798,052 B over 56 files.
- Measured with the cook's own set code (`preparedShardHalf`, device
  tiers off, brotli 4 wire bytes, as cook-play runs it): desktop whole
  set 160,570,059 B to 97,408,224 B; phone 156,520,771 B to
  93,358,936 B. `test/ci/cook-play.test.mjs` passes locally (cold
  cook 57.5 s), `wildshard check .` passes.
- Look: before and after captures of the spawn view, the ground at the
  player's feet, the Ranger's cabin and its log wall match; the
  differences are wind, smoke and sun-glare timing. `hero.json` takes
  the build's auto re-stamp; the curated card art is unchanged.
