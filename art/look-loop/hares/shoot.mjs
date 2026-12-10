// hare-look shoot: in one dev page, at one spot P, fixed cameras on the sun side and against the sun (close, and wide
// with a deer beside), one frame per mode:
//   none  no hare;  mask  the new hare's silhouette in flat magenta (the pixel mask)
//   old   the shipped forager: this page's wildlife posed draw (look/wildlife-draw.json, the lent `pine-wildlife`
//         material) as one instance of kind 4, the hare, at rest
//   new   the species skin as this build draws it: the engine's own skinned geometry and per-rig material (tint and all)
//         on a rest-posed copy of its skeleton
//   v22   `new` with the material put back to 0.0.22's binding (pbr defaults: metal 1, roughness 1, one side)
// Both hares stand at rest on P, the same yaw and scale. Other hares are hidden; the deer shots move one deer beside.
//   node shoot.mjs <url> <time: midday|sunset> <out dir> <tag>     (MODES=none,mask,old,new to pick)
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openPage, sleep } from './page.mjs';

const [url, time, out, tag] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const P = { x: 32, y: 3.555, z: -216 };
const MODES = (process.env.MODES ?? 'none,mask,old,new').split(',');
const { browser, page, errors } = await openPage(url, { time });
try {
  await page.addStyleTag({ content: 'body *{visibility:hidden!important}canvas{visibility:visible!important}.ws-minimap,.ws-minimap *{visibility:hidden!important}' });
  await page.waitForFunction(() => {
    let hare = false, draw = false;
    window.__wildshard.world.game.scene.traverse(o => { if (o.isSkinnedMesh && o.geometry.getAttribute('position').count === 1021) hare = true; if (o.isInstancedMesh && o.name === 'pine-wildlife') draw = true; });
    return hare && draw;
  }, undefined, { timeout: 180_000 });
  await sleep(4000);
  const info = await page.evaluate(async (P) => {
    const probe = window.__wildshard, w = probe.world, scene = w.game.scene;
    let root = scene; while (root.parent) root = root.parent;
    const hares = [], deer = []; let draw = null, sun = null;
    root.traverse(o => {
      if (o.isSkinnedMesh && o.geometry.getAttribute('position').count === 1021) hares.push(o);
      if (o.isSkinnedMesh && o.parent?.name === 'animals' && [o.material].flat()[0]?.roughness === 0.82 && o.position.lengthSq() > 0) deer.push(o);
      if (o.isInstancedMesh && o.name === 'pine-wildlife' && draw === null) draw = o;
      if (o.isDirectionalLight && (sun === null || o.intensity > sun.intensity)) sun = o;
    });
    const H = hares[0], D = deer[0];
    const V3 = H.position.constructor, Q = H.quaternion.constructor, E = H.rotation.constructor, M4 = H.matrix.constructor;
    // the old hare: this page's wildlife draw, one instance, the hare kind at rest
    const src = draw.geometry, geo = new src.constructor();
    for (const [k, a] of Object.entries(src.attributes)) if (!a.isInstancedBufferAttribute && k !== 'instanceMatrix') geo.setAttribute(k, a);
    geo.setIndex(src.getIndex());
    const IA = src.getAttribute('aAnim').constructor;
    geo.setAttribute('aAnim', new IA(new Float32Array([0, 0, 0, 0]), 4));
    geo.setAttribute('aAnim2', new IA(new Float32Array([4, 0, 0, 1]), 4));
    const old = new draw.constructor(geo, draw.material, 1);
    old.name = 'hare-look:old'; old.frustumCulled = false; old.castShadow = draw.castShadow; old.receiveShadow = draw.receiveShadow; old.visible = false;
    scene.add(old);
    // the new hare: a rest-posed copy of the engine's rig (its geometry and its material), bound at the origin
    const Bone = H.skeleton.bones[0].constructor, Skel = H.skeleton.constructor;
    const binds = H.skeleton.boneInverses.map(m => new M4().copy(m).invert());
    const bones = H.skeleton.bones.map(b => { const n = new Bone(); n.name = b.name; return n; });
    const copy = new H.constructor(H.geometry, H.material);
    copy.name = 'hare-look:new'; copy.frustumCulled = false; copy.castShadow = H.castShadow; copy.receiveShadow = H.receiveShadow;
    H.skeleton.bones.forEach((b, i) => {
      const pi = H.skeleton.bones.indexOf(b.parent);
      const local = pi < 0 ? binds[i].clone() : new M4().copy(binds[pi]).invert().multiply(binds[i]);
      local.decompose(bones[i].position, bones[i].quaternion, bones[i].scale);
      (pi < 0 ? copy : bones[pi]).add(bones[i]);
    });
    copy.updateMatrixWorld(true);
    copy.bind(new Skel(bones, H.skeleton.boneInverses.map(m => new M4().copy(m))), new M4());
    copy.visible = false; scene.add(copy);
    const hm = [H.material].flat()[0];
    const v22 = { metalness: 1, roughness: 1, side: 0 }, fix = { metalness: hm.metalness, roughness: hm.roughness, side: hm.side };
    const maskMat = new (hm.constructor)({ color: 0x000000, emissive: 0xff00ff, roughness: 1, metalness: 0, side: 2, fog: false });
    maskMat.toneMapped = false;
    const s = new V3().subVectors(sun.position, sun.target.position).normalize();
    // yaw 0: the old draw's graph turns its normals by the instance matrix twice (`normalLocal` is already instanced,
    // the vertex-normal output instances it again), so only an unturned instance is lit as it is shaped; cameras stand
    // three-quarter on the +x flank, on the sun's side of it and against the sun
    const yaw = 0, flat = new V3(s.x, 0, s.z).normalize(), flank = new V3(s.x < 0 ? -1 : 1, 0, 0), side = new V3(0, 0, 1);
    const scale = H.scale.x;
    const q = new Q().setFromEuler(new E(0, yaw, 0, 'YXZ'));
    old.setMatrixAt(0, new M4().compose(new V3(P.x, P.y, P.z), q, new V3(scale, scale, scale))); old.instanceMatrix.needsUpdate = true;
    copy.position.set(P.x, P.y, P.z); copy.quaternion.copy(q); copy.scale.setScalar(scale); copy.updateMatrixWorld(true);
    window.__hareLook = { mode: 'none', deer: false, cam: null };
    let lastMode = null;
    w.game.onLate(() => {
      const st = window.__hareLook, cam = w.game.camera;
      for (const h of hares) h.visible = false;
      old.visible = st.mode === 'old';
      copy.visible = st.mode === 'new' || st.mode === 'v22' || st.mode === 'mask';
      copy.material = st.mode === 'mask' ? maskMat : H.material;
      if (st.mode !== lastMode) {
        const want = st.mode === 'v22' ? v22 : fix;
        if (hm.side !== want.side) { hm.side = want.side; hm.needsUpdate = true; }
        hm.metalness = want.metalness; hm.roughness = want.roughness; lastMode = st.mode;
      }
      if (D !== undefined && st.cam !== null) {
        D.visible = st.deer;
        if (st.deer) { D.position.set(st.cam.deer[0], st.cam.deer[1], st.cam.deer[2]); D.rotation.set(0, yaw, 0, 'YXZ'); D.updateMatrixWorld(true); }
      }
      if (st.cam === null) return;
      for (const ch of cam.children) ch.visible = false;
      cam.position.set(...st.cam.pos); cam.up.set(0, 1, 0); cam.lookAt(...st.cam.look); cam.updateMatrixWorld(true);
      if (Math.abs(cam.fov - 35) > 0.01) { cam.fov = 35; cam.updateProjectionMatrix(); }
    }, 'hare-look.pose');
    await probe.pose({ x: P.x - flank.x * 12, z: P.z - 12 });
    w.freeCamera = true;
    const hf = (x, z) => window.__hf?.heightAt?.(x, z) ?? P.y;
    const cams = [];
    for (const [id, sign] of [['sun', 1], ['against', -1]]) {
      const d = new V3(flat.x * sign, 0, flat.z * sign).addScaledVector(flank, 0.9).normalize(), side = new V3(-d.z, 0, d.x);
      cams.push({ id: `${id}-close`, pos: [P.x + d.x * 1.7, P.y + 0.5, P.z + d.z * 1.7], look: [P.x, P.y + 0.18, P.z], deer: null });
      // a deer 1.6 m beyond the hare (from the camera) and 1.4 m to its side
      const dx = P.x - d.x * 1.6 + side.x * 1.4, dz = P.z - d.z * 1.6 + side.z * 1.4;
      cams.push({ id: `${id}-deer`, pos: [P.x + d.x * 5.5 + side.x * 0.7, P.y + 1.2, P.z + d.z * 5.5 + side.z * 0.7], look: [P.x - d.x * 0.6 + side.x * 0.7, P.y + 0.55, P.z - d.z * 0.6 + side.z * 0.7], deer: [dx, hf(dx, dz), dz] });
    }
    return { cams, sun: s.toArray(), sunInt: sun.intensity, envI: root.environmentIntensity, hares: hares.length, deer: deer.length,
      hareMat: { type: hm.type, metalness: hm.metalness, roughness: hm.roughness, side: hm.side, envMapIntensity: hm.envMapIntensity, colour: hm.color.toArray() },
      hareCasts: H.castShadow, oldCasts: old.castShadow };
  }, P);
  console.error(JSON.stringify({ ...info, cams: info.cams.map(c => c.id) }));
  writeFileSync(join(out, `${tag}-info.json`), JSON.stringify(info, null, 1));
  await sleep(6000);
  for (const cam of info.cams) {
    for (const mode of MODES) {
      await page.evaluate(([c, mode]) => { window.__hareLook.cam = c; window.__hareLook.mode = mode; window.__hareLook.deer = c.deer !== null; }, [cam, mode]);
      await sleep(mode === MODES[0] ? 3000 : 1500);
      writeFileSync(join(out, `${tag}-${cam.id}-${mode}.png`), await page.screenshot({ type: 'png' }));
    }
    console.error(`shot ${cam.id}`);
  }
  if (errors.length) console.error('page errors', errors.slice(0, 5));
} finally { await browser.close(); }
