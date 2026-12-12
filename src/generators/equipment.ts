import type { equipmentRows } from '@wildshard/sdk/rows';
import { haPort } from './haPorts';

type EquipmentRow = ReturnType<typeof equipmentRows>;
type RangedFeelProfile = NonNullable<EquipmentRow['rangedFeel']>;

export const PINE_BOLT_HIT_STOP = { body: 0.035, head: 0.055, kill: 0.075 } as const;
export const PINE_RANGED_FEEL: RangedFeelProfile = {
  kick: { body: 0.35, head: 0.6, kill: 0.9, side: 0.6, killSide: 1.2 },
  trauma: { kill: 0.28, head: 0.15, killKinds: ['bear', 'elk', 'antler-king'], headKinds: ['antler-king'] },
};

export const CROSSBOW: EquipmentRow = {
  hitStop: PINE_BOLT_HIT_STOP, rangedFeel: PINE_RANGED_FEEL,
  cues: {"fire": "cue.crossbow.fire", "reload": "cue.reload", "impact": "cue.projectile.hit"},
  "id": "weapon.crossbow",
  "ui": {
    "swapIcon": "<path d=\"M4 7c4 3 12 3 16 0M12 5v15M8 17h8\"/>",
    "name": "Crossbow",
    "icon": "crossbow",
    "touch": "ranged",
    "lockOn": false,
    "melee": false,
    "tracers": true,
    "ammo": {
      "label": "Bolts",
      "segments": 4,
      "bagLabel": "Iron bolts",
      "bagLabelFor": "Bolts"
    },
    "swapName": "Crossbow"
  },
  "meta": {
    "name": "Hunting crossbow",
    "icon": "crossbow",
    "blurb": "",
    "category": "weapon"
  }
};

export const LONGBOW: EquipmentRow = {
  hitStop: PINE_BOLT_HIT_STOP, rangedFeel: PINE_RANGED_FEEL,
  cues: {"fire": "cue.longbow.loose", "reload": "cue.reload", "impact": "cue.projectile.hit", "charge": { "draw": "cue.longbow.draw" }},
  "id": "weapon.longbow",
  "ui": {
    "swapIcon": "<path d=\"M6 3c7 3.5 7 14.5 0 18\"/><path d=\"M6 3v18\" stroke-width=\"0.9\"/><path d=\"M4 12h15M16.5 9.5 19 12l-2.5 2.5\"/>",
    "name": "Warden's longbow",
    "icon": "longbow",
    "touch": "bow",
    "lockOn": false,
    "melee": false,
    "tracers": false,
    "ammo": {
      "label": "Arrows",
      "segments": 4
    },
    "swapName": "Bow",
    "huntersEye": true
  },
  "meta": {
    "name": "Warden's longbow",
    "icon": "longbow",
    "blurb": "",
    "category": "weapon"
  }
};

export const LEVER: EquipmentRow = {
  hitStop: PINE_BOLT_HIT_STOP, rangedFeel: PINE_RANGED_FEEL,
  cues: {"fire": "cue.lever.fire", "reload": "cue.lever.reload", "impact": "cue.projectile.hit", "dry": "cue.lever.dry"},
  "id": "weapon.lever",
  "ui": {
    "swapIcon": "<path d=\"M3 13h14l3-2h1v3h-4l-2 2H9l-1 3H5l1-3H3z\"/>",
    "name": "Lever-action",
    "icon": "lever",
    "touch": "ranged",
    "lockOn": false,
    "melee": false,
    "tracers": true,
    "ammo": {
      "label": "Cartridges",
      "magazine": true,
      "segments": 7
    }
  },
  "meta": {
    "name": "Lever-action",
    "icon": "lever",
    "blurb": "",
    "category": "weapon"
  }
};

type ItemAmmoKind = 'draw' | 'single' | 'magazine';
type ItemVerb = NonNullable<EquipmentRow['ui']['verbs']>[number];
/** HOST-AUDIT HA14 (WS_HA_PORTS `ammo`): how each Pine weapon loads. The crossbow spans one bolt at a time, the lever
 *  rifle loads a magazine, the longbow draws from its quiver. */
const PINE_AMMO_KIND: Readonly<Record<string, ItemAmmoKind>> = { [CROSSBOW.id]: 'single', [LEVER.id]: 'magazine', [LONGBOW.id]: 'draw' };
/** HOST-AUDIT HA14 (WS_HA_PORTS `verbs`): each Pine weapon's touch buttons, the primary first: a gun fires on a tap and
 *  its sight is a latch; the bow draws and its sight is a latch. No Pine weapon locks on. */
const GUN_VERBS: readonly ItemVerb[] = [{ action: 'attack', press: 'tap' }, { action: 'aim', press: 'toggle' }];
const PINE_VERBS: Readonly<Record<string, readonly ItemVerb[]>> = {
  [CROSSBOW.id]: GUN_VERBS, [LEVER.id]: GUN_VERBS, [LONGBOW.id]: [{ action: 'attack', press: 'draw' }, { action: 'aim', press: 'toggle' }],
};

/** A weapon's equipment as the `combat/items` row carries it: the item template's words where their switches are on
 *  (HOST-AUDIT HA14). Every other section keeps the authored row. */
export function pineItemEquipment(row: EquipmentRow): EquipmentRow {
  const kind = PINE_AMMO_KIND[row.id], verbs = PINE_VERBS[row.id];
  if (kind === undefined || verbs === undefined) throw new Error(`Pine item template names no weapon ${row.id}`);
  let ui = row.ui;
  // the lever keeps its `magazine` flag: while a row keeps its legacy `touch`, the format asks the kind to agree with it
  if (haPort('ammo') && ui.ammo !== undefined) ui = { ...ui, ammo: { ...ui.ammo, kind } };
  if (haPort('verbs')) ui = { ...ui, verbs: [...verbs] };
  return ui === row.ui ? row : { ...row, ui };
}
