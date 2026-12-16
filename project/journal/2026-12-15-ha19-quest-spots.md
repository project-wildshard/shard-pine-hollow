# HA19 quest spots behind `quests` (lane pine-ship)

The quest composition read `quests/native-spots.json`, a Pine-only file HA19 deletes. Behind the new `quests` switch
its places become quest table `spots` (format 0.116), each at a `world/tags` point tagged `quest.spot`, carrying the
authored rows' own numbers. The engine (plan/ha19-spots) spells the old object back from them, key for key. Off, the
build is unchanged but for source identity. The switch stays off until 0.116 ships; the other three pieces (spawns,
contracts, runtime) come after.
