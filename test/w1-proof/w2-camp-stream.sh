#!/bin/bash
# HOST-AUDIT Wave 2 (lane w2-pine): the hare camp on its own ai stream. Old build (every port switch off) vs the build
# with hares on, walk and four fights tick for tick, then the proof tape. Run from the linked scratch Pine clone.
set -u
O=${OLD:-$HOME/projects/games/wildshard/shard-pine-hollow/tmp/ha-pine/products/old-3/pine-hollow}; N=$1
quiet() { grep -v -i "warning\|Headless memory" | cut -c1-220; }
echo "== tape"; node test/w1-proof/tape.mjs $O $N 2>&1 | quiet
echo "== walk (hares on, traced without them)"; SKIP=pine.hares node test/w1-proof/compare.mjs walk $O $N 1200 2>&1 | quiet
for c in creature:8 creature:4 creature:158 creature:164; do echo "== fight $c (hares on)"; SKIP=pine.hares node test/w1-proof/compare.mjs fight $O $N $c 2>&1 | quiet | grep -v "^engine"; done
# lane w2-tail-pd: the Imperial Bull at dusk with its rivals, unranked as authored (the hares stand on both here)
echo "== rivals (the Imperial Bull at dusk)"; SKIP=pine.hares node test/w1-proof/compare.mjs rivals $O $N 2>&1 | quiet | grep -v "^engine"
