// oxlint-disable-next-line import/no-nodejs-modules -- Compile the same committed behaviour inputs as the build.
import { readFileSync } from 'node:fs';
import type { compileReturnProjectionV2 } from '@wildshard/sdk/returnProjectionV2';
import type { ProjectGenerationContext } from '@wildshard/sdk/projectGeneration';

/** WASM-HOST H13: the build's projection step over the committed sources, with no cache: `cached` reads each input. */
export const projectionContext = (compile: typeof compileReturnProjectionV2): ProjectGenerationContext => ({ compileReturnProjection: compile,
  cached: async (step: { inputs?: readonly string[] }, make: (inputs: ReadonlyMap<string, Uint8Array>) => Promise<ReadonlyMap<string, Uint8Array>>) =>
    make(new Map(step.inputs?.map(name => [name, Uint8Array.from(readFileSync(`src/${name}`))]))) }) as unknown as ProjectGenerationContext;
