# ha12-3: switch `scenes`

Pine's client plan names its page with `world.forest-page`, a one-zone
kind. Format 0.118 (lane ha12-3) adds the generic `world.scene-page`: the
same page, its cave sub-row called `interior`. Switch `scenes` (off)
writes that row instead; the page and its files do not change, and it
stacks with `folders` (folders renames the files, scenes the row).

Off, `scenePlanRow` returns the row it was given, so the off build is the
old build. On needs format 0.118 and an engine that installs the row
(engine plan/ha12-3); proofs are in meta W4-ha12.md, section ha12-3.
