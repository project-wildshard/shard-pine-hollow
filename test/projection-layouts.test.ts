import { expect, test } from 'vitest';
import { compileReturnProjectionV2 } from '@wildshard/sdk/returnProjectionV2';
import { returnProjectionV2Layout } from '@wildshard/format/returnProjectionV2';
import { contractModule, projectedReturn } from '../src/generators/sourceOutput';
import { returnGuest, returnRegistries } from '../src/generators/returnPrograms';
import { projectionContext } from './fixtures/projectionContext';

// WASM-HOST H13: every Pine v2 projection compiles through the real SDK compiler, and its declared frame (fields,
// outputs, groups, ground queries, batch) lays out inside its own pages, as shard-nalati's guard proves for its own.
const built: { id: string; candidate: Awaited<ReturnType<typeof compileReturnProjectionV2>>['candidate'] }[] = [];
const project: typeof compileReturnProjectionV2 = async (input, registries, sources, options) => {
  const dual = await compileReturnProjectionV2(input, registries, sources, options);
  built.push({ id: typeof input === 'object' && input !== null && 'id' in input ? String(input.id) : '?', candidate: dual.candidate });
  return dual;
};
test('every Pine v2 projection lays out inside its own pages', async () => {
  const ctx = projectionContext(project), life = returnGuest('life');
  await projectedReturn(ctx, { id: 'life', name: 'life', inputs: life.sources, row: life.row, registries: returnRegistries(life.row), asLineCeiling: 2130 });
  await contractModule(ctx);
  expect(built.map(row => row.id)).toEqual(['pine.life', 'pine.contracts']);
  for (const { id, candidate } of built) {
    const { artifact } = candidate;
    const layout = returnProjectionV2Layout(candidate.fields.length, artifact.pages, candidate.outputCapacity, candidate.groups, candidate.queries, candidate.batch);
    expect({ id, ioBytes: layout.bytes }).toEqual({ id, ioBytes: artifact.ioBytes });
    expect(layout.bytes, id).toBeLessThanOrEqual(artifact.pages * 65_536);
    // one project() call fills a dense frame of nine actors of every field: the field bank holds it
    expect(layout.regions[5]?.capacity ?? 0, id).toBeGreaterThanOrEqual(candidate.fields.length * 9);
  }
}, 600_000);
