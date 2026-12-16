# quest-page: the page row carries its entry (`questWasm`)

Lane quest-page (HOST-AUDIT HA19). With `questWasm` on, Pine stops
writing the `quest.composition` and `quest.spawns` plan rows; its
quest table page row carries what they held as `entry` (the equipment
it lends, the night spawn under the `pine.quest-spawns` owner), read
from the plan rows so the two cannot drift. The engine installs the
page from the row (format 0.118, engine withTablePages). The plan row
rewrite moved from sourceOutput.ts into questTablePieces.ts
(`pagePlanRows`) so a test can read it. Off is unchanged.
