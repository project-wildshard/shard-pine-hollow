import { haPort } from './haPorts';

/** HOST-AUDIT HA22 `names` (lane ha22-2; HA11, HA13): the model rows under the format's generic
 *  `models/world-scenes/<id>` folder (0.117); the world/scenes `catalogue` names them. Off, the shipped fixed name. The
 *  figure catalogue stays `people/catalogue.json` here: the chapter views' `library` in the quest data names it (lane
 *  ha19-3's files), so it moves with that lane. */
export function sceneModelsFile(): 'models/world-scenes/world.json' | 'models/world-scenes.json' {
  return haPort('names') ? 'models/world-scenes/world.json' : 'models/world-scenes.json';
}
