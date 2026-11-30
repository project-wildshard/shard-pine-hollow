// Ring 3 resolves exactly one shard-format (meta odd jobs 11-29 row 9).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatCopies } from '../src/scripts/one-format.mjs';
import { selectCandidate } from '../src/scripts/select-candidate.mjs';

const engine = '817df629f78bf311d66a5fcdc03b5241b6668773';
const pinned = () => ({
  dependencies: { '@wildshard/format': 'npm:@wildshard/shard-format@0.82.8', '@wildshard/sdk': '0.9.1' },
  pnpm: {
    overrides: {
      '@wildshard/sdk>@wildshard/format': 'npm:@wildshard/shard-format@0.82.8',
      '@wildshard/upload>@wildshard/format': 'npm:@wildshard/shard-format@0.82.8',
      '@wildshard/kit>@wildshard/shard-format': '0.82.8',
      '@wildshard/format': 'npm:@wildshard/shard-format@0.82.8',
      '@wildshard/engine': '0.1.102',
    },
  },
});

test('an engine candidate moves every format edge to the engine’s own version', () => {
  const pkg = selectCandidate(pinned(), { engine, engineFormat: 'npm:@wildshard/shard-format@0.82.9' });
  assert.equal(pkg.dependencies['@wildshard/engine'], `github:project-wildshard/engine#${engine}`);
  assert.equal(pkg.pnpm.overrides['@wildshard/engine'], `github:project-wildshard/engine#${engine}`);
  assert.equal(pkg.dependencies['@wildshard/format'], 'npm:@wildshard/shard-format@0.82.9');
  assert.equal(pkg.pnpm.overrides['@wildshard/format'], 'npm:@wildshard/shard-format@0.82.9');
  assert.equal(pkg.pnpm.overrides['@wildshard/sdk>@wildshard/format'], 'npm:@wildshard/shard-format@0.82.9');
  assert.equal(pkg.pnpm.overrides['@wildshard/upload>@wildshard/format'], 'npm:@wildshard/shard-format@0.82.9');
  assert.equal(pkg.pnpm.overrides['@wildshard/kit>@wildshard/shard-format'], '0.82.9');
  const left = JSON.stringify(pkg).match(/shard-format@[\d.]+|"0\.82\.\d+"/gu);
  assert.deepEqual([...new Set(left)].sort(), ['"0.82.9"', 'shard-format@0.82.9']);
});

test('no candidate leaves the pins alone, and an engine without a format edge drops only the global override', () => {
  assert.deepEqual(selectCandidate(pinned(), {}), pinned());
  const old = selectCandidate(pinned(), { engine });
  assert.equal(old.pnpm.overrides['@wildshard/format'], undefined);
  assert.equal(old.dependencies['@wildshard/format'], 'npm:@wildshard/shard-format@0.82.8');
});

test('a malformed candidate or format spec is refused', () => {
  assert.throws(() => selectCandidate(pinned(), { engine: 'main' }), /full commit hash/u);
  assert.throws(() => selectCandidate(pinned(), { engine, engineFormat: 'workspace:*' }), /unexpected/u);
});

test('two installed copies are named with the chains that pull them', () => {
  const copy = (version) => ({ from: '@wildshard/shard-format', version, path: `/store/shard-format/${version}/node_modules/@wildshard/shard-format` });
  const tree = [{ dependencies: {
    '@wildshard/format': copy('0.82.8'),
    '@wildshard/sdk': { version: '0.9.1', dependencies: { '@wildshard/format': copy('0.82.8'), '@wildshard/engine': { version: '0.1.102', dependencies: { '@wildshard/format': copy('0.82.9') } } } },
  } }];
  const copies = formatCopies(tree);
  assert.deepEqual(copies.map((c) => [c.version, c.via.length]), [['0.82.8', 2], ['0.82.9', 1]]);
  assert.deepEqual(copies[1].via, ['@wildshard/sdk > @wildshard/engine > @wildshard/format']);
  assert.equal(formatCopies([{ dependencies: { '@wildshard/format': copy('0.82.8') } }]).length, 1);
});
