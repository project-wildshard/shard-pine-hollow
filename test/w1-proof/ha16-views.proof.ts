// HOST-AUDIT HA16 proof (scratch, not committed): the built product's view programs.
// 1. its client plan carries the four view.program features and no page.life / quest.views;
// 2. each module in the product is byte for byte the module its test (test/pine-*-view*.test.ts) compiles and runs;
// 3. the engine's client plan loader admits the plan and each module's v2 view contract;
// 4. every cue the view programs sound routes to the same bank shot page life made, at the same point and gain.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from 'vitest';
import { enginePackagePath } from '@wildshard/sdk/headless';
import { compileScriptV2 } from '@wildshard/sdk/compileScriptV2';
import { hashImmutableBytes } from '@wildshard/sdk/immutable';
import { parseBakedTerrain } from '@wildshard/format/bakedTerrainBytes';
import { bakedSamplers } from '@wildshard/format/bakedTerrainSampling';
import bindings from '../../src/data/terrainBindings.json' with { type: 'json' };
import story from '../../src/data/forestStory.json' with { type: 'json' };
import waterLook from '../../src/data/waterLook.json' with { type: 'json' };
import { pageLife, PAGE_LIFE } from '../../src/generators/pageLife';
import { pineAmbientPerches } from '../../src/generators/perchInputs';
import { wildlifeDataSource, wildlifeGround, wildlifeViewRows } from '../../src/generators/wildlifeViews';
import { skinningBeat, skinningDataSource, skinningViewRows } from '../../src/generators/skinningViews';
import { questViewProgram, questViewsDataSource, type QuestPuffs } from '../../src/generators/questViewRows';
import { PINE_QUEST_RUNTIME } from '../../src/generators/questRuntime';
import { hareViewRows, hareViewsDataSource } from '../../src/generators/hares';
import { POOL_LEVEL } from '../../src/generators/geographyRows';
import { HARE_VIEWS, PAGE_LIFE_VIEWS, QUEST_VIEWS_WIRED, VIEW_SOUNDS_ROUTED } from '../../src/generators/viewSwitches';

const engine = path.dirname(enginePackagePath);
const OUT = process.env['WS_PRODUCT'] ?? 'out/pine-hollow';
// a linked checkout names its sha and diff, an installed release its version
const linked = existsSync(path.join(engine, '.git'));
const sha = linked ? execFileSync('git', ['-C', engine, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim() : `release ${(JSON.parse(readFileSync(path.join(engine, 'package.json'), 'utf8')) as { version: string }).version}`;
const dirty = linked ? execFileSync('git', ['-C', engine, 'diff', '--stat'], { encoding: 'utf8' }).trim().split('\n').at(-1) ?? '' : '';
console.log(JSON.stringify({ engine: sha, diff: dirty || '(clean)', product: OUT }));

const shard = JSON.parse(readFileSync(path.join(OUT, 'shard.json'), 'utf8')) as { files: { name?: string; path: string; hash: string }[] };
const named = (name: string): Uint8Array => {
  const row = shard.files.find(file => file.name === name); if (row === undefined) throw new Error(`no ${name} in the product`);
  return new Uint8Array(readFileSync(path.join(OUT, row.path)));
};
interface Feature { kind: string; id?: string; module?: string; rows?: { budget: { ioBytes: number; pages: number }; sounds?: { cues: string[] } } }
const plan = JSON.parse(readFileSync(path.join(OUT, 'sections/client/plan.json'), 'utf8')) as { features: Feature[] };
const views = plan.features.filter(row => row.kind === 'view.program');
// the programs the switches stand (viewSwitches.ts), and the old host each one replaces
const on = [...PAGE_LIFE_VIEWS ? ['wildlife', 'skinning'] : [], ...HARE_VIEWS ? ['hares'] : [], ...QUEST_VIEWS_WIRED ? ['quest-views'] : []];
console.log(JSON.stringify({ switches: { PAGE_LIFE_VIEWS, HARE_VIEWS, QUEST_VIEWS_WIRED } }));

test('the client plan carries the switched-on view programs and not the hosts they replace', () => {
  console.log(JSON.stringify({ kinds: plan.features.map(row => row.kind + (row.id === undefined ? '' : `:${row.id}`)) }));
  expect(views.map(row => row.id).sort()).toEqual([...on].sort());
  expect(plan.features.some(row => row.kind === 'page.life')).toBe(!PAGE_LIFE_VIEWS);
  expect(plan.features.some(row => row.kind === 'quest.views')).toBe(!QUEST_VIEWS_WIRED);
  expect(shard.files.some(file => file.name === 'actors/page-life.json')).toBe(!PAGE_LIFE_VIEWS);
  expect(shard.files.some(file => file.name === 'quests/forest-story.json')).toBe(!QUEST_VIEWS_WIRED);
});

test('each module in the product is the module its test compiles', async () => {
  // the tests' own inputs: test/pine-wildlife-view.test.ts (perches from the snags and bark, the baked terrain's grid),
  // pine-skinning-view (PAGE_LIFE), pine-hare-view, pine-quest-view-rows
  const read = (url: string): Uint8Array => new Uint8Array(readFileSync(path.join('src/static', url)));
  const perches = await pineAmbientPerches({ cached: async (row: { inputs: readonly string[] }, make: (files: ReadonlyMap<string, Uint8Array>) => unknown) =>
    make(new Map(row.inputs.map(url => [url, read(url)]))) } as never);
  const life = pageLife(perches), terrain = parseBakedTerrain(readFileSync(bindings.terrain));
  if (terrain === null) throw new Error('terrain');
  const ground = wildlifeGround(bakedSamplers(terrain).heightAt);
  const pool = waterLook.surfaces.pool, t = pool.transition;
  const puffs: QuestPuffs = { lead: PINE_QUEST_RUNTIME.leadPage.puffs, spawns: PINE_QUEST_RUNTIME.spawns.puffs };
  const qv = { wheel: story.wheel, pool: { level: { look: pool.look, param: 'level' }, fade: { look: waterLook.surfaces.trickle.look, param: 'fade' } } };
  const cases = [
    { id: 'wildlife', file: 'src/behaviour/wildlife.as', rows: wildlifeViewRows(life), sources: { 'wildlifeData.ts': wildlifeDataSource(life, ground) } },
    { id: 'skinning', file: 'src/behaviour/skinning.as', rows: skinningViewRows(PAGE_LIFE), sources: { 'skinningData.ts': skinningDataSource(PAGE_LIFE) } },
    { id: 'hares', file: 'src/behaviour/hareViews.as', rows: hareViewRows(), sources: { 'hareViewsData.ts': hareViewsDataSource() } },
    // HA19 (Wave 2): the module carries the lead's and the spawns' puff pools, as viewPrograms.ts builds it
    { id: 'quest-views', file: 'src/behaviour/questViews.as', rows: questViewProgram(qv, POOL_LEVEL, puffs),
      sources: { 'questViewsData.ts': questViewsDataSource(qv, { ...t, reveal: [t.reveal[0] ?? 0, t.reveal[1] ?? 1] }, puffs) } },
  ];
  const { admitScriptV2 } = await import('@wildshard/format/scriptAdmissionV2');
  for (const c of cases.filter(row => on.includes(row.id))) {
    const bytes = await compileScriptV2(readFileSync(c.file, 'utf8'), { lane: 'view', ioBytes: c.rows.budget.ioBytes, maximumPages: c.rows.budget.pages, sources: c.sources });
    const built = named(`views/${c.id}.wasm`), feature = views.find(row => row.id === c.id);
    console.log(JSON.stringify({ module: c.id, test: hashImmutableBytes(bytes), product: hashImmutableBytes(built), bytes: built.length }));
    expect(hashImmutableBytes(built)).toBe(hashImmutableBytes(bytes));
    // the feature's rows are the rows the test ran (the hare view's empty sounds dropped, as the format asks)
    const { sounds, ...rest } = c.rows as typeof c.rows & { sounds?: { cues: string[] } };
    // (the format's parse adds its defaults, `pools: []`, so the test's rows are a subset)
    expect(feature?.rows).toMatchObject(sounds !== undefined && sounds.cues.length === 0 ? rest : c.rows);
    if (sounds !== undefined && sounds.cues.length === 0) expect(feature?.rows).not.toHaveProperty('sounds');
    // engine clientViewProgram installViewProgram's admission
    admitScriptV2(built, { lane: 'view', ioBytes: c.rows.budget.ioBytes });
  }
}, 600_000);

test('the engine client plan loader admits the built plan', async () => {
  const { loadHeadlessFolder } = await import(path.join(engine, 'src/server/host/headlessFolder.ts')) as { loadHeadlessFolder: (dir: string) => Promise<{ section: (name: string) => unknown; hasFile: (name: string) => boolean }> };
  const { admitClientPlan } = await import(path.join(engine, 'src/client/game/shardfile/clientPlan.ts')) as { admitClientPlan: (plan: unknown, product: unknown) => { features: readonly { kind: string }[] } };
  const product = await loadHeadlessFolder(path.resolve(OUT));
  const admitted = admitClientPlan(product.section('client/plan'), product);
  console.log(JSON.stringify({ admitted: admitted.features.filter(row => row.kind === 'view.program').length, of: admitted.features.length }));
  expect(admitted.features.filter(row => row.kind === 'view.program')).toHaveLength(on.length);
  for (const row of views) expect(product.hasFile(row.module ?? '')).toBe(true);
}, 300_000);

interface Shot { family: string; at: { x: number; y: number; z: number } | null; gain: number | undefined }
test.skipIf(!VIEW_SOUNDS_ROUTED)('every view sound routes to the shot page life made, at its point and gain', async () => {
  const { createCueRouter } = await import(path.join(engine, 'src/client/engine/audio/cueRouting.ts')) as {
    createCueRouter: (routes: readonly unknown[], ports: { voices: ReadonlyMap<string, unknown>; bindings?: readonly unknown[]; owners?: ReadonlyMap<string, object>; later?: (run: () => void, s: number) => void }) => (id: string, opts: object) => boolean };
  // the line every view sound runs (engine clientViewProgram installViewProgram): its cue through the page's audio cues
  const host = readFileSync(path.join(engine, 'src/client/game/shardfile/clientViewProgram.ts'), 'utf8');
  expect(host).toContain('ctx.app.audio?.cue(cue, placed ? { point: soundAt.set(x, y, z), gain } : { gain })');
  // and the engine installs a runtime page's audio-bus routes with no melee cues (plan/w1-engine's router, HA16)
  const router = readFileSync(path.join(engine, 'src/client/game/audio/runtimeAudio.ts'), 'utf8');
  expect(router, 'the engine routes a runtime page\'s audio-bus cues').toMatch(/bus\s*===\s*'audio'/);
  const audio = (JSON.parse(readFileSync(path.join(OUT, 'sections/audio/audio.json'), 'utf8')) as { audio?: unknown }).audio ?? JSON.parse(readFileSync(path.join(OUT, 'sections/audio/audio.json'), 'utf8'));
  const { routing, voiceBindings, bank } = audio as { routing: { id: string; bus?: string; actions: { voice: string }[] }[]; voiceBindings: { id: string; owner: string }[]; bank: { shots: string[] } };
  const shots: Shot[] = [], record = (family: string, opts?: { at?: { x: number; y: number; z: number }; gain?: number }): boolean => {
    shots.push({ family, at: opts?.at === undefined ? null : { x: opts.at.x, y: opts.at.y, z: opts.at.z }, gain: opts?.gain }); return true; };
  // the page's sound bank (DeclaredSoundBank.shot), as page life lent it and the engine's gameplay audio lends it
  const sfx = { shot: record, playback: {} };
  // the engine's own router for a page with no gameplay cues (runtimeAudio.ts installPageCues, plan/w1-engine 23dcc4feb),
  // on the product's audio rows, with the owners installRuntimeGameplayAudio lends it (its bank as sfx, and playback)
  const { installPageCues } = await import(path.join(engine, 'src/client/game/audio/runtimeAudio.ts')) as {
    installPageCues: (audio: { installCues: (cue: (id: string, opts: object) => boolean) => void }, rows: unknown, lent: { sfx: object; playback?: object }, scope: unknown) => void };
  const { Scope } = await import(path.join(engine, 'src/shared/engine/app/scope.ts')) as { Scope: new (name: string) => { dispose: () => void } };
  const scope = new Scope('pine-page-cues');
  let installed: ((id: string, opts: object) => boolean) | undefined;
  installPageCues({ installCues: router => { installed = router; } }, audio, { sfx, playback: sfx.playback }, scope);
  if (installed === undefined) throw new Error('the engine installed no page cue router');
  const cue = installed;
  // the held page's router (engine loadout/held.ts) binds every binding with its one owner: it must still bind
  const held = JSON.parse(readFileSync(path.join(OUT, 'sections/held/loadout.json'), 'utf8')) as { audio: { owner: string; impactVoice: string } }, loadout = held;
  const ports = { shot: record, later: () => undefined, echoDelay: 0.42, echoGain: 0.55 };
  expect(() => createCueRouter(structuredClone(routing), { voices: new Map([[held.audio.impactVoice, () => true]]), later: () => undefined, bindings: voiceBindings, owners: new Map([[loadout.audio.owner, ports]]) })).not.toThrow();
  console.log(JSON.stringify({ heldOwner: loadout.audio.owner, bindings: [...new Set(voiceBindings.map(row => row.owner))] }));
  const cues = [...new Set(views.flatMap(row => row.rows?.sounds?.cues ?? []))];
  expect(cues.length).toBeGreaterThan(0);
  let compared = 0;
  for (const id of cues) {
    expect(bank.shots, `${id} is a bank shot`).toContain(id);
    for (const placed of [true, false]) {
      const x = 12.5, y = 3.25, z = -40.125, gain = 0.73;
      // the view sound record, through the host line above
      shots.length = 0;
      expect(cue(id, placed ? { point: { x, y, z }, gain } : { gain })).toBe(true);
      // page life (engine population/pageLife.ts): sounds.shot(call.cue, { at: call, gain: call.gain }) for a bird's call,
      // shot(guide.cue, { at: lead, gain }), and shot(family, { gain }) for a cut
      const old: Shot = { family: id, at: placed ? { x, y, z } : null, gain };
      expect(shots).toEqual([old]); compared++;
    }
  }
  // the cuts are unplaced records (skinning.as) and the birds placed (wildlife.as): both shapes above
  console.log(JSON.stringify({ cues, compared, cuts: skinningBeat(PAGE_LIFE).sounds }));
  scope.dispose();
});
