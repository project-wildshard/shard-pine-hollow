#!/usr/bin/env node
// pine-economy-proof.mjs: Pine's shop, B input, real hit wire and saved worker, played on a built engine page.
// Moved here from engine's src/scripts/worker-client-pine.mjs (HOST-AUDIT HA5: no engine path names a zone); the steps
// are the same. Opt-in and by hand, outside hooks and CI: one muted Chromium, an iPhone 16 Pro context.
//
//   node src/scripts/pine-economy-proof.mjs --base=<engine page url> --engine=<engine checkout root>
//
// --base is an engine page serving pine-hollow (engine `src/scripts/serve-build.sh`, or `pnpm dev` there). --engine is
// that engine's checkout: the paid save is a native continuation written by its own source (bake-loader, headless
// resident, inventory law, roster), as a saved worker writes one. Prints PASS/FAIL per step; exit 1 on any FAIL.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { saveFixture } from '@wildshard/sdk/headless/scripts/debug-settings.mjs';
import { FLOOR_GRID_ENTER } from '@wildshard/sdk/headless/scripts/frame-floor-navigation.mjs';
import { enterZone } from '@wildshard/sdk/headless/scripts/zone-entry.mjs';
import { KEYCHAIN_ARGS } from './.kit/chromium-keychain.mjs';

const arg = (/** @type {string} */ name) => process.argv.find(value => value.startsWith(`--${name}=`))?.slice(name.length + 3);
const BASE = arg('base'), ENGINE_ARG = arg('engine') ?? process.env.PINE_PROOF_ENGINE_ROOT;
if (BASE === undefined || ENGINE_ARG === undefined) {
  console.error('usage: node src/scripts/pine-economy-proof.mjs --base=<engine page url> --engine=<engine checkout root>');
  process.exit(2);
}
const ENGINE = resolve(ENGINE_ARG);
if (!existsSync(resolve(ENGINE, 'src/scripts/bake-loader.mjs'))) { console.error(`--engine=${ENGINE} is not an engine checkout`); process.exit(2); }

// The same native continuation a saved worker writes, with only the starting payment supplied by the fixture.
export const paidSave = (variant = 'ghost') => JSON.parse(execFileSync(process.execPath, ['--import', './src/scripts/bake-loader.mjs', '--input-type=module', '-e', `
  import { readFileSync } from 'node:fs';
  import { resolve } from 'node:path';
  import { readBuiltShardfile } from './src/scripts/built-folder.mjs';
  import { loadHeadlessFolder } from './src/server/host/headlessFolder.ts';
  import { createNativeHeadlessResident } from './src/server/host/headlessRuntime.ts';
  import { outputDescriptor } from './src/shared/game/shardfile/outputDescriptor.ts';
  import { creditNativeInventory } from './src/shared/game/inventoryLaw.ts';
  import { populationRoster } from './src/server/game/population/roster.ts';
  import { loadRapier } from './src/shared/engine/physics/rapier.ts';
  import { serializeSimSnapshot, snapshotSimHostBytes } from './src/shared/engine/sim/snapshot.ts';
  const directory = process.env.PINE_PROOF_PRODUCT || readBuiltShardfile(resolve('.'), 'pine-hollow'), product = await loadHeadlessFolder(directory), descriptor = outputDescriptor(product.shardfile);
  const assets = new Map(descriptor.index.files.map(file => [file.commons === true ? 'commons:' + file.hash : file.hash, Uint8Array.from(readFileSync(directory + '/' + file.path))]));
  const live = await createNativeHeadlessResident({ product, shard: product.shardfile, assets, rapier: await loadRapier(readFileSync('public/assets/physics/rapier.wasm')) }, undefined, { room: true });
  creditNativeInventory(live.host, 'pack', { item: 'amber-resin', count: 30 });
  creditNativeInventory(live.host, 'pack', { item: 'bear-pelt', count: 2 });
  const roster = await product.json('actors/roster.json');
  const target = populationRoster(live.host, roster.step).spawn('deer', 5, -225, 0, process.argv[1] ?? 'ghost');
  const snapshot = serializeSimSnapshot(snapshotSimHostBytes(live.host)); live.dispose();
  console.log(JSON.stringify({ save: { tick: 0, snapshot }, target: { id: target.entityId, x: target.position.x, y: target.position.y, z: target.position.z, scale: target.scale } }));
`, variant], { cwd: ENGINE, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }).trim());
/** @param {import('playwright').Browser} browser @param {import('playwright').BrowserContextOptions} phone @param {string} base @param {(name: string, run: () => Promise<unknown>) => Promise<boolean>} step */
export async function pineEconomy(browser, phone, base, step) {
  const context = await browser.newContext(phone), page = await context.newPage(), errors = /** @type {string[]} */ ([]);
  page.on('pageerror', error => errors.push(error.message));
  await saveFixture(context, { scope: 'device', key: 'devMode', data: true });
  const seed = paidSave();
  await saveFixture(context, { scope: 'standalone-lone-pine-hollow', key: 'continuation', once: 'pine-pack', data: seed.save });
  await saveFixture(context, { scope: 'pine-hollow', key: 'compendium', once: 'pine-journal', data: { 'ghost-stag': { s: 3, n: 4, t: 2, b: 200 } } });
  await saveFixture(context, { scope: 'pine-hollow', key: 'skins', once: 'pine-skins', data: { owned: ['scarback-furnace'], worn: {} } });
  const enter = async () => {
    await page.waitForFunction(() => (/** @type {any} */ (window)).__wildshard?.world?.player !== undefined, undefined, { timeout: 150_000 });
    await page.evaluate(FLOOR_GRID_ENTER);
    await page.waitForFunction(() => (/** @type {any} */ (window)).__workerClient?.().frames > 30, undefined, { timeout: 60_000 });
  };
  const read = () => page.evaluate(() => { const { shard } = (/** @type {any} */ (window)).__wildshard, r = (/** @type {any} */ (window)).__workerClient(); return { selected: shard.loadout.bolt, pitch: shard.loadout.count('pitch'), iron: shard.loadout.count('iron'), finish: shard.play.skins.has('hollow-ash'), resin: shard.play.inventory.count('amber-resin'), owned: r.owned, errors: r.closed, kills: r.kills }; });
  /** @param {string} id */
  const buy = id => page.evaluate(wanted => { const shop = (/** @type {any} */ (window)).__wildshard.shard['pine.quest'].shop(); shop.open(); const good = shop.o.goods.find(row => row.id === wanted); const ok = good !== undefined && shop.onBuy(good); shop.close(); return ok; }, id);
  try {
    await enterZone(page, { zone: 'pine-hollow', base, flags: 'mute=1&nolock=1', waitUntil: 'load' }); await enter();
    await step('Pine: purchase pitch, select with B on the server', async () => {
      const accepted = await buy('pitch-bolts'); await page.waitForTimeout(600); await page.keyboard.press('KeyB');
      await page.waitForFunction(() => (/** @type {any} */ (window)).__workerClient().owned['ammo|pitch'] === 1, undefined, { timeout: 3000 });
      const r = await read(); return { ok: accepted && r.selected === 'pitch' && r.pitch === 10 && r.owned['ammo|pitch'] === 1 && r.resin === 27, ...r };
    });
    await step('Pine: a finish trade grants usable ownership', async () => {
      const accepted = await buy('hollow-ash');
      await page.waitForFunction(() => (/** @type {any} */ (window)).__wildshard.shard.play.skins.has('hollow-ash'), undefined, { timeout: 3000 }).catch(() => undefined);
      const r = await read(); return { ok: accepted && r.finish && r.resin === 21, ...r };
    });
    await step('Pine: a second finish purchase takes nothing', async () => {
      const before = await read(), accepted = await buy('hollow-ash'); await page.waitForTimeout(300); const r = await read(); return { ok: !accepted && r.resin === before.resin, ...r };
    });
    await step('Pine: a real ghost deer kill records its weight and creates a finish pickup', async () => {
      await page.evaluate(() => { (/** @type {any} */ (window)).__workerClientHits(60); });
      const end = Date.now() + 8000;
      while (Date.now() < end && (await read()).kills === 0) {
        const at = await page.evaluate(() => {
          const { world } = (/** @type {any} */ (window)).__wildshard, body = ((/** @type {any} */ (Reflect.get(window.__wildshard.shard, 'grid')))?.animals?.() ?? world.animals).animals.filter(row => row.variant === 'ghost' && row.alive).sort((a, b) => a.position.distanceTo(world.player.position) - b.position.distanceTo(world.player.position))[0];
          if (body === undefined || !body.alive) return null;
          const { player } = world, { x, y, z } = body.position;
          player.link.place(x, y, z + 5, 0);
          return { x, y, z };
        });
        await page.waitForTimeout(150);
        if (at !== null) await page.evaluate(({ x, y, z }) => {
          const { player, game } = (/** @type {any} */ (window)).__wildshard.world, dx = x - player.position.x, dz = z - player.position.z;
          player.yaw = Math.atan2(-dx, -dz); player.pitch = Math.atan2(y + 0.9 - player.position.y - 1.68, Math.hypot(dx, dz)); game.app.input.press('attack');
        }, at);
        await page.waitForTimeout(200);
      }
      await page.waitForTimeout(600);
      const out = await page.evaluate(() => { const r = (/** @type {any} */ (window)).__workerClient(), doc = JSON.parse(localStorage.getItem('wildshard.save.v2@2.pine-hollow') ?? '{}'); return { kills: r.kills, hits: r.hits, held: r.held, lines: r.owned, journal: doc.keys?.compendium?.data, enabled: (/** @type {any} */ (window)).__wildshard.world.weapons.enabled, prompt: ((/** @type {any} */ (Reflect.get(window.__wildshard.shard, 'grid')))?.interactables?.() ?? (/** @type {any} */ (window)).__wildshard.world.interactables).some(row => row.label === 'Take the Ghost Stag crossbow') }; });
      return { ok: out.kills === 1 && out.prompt && out.journal?.['ghost-stag']?.t === 3 && out.journal?.['ghost-stag']?.b === 271, ...out, scale: seed.target.scale };
    });
    await step('Pine: the special shot spends pitch and the crossbow reloads', async () => {
      await page.keyboard.press('KeyR');
      await page.waitForFunction(() => (/** @type {any} */ (window)).__wildshard.world.crossbow.state.loaded, undefined, { timeout: 4000 });
      const r = await read(); return { ok: r.pitch === 9 && r.iron === 30 && r.selected === 'pitch' && r.owned['ammo.pitch'] === 10, ...r };
    });
    await step('Pine: saves retain the unclaimed drop, journal and finish purchases', async () => {
      await page.evaluate(() => (/** @type {any} */ (window)).__workerClientSave()); await enterZone(page, { zone: 'pine-hollow', base, flags: 'mute=1&nolock=1', waitUntil: 'load' }); await enter();
      await page.waitForFunction(() => ((/** @type {any} */ (Reflect.get(window.__wildshard.shard, 'grid')))?.interactables?.() ?? (/** @type {any} */ (window)).__wildshard.world.interactables).some(row => row.label === 'Take the Ghost Stag crossbow' && row.radius > 0), undefined, { timeout: 4000 });
      const r = await read(), out = await page.evaluate(() => ({ journal: JSON.parse(localStorage.getItem('wildshard.save.v2@2.pine-hollow') ?? '{}').keys?.compendium?.data, legacy: (/** @type {any} */ (window)).__wildshard.shard.play.skins.has('scarback-furnace') }));
      return { ok: r.finish && r.pitch === 9 && r.selected === 'pitch' && r.owned['finish-drop.ghost-stag'] === 1 && out.journal?.['ghost-stag']?.t === 3 && out.legacy, ...r, ...out };
    });
    await step('Pine: a distant claim grants nothing', async () => {
      await page.evaluate(() => { const { world } = (/** @type {any} */ (window)).__wildshard; world.player.link.place(-100, 0, -225, 0); }); await page.waitForTimeout(250);
      await page.evaluate(() => { (/** @type {any} */ (window)).__wildshard.world.weapons.interact('finish.claim.ghost-stag'); }); await page.waitForTimeout(400);
      return page.evaluate(() => ({ ok: !(/** @type {any} */ (window)).__wildshard.shard.play.skins.has('ghost-stag') && (/** @type {any} */ (window)).__workerClient().owned['finish-drop.ghost-stag'] === 1 }));
    });
    await step('Pine: take the finish pickup, once, on server confirmation', async () => {
      const at = await page.evaluate(() => { const prompt = ((/** @type {any} */ (Reflect.get(window.__wildshard.shard, 'grid')))?.interactables?.() ?? (/** @type {any} */ (window)).__wildshard.world.interactables).find(row => row.label === 'Take the Ghost Stag crossbow' && row.radius > 0); return prompt === undefined ? null : { x: prompt.position.x, y: prompt.position.y, z: prompt.position.z }; });
      if (at === null) return { ok: false, why: 'no pickup' };
      await page.evaluate(({ x, y, z }) => { (/** @type {any} */ (window)).__wildshard.world.player.link.place(x, y, z + 0.5, 0); }, at); await page.waitForTimeout(350); await page.keyboard.press('KeyE');
      await page.waitForFunction(() => (/** @type {any} */ (window)).__wildshard.shard.play.skins.has('ghost-stag'), undefined, { timeout: 3000 });
      await page.evaluate(() => { (/** @type {any} */ (window)).__wildshard.world.weapons.interact('finish.claim.ghost-stag'); }); await page.waitForTimeout(400);
      await page.waitForFunction(() => { const { owned } = (/** @type {any} */ (window)).__workerClient(); return owned['finish.ghost-stag'] === 1 && owned['finish-drop.ghost-stag'] === undefined; }, undefined, { timeout: 3000 });
      const out = await page.evaluate(() => ({ owned: (/** @type {any} */ (window)).__workerClient().owned, taken: JSON.parse(localStorage.getItem('wildshard.save.v2@2.pine-hollow') ?? '{}').keys?.compendium?.data?.['ghost-stag']?.t }));
      return { ok: out.owned['finish.ghost-stag'] === 1 && out.owned['finish-drop.ghost-stag'] === undefined && out.taken === 3, ...out };
    });
    await step('Pine: the claimed finish and totals survive another reload', async () => {
      await page.evaluate(() => (/** @type {any} */ (window)).__workerClientSave()); await enterZone(page, { zone: 'pine-hollow', base, flags: 'mute=1&nolock=1', waitUntil: 'load' }); await enter();
      const out = await page.evaluate(() => ({ finish: (/** @type {any} */ (window)).__wildshard.shard.play.skins.has('ghost-stag'), owned: (/** @type {any} */ (window)).__workerClient().owned, taken: JSON.parse(localStorage.getItem('wildshard.save.v2@2.pine-hollow') ?? '{}').keys?.compendium?.data?.['ghost-stag']?.t }));
      return { ok: out.finish && out.owned['finish-drop.ghost-stag'] === undefined && out.taken === 3 && errors.length === 0, ...out, errors };
    });
  } finally { await context.close(); }
}

const { chromium, devices } = await import('./browser-playwright.mjs');
const { defaultBrowserType: _engine, ...phone } = devices['iPhone 16 Pro'];
const launched = await chromium.launch({ args: [...KEYCHAIN_ARGS, '--use-angle=metal', '--ignore-gpu-blocklist'] });
/** @type {{ name: string, ok: boolean }[]} */
const steps = [];
/** @param {string} name @param {() => Promise<unknown>} run */
const step = async (name, run) => {
  let ok = false, note = '';
  const at = Date.now();
  try { const out = /** @type {any} */ (await run()); ok = out === true || out?.ok === true; note = typeof out === 'object' && out !== null ? JSON.stringify(out) : String(out); }
  catch (error) { note = `threw: ${String(error).slice(0, 300)}`; }
  steps.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  (${Math.round((Date.now() - at) / 1000)} s)  ${note.slice(0, 2400)}`);
  return ok;
};
try { await pineEconomy(launched, phone, BASE, step); }
catch (error) { steps.push({ name: 'pine economy', ok: false }); console.log(`FAIL  pine economy  threw: ${String(error).slice(0, 300)}`); }
finally { await launched.close(); }
const failed = steps.filter(row => !row.ok).map(row => row.name);
console.log(JSON.stringify({ gate: 'pine-economy-proof', pass: steps.length > 0 && failed.length === 0, failed }));
process.exit(steps.length > 0 && failed.length === 0 ? 0 : 1);
