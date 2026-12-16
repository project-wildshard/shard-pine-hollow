# ha11-pine: the cover appearance book under `folders`

Lane ha11-pine. `look/cover-appearance.json` holds the undergrowth
kinds' textures and materials plus the end-grain and lantern glow
images. The engine never reads it by that name: each surface's
`map.appearance` (undergrowth, timber end grain, the cabin glow) and the
page's `ground` and `lanterns` name it, and `folderCoverAppearance`
loads whatever they name. So the way out is the HA22 folder move, as
ha12-2 did for the page files: `look/appearances/pine-hollow.json`
(format plan/ha11-pine; "cover-appearances" would trip the zone-noun
rule's `cove`).

It rides `folders` rather than a new switch: the same release carries
both folders, and one flip is one proof. `appearanceFile()` is the one
place the name is spelled; a test keeps the generators from spelling
it again (the contract lookup keeps the exact name, as ha12-2's did).
