# HA19 quest spawns and contracts behind `quests` (lane ha19)

Two more of the quest composition's zone files go behind the `quests`
switch (format 0.117): the night script's page side (the runtime's
`spawns`) becomes a quest table `spawns` row that the page's
`quest.spawns` row names, and `quests/contracts.json` becomes the table's
one `contracts` row, read by the server composition through a section path
and by the page board with `table`. The table rows join the shard after
the program's producers run (prepareOutput's `questTable`), because the
board carries the compiled life program.

The puff look is dropped (the coordinator's call); the puff cue stays a
page moment, which questViews.as already draws, so nothing visible goes.

Off, the build equals 171899d's but for source identity. On (a scratch
toolchain overlay, since no sdk ships 0.117), the contracts blob goes, the
page composition loses `files.contracts` and gains `board.table`, and the
spawn row names `night`. The engine's product test reads both builds green.
