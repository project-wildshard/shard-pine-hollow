// Independent original author leaves, never a copied product snapshot.
import assert from 'node:assert/strict';
import {parseShardfileField} from '@wildshard/format/shardSchema';
import {PINE_QUESTS} from '../../src/generators/quests.ts';
import {PINE_FEATS} from '../../src/generators/questInventory.ts';
import {QUEST_VIEWS_WIRED} from '../../src/generators/viewSwitches.ts';
import {journalCompendium,pineStagGuide} from '../../src/generators/viewPrograms.ts';
import story from '../../src/data/forestStory.json' with {type:'json'};
// QUEST_VIEWS_WIRED (lane pine-ship, Z1): the authored quest views rows (viewPrograms.ts questViewQuests): the secret
// flag declared, the stag guide, the journal compendium, and the hollow log's region trigger. Only that trigger's
// place is measured from the terrain at build time, so its x, z, radius and height band come from the built row; its id,
// kind, flag and toast are held to the author's.
export function questSource(slug,built){
  const quests={...PINE_QUESTS,achievements:PINE_FEATS};
  if(!QUEST_VIEWS_WIRED)return parseShardfileField('quests',quests);
  const placed=built?.triggers?.find(row=>row.id==='hollow-log');
  assert.ok(placed,`${slug}: quest views on, but the product has no hollow-log trigger`);
  const {x,z,radius,when}=placed;
  const trigger={id:'hollow-log',kind:'region',flag:story.secret.flag,x,z,radius,when,toast:story.secret.text};
  return parseShardfileField('quests',{...quests,flags:quests.flags.includes(trigger.flag)?quests.flags:[...quests.flags,trigger.flag],
    triggers:[...quests.triggers,trigger],guides:[pineStagGuide()],achievements:journalCompendium(PINE_FEATS)});
}
