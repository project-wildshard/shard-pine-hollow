# HA12: the floor switch lands, default off (lane w4-renderer-2)

> Written by: Claude (w4-renderer-2). HOST-AUDIT HA12, meta `support/host-audit/W4.md`.

The forest floor's six kinds (22,250 plants) can now leave the forest page: `WS_HA_PORTS=floor` writes them as
`world/scenes` rows (owned GLBs with a wind channel, mapped surfaces through a copy of the undergrowth graph that
reads the engine's `viewerPosition` and `keyLightColour`, instanced placements per tier culled by 32 m cells) and
stops writing the page's `ground` and `world/floor.json`. Format 0.112 and engine main read all of it; Pine is still
on sdk 0.10.10 (format 0.111), so the switch stays off until the 0.112 sdk, and off builds what main built.

Proven before landing by lanes w4-renderer and w4-renderer-2 on linked format 0.112 and engine: tick-equal on every
leg of `test/w1-proof/w3-ports.sh` (tape, walk, four fights, rivals, an old save), and the same plants in the same
places at the hamlet and pond cameras. One gap stays open before `floor` goes in ON: at the hamlet the scene rows drew
4.69 M triangles where the page's field drew 3.74 M (W4.md).

When the pin carries `floor`, `world/floor.json` leaves the counter (119 to 118) and its delete can land.
