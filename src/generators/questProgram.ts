// HOST-AUDIT HA19 (lane quest-wasm, format 0.118): Pine's quest chain as its own decision (`behaviour/quest.as`), folded
// into the life module (lifeContracts.ts) when `questWasm` is on: Pine ships nine sim modules, the format's cap. The
// quest table's step rules row then carries the decision, and the engine's generic step host asks it in place of
// evaluating the rows' conditions. The rewards stay the rows' own effects (data/questSteps.json).
import { parseDecisionScripts, type DecisionScriptRow } from '@wildshard/sdk/decisionScripts';
import steps from '../data/questSteps.json' with { type: 'json' };

const fields = ['thanked', 'paid'], signals = ['talkMiller', 'followStag'];
const aliases = (names: readonly string[]): Record<string, string> => Object.fromEntries(names.map(name => [name, `quest.${name}`]));
/** The life module declares 256 of 256 channels with the King's law folded in, so the chain adds none: each step answers
 *  on life's own `accept` (the secret's answer), and the decision keys its actions by signal. */
const channels = { accept: 'accept' };
const script = parseDecisionScripts([{ id: 'pine.quest', abi: '2.0', side: 'sim', source: 'behaviour/quest.as', module: `blobs/wasm/${'0'.repeat(64)}.wasm`,
  binding: { shard: true }, pages: 1, onFail: 'hold', on: ['signal'], tick: null, reads: ['field'], commands: ['channel'], fields: aliases(fields),
  signals: aliases(signals), channels, params: {}, stateVersion: 1, state: [] }])[0];
if (script === undefined) throw new Error('Missing quest guest declaration');
/** The quest guest's names; it never ships alone, only folded into life. */
export const QUEST_PROGRAM_SCRIPT: DecisionScriptRow = script;
/** The quest guest's authored sources. */
export const QUEST_SOURCES = ['behaviour/quest.as'] as const;

/** Each signal's step (kind and target), and the step row whose effects its `accept` commits. */
const SIGNALS = { 'quest.talkMiller': { kind: 'talk', target: 'miller' }, 'quest.followStag': { kind: 'follow', target: 'stag' } } as const;
const ACTIONS = { 'quest.talkMiller': 'miller-payment', 'quest.followStag': 'stag' } as const;
const rewards = (id: string): (typeof steps.steps)[number]['effects'] => {
  const row = steps.steps.find(step => step.id === id);
  if (row === undefined) throw new Error(`Missing quest step ${id}`);
  return row.effects;
};

/** The step rules row's `decision` over the compiled program that answers it (the life module, quest folded in). */
export function questStepDecision(program: unknown): { program: unknown; signals: typeof SIGNALS; observations: Record<string, { source: { flag: string }; on: string }>; actions: Record<string, Record<string, unknown[]>> } {
  return { program, signals: SIGNALS,
    observations: { 'quest.thanked': { source: { flag: 'errand:thanked' }, on: 'quest.talkMiller' }, 'quest.paid': { source: { flag: 'errand:paid' }, on: 'quest.talkMiller' } },
    actions: Object.fromEntries(Object.entries(ACTIONS).map(([signal, id]) => [signal, { accept: rewards(id) }])) };
}
