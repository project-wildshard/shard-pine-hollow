# HA16: the skinned carcass in the wildlife module

The birds' view module (`src/behaviour/wildlife.as`) left out page life's harvest branch: the skinning beat was
still the engine's. With the engine's timed harvest (a species' `harvestTime`, the page's `harvest` value), the
module can carry what skinning did to the carcass and its ravens, so this ports it, line for line from `pageLife.ts`
and `ambient.as`.

- **What it does.** The module samples the page's `harvest` value (holds started, the last body's x and z, after
  sprinting and before the pools). A new hold finds its carcass by the pool slot whose dead body sits at that point
  and stamps it skinned; a body the page never tracked is tracked then, aged by `untrackedAge` and its ravens'
  arrival drawn at `harvestDelay` of the usual draw (the page's random drawn even for a body past the pools, as page
  life draws it). A skinned carcass dims, and fades and goes when its ravens have left or the page gives up on them.
- **How it shows.** Each carcass slot's coat share (`tint`, 0.62 when skinned, else 1) and its fade are view
  `field` channels on the four pools, after the glow: 1 + 4 x 32 x 2 = 257 channels, over format 0.101's 256.
  The format lane is raising that cap (held for the pin, as `harvestTime` is); nothing here parses the rows with the
  pinned schema, so nothing had to bend. Both flags hold while the body lies in its slot and clear when it goes or the
  slot holds a live one, so a fading carcass stays dim. The engine writes a tint only when it changes and ignores 1
  on a body never tinted, so the bank's 1s leave the live herds alone.
- **The proof.** The 12,000-frame run now skins three: a boar dead before the page came (untracked, its ravens come),
  the elk too far for the ravens (fades at once), and the deer while its ravens feed (fades when the sprint flushes
  them). A second run with a 12 s give-up skins the deer 2 s after its ravens gather and fades it while they are
  still there. Against the engine's classes: 39,731 + 11,672 copies within 7.6e-6, 26 + 7 calls, every slot's
  tint and fade exact on every frame, 3 dims, 3 fades on leaving, 1 on giving up. The run also found the glow was
  never compared: it is now, and it is exact.
- **Left.** A retained home left mid-hold: page life put the coat back and forgot the skinning; the module's
  memory is per entered page, so it isn't ported (worth a look when it's wired). A harvest of a body past the 32
  slots a pool samples isn't seen. Still unwired: the plan ships `page.life`.
