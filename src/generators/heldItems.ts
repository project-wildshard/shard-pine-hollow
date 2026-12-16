// HOST-AUDIT HA14 (G7), lane ha14-3: WS_HA_PORTS `items`. Pine's held presentation, gear cards and ranged loadout move
// out of the one-zone `held/equipment`, `held/gear` and `held/loadout` sections into the item rows (format 0.118): the
// crossbow row names a launcher document (its rows, tuning and the held rig), the lever row a cartridge firearm document,
// the items' `loadout.ranged` holds the loadout, and the Explorer's equipment row the gear cards. The bytes are the
// sections' own, split the way the engine's `heldItems.ts` reads them back.
import { CROSSBOW, LEVER } from './equipment';

/** Each held item row and the document it names (`items/held/<class>/<id>.json`). */
export const HELD_FILES: Readonly<Record<string, string>> = { [CROSSBOW.id]: 'items/held/launcher/crossbow.json', [LEVER.id]: 'items/held/firearm/lever.json' };

/** The `held/equipment` rows as the two documents: the launcher (rows, tuning, the rest as its rig) and the firearm. */
export function heldItemDocuments(equipment: Readonly<Record<string, unknown>> & { readonly launcher: unknown; readonly launcherTuning: unknown; readonly firearm: unknown; readonly firearmTuning: unknown }): [string, unknown][] {
  const { launcher, launcherTuning, firearm, firearmTuning, ...rig } = equipment;
  return [[HELD_FILES[CROSSBOW.id] ?? '', { launcher, tuning: launcherTuning, rig }], [HELD_FILES[LEVER.id] ?? '', { firearm, tuning: firearmTuning }]];
}

/** The catalogue with the gear cards on its equipment row. */
export function catalogueWithGear<C extends { readonly entries: readonly unknown[] }>(catalogue: C, gear: unknown): C {
  const entries = catalogue.entries.map(row => (row as { kind?: string }).kind === 'equipment' ? { ...(row as object), gear } : row);
  if (!entries.some(row => (row as { gear?: unknown }).gear !== undefined)) throw new Error('Pine catalogue has no equipment row for its gear');
  return { ...catalogue, entries };
}
