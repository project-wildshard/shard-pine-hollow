#!/bin/bash
# three Pine builds on the current sdk bundle: switches off (old-3), all but hares (server-9), all on (server-10)
set -u
cd ~/projects/games/wildshard/shard-pine-hollow/tmp/ha-pine/pin || exit 1
sw() { sed -i '' -E "s/^export const ($1) = (true|false);/export const \1 = $2;/" "src/generators/$3.ts"; }
save() { rm -rf "../products/$1" && mkdir "../products/$1" && cp -R out/pine-hollow out/pine-hollow.shardfile "../products/$1/"; }
for s in "CAMPS_WIRED shardfile" "SHELTER_ROWS_WIRED shelterRows" "CONTRACTS_IN_LIFE lifeContracts" "HARES_CREATURES hares" "TREE_TAGS_WIRED treeTags" "HARVEST_TIME_WIRED speciesPorts"; do set -- $s; sw "$1" false "$2"; done
pgrep -fl "[w]ildshard build"
timeout 900 pnpm build > /tmp/ha-pine-server/build-old-3.log 2>&1 || { echo "old-3 failed"; exit 1; }
grep -E "^valid|shard file" /tmp/ha-pine-server/build-old-3.log | cut -c1-160; save old-3
for s in "CAMPS_WIRED shardfile" "SHELTER_ROWS_WIRED shelterRows" "CONTRACTS_IN_LIFE lifeContracts" "TREE_TAGS_WIRED treeTags" "HARVEST_TIME_WIRED speciesPorts"; do set -- $s; sw "$1" true "$2"; done
timeout 900 pnpm build > /tmp/ha-pine-server/build-server-9.log 2>&1 || { echo "server-9 failed"; exit 1; }
grep -E "^valid|shard file" /tmp/ha-pine-server/build-server-9.log | cut -c1-160; save server-9
sw HARES_CREATURES true hares
timeout 900 pnpm build > /tmp/ha-pine-server/build-server-10.log 2>&1 || { echo "server-10 failed"; exit 1; }
grep -E "^valid|shard file" /tmp/ha-pine-server/build-server-10.log | cut -c1-160; save server-10
grep -hn "^export const [A-Z_]* = \(true\|false\);" src/generators/{shardfile,shelterRows,lifeContracts,hares,treeTags,speciesPorts}.ts
cd .. && diff -rq products/old-2/pine-hollow products/old-3/pine-hollow | cut -c1-140
echo builds-done
