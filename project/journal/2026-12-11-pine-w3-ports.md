# Pine's first Wave 3 ports, behind WS_HA_PORTS (lane pine-w3)

W3-DELETES says the D step for most rows is two moves: the zone's generator stops writing the old row, that build goes
live, and only then can the format and engine delete it. This is the first of Pine's. `src/generators/haPorts.ts` is
the switch, shaped like Far Reach's and Dunes': a port is on when `WS_HA_PORTS` names it. ON is empty, so main still
builds r26's shard file byte for byte (only validation.json's buildKey moves). A misspelt name throws, because a typo
would quietly build the old row and then "prove" itself.

Three switches:

- `feel` drops the `held.ranged-feel` plan row. Format 0.110 deprecates it, and every ranged row already carries
  `rangedFeel`.
- `debug` drops `debug.expose` (HA21). Nothing replaces it. Engine main's upload now refuses it on production
  (9f9e2d6ab), so the next production upload needs this switch on anyway.
- `respawn` writes `world/waypoints` itself (the start post and the King's respawn post) and drops the encounter's
  `respawn` (HA29). Until now the sdk derived those same two posts from `respawn`, and a test holds them equal. The
  waypoints section comes out byte-identical.

## Proofs

Main's build vs each switch's build, and vs all three on, on the released engine 0.1.138, with
`test/w1-proof/w3-ports.sh`:

- tape: passes on both
- walk: 1440 rows
- the four fights (creature 8, 4, 158, 164): 1500 rows each
- rain beat: matches
- rivals: 1000 rows, 22 events

Every one of those is identical. Old save: main's save at tick 900 restores on the switch build, and every body
matches for 900 more ticks. For `feel` and `debug` the saves after are identical too. For `respawn` the one save
difference is the decision host's copy of its contract, which holds the King's encounter row without `respawn`.

Two harness fixes came with it. `compare.mjs rain` read a herd's bodies as spawn rows, but on a camps build (r25+) they
are a camp's points, so the case crashed on both sides; it now reads either. And `saves.mjs` is new: the old-save leg
the brief asked for.

## Not on yet

- `respawn`: data cells and `wildshard check` narrow sections by the format's headless list. On format 0.110
  (sdk 0.10.9) that list lacks `world/waypoints`, so the King's fight would have neither a `respawn` nor a post. It goes
  on with the sdk on format 0.111 and an engine pinned to 0.111.
- `feel` and `debug` can go on at the next Pine upload. Nothing is uploaded here.
