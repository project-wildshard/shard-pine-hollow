# The population journey follows r25+ Pine (lane pine-w3)

`pine-population-contract` had been red on every push since at least 12-10, hidden by its `continue-on-error`. Two
things, not one:

- Its candidate engine was still b407e8c26, an engine 0.1.58-era commit pinned in d80d05e. That engine can't read
  today's built manifest (valibot: `version` 2 expected, got "0.1.0.6"), so both journeys, warden and population,
  died at boot before they tested anything. The default candidate is now v0.1.138's commit (26c3feb22), the engine
  Pine's live head r26 plays on in production. It moves with each engine release Pine goes out on.
- The population journey opened `actors/shelter.json` and sampled the engine's herd shelter adapter. From r25 the rain
  shelter is Pine's own decision row (HA15, `behaviour/shelterRain.as`): through a shower it gives each herd's camp a
  goal of radius `spotR` under its tree, and the engine owns and saves those goals as `creatures.camp-goals`. The
  journey now counts those goals for "natural rain selects shelter sites", and also checks no
  `pine.rain-shelter` adapter stands beside the row.

The population is 208 now, not 164: r6's 164 roster bodies plus the 44 hares' camp (r25). The journey still asks
that every one of them survives 60000 idle inputs with no replacements and that the restore is exact.

Local run on engine 0.1.138 (npm, the same tag): warden passes; population passes, `maxSheltered` 50 (every herd
with a tree), 38 bodies moved, 208 alive at the end, the five suffix ticks identical.

## Follow-up: the packed engine

The first push (8307850) showed the job was still red, now at "Select the exact runtime repair". A raw Git install of
v0.1.138's commit lacks three boot stamps Git ignores, and `select-candidate.mjs` refuses it by name. Engine's ring-3
workflow with `pack_only` packed it as `ring3/26c3feb22` (2a414460), the commit npm's build outputs ride on. The
default candidate is that commit now.
