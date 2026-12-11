#!/bin/bash
# HOST-AUDIT Wave 3 (lane pine-w3): main's build (every WS_HA_PORTS switch off) against one switch's build, tick for tick:
# the proof tape, the walk, four fights, the rain beat, the Imperial Bull's rivals, and an old save restored on both.
#   WS_HA_PORTS=<switch> pnpm build:shards   (copy out/pine-hollow aside), then
#   test/w1-proof/w3-ports.sh <main build folder> <switch build folder>
set -u
O=$1; N=$2
quiet() { grep -v -i "warning\|Headless memory" | cut -c1-240; }
echo "== tape"; node test/w1-proof/tape.mjs "$O" "$N" 2>&1 | quiet
echo "== walk"; node test/w1-proof/compare.mjs walk "$O" "$N" 1200 2>&1 | quiet
for c in creature:8 creature:4 creature:158 creature:164; do echo "== fight $c"; node test/w1-proof/compare.mjs fight "$O" "$N" $c 2>&1 | quiet | grep -v "^engine"; done
echo "== rain"; node test/w1-proof/compare.mjs rain "$O" "$N" 2>&1 | quiet | grep -v "^engine"
echo "== rivals"; node test/w1-proof/compare.mjs rivals "$O" "$N" 2>&1 | quiet | grep -v "^engine"
echo "== old save"; node test/w1-proof/saves.mjs "$O" "$N" 2>&1 | quiet
