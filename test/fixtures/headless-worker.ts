// oxlint-disable-next-line import/no-unassigned-import -- Portable Math precedes simulation modules.
import '@wildshard/sdk/internal/engine/core/portableMathFirst';
import { createNativeProofWorker as createWorker } from '@wildshard/sdk/internal/engine/test/headless-worker';

// The engine's own Shardfile type: engine 0.1.129 bundles format 0.87.1, a type the sdk's 0.88.3 copy no longer matches.
type Shardfile = Parameters<typeof createWorker>[0];

export type NativeProofKind = 'driftwood' | 'driftwood-trade' | 'sky-verbs' | 'pine' | 'pine-verbs' | 'nine' | 'nine-flat' | 'nalati' | 'nalati-companions' | 'nalati-weapons' | 'nalati-predators' | 'nalati-world' | 'nalati-stealth' | 'nalati-verbs' | 'nalati-kokpar' | 'nalati-chapter' | 'nalati-king' | 'nalati-qara' | 'nalati-titan' | 'nalati-practice' | 'trusted' | 'deferred';

const modules: Readonly<Record<NativeProofKind, string>> = {"driftwood": "../proof/driftwood-isle/worker", "driftwood-trade": "./driftwood-trade-native", "sky-verbs": "./sky-verbs", "pine": "./headless/product-plan", "pine-verbs": "./pine-verbs", "nine": "./nine-headless", "nine-flat": "./headless/nineFlat", "nalati": "./headless/product-plan", "nalati-companions": "./nalati-companions-native", "nalati-weapons": "./nalati-weapons-native", "nalati-predators": "./nalati-predators-native", "nalati-stealth": "./nalati-stealth-native", "nalati-kokpar": "./nalati-kokpar-native", "nalati-chapter": "./nalati-chapter-native", "nalati-king": "./nalati-king-native", "nalati-qara": "./nalati-qara-native", "nalati-titan": "./nalati-titan-native", "nalati-practice": "./nalati-practice-native", "nalati-world": "./nalati-world-verbs", "nalati-verbs": "./nalati-verbs", "trusted": "./headless/trustedRuntime", "deferred": "./headless/deferredRuntime"};

/** Legacy engine fixtures choose their local composition; the published worker owns no shard catalogue. */
export function createNativeProofWorker(shard: Shardfile, assets: ReadonlyMap<string, Uint8Array>, kind: NativeProofKind,
  snapshot?: string, sections?: ReadonlyMap<string, unknown>, directory = `out/${shard.identity.slug}`): ReturnType<typeof createWorker> {
  return createWorker(shard, assets, new URL(`${modules[kind]}.ts`, import.meta.url), {
    ...(snapshot === undefined ? {} : {snapshot}), ...(sections === undefined ? {} : {sections}),
    ...(kind === 'trusted' || kind === 'deferred' ? {} : {directory}),
  });
}
