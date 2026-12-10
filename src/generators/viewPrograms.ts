import { emitNamedBlobs, nameBlob } from '@wildshard/sdk/blobs';
import { scriptV2Revisions } from '@wildshard/sdk/decisionScripts';
import { parseBakedTerrain } from '@wildshard/format/bakedTerrainBytes';
import { bakedSamplers } from '@wildshard/format/bakedTerrainSampling';
import type { ProjectGenerationContext } from '@wildshard/sdk/projectGeneration';
import story from '../data/forestStory.json' with { type: 'json' };
import waterLook from '../data/waterLook.json' with { type: 'json' };
import { HARE_VIEWS, PAGE_LIFE_VIEWS, QUEST_VIEWS_WIRED } from './viewSwitches';
import { PAGE_LIFE, pageLife } from './pageLife';
import { pineQuestSites } from './bake-timber-scenes.mjs';
import { pineAmbientPerches } from './perchInputs';
import { wildlifeDataSource, wildlifeGround, wildlifeViewRows } from './wildlifeViews';
import { skinningDataSource, skinningViewRows } from './skinningViews';
import { hollowSecretTrigger, questViewProgram, questViewsDataSource, stagGuide, type QuestPuffs } from './questViewRows';
import { PINE_QUEST_RUNTIME } from './questRuntime';
import { PAGE_STORY } from './pageStory';
import { JOURNAL } from './journalContent';
import { hareViewRows, hareViewsDataSource } from './hares';
import { POOL_LEVEL } from './geographyRows';
import { TERRAIN_SOURCE, type PineSources } from './pineSources';

/**
 * HOST-AUDIT HA16: Pine's view programs as built files and rows. Each module compiles from its behaviour source and the
 * data source its generator writes, exactly as its proof (test/pine-*-view*.test.ts) compiles it, and ships as a named
 * critical view module (`views/<id>.wasm`) with its `view/modules` contract and its `view.program` client feature.
 */

interface ViewModule { readonly id: string; readonly source: string; readonly data: string; readonly dataSource: string; readonly rows: { readonly budget: { readonly pages: number; readonly ioBytes: number } } }

/** The modules the switches turn on, in plan order. */
export async function pineViewModules(ctx: Pick<ProjectGenerationContext, 'cached'>, sources: PineSources): Promise<ViewModule[]> {
  const modules: ViewModule[] = [];
  if (PAGE_LIFE_VIEWS) {
    const life = pageLife(await pineAmbientPerches(ctx));
    const terrain = parseBakedTerrain(sources.bytes(TERRAIN_SOURCE));
    if (terrain === null) throw new Error('Pine terrain does not parse');
    const ground = wildlifeGround(bakedSamplers(terrain).heightAt);
    modules.push({ id: 'wildlife', source: 'behaviour/wildlife.as', data: 'wildlifeData.ts', dataSource: wildlifeDataSource(life, ground), rows: wildlifeViewRows(life) },
      { id: 'skinning', source: 'behaviour/skinning.as', data: 'skinningData.ts', dataSource: skinningDataSource(life), rows: skinningViewRows(life) });
  }
  if (HARE_VIEWS) modules.push({ id: 'hares', source: 'behaviour/hareViews.as', data: 'hareViewsData.ts', dataSource: hareViewsDataSource(), rows: hareViewRows() });
  if (QUEST_VIEWS_WIRED) {
    const pool = waterLook.surfaces.pool, t = pool.transition;
    const views = { wheel: story.wheel, pool: { level: { look: pool.look, param: 'level' }, fade: { look: waterLook.surfaces.trickle.look, param: 'fade' } } };
    // HA19 (Wave 2): the lead's and the night spawns' puffs, as the quest runtime's pages declared them
    const puffs: QuestPuffs = { lead: PINE_QUEST_RUNTIME.leadPage.puffs, spawns: PINE_QUEST_RUNTIME.spawns.puffs };
    modules.push({ id: 'quest-views', source: 'behaviour/questViews.as', data: 'questViewsData.ts',
      dataSource: questViewsDataSource(views, { ...t, reveal: [t.reveal[0] ?? 0, t.reveal[1] ?? 1] }, puffs), rows: questViewProgram(views, POOL_LEVEL, puffs) });
  }
  return modules;
}

/** The view modules' bytes, files, `view/modules` rows and client features, and the pages their memory charges. */
export async function pineViewPrograms(ctx: Pick<ProjectGenerationContext, 'cached' | 'compileScriptV2'>, sources: PineSources): Promise<{
  files: ReturnType<typeof emitNamedBlobs>; modules: unknown[]; features: unknown[]; pages: number; bytes: ReadonlyMap<string, Uint8Array>;
}> {
  const revisions = scriptV2Revisions(), blobs = [], modules = [], features = [], bytes = new Map<string, Uint8Array>();
  let pages = 0;
  for (const view of await pineViewModules(ctx, sources)) {
    const { budget } = view.rows;
    // the authored module, read as every behaviour source is (a declared input of the step)
    const read = await ctx.cached({ id: `view-source-${view.id}`, inputs: [view.source] }, inputs => new Map([['main.as', inputs.get(view.source) ?? new Uint8Array()]]));
    const source = new TextDecoder('utf-8', { fatal: true }).decode(read.get('main.as'));
    if (source.length === 0) throw new Error(`Missing Pine view source ${view.source}`);
    const module = await ctx.compileScriptV2(source, { lane: 'view', ioBytes: budget.ioBytes, maximumPages: budget.pages, sources: { [view.data]: view.dataSource } });
    const script = { abi: 2 as const, lane: 'view' as const, pages: budget.pages, ioBytes: budget.ioBytes, compilerRevision: revisions.compiler, admissionRevision: revisions.admission };
    const blob = nameBlob(`views/${view.id}.wasm`, 'wasm', module, { critical: true, script });
    blobs.push(blob); bytes.set(view.id, module); pages += budget.pages;
    modules.push({ id: `pine.${view.id}`, module: `blobs/wasm/${blob.file.hash}.wasm`, side: 'view', ...script });
    // a module that sounds nothing declares no sounds (the format refuses an empty cue list): the hare view's rows
    const { sounds, ...silent } = view.rows as typeof view.rows & { readonly sounds?: { readonly cues: readonly string[] } };
    features.push({ kind: 'view.program', id: view.id, rows: sounds === undefined || sounds.cues.length > 0 ? view.rows : silent, module: `views/${view.id}.wasm` });
  }
  return { files: emitNamedBlobs(blobs), modules, features, pages, bytes };
}

/** The client plan with the old hosts the switches retire taken out and the view programs added, and the modules'
 *  `view/modules` rows: platform rows that replace the static output's `client/plan` (none when every switch is off). */
export function viewClientPlan(plan: unknown, views: { readonly modules: readonly unknown[]; readonly features: readonly unknown[] }): ['client/plan' | 'view/modules', unknown][] {
  if (!PAGE_LIFE_VIEWS && !QUEST_VIEWS_WIRED && views.features.length === 0) return [];
  if (typeof plan !== 'object' || plan === null || !('features' in plan) || !Array.isArray(plan.features)) throw new Error('Pine client plan lacks its features');
  const retired = new Set([...(PAGE_LIFE_VIEWS ? ['page.life'] : []), ...(QUEST_VIEWS_WIRED ? ['quest.views'] : [])]);
  const kept = (plan.features as unknown[]).filter(row => !(typeof row === 'object' && row !== null && 'kind' in row && typeof row.kind === 'string' && retired.has(row.kind)));
  return [['client/plan', { ...plan, features: [...kept, ...views.features] }] as ['client/plan', unknown], ...(views.modules.length === 0 ? [] : [['view/modules', [...views.modules]] as ['view/modules', unknown]])];
}

/** The quest rows quest.views' secret leaves to (QUEST_VIEWS_WIRED): the hollow log's region trigger with its height band
 *  and toast, raising `secret:log` for each player on the server, and the flag declared. HA19 (Wave 2): and its chapter
 *  lead as the `stag` step's guide. Unchanged when off. */
export function questViewQuests<Q extends { readonly flags: readonly string[]; readonly triggers: readonly unknown[] }>(quests: Q, sources: PineSources): Q {
  if (!QUEST_VIEWS_WIRED) return quests;
  const hollow = pineQuestSites(sources).hollow;
  const trigger = hollowSecretTrigger({ mid: [hollow.mid[0], hollow.mid[1], hollow.mid[2]], floorY: hollow.floorY }, story.secret);
  const achievements = (quests as { readonly achievements?: readonly { readonly id: string }[] }).achievements;
  return { ...quests, flags: quests.flags.includes(trigger.flag) ? quests.flags : [...quests.flags, trigger.flag], triggers: [...quests.triggers, trigger],
    guides: [pineStagGuide()], ...(achievements === undefined ? {} : { achievements: journalCompendium(achievements) }) };
}

/** HA19 (Wave 2): the journal achievement quest.views counted (every journal entry seen or taken, once) as the format's
 *  compendium achievement. */
export function journalCompendium<A extends { readonly id: string }>(achievements: readonly A[]): A[] {
  if (!achievements.some(row => row.id === 'journal')) throw new Error('Pine lacks its journal achievement');
  return achievements.map(row => row.id === 'journal' ? { ...row, compendium: { id: JOURNAL.id, reached: 'seen' } } : row);
}

/** HA19 (Wave 2): the chapter lead (the quest runtime's lead page and walk) as a guide, its appear and done the chapter
 *  decision's `leadAppear` and `leadDone` effects. */
export function pineStagGuide(): ReturnType<typeof stagGuide> {
  const actions = PAGE_STORY.chapters?.decision?.actions, appear = actions?.['leadAppear'], done = actions?.['leadDone'];
  if (appear === undefined || done === undefined) throw new Error('Pine chapter lead lacks its decision effects');
  // the lead page spawned its actor by kind; the guide names the species row of that kind
  return stagGuide(`pine.creature.${PINE_QUEST_RUNTIME.leadPage.actor.kind}`, PINE_QUEST_RUNTIME.leadPage, PINE_QUEST_RUNTIME.lead, { appear, done });
}

/** The pages the switched-on view modules hold (charged to the library as the ambient guest's were), from their rows. */
export function viewModulePages(): number {
  return (PAGE_LIFE_VIEWS ? wildlifeViewRows(PAGE_LIFE).budget.pages + skinningViewRows(PAGE_LIFE).budget.pages : 0) + (HARE_VIEWS ? hareViewRows().budget.pages : 0)
    + (QUEST_VIEWS_WIRED ? 1 : 0);
}
