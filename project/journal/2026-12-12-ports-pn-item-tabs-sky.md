# Pine's item templates, bag tabs and day row, behind WS_HA_PORTS (lane ports-pn)

Written by: Claude (agent), lane ports-pn.

W3-DELETES' next Pine ports after pine-w3's three: the item template words (`ammo.kind`, `verbs`, `slots`/`equip`),
then `bag.tabs` and `look.keyed-sky`. The format's repairs already fill each of them on upload, so the port is Pine's
generator writing them itself. Five more switches in `src/generators/haPorts.ts`, all off: main builds the live product.

- `ammo`: each ranged row says how it loads, `kind` (crossbow `single`, lever `magazine`, longbow `draw`). The lever
  keeps `magazine: true`: while a row keeps its legacy `touch`, format 0.111 refuses a kind that disagrees with what
  `touch` and `magazine` meant ("valid item references"), so the flag goes only with `touch`, at the format delete.
- `verbs`: each row's touch buttons (gun: attack tap, aim toggle; bow: attack draw, aim toggle). `touch` stays: 0.111
  still requires it and the engine reads it before `verbs` (`touchModeOf`).
- `slots`: the slot table (primary, rifle, secondary, one hand each) and each row's `equip`. `loadout.runtime.owners`
  stays: the page's loadout still reads it (`claims.ts`, `headless.ts`), and 0.111 requires it inside `runtime`.
- `tabs`: the bag's five tabs as `ui/ui` tab rows (the Shardfile's `widgets`). The manifest keeps `bag.tabs`: 0.111's
  manifest schema still requires `tabs` under `bag` (a build without it refused, "bag.tabs: Invalid key"), and
  src/manifest.json is read as is. With rows declared the engine's bag ignores `bag.tabs` (`bag/tabs.ts`), so the page
  draws what production already draws on the repaired copy.
- `sky`: the day clock and photo sky as a `world/days` row, read from Pine's keyed sky rows by the format's own HA6
  steps (`skyDays.ts`), and `look/keyed-sky` dropped. **Refused today**: the row's photos name their unpacked key
  images (`/assets/pine-hollow/hdri/*.key.jpg`, `.gain.png`), which Pine never ships (the sky draws from the packed
  `look/sky/*.bin`), and the format's art check (`standalone-art.ts`) refuses a named asset that is not mounted. The
  engine's `photoKeyFiles` (`daySkyInput.ts`) also throws without them. The gap is generic: a packed photo needs no
  unpacked image (format check and engine reader both), or the repaired copy of every keyed-sky shard carries the same
  dangling names. Not Pine's to fix here.

The values written are the repairs' own: `test/pine-ha-ports.test.ts` holds `ammo.kind` and `verbs` to the format's
`legacyAmmoKind` and `legacyTouchVerbs` of each row, and the migrated copies (format 0.111's whole chain, run on the
built shard file) of main's build and the switch build are identical. On the all-on build no item or HUD repair
applies any more; only the day-sky steps do.

## Proofs

Scratch clone `tmp/ports-pn` (Pine 431092c; sdk `plan/w3-sdk-all` 3de5e688 plus w3-cut's format 0.111 bump, linked;
format 0.111.0 from npm; engine main a308ccc39 linked), `test/w1-proof/w3-ports.sh`, main's build (switches off)
against `ammo`, `verbs`, `slots`, `tabs` and all four on: both tapes pass; the walk (1440 rows), the four fights
(creature 8, 4, 158, 164; 1500 rows each) and the rivals (1000 rows) identical; the rain beat equal; main's tick-900
save restores on both, bodies identical for 900 ticks and the saves after identical. All on was proved again on the
committed code.

## Not on yet

None of the five goes on before Wave 3's release: `ammo`, `verbs`, `slots` and `tabs` change nothing an engine plays
(the repair writes the same words on upload), so they can go on at Pine's next upload on sdk 0.10.10; the old words
(`touch`, `magazine`, `owners`, `bag.tabs`) go at the format's HA14 and HA28 deletes. `sky` waits on the gap above.
