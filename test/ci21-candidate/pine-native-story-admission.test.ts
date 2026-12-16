import nativeStoryFixture from '../fixtures/pine-native-story.json' with { type: 'json' };
import { registeredJsonSchema } from '@wildshard/sdk/internal/engine/host/formatJsonSchema';
import { hashImmutableBytes, encodeCanonicalJson } from '@wildshard/sdk/immutable';
import { expect, test } from 'vitest';
import * as v from 'valibot';
import { PINE as pine, PINE_PREPARED_OUTPUT as output } from '../fixtures/pine-emitted-product';
import { QuestDataSchema } from '@wildshard/format/quests';

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
// HOST-AUDIT HA19 (`quests` on, lane f114-pine): the native story and its spots are quest table rows (`stories`,
// `spots`), admitted with the quest section, so neither zone file ships. The format retires the story's registered name
// (`quests.zone-files`); the spots' name is still registered for older heads, but this build writes no such file.
const admits = (table: Record<string, unknown>): boolean => v.safeParse(QuestDataSchema, structuredClone({ ...pine.quests, ...table })).success;

function admission(name: string): void {
    const file = output.namedFiles.find(row => row.name === name);
    expect(file).toBeUndefined();
    expect(v.parse(QuestDataSchema, pine.quests)).toEqual(pine.quests);
    if (name === 'quests/native-story.json') {
      // the retained fixture is the off build's document, unchanged; its name has no schema now
      expect(hashImmutableBytes(new TextEncoder().encode(encodeCanonicalJson(nativeStoryFixture)))).toBe('6ec75c8f3b81778eda9ab75356978ad7cb3f3793053780374ed00bd3ce982f14');
      expect(registeredJsonSchema('quests/native-story.json')).toBeUndefined();
      const row = pine.quests.stories?.[0];
      if (row === undefined || pine.quests.stories?.length !== 1 || !record(row.story)) throw new Error(`Missing defining native story row: ${name}`);
      expect(admits({ stories: [row] })).toBe(true);
      expect(admits({ stories: [{ ...row, runtimeHook: 'unbound' }] })).toBe(false);
      expect(admits({ stories: [{ ...row, story: { ...row.story, quest: null } }] })).toBe(false);
    } else {
      const spots = pine.quests.spots ?? [];
      const top = spots.find(spot => spot.role === 'cable.top');
      if (top === undefined) throw new Error(`Missing defining native spot rows: ${name}`);
      expect(spots.filter(spot => spot.role.startsWith('cable.')).map(spot => spot.role).sort()).toEqual(['cable.bottom', 'cable.landing', 'cable.prompt', 'cable.top']);
      const swap = (row: unknown): unknown[] => spots.map(spot => spot === top ? row : spot);
      expect(admits({ spots })).toBe(true);
      expect(admits({ spots: swap({ ...top, runtimeHook: 'unbound' }) })).toBe(false);
      // the cable keeps its admitted geometry: a spot names a `world/tags` point, never bare coordinates
      expect(admits({ spots: swap({ ...top, place: [0, 0] }) })).toBe(false);
    }
}
test('quests/native-story.json: native rows retain their original admission before owner installation', () => { admission('quests/native-story.json'); });
test('quests/native-spots.json: native rows retain their original admission before owner installation', () => { admission('quests/native-spots.json'); });
