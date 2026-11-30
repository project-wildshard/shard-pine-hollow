// Ring 3 overrides the entire dependency graph, not only the direct edge.
// An empty input keeps the checked-in frozen install. Candidates are exact
// commit hashes, never executable shell fragments or moving branches.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const formatName = '@wildshard/format';
const formatPackage = '@wildshard/shard-format';

/** Rewrite package.json for the chosen candidates. `engineFormat` is the
 * candidate engine's own `@wildshard/format` spec, when it declares one. */
export function selectCandidate(pkg, { engine, sharddev, engineFormat } = {}) {
  const next = structuredClone(pkg);
  const choices = [['engine', engine], ['sharddev', sharddev]];
  for (const [name, sha] of choices) {
    if (!sha) continue;
    if (!/^[a-f0-9]{40}$/u.test(sha)) throw new Error(`${name}: candidate must be a full commit hash`);
    const spec = `github:project-wildshard/${name}#${sha}`;
    const key = `@wildshard/${name}`;
    const edges = next.dependencies[key] === undefined && next.devDependencies?.[key] !== undefined
      ? next.devDependencies : next.dependencies;
    edges[key] = spec;
    next.pnpm ??= {}; next.pnpm.overrides ??= {};
    next.pnpm.overrides[`@wildshard/${name}`] = spec;
  }
  // A shard's old format pins must not replace the candidate engine's own
  // schema dependency: newer engine exports require its version. Every other
  // format edge (the shard's own, sdk, build, dev, upload, kit) follows the
  // engine's, so exactly one shard-format resolves (odd jobs 11-29 row 9:
  // 0.82.8 beside the engine's 0.82.9 failed typecheck with TS2379).
  if (engine) {
    if (engineFormat === undefined) delete next.pnpm.overrides[formatName];
    else alignFormat(next, engineFormat);
  }
  // Backport e7bd251be's timer type only for the archived v0.1.54 source tarball.
  if (engine === '6bab8fcc4c5949b85f47211918f1f68af15d2ed4') {
    next.pnpm.patchedDependencies ??= {};
    next.pnpm.patchedDependencies['@wildshard/engine@0.1.54'] = 'patches/engine-0.1.54-toast-timer.patch';
  }
  return next;
}

function alignFormat(pkg, spec) {
  const match = /^npm:@wildshard\/shard-format@(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)$/u.exec(spec);
  if (!match) throw new Error(`candidate engine: unexpected ${formatName} spec ${spec}`);
  const version = match[1];
  const pin = (edges, key) => {
    if (edges === undefined) return;
    for (const name of Object.keys(edges)) {
      const target = name.split('>').at(-1);
      if (target === formatName) edges[name] = spec;
      else if (target === formatPackage) edges[name] = version;
    }
    if (key) edges[key] = spec;
  };
  pin(pkg.dependencies); pin(pkg.devDependencies);
  pin(pkg.pnpm.overrides, formatName);
}

/** Read the candidate engine's own format spec from its package.json at that commit. */
export function readEngineFormat(sha) {
  mkdirSync('tmp', { recursive: true });
  const dir = mkdtempSync(join('tmp', 'engine-candidate-'));
  try {
    const git = (...args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
    git('init', '-q', '--bare', '.');
    git('fetch', '-q', '--depth=1', '--filter=blob:none', 'https://github.com/project-wildshard/engine.git', sha);
    return JSON.parse(git('show', 'FETCH_HEAD:package.json')).dependencies?.[formatName];
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const engine = process.env.CANDIDATE_ENGINE;
  const sharddev = process.env.CANDIDATE_SHARDDEV;
  if (engine || sharddev) {
    const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
    const engineFormat = engine && /^[a-f0-9]{40}$/u.test(engine) ? readEngineFormat(engine) : undefined;
    if (engineFormat) console.log(`select-candidate: every ${formatName} edge follows engine ${engine.slice(0, 9)}: ${engineFormat}`);
    writeFileSync('package.json', `${JSON.stringify(selectCandidate(pkg, { engine, sharddev, engineFormat }), null, 2)}\n`);
  }
}
