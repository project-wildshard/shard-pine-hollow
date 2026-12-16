# HA14-3: Pine's `items` switch (lane ha14-3)

Pine's last three one-zone held sections get their item homes behind `WS_HA_PORTS=items`, off by default.
On, the crossbow row names `items/held/launcher/crossbow.json` (the launcher rows, their tuning, and the rest of the
`held/equipment` rows as the held rig), the lever row `items/held/firearm/lever.json` (the cartridge rows and their
tuning), the items carry `loadout.ranged` (the `held/loadout` rows) and the Explorer's equipment row the gear cards;
`held/equipment`, `held/gear` and `held/loadout` go. The bytes are the sections' own, split the way engine
`plan/ha14-2`'s `heldItems.ts` joins them back.

Off is byte-equal to main's build except `sourceHash`, `indexHash`, `look/map`'s `tilesHash` and the hashes after them.
No sdk bundles format 0.118, so the on build runs a scratch toolchain in tmp: build 0.10.14 compiled from sharddev with
the format pointed at format `plan/ha14-3`, the store untouched. That toolchain builds main byte for byte.

Merge order: after pine-elites and quest-wasm-3 (`haPorts.ts`' port line and ON filter conflict; keep every switch).
