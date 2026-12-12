import { FORMAT_MIGRATIONS, type MigratingShard } from '@wildshard/format/formatMigrations';

/** The format's two HA6 readings of a keyed sky: its clock and photo dome as a `world/days` row, then the leftovers
 *  (response curves, overcast, the dome's mesh) on that row. */
const STEPS = ['ha6-day-sky', 'ha6-sky-leftovers'] as const;

/**
 * HOST-AUDIT HA6 (WS_HA_PORTS `sky`): Pine's day clock and photo sky as one `world/days` row, read from the keyed sky rows
 * Pine bakes (`pineKeyedSky`) by the format's own HA6 steps, so the row is the one a repaired upload carries and the sky
 * draws the same. `look/keyed-sky` then goes. The key planes stay named files (`look/sky/*.bin`) that the row's photos name.
 */
export function pineDayRows(keyedSky: unknown): unknown[] {
  const shard: MigratingShard = { index: { sections: [] }, mounts: new Map(),
    sections: new Map<string, unknown>([['look/keyed-sky', structuredClone(keyedSky)], ['world/days', { rows: { days: [] } }]]) };
  for (const id of STEPS) {
    const step = FORMAT_MIGRATIONS.find(row => row.id === id);
    if (step === undefined) throw new Error(`Pine's day row needs the format's ${id} step`);
    step.apply(shard);
  }
  const section = shard.sections.get('world/days') as { rows?: { days?: unknown[] } } | undefined;
  const days = section?.rows?.days ?? [];
  if (days.length !== 1) throw new Error(`Pine's keyed sky read as ${days.length} day rows, not one`);
  return days;
}
