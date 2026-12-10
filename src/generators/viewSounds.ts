import { VIEW_SOUNDS_ROUTED } from './viewSwitches';
import { PAGE_LIFE } from './pageLife';
import { wildlifeCues } from './wildlifeViews';
import { skinningBeat } from './skinningViews';
import loadout from '../data/loadout.json' with { type: 'json' };

/**
 * HOST-AUDIT HA16 (VIEW_SOUNDS_ROUTED): a view program's sound record plays its cue through the page's audio cues
 * (engine clientViewProgram: `audio.cue(cue, placed ? { point, gain } : { gain })`). Page life played each of these
 * cues as a shot of its sound bank: the birds' calls at the bird (`shot(cue, { at, gain })`), the cuts unplaced
 * (`shot(cue, { gain })`). Each cue gets an audio-bus route to a voice binding that makes that same shot call on the
 * page's bank (owner `sfx`), its point and gain from the record.
 *
 * Every cue router binds every voice binding up front, so the held page's own router (its owner Pine names in
 * loadout.json `audio.owner`, today `ports`) must lend the owner these name too: the held owner is named `sfx` as well,
 * where its `shot` is the same bank's.
 */
export const VIEW_SOUND_OWNER = 'sfx';
/** The cues Pine's view modules sound: the birds' (wildlifeCues) and the two cuts. */
export const VIEW_SOUND_CUES: readonly string[] = [...new Set([...wildlifeCues(PAGE_LIFE), ...skinningBeat(PAGE_LIFE).sounds])];

interface Routed { readonly routing: readonly unknown[]; readonly voiceBindings: readonly { readonly owner: string; readonly args: readonly unknown[] }[] }
const renamed = (value: unknown, from: string): unknown => {
  if (Array.isArray(value)) return value.map(entry => renamed(entry, from));
  if (typeof value !== 'object' || value === null) return value;
  // an argument read off the owner (`{ kind: 'owner', owner, key }`) names the renamed owner too
  const owned = 'kind' in value && value.kind === 'owner' && 'owner' in value && value.owner === from;
  return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, owned && key === 'owner' ? VIEW_SOUND_OWNER : renamed(entry, from)]));
};
/** The audio rows with the view sounds' routes and bindings (unchanged when off). */
export function viewSoundRows<A extends Routed>(audio: A, heldOwner: string = loadout.audio.owner): A {
  if (!VIEW_SOUNDS_ROUTED) return audio;
  const bindings = audio.voiceBindings.map(row => ({ ...(renamed(row, heldOwner) as typeof row), owner: row.owner === heldOwner ? VIEW_SOUND_OWNER : row.owner }));
  const voice = (cue: string): string => `pine.view.${cue}`;
  return { ...audio,
    routing: [...audio.routing, ...VIEW_SOUND_CUES.map(cue => ({ id: cue, bus: 'audio', when: [], actions: [{ voice: voice(cue), when: [], defaults: {}, delay: null }] }))],
    voiceBindings: [...bindings, ...VIEW_SOUND_CUES.map(cue => ({ id: voice(cue), owner: VIEW_SOUND_OWNER, method: 'shot', when: [],
      args: [{ kind: 'literal', value: cue }, { kind: 'options', fields: { at: { kind: 'field', field: 'point' }, gain: { kind: 'field', field: 'gain' } } }] }))] };
}
/** The held page's loadout with its voice owner named as the view sounds' (unchanged when off). */
export function viewSoundLoadout<L extends { readonly audio: { readonly owner: string } }>(held: L): L {
  return VIEW_SOUNDS_ROUTED ? { ...held, audio: { ...held.audio, owner: VIEW_SOUND_OWNER } } : held;
}
