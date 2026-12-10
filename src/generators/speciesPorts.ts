/** HOST-AUDIT HA15/HA16, the server half of page life's creatures on generic rows, each behind its own switch:
 *  - `HARVEST_TIME_WIRED`: the skinning beat's timed harvest (`skinningHarvestTime`: 1.5 s, the knife, the carcass kept,
 *    the kneel's step on the litter) on every deer, boar, elk and bear species row with drops, as page life held the
 *    beat on every carcass it harvested;
 *  - `HARES_CREATURES` (hares.ts): the hare species, its look and its body files (its camp is the shard file's).
 *  With both off the declaration is returned as it came. */
import type { PineSpeciesDeclaration } from './hullSpecies';
import { HARES_CREATURES, pineHareDeclaration } from './hares';
import { PAGE_LIFE } from './pageLife';
import { skinningHarvestTime } from './skinningViews';
import { legacyHarvest, legacyHarvestItems } from '@wildshard/kit/legacyHarvest';

/** Flipped at the format pin (0.108 `harvestTime.step`), with page life's harvest beat leaving the page. */
export const HARVEST_TIME_WIRED = false;
/** The kinds page life skinned. */
export const HARVEST_KINDS: readonly string[] = ['deer', 'boar', 'elk', 'bear'];

/** Pine's species with the wired ports added. */
export function withSpeciesPorts(species: PineSpeciesDeclaration): PineSpeciesDeclaration {
  if (!HARVEST_TIME_WIRED && !HARES_CREATURES) return species;
  const harvestTime = skinningHarvestTime(PAGE_LIFE);
  // a timed harvest needs its drops on the row: a kind still on the kit's old harvest law (deer, elk: the build copies
  // it in later) declares the same law's drops here, and their items join the species' own
  const timed = HARVEST_TIME_WIRED ? species.rows.species.map(row => {
    if (!HARVEST_KINDS.includes(row.kind)) return row;
    const harvest = row.harvest ?? legacyHarvest(row.kind, row.variants.map(variant => variant.id));
    return harvest === undefined || harvest.length === 0 ? row : { ...row, harvest, harvestTime };
  }) : species.rows.species;
  const known = new Set(species.items.map(item => item.id));
  const items = [...species.items, ...legacyHarvestItems([...new Set(timed.flatMap(row => (row.harvest ?? []).map(drop => drop.item)))].filter(id => !known.has(id)))];
  if (!HARES_CREATURES) return { ...species, rows: { ...species.rows, species: timed }, items };
  const hare = pineHareDeclaration();
  return { ...species, items, rows: { ...species.rows, species: [...timed, ...hare.rows.species], looks: [...species.rows.looks, ...hare.rows.looks] },
    files: [...species.files, ...hare.files], library: [...species.library, ...hare.library], assets: [...species.assets, ...hare.assets] };
}
