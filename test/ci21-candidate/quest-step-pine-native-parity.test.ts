import { verifyPineCheckpointProvenance } from '../fixtures/pine-checkpoint-provenance';
import { nativeRapierFile } from '../fixtures/native-rapier-file';
import { pineWitness } from '../proof/pine-hollow/native';
import * as v from 'valibot';
import { expect, test, vi } from 'vitest';
import { ReturnProgram } from '@wildshard/sdk/internal/engine/game/population/returnProgram';
// oxlint-disable-next-line import/no-nodejs-modules -- Read only admitted product and native physics bytes.
import { readFileSync } from 'node:fs';
import { loadHeadlessFolder } from '@wildshard/sdk/headless/host/headlessFolder';
import { createNativeProofResident, prepareFolderPlan } from '@wildshard/sdk/internal/engine/test/headless-native';
import { outputDescriptor } from '@wildshard/sdk/headless/game/shardfile/outputDescriptor';
import { loadRapier } from '@wildshard/sdk/headless/physics/rapier';
import legacy from '../fixtures/quest-step-legacy-saves.json' with { type: 'json' };
import type { SimValue } from '@wildshard/sdk/internal/engine/sim';

// Both witnesses regenerate and compare the recorded gameplay checkpoint payloads before replaying an existing
// save. Their retained recorder refuses any changed flags, rewards, effects or compressed save bytes on Darwin.
const Proof = v.object({ replay: v.object({ status: v.literal('passed'), checkpointCaptured: v.literal(true),
  hash: v.string(), replayHash: v.string(), suffixTicksExecuted: v.pipe(v.number(), v.minValue(1)) }) });
const SavedValue: v.GenericSchema<unknown, SimValue> = v.lazy(() => v.union([
  v.null(), v.boolean(), v.pipe(v.number(), v.finite()), v.string(), v.array(SavedValue), v.record(v.string(), SavedValue),
]));
// Cold recording and strict replay each keep their own bounded process deadline.
/** Register one shard's unchanged ordered native compatibility cases. */
verifyPineCheckpointProvenance();
const slug = 'pine-hollow';
const witness = (mode: string): ReturnType<typeof pineWitness> => pineWitness(mode, 270_000);
  test(`${slug}: recorded native checkpoints regenerate and verify before replay`, () => {
    const result = witness('cache-verify');
    expect(result.status, `${result.stderr}\n${result.stdout}`).toBe(0);
    expect(v.parse(v.object({ status: v.literal('generated') }), JSON.parse(result.stdout.split('\n').at(-1) ?? 'null')).status).toBe('generated');
  }, 300_000);
  test(`${slug}: recorded native quest saves restore and replay byte-identically`, () => {
    const result = witness('replay');
    expect(result.status, `${result.stderr}\n${result.stdout}`).toBe(0);
    const proof = v.parse(Proof, JSON.parse(result.stdout.split('\n').at(-1) ?? 'null'));
    expect(proof.replay.replayHash).toBe(proof.replay.hash);
  }, 300_000);

  test(`${slug}: an existing native quest envelope retains its exact bytes`, async () => {
    const product = await loadHeadlessFolder(`out/${slug}`), descriptor = outputDescriptor(product.shardfile);
    if (descriptor === undefined) throw new Error('Missing admitted native product');
    const assets = new Map(descriptor.index.files.map(file => [file.commons === true ? `commons:${file.hash}` : file.hash,
      Uint8Array.from(readFileSync(`out/${slug}/${file.path}`))]));
    const rapier = await loadRapier(Uint8Array.from(readFileSync(nativeRapierFile)));
    const resident = await createNativeProofResident({ product, shard: product.shardfile, assets, rapier }, prepareFolderPlan);
    try {
      const fixture = legacy[slug], owner = resident.host.adapters.get(fixture.adapter);
      if (owner === undefined) throw new Error('Missing existing quest save owner');
      // W17 (WASM-HOST H13): the dawn clock was saved by the v0 stage director, an older script contract, so it restarts at
      // its declared start (engine ed8a9de4b); every other part keeps its exact bytes
      const dawn = v.parse(v.object({ dawn: v.string() }), owner.snapshot()).dawn;
      const restarted = (state: unknown): unknown => ({ ...v.parse(v.record(v.string(), v.unknown()), state), dawn });
      owner.restore(v.parse(SavedValue, fixture.state));
      expect(JSON.stringify(owner.snapshot())).toBe(JSON.stringify(restarted(JSON.parse(fixture.bytes))));
      expect(resident.effects).toEqual([]);
      if (slug === 'pine-hollow') {
        // Saves made between bends retain the original wire, without entering
        // the v1 guest, publishing a follow flag, or paying a reward on restore.
        for (const mode of ['none', 'stare', 'trot', 'gone']) {
          const state = { ...legacy['pine-hollow'].state, stag: { i: 2, mode, t: 0.8 } };
          owner.restore(v.parse(SavedValue, state));
          expect(owner.snapshot()).toEqual(restarted(state));
          expect(resident.effects).toEqual([]);
        }
        const requests = vi.spyOn(ReturnProgram.prototype, 'project');
        try {
          for (let tick = 0; tick < 60; tick++) resident.host.step();
          expect(requests.mock.calls.filter(([signal]) => signal === 'lead')).toHaveLength(10);
        } finally { requests.mockRestore(); }
      }
    } finally { resident.dispose(); }
  }, 120_000);
