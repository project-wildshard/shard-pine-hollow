# Texture cut toward the 100 MB zone cap (DT3f, D8)

- Jake's pick D8: cut Pine's textures to fit engine 0.1.117's 100 MB
  zone cap; the cap does not move. D11: the cut waits on his look, so
  it sits on the branch `texture-cut-d8` and does not land on main.
- Every `tex/` JPEG is now at most 1024 px and quality 88 (4:2:0,
  metadata stripped). Most were Poly Haven files saved at quality 99,
  and the three forest-ground and wood-wall sets were 2048 px.
  63,024,176 B of tex JPEGs became 10,000,298 B over 34 files.
- The kit (`@wildshard/kit` content/art/tex) filled leafy_grass,
  rock_ground and stony_dirt_path's full-size role images at 2048 px
  and quality 95 to 99; Pine now holds its own 1024 px copies, which the
  build reads before the kit's.
- Measured without a cook (the cook's own set code, `preparedShardHalf`
  with device tiers off, as cook-play runs it) on a local build:
  desktop whole set 160,570,059 B to 124,752,655 B; phone whole set
  156,520,771 B to 120,703,367 B. Still over the cap.
- What is left is not in `tex/`: 16 lossless 1024 px creature coat
  pages (PNG, about 17 MB, written by the coat producer through the
  build's PNG writer), the prop-material GLBs' KTX2 images (about
  15 MB), geometry and audio. Converting the creature and NPC GLBs'
  WebP images to JPEG made the set larger (the coats are generated
  PNGs either way), so that was dropped.
