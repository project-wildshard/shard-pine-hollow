# sdk 0.10.1: the format's version-neutral script names

HOST-AUDIT HA27, lane ha-sdk. sdk 0.10.1 pins shard-format 0.91.0, which renamed the script ABI ids; the old names
are deprecated aliases for one release. `SCRIPT_V1_VIEW_COMMANDS` is `SCRIPT_VIEW_COMMANDS` (`pine-page-life-side`)
and `SCRIPT_V1_REFERENCE_KINDS` is `SCRIPT_REFERENCE_KINDS` (`script-abi`). Same objects, same results.

`wildshard upgrade 0.10.1` moved the pins and passed check (a patch, no migration). The build re-stamped the curated
hero (`src/hero.json`: art unchanged, content moved, plus the built world's `look` hash).

Left for the sdk on engine 0.1.130: `pine.ambient`'s view row moves from `abi '1.0'` to `'2.0'` (format 0.91 admits an
ABI 2 view row; engine 0.1.129 does not read one), and CI's ci21-source goes green once 0.1.130 is deployed.

## The boot baseline on 0.1.129

Ring 2's boot, walk and resume test had no `pine-hollow` row for `0.1.129 linux-x64` (only the content tape's), so
it failed on every push. The row is the hash CI printed for this product on 4dde6e6. ci21-source stays red until
the engine pins a shard-format with the new script names (engine 0.1.130, sdk 0.10.2).
