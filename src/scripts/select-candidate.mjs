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

/** The paths engine's package.json exports that a commit's tree lacks: what a
 * `github:` install of that commit cannot resolve (meta BUG-FIX BF1). */
export function missingExports(exports, tree) {
  const targets = (node) => typeof node === 'string' ? [node.replace(/^\.\//u, '')]
    : node !== null && typeof node === 'object' ? Object.values(node).flatMap(targets) : [];
  return targets(exports).filter((target) => {
    if (!target.includes('*')) return !tree.has(target);
    const pattern = new RegExp(`^${target.split('*').map((part) => part.replace(/[.+?^${}()|[\]\\]/gu, '\\$&')).join('.+')}$`, 'u');
    return ![...tree].some((file) => pattern.test(file));
  });
}

/** Why a candidate engine commit is refused, and the commit to send instead. */
export function unpackedRefusal(sha, missing, packed) {
  const named = `${missing.slice(0, 3).join(', ')}${missing.length > 3 ? `, and ${missing.length - 3} more` : ''}`;
  const instead = packed
    ? `Send its packed commit instead: ring3/${sha} is ${packed}.`
    : `Run engine's ring-3 workflow with engine=${sha}: it commits npm's build outputs as ring3/${sha} and sends that commit.`;
  return `candidate engine ${sha}: a Git install of it lacks ${missing.length} exported path(s) Git ignores (${named}), so the shard build cannot resolve them. ${instead}`;
}

/** Read the candidate engine's own format spec from its package.json at that commit.
 * Unless `exact` (a job that installs the raw source on purpose), refuse a commit
 * whose tree lacks an exported path: shard-pine-hollow run 46453505299 installed raw
 * main commit facfe5e9f, whose boot stamps Git ignores, and its shard build failed. */
export function readEngineFormat(sha, { exact = false } = {}) {
  mkdirSync('tmp', { recursive: true });
  const dir = mkdtempSync(join('tmp', 'engine-candidate-'));
  const url = 'https://github.com/project-wildshard/engine.git';
  try {
    const git = (...args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'inherit'] });
    git('init', '-q', '--bare', '.');
    git('fetch', '-q', '--depth=1', '--filter=blob:none', url, sha);
    const pkg = JSON.parse(git('show', 'FETCH_HEAD:package.json'));
    if (!exact) {
      const tree = new Set(git('ls-tree', '-r', '-z', '--name-only', 'FETCH_HEAD').split('\0').filter(Boolean));
      const missing = missingExports(pkg.exports, tree);
      if (missing.length > 0) {
        const packed = git('ls-remote', url, `refs/heads/ring3/${sha}`).split(/\s/u)[0] || undefined;
        throw new Error(unpackedRefusal(sha, missing, packed));
      }
    }
    return pkg.dependencies?.[formatName];
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const engine = process.env.CANDIDATE_ENGINE;
  const sharddev = process.env.CANDIDATE_SHARDDEV;
  if (engine || sharddev) {
    const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
    const engineFormat = engine && /^[a-f0-9]{40}$/u.test(engine) ? readEngineFormat(engine, { exact: process.env.CANDIDATE_EXACT_SOURCE === '1' }) : undefined;
    if (engineFormat) console.log(`select-candidate: every ${formatName} edge follows engine ${engine.slice(0, 9)}: ${engineFormat}`);
    writeFileSync('package.json', `${JSON.stringify(selectCandidate(pkg, { engine, sharddev, engineFormat }), null, 2)}\n`);
  }
}
