#!/bin/bash
# the HA15 server proofs on old-3 (switches off), server-9 (all but hares) and server-10 (all on), one at a time
set -u
cd ~/projects/games/wildshard/shard-pine-hollow/tmp/ha-pine/pin || exit 1
E=~/projects/games/wildshard/engine/tmp/ha-pine-scratch; P=~/projects/games/wildshard/shard-pine-hollow/tmp/ha-pine/products
O=../products/old-3/pine-hollow; N=../products/server-9/pine-hollow; H=../products/server-10/pine-hollow
echo "engine $(git -C $E rev-parse --short HEAD) ($(git -C $E diff --stat | tail -1)) sdk $(git -C ../sharddev rev-parse --short HEAD) ($(git -C ../sharddev diff --stat -- packages/*/src | tail -1))"
quiet() { grep -v -i "warning\|Headless memory" | cut -c1-220; }
echo "== tape"; node --experimental-transform-types tmp/ha/tape.mjs $O $N $H 2>&1 | quiet
echo "== walk (hares off)"; node --experimental-transform-types tmp/ha/compare.mjs walk $O $N 1200 2>&1 | quiet | grep -v "^engine"
for c in creature:8 creature:4 creature:158 creature:164; do echo "== fight $c (hares off)"; node --experimental-transform-types tmp/ha/compare.mjs fight $O $N $c 2>&1 | quiet | grep -v "^engine"; done
echo "== shelter beat, built server-9"
WS_CAMP_ENGINE=$E WS_SHELTER_OLD=$P/old-3/pine-hollow WS_SHELTER_NEW=$P/server-9/pine-hollow WS_SHELTER_OUT=/tmp/ha-pine-server/shelter9.json timeout 1500 pnpm exec vitest run test/pine-shelter-camps.test.ts > /tmp/ha-pine-server/shelter9.log 2>&1; grep -E "Tests |FAIL|Error" /tmp/ha-pine-server/shelter9.log | head -3
echo "== shelter beat, built server-10"
WS_CAMP_ENGINE=$E WS_SHELTER_OLD=$P/old-3/pine-hollow WS_SHELTER_NEW=$P/server-10/pine-hollow WS_SHELTER_OUT=/tmp/ha-pine-server/shelter10.json timeout 1500 pnpm exec vitest run test/pine-shelter-camps.test.ts > /tmp/ha-pine-server/shelter10.log 2>&1; grep -E "Tests |FAIL|Error" /tmp/ha-pine-server/shelter10.log | head -3
echo "== hares, server-10"
WS_HARE_ENGINE=$E WS_HARE_PRODUCT=$P/server-10/pine-hollow WS_HARE_OUT=/tmp/ha-pine-server/hare10.json timeout 1500 pnpm exec vitest run test/pine-hares.test.ts > /tmp/ha-pine-server/hare10.log 2>&1; grep -E "Tests |FAIL|Error" /tmp/ha-pine-server/hare10.log | head -3
echo "== harvest, server-10"
WS_HARVEST_ENGINE=$E WS_HARVEST_PRODUCT=$P/server-10/pine-hollow WS_HARVEST_OLD=$P/old-3/pine-hollow WS_HARVEST_OUT=/tmp/ha-pine-server/harvest10.json timeout 1500 pnpm exec vitest run test/pine-harvest-time.test.ts > /tmp/ha-pine-server/harvest10.log 2>&1; grep -E "Tests |FAIL|Error" /tmp/ha-pine-server/harvest10.log | head -3
echo "== fold and contract, quest tests"
WS_FOLD_OUT=/tmp/ha-pine-server/fold.json WS_FOLD_BOARD_OUT=/tmp/ha-pine-server/foldboard.json timeout 1800 pnpm exec vitest run test/life-contracts-fold.test.ts test/contract-law.test.ts test/return-programs-v2.test.ts test/projection-layouts.test.ts test/pine-page-life-side.test.ts test/pine-quest-view-rows.test.ts test/decision-module-cap.test.ts > /tmp/ha-pine-server/tests.log 2>&1; grep -E "Test Files|Tests |FAIL" /tmp/ha-pine-server/tests.log | head -4
echo "== hare seeds (40), server-9 vs server-10"
node --experimental-transform-types tmp/ha/seeds.mjs $N $H 40 /tmp/ha-pine-server/seeds10.json $O 2>&1 | quiet | tail -1 | cut -c1-60
python3 /tmp/ha-pine-server/summ.py /tmp/ha-pine-server/seeds10.json
echo proofs-done
