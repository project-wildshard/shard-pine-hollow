# HOST-AUDIT HA22 (lane ha22-2): the model rows under a generic name

Format plan/ha22-2 (0.117) gives `models/world-scenes.json` a folder,
`models/world-scenes/<id>.json` (same contract). A switch, `names`,
off: on, Pine's model rows are `models/world-scenes/world.json` and the
world/scenes `catalogue` names them (`bookFiles.ts`); the blob keeps the
old name's JSON schema (the same contract). `names` is a
known port held off (`OFF`), so `WS_HA_PORTS=names` builds it.

Off is the shipped build: `build:shards` against main gives the same
shard.json (only validation.json differs). On is refused by format
0.111 (`Unregistered named JSON`), as expected.

Not here: `people/catalogue.json`. The chapter views' `library` in the
quest data (`data/forestStory.json`, lane ha19-3's) names it, so it
moves with that lane or after it lands. Pine's quest page names no
figures, so the engine's old fixed names never mattered for Pine.

Merge order: ha19-3 first (it edits `haPorts.ts` too), then this; the
conflict is the `HaPort` union line only.
