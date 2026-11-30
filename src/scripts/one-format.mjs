// Exactly one @wildshard/shard-format may resolve in the installed graph.
// Two copies (0.82.8 beside a candidate engine's 0.82.9) gave every format
// type two unrelated identities, and typecheck failed with TS2379 on the
// nightly Ring 3 (meta odd jobs 11-29 row 9). This names the copies and who
// pulls each one, before tsc reports it as a type mismatch.
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const formatPackage = '@wildshard/shard-format';

/** Every distinct installed shard-format copy in a `pnpm ls --json` tree, with the chains that reach it. */
export function formatCopies(roots) {
  const copies = new Map();
  const walk = (node, chain) => {
    for (const [name, child] of Object.entries({ ...node.dependencies, ...node.devDependencies, ...node.optionalDependencies })) {
      const here = [...chain, name];
      if (name === formatPackage || child.from === formatPackage) {
        const key = child.path ?? child.version;
        const copy = copies.get(key) ?? { version: child.version, path: child.path, via: [] };
        copy.via.push(here.join(' > '));
        copies.set(key, copy);
      }
      walk(child, here);
    }
  };
  for (const root of roots) walk(root, []);
  return [...copies.values()];
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const listed = spawnSync('pnpm', ['ls', '--depth', 'Infinity', '--json', formatPackage], { encoding: 'utf8' });
  if (listed.status !== 0) {
    console.error(listed.stderr);
    process.exit(1);
  }
  const copies = formatCopies(JSON.parse(listed.stdout));
  if (copies.length > 1) {
    console.error(`one-format: ${copies.length} copies of ${formatPackage} resolve; exactly one may:`);
    for (const copy of copies) console.error(`  ${copy.version} ${copy.path ?? ''}\n    via ${copy.via.join('\n    via ')}`);
    console.error('Pin every format edge (dependencies and pnpm.overrides) to one version; a Ring 3 engine candidate sets them in src/scripts/select-candidate.mjs.');
    process.exit(1);
  }
  console.log(`one-format: one ${formatPackage} (${copies[0]?.version ?? 'none'})`);
}
