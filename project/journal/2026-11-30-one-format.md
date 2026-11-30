# One shard-format on Ring 3

> Written by: Claude (opus-qa1128)

The nightly Ring 3 (engine run 46323539603, issue #5) failed `pnpm check` with TS2379 in
`test/fixtures/headless-worker.ts` and `test/fixtures/headless/productSession.ts`. `select-candidate.mjs` dropped only
the global `@wildshard/format` override, so the candidate engine got its own 0.82.9 while the shard's direct edge and the
scoped sdk, build, dev, upload and kit overrides stayed on 0.82.8: two copies, two unrelated `Shardfile` types.

Now an engine candidate reads its own format spec from the engine's package.json at that commit (a shallow, blob-less
fetch) and every format edge follows it. The guard is `pnpm check:one-format`, first in `pnpm check`: it fails when more
than one shard-format copy resolves and names the chain that pulls each, with a node test of both halves. Proven on a
scratch copy against candidate 817df629f: one copy (0.82.9) and `pnpm check` green. Meta odd jobs 11-29 row 9.

Nalati, Dunes and Open Plots carry the same `select-candidate.mjs` line and can hit the same split.
