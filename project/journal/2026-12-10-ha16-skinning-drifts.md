# HA16: the skinning beat's last two drifts (lane ha-pine)

The skinning module's journal left two known differences from page life's beat. "Plays unchanged" is the bar, so both
are closed on generic engine and format pieces (engine lane ha-pine; format 0.108):

- **The kick springs on real time.** CameraFX springs on `worldTime.realDt`, so a hit-stop never slows a kick; the
  module stepped its spring on the frame's (slowed) dt. Pages now lend `time.realDt`, and `skinning.as` samples it as
  its twelfth column and springs on it. The proof now plays hit-stops (stops of 0.05 every 113 frames, one of 0.2 near
  a cut), the old CameraFX on the real delta, the beat on the slowed one: still within 1e-9 every frame. With the
  spring on the frame's dt the proof fails at frame 113 (3e-4 rad), so it does catch it.
- **The kneel sounds the litter.** The old beat always kneeled "in the needles"; the engine's hold sounded the ground
  under the player. Species `harvestTime` takes `step` (format 0.108), and `skinningHarvestTime` gives the beat's own
  surface, `litter`, for the rows wired at the pin.

Two more from the other HA16 journals are engine fixes, nothing here: a hold left mid-way on leaving a retained home
gives the carcass its coat back (old page life did), and a `visible` channel hides its object until the program's first
landing, so the pool's trickle never draws a frame early.

Still unwired: the view row now samples `time`, which only an engine with the ha-pine land reads, so it ships with the
pin like the rest.
