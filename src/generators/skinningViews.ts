import type { PageLifeRows } from '@wildshard/sdk/rows';

/**
 * HOST-AUDIT HA16: the skinning beat as the forest's own view module (`behaviour/skinning.as`), in place of page life's
 * timed harvest. The engine holds the player for the species' `harvestTime` (the weapon stowed, the knife posed, the
 * kneeling step) and lends the hold as the page value `harvest`; the module carries the rest, as page life's beat did:
 * the kneel (the camera down and tipped toward the carcass under the beat's envelope), the two cuts (each a sound and a
 * camera kick, sprung as the engine's camera effects spring one) and nothing else. This writes the module's data file
 * (`skinningData.ts`) from the page-life harvest row and the view program's rows.
 */

type Harvest = NonNullable<PageLifeRows['harvest']>;

/** the view program's system: after the engine's hold (every view program is), before the frame */
export const SKINNING_SYSTEM = 'shard.pine.skinning';
/** the most cuts one frame plays (page life plays one a frame) */
export const SKINNING_CALLS = 2;

const list = (value: number): string => Object.is(value, -0) ? '0.0' : Number.isInteger(value) ? `${String(value)}.0` : String(value);

/** The page-life harvest row the module ports (Pine's, with its camera, cuts, sounds and kick). */
export function skinningBeat(life: PageLifeRows): Harvest {
  const beat = life.harvest;
  if (beat === undefined) throw new Error('Pine page life lacks its harvest beat');
  if (beat.cuts.length !== 2 || beat.sounds.length !== 2) throw new Error('The skinning module carries two cuts and two sounds');
  return beat;
}

/** The module's data: the beat's clocks, its camera, its kick and its cut gain (cue 0 and 1 are `sounds` in order). */
export function skinningDataSource(life: PageLifeRows): string {
  const beat = skinningBeat(life), c = beat.camera;
  const rows: [string, number][] = [
    ['KNEEL_IN', beat.kneelIn], ['RISE', beat.rise], ['CUT0', beat.cuts[0] ?? 0], ['CUT1', beat.cuts[1] ?? 0],
    ['DOWN', c.down], ['TARGET_Y', c.targetY], ['DEFAULT_PITCH', c.defaultPitch], ['MAX_PITCH', c.maxPitch],
    ['KICK_PITCH', beat.kick[0]], ['KICK_ROLL', beat.kick[1]], ['GAIN', beat.gain],
  ];
  let source = '// DO NOT EDIT: written by generators/skinningViews.ts (HOST-AUDIT HA16) for behaviour/skinning.as\n';
  source += 'export const SOUND_OP: u32 = 103;\n';
  for (const [name, value] of rows) source += `export const ${name}: f64 = ${list(value)};\n`;
  return source;
}

/** The view program's rows: the hold, the camera and the frame's real delta as samples, the camera's pitch, height and roll as channels, the
 *  two cuts as view sounds. */
export function skinningViewRows(life: PageLifeRows): {
  system: string; before: string[]; budget: { pages: number; ioBytes: number; fuel: number; targetMs: number };
  pools: never[]; samples: { kind: 'value'; source: string; field: string }[];
  channels: { kind: 'camera'; field: 'pitch' | 'y' | 'roll' }[]; transforms: never[];
  bounds: { translation: number; scale: [number, number]; shear: number }; sounds: { cues: string[]; capacity: number };
} {
  const beat = skinningBeat(life);
  const harvest = ['active', 'elapsed', 'seconds', 'x', 'y', 'z', 'count'].map(field => ({ kind: 'value' as const, source: 'harvest', field }));
  const viewer = ['x', 'y', 'z', 'pitch'].map(field => ({ kind: 'value' as const, source: 'viewer', field }));
  // the frame's real delta: the kick springs on it, as CameraFX does (a hit-stop slows the frame's dt, not the spring)
  const time = { kind: 'value' as const, source: 'time', field: 'realDt' };
  return {
    system: SKINNING_SYSTEM, before: ['main.frame'], budget: { pages: 1, ioBytes: 4096, fuel: 200_000, targetMs: 0.5 },
    pools: [], samples: [...harvest, ...viewer, time],
    channels: [{ kind: 'camera', field: 'pitch' }, { kind: 'camera', field: 'y' }, { kind: 'camera', field: 'roll' }], transforms: [],
    bounds: { translation: 1, scale: [1, 1], shear: 0 }, sounds: { cues: [...beat.sounds], capacity: SKINNING_CALLS },
  };
}

/** The species' timed harvest the engine holds (format 0.108 `harvestTime`; wired at the pin on deer, boar, elk and
 *  bear): the beat's length, the knife shown, the carcass kept for the ravens, and the kneel's step on the beat's own
 *  surface (the needle litter, whatever the ground under the player). */
export function skinningHarvestTime(life: PageLifeRows): { seconds: number; tool: true; keep: true; step: Harvest['surface'] } {
  const beat = skinningBeat(life);
  return { seconds: beat.len, tool: true, keep: true, step: beat.surface };
}
