# HA19 runtime parts in the quest table, behind `quests` (lane ha19-2)

`quests/runtime.json` goes behind the `quests` switch (format 0.117). The
engine reads five of its parts, and each becomes one quest table row: the
step rules, the deaths, the readings, the lead (its walk with the compiled
life program, and its page look) and the interactables. The server's quest
row reads each by section path and names no document; the page kit says
`table`. The rest of the file had no reader: the page composition carries
its own events and deaths, and `policy` and `content` were dead weight.

The interactables keep their kit words (`lever`, `sluice`) here in Pine's
data; the table's schema names none.

Off, the build equals plan/ha19's (a0bb8fd) but for source identity
(`sourceHash`, `tilesHash`, `indexHash` and the hashes after them).

## Panels

`quests/panels.json` (ui.quest-panels) needed no new platform: HA28 gave
`ui/ui` panel rows with the same template language, and the engine reads
both. With `quests` on, the board and count panels are panel rows and the
file goes. The rows equal the file's panels key for key; off is unchanged.
