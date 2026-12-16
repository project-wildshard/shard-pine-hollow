// HOST-AUDIT HA12 (switch `floor`, haPorts.ts): the forest floor's six kinds as generic `world/scenes` rows, where the
// forest page's own `ground` (world/floor.json and its cover field) stood. Each kind is an owned GLB model with its wind
// weight as a vertex channel, drawn through a surface that maps the cover appearance's texture through the undergrowth
// graph (a copy reading the engine's viewer and key light inputs, which the page's field used to write as params), and
// placed instanced per tier: the same copies, matrices and colours the field drew, the phone's without shadows.
import * as THREE from 'three';
import { staticGlb } from '@wildshard/sdk/bake/glb';
import authored from '../data/lookGraphs.json' with { type: 'json' };
import coverAppearance from '../data/coverAppearance.json' with { type: 'json' };
import plumbing from '../data/plumbing.json' with { type: 'json' };
import { bakePineUndergrowth, type UnderShapes } from './undergrowth';
import { appearanceFile } from './haPorts';
import { pineFloorLayout } from './bake-pine-floor.mjs';
import type { PineSources } from './pineSources';

const KINDS = [['ferns', 'fern', 'Fern'], ['shrubs', 'bilberry-shrub', 'Bilberry shrub'], ['litter', 'needle-litter', 'Needle litter'],
  ['stones', 'pebbles', 'Pebbles'], ['moss', 'moss-patch', 'Moss patch'], ['reeds', 'reeds', 'Reeds']] as const;
type Kind = (typeof KINDS)[number][0];
const TIERS = ['phone', 'desktop'] as const;
type Tier = (typeof TIERS)[number];
const LIBRARY = 'undergrowth';
const BASE_GRAPH = 'pine-undergrowth';
/** the cover field's cells added this much to its fade distance (forestPage.ts `cells.extraFar`) */
const EXTRA_FAR = 2;
/** the cover field's cull cells (forestPage.ts `cells`): each 32 m square tested whole before its copies */
const CELLS = { size: 32, pad: 2.5 };

const knob = (id: string): Record<Tier, unknown> => {
  const row = plumbing.knobs.find(entry => entry.id === id) as { phone: unknown; desktop: unknown } | undefined;
  if (row === undefined) throw new Error(`Missing Pine knob ${id}`);
  return { phone: row.phone, desktop: row.desktop };
};
const far = (tier: Tier): number => Number(knob('pine.undergrowthFar')[tier]);
const shadows = (tier: Tier): boolean => knob('pine.undergrowthShadows')[tier] === true;
const graphId = (tier: Tier): string => `${BASE_GRAPH}.placed.${tier}`;
const materialId = (kind: Kind, tier: Tier): string => `${LIBRARY}.${kind}.${tier}`;
const glbName = (kind: Kind): string => `models/undergrowth/${kind}.glb`;

/** The undergrowth graph per tier: the engine's `viewerPosition` (the player, or Explore's free camera) for the field's
 *  `viewer`, its `keyLightColour` for the `sunTint` the field wrote from the sky rig each frame, no frame shift (the
 *  copies are placed in world space), and the tier's fade (the field set `[far, min(25, far * .3)]` once). */
export function undergrowthGraphs(): Record<string, unknown> {
  const base = (authored.runtime as unknown as Record<string, { params: Record<string, unknown>; nodes: Record<string, { op: string; param?: string }> }>)[BASE_GRAPH];
  if (base === undefined) throw new Error(`Missing graph ${BASE_GRAPH}`);
  return Object.fromEntries(TIERS.map(tier => {
    const nodes = Object.fromEntries(Object.entries(base.nodes).map(([id, node]) => {
      if (node.op !== 'param') return [id, node];
      if (node.param === 'viewer') return [id, { op: 'viewerPosition' }];
      if (node.param === 'sunTint') return [id, { op: 'keyLightColour' }];
      if (node.param === 'shift') return [id, { op: 'combine', in: [0, 0, 0] }];
      return [id, node];
    }));
    const { fade } = base.params as { fade: { type: string; value: number[]; min: number; max: number } };
    const value = far(tier);
    return [graphId(tier), { ...base, params: { fade: { ...fade, value: [value, Math.min(25, value * 0.3)] } }, nodes }];
  }));
}

/** One kind's GLB: its authored shape and a constant `_WIND` channel (the cover appearance's `aWind`). */
function kindGlb(shape: UnderShapes[Kind], wind: number): Uint8Array {
  const geometry = new THREE.BufferGeometry(), material = new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide });
  try {
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(shape.position, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(shape.normal, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(shape.uv, 2));
    geometry.setAttribute('aWind', new THREE.Float32BufferAttribute(new Float32Array(shape.position.length / 3).fill(wind), 1));
    geometry.setIndex(new THREE.Uint16BufferAttribute(shape.index, 1));
    return staticGlb([{ geometry, material, compactIndex: true, customAttributes: { _WIND: 'aWind' } }]);
  } finally { geometry.dispose(); material.dispose(); }
}

const UP = new THREE.Vector3(0, 1, 0);
/** The field's own copy rotation (engine `groundPlacementMatrix`: a yaw about up, then up tilted onto the ground normal)
 *  as the YXZ angles a placement pose carries: the same rotation, a third of a matrix's bytes. */
function copyAngles(it: { nx: number; ny: number; nz: number; rot: number }): { yaw: number; pitch: number; roll: number } {
  const tilt = new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(it.nx, it.ny, it.nz));
  const turn = new THREE.Quaternion().setFromAxisAngle(UP, it.rot).premultiply(tilt);
  const euler = new THREE.Euler().setFromQuaternion(turn, 'YXZ');
  return { yaw: euler.y, pitch: euler.x, roll: euler.z };
}
const round = (value: number): number => Math.round(value * 1e5) / 1e5;

/** The rows the `floor` switch adds to `world/scenes` and the GLBs they draw from. */
export interface UndergrowthScene {
  readonly library: unknown;
  readonly models: unknown[];
  readonly materials: unknown[];
  readonly placements: unknown[];
  readonly glbs: [string, Uint8Array][];
}
export function undergrowthScene(sources: PineSources): UndergrowthScene {
  const shapes = bakePineUndergrowth(), { layout } = pineFloorLayout(sources) as { layout: Record<Kind, { x: number; y: number; z: number; nx: number; ny: number; nz: number; rot: number; scale: number; r: number; g: number; b: number }[]> };
  const cover = (kind: Kind) => {
    const row = coverAppearance.kinds.find(entry => entry.id === kind);
    if (row === undefined) throw new Error(`Missing cover kind ${kind}`);
    return row as { id: string; texture: string; attributes: { aWind: number }; shadow: boolean; properties: Record<string, number | boolean> };
  };
  const glbs: [string, Uint8Array][] = KINDS.map(([kind]) => [glbName(kind), kindGlb(shapes[kind], cover(kind).attributes.aWind)]);
  const library = { id: LIBRARY, kind: 'owned', models: KINDS.map(([kind]) => ({ id: kind, file: glbName(kind), attributes: { _wind: 'aWind' } })) };
  const materials = KINDS.flatMap(([kind]) => TIERS.map(tier => ({ id: materialId(kind, tier), kind: 'surface', properties: {},
    map: { appearance: appearanceFile(), texture: cover(kind).texture }, look: graphId(tier), lookProperties: cover(kind).properties })));
  const models = KINDS.map(([kind, model, name]) => ({ key: `${LIBRARY}.${kind}`, id: `pine-hollow/${model}`, name, category: 'nature', pipeline: 'code',
    file: 'src/generators/undergrowthScene.ts', assembly: 'parts', defaults: { tier: 'desktop' },
    variants: TIERS.map(tier => ({ id: tier, label: tier === 'phone' ? 'Phone' : 'Desktop', params: { tier } })),
    choices: TIERS.map(tier => ({ id: tier, params: { tier }, size: [1, 1, 1], colliders: [],
      draws: [{ id: kind, library: LIBRARY, model: kind, material: materialId(kind, tier), castShadow: cover(kind).shadow && shadows(tier), receiveShadow: true }] })) }));
  const placements = TIERS.flatMap(tier => KINDS.map(([kind]) => ({ id: `${LIBRARY}.${tier}.${kind}`, tier, model: `${LIBRARY}.${kind}`, draw: 'instanced',
    sortObjects: false, cull: { far: far(tier) + EXTRA_FAR, view: 'forest', cells: CELLS },
    poses: layout[kind].map(raw => {
      const it = { x: round(raw.x), y: round(raw.y), z: round(raw.z), nx: round(raw.nx), ny: round(raw.ny), nz: round(raw.nz), rot: round(raw.rot), scale: round(raw.scale) };
      const angles = copyAngles(it);
      return { x: it.x, y: it.y, z: it.z, variant: tier, color: [round(raw.r), round(raw.g), round(raw.b)],
        yxz: { yaw: round(angles.yaw), scale: it.scale, pitch: round(angles.pitch), roll: round(angles.roll) } };
    }) })));
  return { library, models, materials, placements, glbs };
}
