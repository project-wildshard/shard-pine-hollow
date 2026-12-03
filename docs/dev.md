# Developing shard-pine-hollow

Living doc: commands, layout, code rules and git hooks. AGENTS.md links
here; what the repo does is `docs/prd.md`, how it is built `docs/design.md`.

## Commands

Run from the repo root.

- `pnpm install`: installs deps and points `core.hooksPath` at `.githooks/`.
- `pnpm check`: typecheck + lint + format:check + unit tests + asks. The pre-push hook runs it.
- The SDK pin includes the native SQLite reader-lock repair: the cache
  acquires its exclusive mutex before publishing files, retaining its
  existing bounded wait and complete retained-suite checks.
- `pnpm test`: `node:test` on `src/**/*.test.ts`, run as .ts by Node's type stripping.
- `pnpm test:hooks`: the `.githooks/` suite (CI, and pre-commit when hooks change).
- `node --test test/ci/director-shadow.test.mjs`: compile actual shipping
  and shadow director AS through installed public SDK APIs, then compare
  real admitted events and restored continuations. CI only, not hooks;
  the shadow module never replaces shipping gameplay or changes wire.
- `pnpm lint:fix` / `pnpm format`: the hooks only check; these fix.
- `node kit/cli/main.ts --help`: the CLI without installing it.
- `pnpm md:wrap`: rewraps Markdown prose to ~72 columns.
- `src/scripts/.kit/ask-new.sh "<Jake's words>"`: opens an ask (`docs/tasks/asks/README.md`).

The preserved script-port proof runs independently of a whole cook:

```sh
node --experimental-transform-types --test test/ci/script-ports.test.mjs
```

It executes all twelve non-director ports through both admitted adapters,
including long streams and saved continuations, then recompiles each
shipping wrapper to check compiler isolation. Every actual authored body
must be enrolled; the existing director proof owns the other two bodies.
Each case keeps a 9.5-second cap, outside hooks. Shipping AS and the wire
stay unchanged; these tests never select ABI2 for a shipped product.

The explicit CI-only route proof runs after a real build:

```sh
node --experimental-transform-types --test test/ci/owned-journey.test.mjs
```

It drives 1,800 actual input ticks, checks waypoint progress and grounded
settling, disposes the real runtime and refuses a later tick. Routes live
in this repo; no quest flags, poses or host state are forced. Each case
keeps a 9.5 s limit and stays outside commit/push hooks.

## Layout

The root stays thin: README.md and AGENTS.md (humans only), CLAUDE.md
(`@AGENTS.md`), package.json, pnpm-lock.yaml, .npmrc, .gitignore,
.editorconfig, `docs/`, `project/`, `src/` and the dot dirs. Scratch
goes in `tmp/<task>/` and is deleted when done.

- `kit/cli/`: the CLI (`--version`, `--help`; commands arrive with the import).
- `kit/test/helpers/`: shared test helpers; `git.ts` makes real git repos in temp dirs.
- `src/scripts/`: repo tooling (asks, md-wrap), plain JS.
- `docs/`: living docs. `docs/plans-jake/` is the queue, `docs/tasks/asks/`
  the receipts.
- `project/`: history. `journal/`, `origins/` (the meta-repo plans this
  repo came from), `archive/`.

## Code rules

- TypeScript only, imports with explicit `.ts`/`.tsx` extensions.
- Every function has an explicit return type. `kit/.oxlintrc.json` denies
  every category (D28); disable a rule only with a one-line reason beside it.
- Pin dependencies exactly (`.npmrc` has `save-exact=true`).
- Other Wildshard repos are git dependencies pinned by tag
  (`github:project-wildshard/<repo>#vX.Y.Z`). They are private, so CI reads
  them with the org GitHub App token.
- Tests use real things (git in temp dirs, real files and processes); never
  mock git. No LLM, `claude`, herdr or network in tests.

## Git hooks

| Hook | Checks | Bypass |
| --- | --- | --- |
| commit-msg | Conventional Commits subject ≤ 50, body ≤ 72, one `Assisted-by: AGENT:MODEL` trailer, no AI `Co-Authored-By` | `SKIP_ATTRIB=1` (human-only commit) |
| pre-commit | `main` in the main checkout (D27), staged set echo, whitespace, 1 MB cap, credentials, sh / mjs syntax, new-plan Status line, journal (D25) | `ALLOW_BRANCH=1`, `ALLOW_BIG=1`, `ALLOW_SECRET=1`, `SKIP_JOURNAL=1` |
| pre-commit | lint + format:check on staged code, typecheck; 8 s budget | `SKIP_BUDGET=1` (time only), `SKIP_CHECK=1` |
| pre-push | outgoing commits: size, credentials, syntax; then `pnpm check` | `ALLOW_BIG=1`, `ALLOW_SECRET=1`, `SKIP_CHECK=1` |

Bypasses are for the case they name, never for a red gate: fix the code,
not the gate.

## Publishing from Actions

Ship a revision from GitHub, with no key on a laptop (meta
SHARD-PUBLISH-ACTIONS, J369/J371). Commit and push the hero, wait for
main's `ci` to go green, then:

```sh
gh workflow run publish.yml -R project-wildshard/shard-pine-hollow -f channel=staging
```

It refuses a red main or an sdk below 0.2.13, then builds, checks,
prepares and uploads with the org secrets. The run summary prints
`committed:`, the grid line and the engine `shard-pin.yml` command.
`-f rehearse=true` on any branch stops before upload.

## J198 prepared publications

Builds emit drafts. Before publishing new bytes, run the packing recipe
through the engine browser lane with the exact preparation preview:

```sh
WILDSHARD_PREPARATION_URL=http://127.0.0.1:<preview-port> \
  pnpm exec wildshard lane browser -- pnpm pack:shards
```

The recipe refuses an unprepared draft without that URL, or measures the
draft in a fresh phone WebKit context before packing. The candidate must
be the one admitted by that preview. Already prepared products can be
packed again. Final engine cook refuses a different renderer. Format and
SDK are immutable Git pins; generic legacy archive repair is separate.
An API revision is published only after its validator accepts this SDK
version. A local prepared tar is not a new published head.

## Native floor transport

Run the explicit CI-only public intake proof:

```sh
node --import @wildshard/sdk/headless/scripts/sim-node-loader.mjs --experimental-transform-types --test test/ci/native-floor.test.mjs
```

It compares all 262,144 authored floor bytes and all 65,536 Object.is
values through the independent historical inline control and installed
raw intake, retaining scale, origin, friction and collision groups.
The case keeps a 9.5-second cap and stays outside hooks. This is a
transport law, not a complete cook or gameplay claim.

## Authored pose values

The explicit CI-only `test/ci/channel-values.test.mjs` uses this owner's
actual pose generator with installed public numeric APIs. Over 300
frames, every finite published merged value must be Object.is-identical
to its independent lane, including repeated-input frames. A full-body
elapsed assertion and Node timeout both cap it at 9.5 seconds. This is
numeric evaluation only; it changes no pose source or rendered look.
Run it with the same --import engine loader as the native floor proof.

## Authored arm style independence

Run the explicit CI command for test/ci/arm-style-values.test.mjs.
Actual Pine base and hunter palettes keep every glove colour/position
through interleaved builds; a yielded sleeve keeps its full values across
another palette mutation and bake. Both timeout and complete-body elapsed
checks cap each case at 9.5 seconds. These cases stay outside hooks.
No geometry, style or pin changes.

## Global-store trial

The root default remains off until the ordered GVS rollout.
An isolated trial uses `pnpm install --frozen-lockfile
--config.ci=false --config.enableGlobalVirtualStore=true`.
Hosted CI installs the real store and configures its cache; runner CI stays true.
The engine0.1.2 extension declares its installed author-tool dependencies;
source pins and package resolution records stay unchanged.
The literal dev command still refuses its generation-inventory root before
browser startup. A build or headless play proof does not close that gap.

## Goldens

The 24-camera look board against `art/goldens/` is engine's `goldens`
skill, run from the engine checkout (`../engine`), for a shard change
as for an engine one. The `wildshard-goldens` skill here refreshes the
hero and the proof tape, not this board.
