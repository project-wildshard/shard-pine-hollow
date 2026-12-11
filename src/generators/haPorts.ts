// HOST-AUDIT Wave 3 (lane pine-w3): Pine's generator stops writing an old row once its generic row stands, one switch per
// port, so main keeps building and uploading the live build until each port is proven tick-equal and its reader is live.
// A switch is on when `WS_HA_PORTS` (comma separated) names it, or when it is in ON below. ON grows at the upload that
// carries the port. Pine's older per-file switches (CAMPS_WIRED, SHELTER_ROWS_WIRED, ...) stay where they are.
//
// - `feel`: drop the `held.ranged-feel` plan row (format 0.110 deprecates it; every ranged row carries `rangedFeel`).
// - `debug`: drop the `debug.expose` plan row (HA21; production refuses it, nothing replaces it).
// - `respawn`: write `world/waypoints` (the start post and the King's respawn post) and drop the encounter's `respawn`
//   (HA29); the sdk derived the same posts from `respawn` until now.
// - `collision`: write the collision bake (floor, solids and, for one wave, the parked recipes) as `world/native-collision`
//   and read the bake from there; stop writing `world/physics` (HA11). Needs format 0.112.
export type HaPort = 'feel' | 'debug' | 'respawn' | 'collision';

const PORTS: readonly HaPort[] = ['feel', 'debug', 'respawn', 'collision'];
const ON: ReadonlySet<HaPort> = new Set<HaPort>();

/** Whether a HOST-AUDIT port is switched on for this build. */
export function haPort(port: HaPort): boolean {
  if (ON.has(port)) return true;
  return (process.env['WS_HA_PORTS'] ?? '').split(',').map(name => name.trim()).includes(port);
}

/** Refuse a misspelt switch name: a typo would silently build the old row. */
for (const name of (process.env['WS_HA_PORTS'] ?? '').split(',').map(word => word.trim()).filter(word => word !== '')) {
  if (!(PORTS as readonly string[]).includes(name)) throw new Error(`WS_HA_PORTS names no Pine port ${name} (${PORTS.join(', ')})`);
}
