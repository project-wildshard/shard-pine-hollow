/** HOST-AUDIT HA8: Pine's tree tags. Every big tree (`bigTree` and up, the old herd shelter's filter) is a `world/tags`
 * point tagged `crown`, a place any row or camp can ask for by tag. Nothing on the shipped side reads them yet: the
 * rain shelter is Pine's own decision row (`shelterRows.ts`), which bakes its spots. */
import type { PlaceTags } from '@wildshard/format/placeTags';
import { shelterTrees } from './shelterRows';

/** Whether the shipped build carries `world/tags` (flipped at the format pin, with the camps). */
export const TREE_TAGS_WIRED = false;
const CROWN = 'crown';

/** Every big tree as a tagged point, in forest order. */
export function pineShelterTags(): PlaceTags {
  return { tags: [{ id: CROWN, meaning: 'under a big tree, out of the rain' }],
    points: shelterTrees().map(([x = 0, z = 0], index) => ({ id: `pine.tree.${String(index)}`, at: [x, 0, z], tags: [CROWN] })) };
}
