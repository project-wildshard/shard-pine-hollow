# quest-wasm: Pine's chain is its own program

HA19's last Pine piece is `quests.zone-kinds`: the engine's quest hosts
run Pine's chain from engine code. The first cut moves the step logic.
`behaviour/quest.as` says what each finished step does: the miller pays
once, after his errand is thanked for; following the stag always counts.
The rewards stay the rows' own effects in `data/questSteps.json`.

Pine ships nine sim modules, the format's cap, so the chain folds into
life beside the contracts, the way HA15 folded them: a third guest with
its own written glue, and the merged entry sends its two signals to it.
The fold had a surprise: with the King's law in, life declares 256 of
256 channels. So the chain adds two fields and no channel. Both steps
answer on life's `accept`, and the format keys a decision's actions by
signal (format 93bfdc2f).

`questWasm` is off. Off, the module, the glue and the step row are as
before. On, the step rules row carries the decision. The test compiles
the module as it ships (King, contracts, quest), checks every old signal
against the unfolded module, and checks each step against the rows. It
also writes the fixture the engine's runner-vs-host proof plays (engine
test/quest-step-decision-module.test.ts); the two files match the
engine's byte for byte.
