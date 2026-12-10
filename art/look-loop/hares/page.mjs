// hare-look: open one dev page (one headless Chromium), entered, time pinned. Shared by the probe and the shoot.
import { chromium } from 'playwright';

export async function openPage(url, { time = 'midday', viewport = [1280, 800] } = {}) {
  const browser = await chromium.launch({ headless: true, args: ['--mute-audio', '--use-angle=metal', '--ignore-gpu-blocklist', '--use-mock-keychain', '--password-store=basic'] });
  const ctx = await browser.newContext({ viewport: { width: viewport[0], height: viewport[1] }, deviceScaleFactor: 1 });
  const fixture = (f) => ctx.addInitScript((f) => {
    const storage = f.scope === 'session' ? sessionStorage : localStorage, name = `wildshard.save.v2@2.${f.scope}`;
    const doc = JSON.parse(storage.getItem(name) ?? '{"keys":{}}'); doc.keys ??= {};
    const prev = doc.keys[f.key]?.data;
    doc.keys[f.key] = { v: 1, data: f.merge ? { ...(typeof prev === 'object' && prev ? prev : {}), ...f.data } : f.data };
    storage.setItem(name, JSON.stringify(doc));
    if (!localStorage.getItem('wildshard.save.v2@2.global')) localStorage.setItem('wildshard.save.v2@2.global', '{"keys":{}}');
  }, f);
  await fixture({ scope: 'device', key: 'devMode', data: true });
  await fixture({ scope: 'global', key: 'settings', data: { tier: 'desktop', volume: 0, time, weather: 'clear' }, merge: true });
  await fixture({ scope: 'device', key: 'nameAsked', data: true });
  await ctx.addInitScript({ content: 'window.__wildshardHarness=Object.assign(window.__wildshardHarness??{},{"seed":357});' });
  await ctx.addInitScript(() => {
    const mount = () => { const s = document.createElement('style'); s.textContent = '.ws-perf,.ws-perf-panel,.ws-game-developer,.ws-game-dev-alert,.ws-grid-budget,.ws-memory-warning,.ws-game-boundary{visibility:hidden!important}'; document.head.append(s); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true }); else mount();
  });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message.slice(0, 300)));
  page.on('console', m => { if (m.type() === 'error') errors.push(`console: ${m.text().slice(0, 300)}`); });
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => Boolean(window.__wildshard?.world?.hud?.entered && !document.querySelector('.ws-load') && window.__wildshard.world.game.frameGate()), undefined, { timeout: 300_000 });
  if (await page.evaluate(() => window.__wildshard.world.hud.paused)) await page.keyboard.press('Escape');
  return { browser, page, errors };
}
export const sleep = ms => new Promise(r => { setTimeout(r, ms); });
