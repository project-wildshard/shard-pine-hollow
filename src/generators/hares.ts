/**
 * HOST-AUDIT HA15/HA16: the forest's hares as creatures. Page life roamed five client-only hares round the viewer
 * (engine `ForagerPopulation`, a posed model in the wildlife draw), each a presentation-only crowd target one hit retired
 * and never harvestable. They become what the old host let a player do with them, on the generic rows: a hare species
 * (its body the wildlife bake's own snowshoe hare, split at the bake's pivots into a skinned rig), the hunting brain every
 * forest animal runs, tuned to the old forager's numbers, and one camp of points on the ground the old forager could
 * stand on. A server body can't follow one viewer, so the camp holds the old density instead: as many hares within
 * the old roam's sight of a walking player as the five round the viewer, everywhere, for every player.
 *
 * Not wired: page life still ships the old hares (`HARES_CREATURES` is flipped at the format pin, with `page.life`).
 */
import * as THREE from 'three';
import { creatureGlb, creatureSkin } from '@wildshard/sdk/scene/creature';
import { encodeCanonicalJson, hashImmutableBytes } from '@wildshard/sdk/immutable';
import { parseGlb } from '@wildshard/format/shardfileAssets';
import { parseSkinFile, skinFileDependencies } from '@wildshard/format/skinAssets';
import type { ShardRows } from '@wildshard/format/rows';
import type { Camp } from '@wildshard/format/population';
import type { Shardfile } from '@wildshard/format/shardSchema';
import { wildlifeGeometry } from './wildlife';
import { HARE_NECK, KIND, P, type V3 } from './wildlifeKinds';
import { PINE_LIFE } from './ambientLife';
import points from '../data/harePoints.json' with { type: 'json' };
import keepAway from '../data/hareKeepAway.json' with { type: 'json' };

/** Only with `CAMPS_WIRED`: a shard of camps stands no roster, so the hare camp needs the elites camped too. The 44
 *  hare bodies adopt and think on the shared `ai` stream (132 more draws at install), so the other bodies' draws move and
 *  the forest is not the old one tick for tick; accepted for HOST-AUDIT wave 1 on a 40-seed distribution proof (walk,
 *  bear, boar and elite fights: the same ranges, every mean inside the seed spread). A camp's own stream is wave 2. */
export const HARES_CREATURES = true;
/** The hare species' id, its camp's and its kind (the old crowd target's kind). */
export const HARE_SPECIES = 'pine.creature.hare';
export const HARE_CAMP = 'pine.hares';
export const HARE_KIND = PINE_LIFE.forager.id;
/** A camp body keeps away (`keepAway`, format 0.109) from a player nearer than this, onto places this far at most: the
 *  old roam seated its hares out of sight 45 to 85 m off and re-seated them as they fell behind, so a walker seldom met
 *  one (tuned by the proof: the old 1.01 hares within 60 m and one startle a walk). */
export const HARE_KEEP = { near: 72, far: 95 } as const;
/** A shot hare comes back this long after, only where no player sees its point and none stands within the old roam's
 *  sight (95 m): page life's shot forager was gone for the page and back on the next. Ten minutes keeps the camp steady
 *  in a long room: a hunter shooting one a minute holds it at about three in four. */
export const HARE_RESPAWN = { after: 600, scope: 'body', away: 95, unseen: true } as const;

type SpeciesRow = ShardRows['species'][number];
type ShardFileRow = Shardfile['files'][number];
type LookRow = ShardRows['looks'][number];
type HareVolumes = NonNullable<NonNullable<SpeciesRow['body']>['volumes']>;
type Track = THREE.KeyframeTrack;

const policy = PINE_LIFE.forager.policy, escape = policy.escape, scale = PINE_LIFE.forager.scale;
/** the bake's pivots: the hips and shoulders swing, the head turns at the neck, the ears at their roots */
const HIP: V3 = [0.062, 0.16, -0.085], SHOULDER: V3 = [0.042, 0.15, 0.13], EAR: V3 = [0.025, 0.295, 0.185];
/** the body bone: the old pose pitched the whole hare about its origin on the ground */
const ROOT: V3 = [0, 0, 0];

/** The generic creature draw tints every body's colour 0.9 (± its individual's spread: engine `AnimalFactory.instantiate`);
 *  the old forager drew the bake's colour as it is, so the hare's colours are the bake's over this, the same on average. */
const CREATURE_TINT = 0.9;

interface BoneRow { readonly name: string; readonly parent: string | null; readonly at: V3; readonly part: number; readonly pivot: V3 | null }
/** Each bone, the bake part it carries and the pivot that picks its side (null: every vertex of the part). */
const BONES: readonly BoneRow[] = [
  { name: 'body', parent: null, at: ROOT, part: P.hBody, pivot: null },
  { name: 'head', parent: 'body', at: HARE_NECK, part: P.hHead, pivot: null },
  { name: 'ear.L', parent: 'head', at: [EAR[0], EAR[1], EAR[2]], part: P.hEars, pivot: [EAR[0], EAR[1], EAR[2]] },
  { name: 'ear.R', parent: 'head', at: [-EAR[0], EAR[1], EAR[2]], part: P.hEars, pivot: [-EAR[0], EAR[1], EAR[2]] },
  { name: 'hind.L', parent: 'body', at: [HIP[0], HIP[1], HIP[2]], part: P.hHind, pivot: [HIP[0], HIP[1], HIP[2]] },
  { name: 'hind.R', parent: 'body', at: [-HIP[0], HIP[1], HIP[2]], part: P.hHind, pivot: [-HIP[0], HIP[1], HIP[2]] },
  { name: 'fore.L', parent: 'body', at: [SHOULDER[0], SHOULDER[1], SHOULDER[2]], part: P.hFore, pivot: [SHOULDER[0], SHOULDER[1], SHOULDER[2]] },
  { name: 'fore.R', parent: 'body', at: [-SHOULDER[0], SHOULDER[1], SHOULDER[2]], part: P.hFore, pivot: [-SHOULDER[0], SHOULDER[1], SHOULDER[2]] },
];

/** The vertices of one bake part (on one side, by its pivot), as a mesh in its bone's frame. */
function partGeometry(source: THREE.BufferGeometry, bone: BoneRow): THREE.BufferGeometry {
  const position = source.getAttribute('position'), normal = source.getAttribute('normal'), colour = source.getAttribute('color');
  const info = source.getAttribute('aInfo'), pivot = source.getAttribute('aPivot'), index = source.getIndex();
  if (index === null) throw new Error('The hare bake has no index');
  const keep = (i: number): boolean => info.getX(i) === bone.part && (bone.pivot === null
    || Math.hypot(pivot.getX(i) - bone.pivot[0], pivot.getY(i) - bone.pivot[1], pivot.getZ(i) - bone.pivot[2]) < 1e-6);
  const map = new Map<number, number>(), pos: number[] = [], nor: number[] = [], col: number[] = [], idx: number[] = [];
  const at = (i: number): number => {
    const known = map.get(i); if (known !== undefined) return known;
    const next = pos.length / 3; map.set(i, next);
    pos.push(position.getX(i) - bone.at[0], position.getY(i) - bone.at[1], position.getZ(i) - bone.at[2]);
    nor.push(normal.getX(i), normal.getY(i), normal.getZ(i)); col.push(colour.getX(i) / CREATURE_TINT, colour.getY(i) / CREATURE_TINT, colour.getZ(i) / CREATURE_TINT);
    return next;
  };
  for (let t = 0; t < index.count; t += 3) {
    const a = index.getX(t), b = index.getX(t + 1), c = index.getX(t + 2);
    if (keep(a) && keep(b) && keep(c)) idx.push(at(a), at(b), at(c));
  }
  if (idx.length === 0) throw new Error(`The hare bake has no ${bone.name}`);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geometry.setIndex(idx);
  return geometry;
}

const qx = (angle: number): number[] => [Math.sin(angle / 2), 0, 0, Math.cos(angle / 2)];
const qz = (angle: number): number[] => [0, 0, Math.sin(angle / 2), Math.cos(angle / 2)];
/** a quaternion track of a bone turning about x through `angles` over `seconds` */
function swing(bone: string, angles: readonly number[], seconds: number): Track {
  return new THREE.QuaternionKeyframeTrack(`${bone}.quaternion`, angles.map((_, i) => seconds * i / (angles.length - 1)), angles.flatMap(qx));
}
/** the body's lift (the bone's rest is the origin) over `seconds` */
function lift(heights: readonly number[], seconds: number): Track {
  return new THREE.VectorKeyframeTrack('body.position', heights.map((_, i) => seconds * i / (heights.length - 1)), heights.flatMap(h => [0, h, 0]));
}

/**
 * One bound of the old forager's hop (`AmbientForager.step`'s hop branch, sampled at eight points): the body lifts
 * `sin(u π) h` and pitches `(0.5 − u) k`, the hind legs drive back and the fore legs reach, landing fore first.
 */
function hop(name: string, seconds: number, height: number, pitch: number): THREE.AnimationClip {
  const us = [0, 1 / 7, 2 / 7, 3 / 7, 4 / 7, 5 / 7, 6 / 7, 1];
  const hind = us.map(u => u < 0.35 ? Math.sin((u / 0.35) * Math.PI * 0.5) : 1 - (u - 0.35) / 0.65 * 1.5);
  const fore = us.map(u => u < 0.5 ? -0.7 * Math.sin(u * Math.PI * 2) : 0.5 * Math.sin((u - 0.5) * Math.PI * 2));
  const tracks: Track[] = [lift(us.map(u => Math.sin(u * Math.PI) * height), seconds),
    swing('body', us.map(u => -(0.5 - u) * pitch), seconds),
    swing('hind.L', hind.map(v => -v * 0.9), seconds), swing('hind.R', hind.map(v => -v * 0.9), seconds),
    swing('fore.L', fore.map(v => v * 0.8), seconds), swing('fore.R', fore.map(v => v * 0.8), seconds),
    swing('ear.L', us.map(() => -0.5), seconds), swing('ear.R', us.map(() => -0.5), seconds)];
  return new THREE.AnimationClip(name, seconds, tracks);
}

/** The hare's clips: the graze (head down, ears up, a twitch), the graze hop, the flight's bound, a hit and the fall. */
function clips(): THREE.AnimationClip[] {
  const graze = policy.posture.graze, alert = policy.posture.alert;
  const idle = new THREE.AnimationClip('idle', 2, [swing('head', [graze[2], graze[2] + 0.08, graze[2]], 2), swing('ear.L', [0, 0.15, 0], 2), swing('ear.R', [0, -0.1, 0], 2)]);
  const watch = new THREE.AnimationClip('idle.alert', 1.5, [swing('head', [alert[2], alert[2]], 1.5), swing('body', [-0.22 * alert[0], -0.22 * alert[0]], 1.5)]);
  const hit = new THREE.AnimationClip('hit', 0.2, [swing('body', [0, -0.3, 0], 0.2)]);
  const die = new THREE.AnimationClip('die', 0.45, [new THREE.QuaternionKeyframeTrack('body.quaternion', [0, 0.45], [...qz(0), ...qz(Math.PI / 2)]),
    lift([0, 0.08, 0.02], 0.45), swing('head', [0, 0.4], 0.45)]);
  return [idle, watch, hop('walk', policy.grazing.duration, policy.grazing.height, 0.3), hop('run', escape.duration, escape.height, 0.5), hit, die].map(posed);
}

/** A clip that poses every bone: the client plays a skin's clip over the last frame's pose, so a bone a clip leaves out
 *  would keep the last clip's (a grazing hare's legs mid-bound). Each bone the clip leaves out holds its rest. */
function posed(clip: THREE.AnimationClip): THREE.AnimationClip {
  const named = new Set(clip.tracks.map(track => track.name)), rest: Track[] = [];
  for (const bone of BONES) if (!named.has(`${bone.name}.quaternion`)) rest.push(new THREE.QuaternionKeyframeTrack(`${bone.name}.quaternion`, [0, clip.duration], [0, 0, 0, 1, 0, 0, 0, 1]));
  if (!named.has('body.position')) rest.push(new THREE.VectorKeyframeTrack('body.position', [0, clip.duration], [...ROOT, ...ROOT]));
  return new THREE.AnimationClip(clip.name, clip.duration, [...clip.tracks, ...rest]);
}

/** The snowshoe hare's body: the wildlife bake's own hare, a bone per swinging part, in vertex colour. */
export function hareBody(): { body: THREE.Group; clips: THREE.AnimationClip[] } {
  const source = wildlifeGeometry(KIND.hare), material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  material.name = 'fur';
  const root = new THREE.Group(); root.name = 'hare';
  const bones = new Map<string, THREE.Group>();
  for (const row of BONES) {
    const bone = new THREE.Group(); bone.name = row.name;
    const parent = row.parent === null ? undefined : bones.get(row.parent), base = row.parent === null ? undefined : BONES.find(other => other.name === row.parent);
    bone.position.set(row.at[0] - (base?.at[0] ?? 0), row.at[1] - (base?.at[1] ?? 0), row.at[2] - (base?.at[2] ?? 0));
    (parent ?? root).add(bone); bones.set(row.name, bone);
    bone.add(new THREE.Mesh(partGeometry(source, row), material));
  }
  source.dispose();
  return { body: root, clips: clips() };
}

/**
 * The hunting numbers (engine `HuntTuning`) that play the old forager's: it bolts at once inside its scare radius
 * (walking 12 m: `panicDist`; sprinting 20 m: heard at a rate that bolts it within a few tenths of a second), runs
 * flat out (the flight's bound, `length / duration`) until it stands where the old one's run ended (`fleeUntil`, from
 * the proof's runs), looks back the old pause, and has no herd, no wariness and no ear for a bolt's landing.
 */
export const HARE_TUNING = {
  hp: 1, sightRange: policy.scare[0], sightRangeGraze: policy.scare[0], sightCone: 1.2,
  hearStill: 0, hearCrouch: 0, hearWalk: 0, hearSprint: policy.scare[1], noticeRate: 4, forgetRate: 1, alertAt: 0.3, boltAt: 0.6,
  freezeMin: 0.05, freezeMax: 0.15, relaxAfter: 1, panicDist: policy.scare[0],
  runSpeed: escape.length / escape.duration, trotSpeed: escape.length / escape.duration,
  fleeMinTime: 1, fleeUntil: 38, fleeUntilMax: 52, fleeMaxTime: 8,
  lookBack: (escape.pause[0] + escape.pause[1]) / 2, waryTime: 0, waryBoost: 1,
  herdAlertRadius: 0, herdBoltDelayMin: 0, herdBoltDelayMax: 0, impactSpook: 0, impactAlert: 0,
  motion: { walkSpeed: 0.6, trampleRadius: 0.15 },
  // the old bounds' zig-zag: a turn each bound, a fresh angle every two to four, eased back toward straight away between
  zig: { every: escape.duration, stepsMin: escape.zigSteps[0], stepsMax: escape.zigSteps[1], spreadMin: escape.spread[0], spreadMax: escape.spread[1], steer: escape.steer },
} as const;

/**
 * The hare's own rig (body, head, ears, four legs: the bake's parts) is no quadruped kit, so its body names no
 * `skeleton`: the clips pose every bone (`clips`), as the old forager's hop posed every part. A `quadruped` skeleton made
 * the client pose the kit's joints (neck1, tail, FL_shoulder ...) and prepare refused it ("Missing quadruped pose joint:
 * neck1", engine v0.1.137). The hit volumes and lock point stay what the quadruped contract gave the hare (format
 * `creature-skeletons.ts`: a 0.35 m capsule on `body` along z, half length 0.5; a 0.3 m sphere on `head`, x2; the lock
 * at the body's origin), so the server's hits play as the camps proofs ran.
 */
function hareVolumes(): HareVolumes {
  return [
    { part: 'body', bone: 'body', shape: 'capsule', radius: 0.35, halfLength: 0.5, axis: 'z', multiplier: 1 },
    { part: 'head', bone: 'head', shape: 'sphere', radius: 0.3, halfLength: 0, axis: 'y', multiplier: 2 },
  ];
}

/** The hare species row (its body and look are `pineHareDeclaration`'s). One hit of anything kills it; no drops. */
export function hareSpeciesRow(look: string): SpeciesRow {
  return {
    id: HARE_SPECIES, kind: HARE_KIND, label: 'Hare', aggressive: false, lockable: false, capExempt: false,
    // the old crowd target: a 0.28 m sphere 0.2 m up; the capsule spans it
    dims: { bodyY: 0.2, bodyHalfLen: 0.1, bodyRadius: 0.2, headRadius: 0.07, legLen: 0.12, halfWidth: 0.1,
      feet: [[0.042, 0.158], [-0.042, 0.158], [0.06, -0.035], [-0.06, -0.035]] },
    variants: [{ id: 'snowshoe', label: 'Snowshoe hare', rarity: 'common', weight: 1, scale: [scale, scale], hp: 1,
      mods: { speed: 1, chargeDist: 1, damageTaken: 1, chargeDamage: 0, relentless: false } }],
    body: { look, scale: 1, size: 'medium', volumes: hareVolumes(), lock: ['body'] },
    temperament: { brain: 'hunt', reaction: 'passive', leash: 500, assist: 0, home: { speed: 0.6, stop: 0 }, tuning: HARE_TUNING },
    presentation: { blood: true, sounds: {} },
  };
}

/** The hare's species, look and files, as Pine's hull species declare theirs (`pineSpeciesDeclaration`). */
export interface PineHareDeclaration {
  readonly rows: Pick<ShardRows, 'species' | 'looks'>;
  readonly files: ShardFileRow[];
  readonly library: string[];
  readonly assets: Uint8Array[];
}
/**
 * The hare's surface: the old forager's in the wildlife draw (`pine-wildlife`, the standard model): its vertex colour,
 * no metal, the fur's roughness (the bake's 0.95; only the eye's few vertices were glossier), both faces lit. The pbr
 * family's defaults are metal 1 and one face: a fully metal hare showed only its reflections, brown in the sun and
 * near black against it.
 */
export const HARE_SURFACE = { family: 'pbr', vertexColours: true, metalness: 0, roughness: 0.95, doubleSided: true } as const;

export function pineHareDeclaration(): PineHareDeclaration {
  const { body, clips: hareClips } = hareBody();
  const rig = creatureGlb(body, { clips: hareClips });
  const skin = creatureSkin(rig, { id: HARE_SPECIES, family: 'pbr', binding: { loops: ['idle', 'idle.alert', 'walk', 'run'], material: { ...HARE_SURFACE } } });
  const skinBytes = new TextEncoder().encode(encodeCanonicalJson({ row: skin.row, binding: skin.binding }));
  const glbHash = hashImmutableBytes(rig.glb), skinHash = hashImmutableBytes(skinBytes), { row, binding } = parseSkinFile(skinBytes);
  const look: LookRow = { id: `${HARE_SPECIES}.look`, species: HARE_SPECIES, recipe: 'platform.skin', material: null, parameters: { skin: skinHash },
    animation: { recipe: 'platform.clips', parameters: { attackSpan: 1 }, clipMap: { states: { idle: 'idle', 'idle.graze': 'idle', walk: 'walk', hit: 'hit', die: 'die' } } } };
  const files: ShardFileRow[] = [
    { hash: glbHash, kind: 'glb', compressed: rig.glb.length, ...parseGlb(rig.glb), dependencies: [], critical: false },
    { hash: skinHash, kind: 'json', compressed: skinBytes.length, decoded: skinBytes.length * 2, gpu: 0, triangles: 0, draws: 0, dependencies: skinFileDependencies(row, binding), critical: false },
  ] as ShardFileRow[];
  return { rows: { species: [hareSpeciesRow(look.id)], looks: [look] }, files, library: [skinHash], assets: [rig.glb, skinBytes] };
}

/** The hare camp (the whole cell: the points place the bodies): a body on each point (`data/harePoints.json`, open ground
 *  as the old forager stood on it), solitary, keeping away (`HARE_KEEP`) onto `data/hareKeepAway.json`'s places. A shot
 *  hare vanishes at once (`hareViews`) and comes back long after, unseen (`HARE_RESPAWN`), as page life's came back on
 *  the next page. */
export function hareCamp(): Camp {
  const rows = points.points;
  return {
    id: HARE_CAMP, species: HARE_SPECIES, count: { min: rows.length, max: rows.length }, area: { kind: 'disc', at: [0, 0], radius: 250 },
    brain: null, strike: null, respawn: { ...HARE_RESPAWN }, keepAway: { ...HARE_KEEP, places: keepAway.places },
    points: rows.map(([x, y, z, yaw], index) => ({ at: [x, y, z], yaw, variant: 'snowshoe', scale, seed: points.seed + index, id: `${HARE_CAMP}.${String(index)}` })),
  } as Camp;
}

/** the hare view module's system (behaviour/hareViews.as): after the engine's hold, before the frame */
export const HARE_VIEW_SYSTEM = 'shard.pine.hares';
/** The hare view module's data: one slot per camp body. */
export function hareViewsDataSource(): string {
  return `// DO NOT EDIT: written by generators/hares.ts (HOST-AUDIT HA15) for behaviour/hareViews.as\nexport const SLOTS: i32 = ${String(points.points.length)};\n`;
}
/** The hare view module's rows (wired at the pin, with the camp): the hare pool sampled, each slot's `hide` written. */
export function hareViewRows(): {
  system: string; before: string[]; budget: { pages: number; ioBytes: number; fuel: number; targetMs: number };
  pools: { id: string; group: string; count: number; fields: never[] }[]; samples: { kind: 'pool'; pool: string }[];
  channels: { kind: 'field'; pool: string; slot: number; field: 'hide' }[]; transforms: never[];
  bounds: { translation: number; scale: [number, number]; shear: number }; sounds: { cues: never[]; capacity: number };
} {
  const slots = points.points.length;
  return {
    system: HARE_VIEW_SYSTEM, before: ['main.frame'], budget: { pages: 1, ioBytes: 8192, fuel: 100_000, targetMs: 0.25 },
    pools: [{ id: 'hare', group: `species:${HARE_KIND}`, count: slots, fields: [] }], samples: [{ kind: 'pool', pool: 'hare' }],
    channels: Array.from({ length: slots }, (_, slot) => ({ kind: 'field' as const, pool: 'hare', slot, field: 'hide' as const })), transforms: [],
    bounds: { translation: 1, scale: [1, 1], shear: 0 }, sounds: { cues: [], capacity: 0 },
  };
}
