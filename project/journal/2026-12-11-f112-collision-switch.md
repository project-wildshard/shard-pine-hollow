# Pine HA11 `collision` switch, behind WS_HA_PORTS (lane f112)

HOST-AUDIT HA11's first piece: Pine's collision bake moves off `world/physics` into format 0.112's generic
`world/native-collision` (built ahead on format `plan/f112`). The switch `collision` writes the bake there (the floor,
the 2078 solids in install order and, for one wave, the three parked recipes), drops `world/physics`, and points
`server/world`'s `bake.rows` at the new section. `actors` and `herds` are empty since HA15's camps, so they go (the
generator refuses if they ever fill). Off by default: main's build is unchanged. It goes on with the sdk on format 0.112.

Why not a `world/collision` field, as meta W4.md drew it: `world/collision` is a manifest section, and with the bake in
the manifest Pine's build refused at 100,992 JSON nodes (cap 100,000).

## Proof

Scratch clone `tmp/f112` (sdk main a8bb8231, format `plan/f112`, engine `plan/f112` 8d7732d58 linked), base (no
switch) against `collision`, `test/w1-proof/w3-ports.sh`: both tapes pass; the walk (1440 rows), the four fights
(creature 8, 4, 158, 164; 1500 rows each) and the rivals (1000 rows, 22 events) identical; the rain beat equal; main's
tick-900 save restores on both, bodies identical for 900 ticks and the saves after identical. The new section equals
`world/physics` minus its empty `actors` and `herds`.
