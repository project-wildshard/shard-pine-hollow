import { afterEach, expect, test, vi } from 'vitest';
import { sceneModelsFile } from '../src/generators/bookFiles';

// HOST-AUDIT HA22 `names` (lane ha22-2): on, the model rows take the generic `models/world-scenes/<id>` folder; off,
// the shipped fixed name.
afterEach(() => { vi.unstubAllEnvs(); });

test('names on: the model rows are models/world-scenes/world.json', () => {
  vi.stubEnv('WS_HA_PORTS', 'names');
  expect(sceneModelsFile()).toBe('models/world-scenes/world.json');
});

test('names off: the shipped fixed name', () => {
  vi.stubEnv('WS_HA_PORTS', '');
  expect(sceneModelsFile()).toBe('models/world-scenes.json');
});
