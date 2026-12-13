import { parseMoverRows as parseMovers, compileMoverMotion as lowerMoverMotion, type MoverData } from '@wildshard/sdk/movers';
import rows from '../data/physicsRows.json' with { type: 'json' };
import { CABIN_LIFE } from './cabinLook';

// HOST-AUDIT HA12 (`doors`): the cabin doors as winch door movers (format `mover-door.ts`), where the engine's
// `serverDoors.ts` read each leaf's hinge from `data/physics.generated.json` and swung the baked leaf itself. Each door
// stands at its hinge (the piece's follows matrix), turned to the leaf's rest yaw; its one box is the baked leaf in the
// hinge's frame (the bake keeps that old leaf; the engine's door host stands it off). Its side is the world flag `door:<id>` a live room already keeps, so its saves carry. The mill's door
// opens only for a player whose books hold the quest's flag, and its bar (the baked `-bar` piece) stands for the rest.

/** Where the movers' entity handles start: after the canoe's (2001). */
const FIRST_ENTITY = 2002;
/** The bake's own solid records (`data/physicsRows.json`). */
interface Solid { readonly ownerId: string; readonly at: readonly number[]; readonly half: readonly number[]; readonly rot: readonly number[] }
const solids = rows.solids as readonly Solid[];
const need = <T>(value: T | undefined, what: string): T => { if (value === undefined) throw new Error(`Pine doors: missing ${what}`); return value; };
const wrap = (angle: number): number => Math.atan2(Math.sin(angle), Math.cos(angle));
/** The yaw of a quaternion that turns only about y. */
const yawOf = (rot: readonly number[]): number => 2 * Math.atan2(rot[1] ?? 0, rot[3] ?? 1);
/** The leaf pieces: a building piece that follows a turning matrix, and is no other piece's bar. */
export function doorPieces(): readonly { readonly id: string; readonly matrix: readonly number[] }[] {
  return rows.pieces.flatMap(piece => {
    const follows = 'follows' in piece ? piece.follows as { readonly matrix: readonly number[]; readonly rotation?: boolean } | undefined : undefined;
    return piece.category === 'buildings' && follows?.rotation === true && !piece.id.endsWith('-bar') ? [{ id: piece.id, matrix: follows.matrix }] : [];
  });
}
/** The bake solid owned by a piece. */
const solidOf = (id: string): Solid => need(solids.find(solid => solid.ownerId === `piece:${id}`), `the baked solid of ${id}`);

/** Pine's door movers. `gate`: the mill door's id and the flag a player's books must hold to open it. */
export function doorMovers(gate: { readonly door: string; readonly flag: string }): MoverData {
  const look = CABIN_LIFE.door, rearm = look.collision.rearmRadius;
  const pieces = doorPieces(), drafts = [];
  for (const [index, { id, matrix }] of pieces.entries()) {
    const hinge = { x: need(matrix[12], 'hinge x'), y: need(matrix[13], 'hinge y'), z: need(matrix[14], 'hinge z') };
    const yaw = Math.atan2(need(matrix[8], 'matrix'), need(matrix[0], 'matrix')), leaf = solidOf(id);
    if (Math.abs(wrap(yawOf(leaf.rot) - yaw)) > 1e-4) throw new Error(`Pine doors: ${id}'s leaf is not square to its hinge`);
    // the leaf's centre in the hinge's frame: the world offset turned back by the rest yaw (three.js's y rotation)
    const dx = need(leaf.at[0], 'leaf x') - hinge.x, dz = need(leaf.at[2], 'leaf z') - hinge.z, cos = Math.cos(yaw), sin = Math.sin(yaw);
    const box = { x: dx * cos - dz * sin, y: need(leaf.at[1], 'leaf y') - hinge.y, z: dx * sin + dz * cos,
      hx: need(leaf.half[0], 'leaf half'), hy: need(leaf.half[1], 'leaf half'), hz: need(leaf.half[2], 'leaf half'), rot: { x: 0, y: 0, z: 0, w: 1 } };
    const gated = id === gate.door, barred = gated ? solidOf(`${id}-bar`) : undefined;
    const bar = barred === undefined ? undefined : { x: need(barred.at[0], 'bar x'), z: need(barred.at[2], 'bar z'), hw: need(barred.half[0], 'bar half'),
      hd: need(barred.half[2], 'bar half'), yTop: need(barred.at[1], 'bar y') + need(barred.half[1], 'bar half'), yBottom: need(barred.at[1], 'bar y') - need(barred.half[1], 'bar half') };
    const trigger = gated ? { kind: 'interact', permission: 0, when: { all: [gate.flag] } } as const : { kind: 'interact', permission: 0 } as const;
    const driver = { kind: 'winch', mode: 'door', seconds: look.seconds, angle: look.angle, rearm, flag: `door:${id}`, ...(bar === undefined ? {} : { bar }) } as const;
    const at = hinge, euler = { x: 0, y: yaw, z: 0 }, lowered = lowerMoverMotion({ trigger, driver }, { at, euler });
    drafts.push({ id, entity: FIRST_ENTITY + index, execution: 'native', kind: 'platform', at, euler, enabled: true, boxes: [box], trigger, driver, ...lowered });
  }
  return parseMovers(drafts);
}
