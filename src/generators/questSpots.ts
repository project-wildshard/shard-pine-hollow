/** HOST-AUDIT HA19 (lane pine-ship, `quests` switch): Pine's quest composition spots as quest table `spots`, each in a
 * role at a `world/tags` point, in place of `quests/native-spots.json`. The points carry the authored rows' own numbers
 * (data/spotsRows.json), so the engine spells back the very object the file held. Format 0.116. */
import rows from '../data/spotsRows.json' with { type: 'json' };

/** The tag every quest spot point carries. */
export const QUEST_SPOT_TAG = 'quest.spot';
type Vec = [number, number, number];
interface Point { id: string; at: Vec; yaw?: number; radius?: number; tags: string[] }
interface Spot { id: string; role: string; kind?: string; place: string; prompt?: string }
interface Xyz { x: number; y: number; z: number }

const vec = (at: Xyz): Vec => [at.x, at.y, at.z];
const point = (id: string, at: Xyz, extra: { yaw?: number; radius?: number } = {}): Point => ({ id, at: vec(at), ...extra, tags: [QUEST_SPOT_TAG] });
const prompt = (id: string, at: Xyz & { radius: number }): Point => point(id, at, { radius: at.radius });

/** The spots and the points they stand at, in the old file's order (signals by name, as its canonical JSON keyed them). */
export function pineQuestSpots(): { readonly spots: Spot[]; readonly points: Point[] } {
  const spots: Spot[] = [], points: Point[] = [];
  for (const row of rows.rows) {
    const place = `quest.row.${row.id}`;
    points.push(point(place, row, { yaw: row.yaw }));
    if (row.prompt === null) spots.push({ id: row.id, role: 'row', kind: row.kind, place });
    else { points.push(point(`${place}.prompt`, row.prompt)); spots.push({ id: row.id, role: 'row', kind: row.kind, place, prompt: `${place}.prompt` }); }
  }
  for (const person of rows.people) {
    const place = `quest.person.${person.kind}`;
    points.push(point(place, person.at), prompt(`${place}.prompt`, person.prompt));
    spots.push({ id: `person.${person.kind}`, role: 'person', kind: person.kind, place, prompt: `${place}.prompt` });
  }
  points.push(prompt('quest.board', rows.board), prompt('quest.pickup', rows.rifle));
  spots.push({ id: 'board', role: 'board', place: 'quest.board' }, { id: 'pickup', role: 'pickup', place: 'quest.pickup' });
  for (const [name, at] of Object.entries(rows.lanterns).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) {
    points.push(prompt(`quest.signal.${name}`, at));
    spots.push({ id: name, role: 'signal', place: `quest.signal.${name}` });
  }
  const { zip } = rows;
  points.push(prompt('quest.cable.prompt', zip.prompt), point('quest.cable.top', zip.top), point('quest.cable.bottom', zip.bottom), point('quest.cable.landing', zip.landing));
  for (const end of ['prompt', 'top', 'bottom', 'landing'] as const) spots.push({ id: `cable.${end}`, role: `cable.${end}`, place: `quest.cable.${end}` });
  return { spots, points };
}
