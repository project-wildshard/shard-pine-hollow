// HOST-AUDIT Wave 3 (lane pine-w3): Pine's WS_HA_PORTS switches. Off by default, so main builds the live product byte for
// byte; each switch's play proof is `test/w1-proof/w3-ports.sh <switch>` (tape, walk, four fights, rain, rivals, an old
// save), main's build against the switch's.
import { expect, test } from 'vitest';
import { startPosts } from '@wildshard/sdk/places';
import { haPort } from '../src/generators/haPorts';
import { KING_RESPAWN, PINE_KING_ENCOUNTER, PINE_SPAWN, PINE_WAYPOINTS } from '../src/generators/declaredRoster';

test('every port is off unless WS_HA_PORTS names it', () => {
  expect(process.env['WS_HA_PORTS'] ?? '').toBe('');
  for (const port of ['feel', 'debug', 'respawn'] as const) expect(haPort(port), port).toBe(false);
  expect(PINE_KING_ENCOUNTER.respawn, 'off: the encounter keeps its respawn').toEqual(KING_RESPAWN);
});

test('respawn: the posts Pine writes are the ones the sdk derived from the spawn and the encounter', () => {
  expect(PINE_WAYPOINTS).toEqual(startPosts({ spawn: PINE_SPAWN, encounters: [{ id: PINE_KING_ENCOUNTER.id, respawn: KING_RESPAWN }] }));
});
