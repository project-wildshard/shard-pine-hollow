# A Ring 3 candidate must carry every engine export

- Meta BUG-FIX BF1. Run 46453505299 installed raw engine main commit
  `facfe5e9f`; its Git archive lacks the three boot stamps engine exports
  and ignores, so `pnpm build:shards` failed to resolve
  `@wildshard/engine/game/boot/audio.generated` deep in a Vite build.
- The nightly sends the packed `ring3/<sha>` commit, which carries npm's
  build outputs; a hand dispatch with a raw commit did not.
- `select-candidate.mjs` now reads the candidate's tree and refuses a
  commit missing an exported path, naming the packed commit to send (or
  the ring-3 workflow that packs it). The ci21 source proof installs the
  raw published commit on purpose, so it sets `CANDIDATE_EXACT_SOURCE=1`.
- Guard: `test/select-candidate.test.mjs`, run by `pnpm check:candidate`.
