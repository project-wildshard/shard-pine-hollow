import { BRAIN_VERBS, brainChannels, brainEntries, brainFields, brainFrame, type Brain } from '@wildshard/format/encounterBrain';
import { scriptIdentifier } from '@wildshard/format/decisionScripts';
import type { Shardfile } from '@wildshard/format/shardSchema';
import { parseEliteFeature } from '@wildshard/sdk/rows';
import { ELITE_FEATURE_ROWS } from './eliteFeatureRows';
import type { ReturnScriptRow } from './returnPrograms';
import { haPort } from './haPorts';

/**
 * HOST-AUDIT HA18, HA15 (lane pine-elites-4, WS_HA_PORTS `elites`): Pine's four elite fights as in-step encounter brains
 * in their spawn-script guests' places. One module, `pine.elites` (`behaviour/pineElites.as`, the engine's
 * test/fixtures/encounter-brain/scriptElitesFold.as byte for byte), answers all four laws: a call is its law's by the memory
 * its frame carries (`bp.`, `ih.`, `gs.`, `ib.`). This file writes its generated half (`pineElitesRows.as`), its compile
 * request and the four encounter rows (each law's `brain` and the fight's `elite` piece). The part below the rows is the
 * engine's test/helpers/scriptElitesFold.ts and scriptEliteLaws.ts rows, verbatim in effect: the engine proves the module
 * against each guest tick for tick (encounter-brain-pine-elites-as tests).
 *
 * Each encounter's `entity` is the fight's `def.id` (`blackpaw`, ...), as the engine's `productEliteBrains` matches it
 * (decision, lane pine-elites-4): an elite brain names its fight, not a body (format 0.116 admits that, as Nalati's
 * Aqbars does), so Pine's roster ids, its spawn rows and its saves do not change, and no engine change is needed.
 *
 * Format 0.115 types no `elite` or `script` brain piece and no encounter `elite` piece, so the rows use local types
 * until 0.118 ships; the generator itself runs only with `elites` on, on a format that knows them (0.118).
 */

/** The brain's program: the `actors/return-scripts` row the four encounters call. */
export const PINE_ELITES_PROGRAM = 'pine.elites';
/** The fold's AS sources as the module names them: the law (copied from the engine) and the generated rows. */
export const PINE_ELITES_SOURCE = 'behaviour/pineElites.as', PINE_ELITES_ROWS = 'behaviour/pineElitesRows.as';
/** Where the law lies on disk until the guests go: outside `behaviour/`, since the build sweeps every `behaviour/**.as`
 *  into the declared scripts' authored budget (2130 lines), which the guests and the law together pass (2248). The
 *  projection reads it as `behaviour/pineElites.as`. It moves there when the guests' sources are deleted. */
export const PINE_ELITES_FILE = 'elites/pineElites.as';
const BINDING = './generated/pineElites';

/** An elite law's brain as format 0.118 types it (local until Pine's format has 0.118). */
export type PineEliteBrain = Brain & { readonly elite: true; readonly script: { readonly bank: 'guest' } };
/** The fight's own rows on its encounter (format 0.118's `elite` piece; local until Pine's format has 0.118). */
export interface PineEncounterElite {
  readonly def: unknown; readonly kind: string; readonly variant: string;
  readonly observations: readonly { readonly field: string; readonly source: string }[];
  readonly forces: Readonly<Record<string, number>>; readonly defaultForce: number; readonly modes: readonly string[]; readonly mode: string;
  /** Format 0.119 (lane pine-elites-5): the fight's program (its spawn-script rows, no module) and its save mapping. */
  readonly program: unknown; readonly legacy: unknown;
}
/** The rows the four fights share (format 0.119's shard-level `elites` row; local until Pine's format has 0.119). */
export interface PineElitesShared {
  readonly step: string; readonly version: number; readonly streams: unknown; readonly ordinary: unknown; readonly legacy?: unknown; readonly view?: unknown;
}
/** An encounter row with an elite brain and its piece. */
export type PineEliteEncounter = Omit<Shardfile['encounters'][number], 'brain'> & { readonly brain: PineEliteBrain; readonly elite: PineEncounterElite };

// ---- the laws' rows: the engine's test/helpers/scriptEliteLaws.ts ----
interface LawRows {
  readonly prefix: string; readonly slots: readonly { readonly name: string; readonly initial: number }[];
  readonly strikes: readonly string[]; readonly cues: readonly string[]; readonly verbs: number; readonly acts?: readonly string[];
}
const SCRIPT_ELITE_VIEWS = ['strike'] as const;
const BLACKPAW_ROWS: LawRows = { prefix: 'bp', verbs: 10,
  slots: [{ name: 'mode', initial: 0 }, { name: 'modeT', initial: 0 }, { name: 'wx', initial: 0 }, { name: 'wz', initial: 0 }, { name: 'wanderT', initial: 0 },
    { name: 'roarCd', initial: 0 }, { name: 'swipeT', initial: -1 }],
  strikes: ['charge', 'chargePhase2', 'roar', 'roarPhase2', 'swipe'], cues: ['burst', 'signature', 'growl'] };
const IRONHIDE_ROWS: LawRows = { prefix: 'ih', verbs: 10,
  slots: [{ name: 'mode', initial: 0 }, { name: 'modeT', initial: 0 }, { name: 'wx', initial: 0 }, { name: 'wz', initial: 0 }, { name: 'wanderT', initial: 0 }, { name: 'again', initial: 0 }],
  strikes: ['again', 'charge', 'chargePhase2'], cues: ['squeal', 'grunt', 'signature'] };
const GHOST_ROWS: LawRows = { prefix: 'gs', verbs: 10,
  slots: [{ name: 'mode', initial: 0 }, { name: 'modeT', initial: 0 }, { name: 'wx', initial: 0 }, { name: 'wz', initial: 0 }, { name: 'wanderT', initial: 0 },
    { name: 'cd', initial: 3 }, { name: 'lastHit', initial: -1000000 }, { name: 'fadeT', initial: 0 }, { name: 'autoT', initial: 5 }],
  strikes: [], cues: ['fade', 'call', 'signature', 'reappear'] };
const BULL_ROWS: LawRows = { prefix: 'ib', verbs: 10,
  slots: [{ name: 'mode', initial: 0 }, { name: 'modeT', initial: 0 }, { name: 'wx', initial: -40 }, { name: 'wz', initial: 78 }, { name: 'wanderT', initial: 0 },
    { name: 'bugledPhase', initial: -1 }, { name: 'call', initial: 0 }],
  strikes: ['charge', 'chargePhase2', 'rival'], cues: ['bugle', 'signature', 'call'], acts: ['rise', 'release', 'rally', 'height'] };

/** The four laws: the elite, its rows, and the guest's params the module reads (by name, `<PREFIX>_<param>`). */
const PINE_ELITE_LAWS: readonly { readonly id: string; readonly rows: LawRows; readonly params: readonly string[] }[] = [
  { id: 'blackpaw', rows: BLACKPAW_ROWS, params: ['mouthX', 'mouthZ', 'burstX', 'burstZ'] },
  { id: 'ironhide', rows: IRONHIDE_ROWS, params: ['lairX', 'lairZ', 'lairRadius', 'awareRadius'] },
  { id: 'ghost-stag', rows: GHOST_ROWS, params: ['lairX', 'lairZ', 'lairRadius', 'awareRadius', 'bound', 'leashRadius'] },
  { id: 'imperial-bull', rows: BULL_ROWS, params: ['lairX', 'lairZ', 'lairRadius', 'awareRadius', 'main', 'rival0', 'bound'] },
];

/** The brain row: an elite over a declared body, the guest's slots as memory, its strikes, the strike view and cues. */
function lawBrain(rows: LawRows): PineEliteBrain {
  return { program: PINE_ELITES_PROGRAM, think: 0.1, verbs: rows.verbs, memory: rows.slots.map(slot => ({ field: `${rows.prefix}.${slot.name}`, initial: slot.initial })),
    marks: [], views: [...SCRIPT_ELITE_VIEWS, ...rows.cues, ...rows.acts ?? []], lines: [], strikes: [...rows.strikes], elite: true, slots: 1,
    ground: true, script: { bank: 'guest' } } as PineEliteBrain;
}

// ---- the fold: the engine's test/helpers/scriptElitesFold.ts ----
const FRAME = ['arg', 'flag', 'dt', 'alive', 'hidden', 'bodyX', 'bodyZ', 'playerX', 'playerZ', 'attackPhase', 'addsAlive', 'script.strikeTime', 'script.seed',
  'script.lastHit', 'script.targetYaw', 'script.self', 'script.target', 'script.distance', 'script.clock', 'script.call', 'script.callYaw', 'script.dusk',
  'script.night'] as const;
const ENTRIES = ['begin', 'act', 'update'] as const;
const ARGS = 5;
const num = (n: number): string => Object.is(n, -0) ? '-0.0' : Number.isInteger(n) ? `${String(n)}.0` : String(n);
const alias = (name: string): string => scriptIdentifier(name);
const sorted = (names: Iterable<string>): string[] => [...new Set(names)].sort();
type Kind = 'fields' | 'channels' | 'signals';
const own = (brain: Brain, kind: Kind): string[] => kind === 'fields' ? brainFields(brain) : kind === 'channels' ? brainChannels(brain) : brainEntries(brain);

/** The module's names (every law's), and each law's brain sharing the module, in the laws' order. */
export function pineElitesShared(): { readonly names: Readonly<Record<Kind, readonly string[]>>; readonly brains: readonly PineEliteBrain[] } {
  const alone = PINE_ELITE_LAWS.map(law => lawBrain(law.rows)), kinds: readonly Kind[] = ['fields', 'channels', 'signals'];
  if (!brainFields(alone[0] ?? lawBrain(BLACKPAW_ROWS)).includes('script.self')) throw new Error('Pine elites need format 0.118 (a brain\'s `script` piece)');
  const names = Object.fromEntries(kinds.map(kind => [kind, sorted(alone.flatMap(brain => own(brain, kind)))])) as Record<Kind, string[]>;
  const outputCapacity = Math.max(...alone.map(brain => brainFrame(brain).outputCapacity));
  const shared = (brain: PineEliteBrain): PineEliteBrain => {
    const beyond = (kind: Kind): string[] => names[kind].filter(name => !own(brain, kind).includes(name));
    return { ...brain, shares: { fields: beyond('fields'), channels: beyond('channels'), signals: beyond('signals'), outputCapacity } };
  };
  const brains = alone.map(shared);
  return { names, brains };
}

/** Each law's numbers: its guest's params, as its spawn-script row carries them. */
export function pineEliteParams(id: string): Readonly<Record<string, number>> {
  const fight = ELITE_FEATURE_ROWS.fights.find(row => row.def.id === id);
  if (fight === undefined) throw new Error(`No Pine elite ${id}`);
  return fight.program.script.params;
}

/** `pineElitesRows.as` over the module's names, from the brains and each elite's params. */
export function pineElitesRowsSource(params: (id: string) => Readonly<Record<string, number>> = pineEliteParams): string {
  const { names } = pineElitesShared(), fid = (name: string): string => { if (!names.fields.includes(name)) throw new Error(`No field ${name}`); return `F.${alias(name)}`; };
  const cid = (name: string): string => { if (!names.channels.includes(name)) throw new Error(`No channel ${name}`); return `C.${alias(name)}`; };
  const slots = PINE_ELITE_LAWS.flatMap(law => law.rows.slots.map(slot => ({ field: `${law.rows.prefix}.${slot.name}`, initial: slot.initial })));
  const at = [0];
  for (const law of PINE_ELITE_LAWS) at.push((at.at(-1) ?? 0) + law.rows.slots.length);
  const verbs = Math.max(...PINE_ELITE_LAWS.map(law => law.rows.verbs));
  const verbChannels = Array.from({ length: verbs }, (_unused, i) => [`verb.${String(i)}`, ...Array.from({ length: ARGS }, (_arg, k) => `verb.${String(i)}.${String(k + 1)}`)]).flat();
  const numbers = PINE_ELITE_LAWS.flatMap(law => law.params.map(key => {
    const value = params(law.id)[key]; if (value === undefined) throw new Error(`Pine elite ${law.id} has no param ${key}`);
    return `${law.rows.prefix.toUpperCase()}_${key}:f64=${num(value)}`;
  }));
  const lines = ['// HA18 (lane pine-elites-3, generated from the brain rows): the pine.elites module\'s memory, verbs, frame and numbers.',
    `import {Field as F,Channel as C,Signal as E} from '${BINDING}';`,
    `export const LAWS:i32=${String(PINE_ELITE_LAWS.length)},VERBS:i32=${String(verbs)};`,
    `export const LAW_AT:usize=memory.data<i32>([${at.join(',')}]);`,
    `export const MEM_F:usize=memory.data<i32>([${slots.map(s => fid(s.field)).join(',')}]);`,
    `export const MEM_C:usize=memory.data<i32>([${slots.map(s => cid(s.field)).join(',')}]);`,
    `export const MEM_I:usize=memory.data<f64>([${slots.map(s => num(s.initial)).join(',')}]);`,
    `export const VERB_C:usize=memory.data<i32>([${verbChannels.map(cid).join(',')}]);`,
    `export const ${Object.entries(BRAIN_VERBS).map(([name, id]) => `V_${name}:i32=${String(id)}`).join(',')};`,
    `export const ${FRAME.map(name => `F_${name.replace('script.', '')}:i32=${fid(name)}`).join(',')};`,
    `export const ${ENTRIES.map(name => `E_${name}:i32=E.${alias(name)}`).join(',')};`,
    `export const ${numbers.join(',')};`];
  return `${lines.join('\n')}\n`;
}

/** The module's names-only row and its compile options (the engine's `pineElitesCompile`). */
export interface PineElitesRow {
  readonly row: ReturnScriptRow;
  readonly options: { readonly asLineCeiling: number; readonly outputCapacity: number };
}
export function pineElitesRow(): PineElitesRow {
  const { names, brains } = pineElitesShared();
  const book = (list: readonly string[]): Record<string, string> => Object.fromEntries(list.map(name => [alias(name), name]));
  return { row: { id: 'pineElites', abi: '2.0', side: 'sim', module: `blobs/wasm/${'0'.repeat(64)}.wasm`, source: PINE_ELITES_SOURCE,
    binding: { shard: true }, pages: 1, onFail: 'hold', on: ['signal'], tick: null, reads: ['field', 'random', 'groundHeight'], commands: ['channel'],
    fields: book(names.fields), channels: book(names.channels), signals: book(names.signals), stateVersion: 1, state: [], params: {} },
  options: { asLineCeiling: 4000, outputCapacity: brains[0]?.shares?.outputCapacity ?? 0 } };
}

/** The four fights' rows as `actors/elites.json` carried them: each program names no module (the zero hash, as a compile
 *  request does), since the fight's own brain runs it and the engine stands no guest for it. */
export function pineEliteFeature(): ReturnType<typeof parseEliteFeature> {
  const fights = ELITE_FEATURE_ROWS.fights.map(fight => ({ ...fight, program: { ...fight.program, script: { ...fight.program.script, module: `blobs/wasm/${'0'.repeat(64)}.wasm` }, bytes: '' } }));
  return parseEliteFeature({ ...ELITE_FEATURE_ROWS, fights });
}

/** The four elite encounters, in the fights' order: each fight's law as its brain (sharing `pine.elites`) and its own rows
 *  as its `elite` piece (format 0.119: with its program and save mapping), its entity the fight's id. None with `elites` off. */
export function pineEliteEncounters(): PineEliteEncounter[] {
  if (!haPort('elites')) return [];
  const { brains } = pineElitesShared();
  return pineEliteFeature().fights.map(fight => {
    const at = PINE_ELITE_LAWS.findIndex(law => law.id === fight.def.id), brain = brains[at];
    if (brain === undefined) throw new Error(`No Pine elite law ${fight.def.id}`);
    const { def, kind, variant, observations, forces, defaultForce, modes, mode, program, legacy } = fight;
    if (modes === undefined) throw new Error(`Pine elite ${def.id} names no modes`);
    return { id: `pine.elite.${def.id}`, entity: def.id, kind: 'elite', panel: null, name: def.name, title: def.epithet, retry: def.name,
      arena: { at: [def.lair.x, 0, def.lair.z], radius: def.leashR }, intro: 0, introShort: 0,
      phases: [{ at: 1, name: 'one', caption: def.signature, speed: 0, stopDistance: 0, turnRate: 0 }],
      brain, elite: { def, kind, variant, observations, forces, defaultForce, modes, mode, program, legacy } };
  });
}

/** The shard-level `elites` row (format 0.119): what the four fights share. None with `elites` off. */
export function pineElitesSharedRow(): PineElitesShared | undefined {
  if (!haPort('elites')) return undefined;
  const { step, version, streams, ordinary, legacy, view } = pineEliteFeature();
  return { step, version, streams, ordinary, ...(legacy === undefined ? {} : { legacy }), ...(view === undefined ? {} : { view }) };
}

/** A page's elites file: none with `elites` on (format 0.119 lets a page name none; the shard's `elites` row is the home).
 *  Typed as Pine's format 0.115 wants it until Pine's format has 0.119. */
export function pinePageElites(): { readonly elites: string } {
  return (haPort('elites') ? {} : { elites: 'actors/elites.json' }) as { readonly elites: string };
}

/** Each elite encounter's respawn post (a shard's every encounter names one, HA29): at its lair, facing north. Only a
 *  fight host that reads its own post (an open arena, the King's) stands a player there; EliteCore reads none, so the
 *  posts change no play. None with `elites` off. */
export function pineEliteRespawnPosts(): { id: string; kind: 'respawn'; at: [number, number, number]; yaw: number; encounter: string }[] {
  return pineEliteEncounters().map(row => ({ id: `${row.id}.respawn`, kind: 'respawn', at: [row.arena.at[0], row.arena.at[1], row.arena.at[2]], yaw: 0, encounter: row.id }));
}
