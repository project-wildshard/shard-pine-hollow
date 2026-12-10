# Pine's economy proof moves here (2026-12-10, lane ha-engine2)

HOST-AUDIT HA5's done-when says no engine path names a zone. Engine's
`src/scripts/worker-client-pine.mjs` was the last Pine script there: the
shop, the B input, a real ghost-stag kill, the finish pickup and the
saves, played on a built page through `worker-client-proof --play`.
None of it is engine law; all of it is Pine's content, so it lives here
now as `src/scripts/pine-economy-proof.mjs`.

- The steps are the engine file's, unchanged. Only the harness is new:
  the script launches its own muted Chromium (`KEYCHAIN_ARGS`) with
  the same iPhone 16 Pro context and prints PASS/FAIL per step, as
  engine's play runner did, and exits 1 on any FAIL.
- The page helpers (`saveFixture`, `FLOOR_GRID_ENTER`, `enterZone`) come
  from the sdk's headless scripts, which export all three.
- The paid save is still a native continuation written by engine source
  (bake-loader, headless resident, inventory law, roster). The sdk does
  not export the roster, so the script runs that snippet inside the
  engine checkout `--engine` names, as `PINE_PROOF_ENGINE_ROOT` let it
  before. `--base` is that engine's page.
- Not run here: it needs a built engine page and a browser. Checked for
  syntax and its argument refusals only.
