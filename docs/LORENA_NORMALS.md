# Lorena’s crouching and jumping attacks

Each entry shows startup / active / recovery in 60 Hz ticks, followed by damage. Hitstop pauses the clock. Landing can end an air attack before its recovery finishes.

| Attack | Light (J or U) | Medium (K or I) | Heavy (L or O) |
| --- | --- | --- | --- |
| Crouching punch | 4 / 4 / 8 · 41 | 6 / 4 / 11 · 64 | 9 / 5 / 16 · 92 |
| Crouching kick | 4 / 4 / 8 · 42 | 6 / 4 / 12 · 68 | 7 / 5 / 18 · 88 |
| Neutral or backward jump punch | 4 / 6 / 7 · 38 | 5 / 8 / 9 · 61 | 8 / 7 / 13 · 90 |
| Forward jump punch | 4 / 6 / 7 · 38 | 5 / 8 / 9 · 61 | 8 / 7 / 13 · 90 |
| Neutral or backward jump kick | 5 / 6 / 8 · 46 | 6 / 8 / 10 · 74 | 6 / 10 / 12 · 98 |
| Forward jump kick | 4 / 8 / 7 · 48 | 5 / 12 / 10 · 78 | 6 / 12 / 8 · 96 |

## Grounded play

Hold down and press J, K, then L on contact to chain the crouching punches. Light and medium punches can also chain into stronger kicks. Both guards stop crouching punches. Crouching kicks hit low, and the heavy sweep knocks down a grounded opponent.

## Airborne play

Neutral and backward jump punches reach horizontally for air-to-air exchanges. Forward jump punches angle down to beat crouching guard. Light punches start fastest, mediums have the longest contact window, and heavies do the most damage.

The light and medium kicks use the same leg extension. The light kick retracts earlier. Heavy kicks retain their own drawings and timing. Down + I still selects Stomp Kick, and close directional throws still take priority when both fighters are in air throw range.

## Animation timing

The [normal attack settings](../src/game/lorenaNormals.ts) keep the same reach for strengths that share a drawing. The [sheet timings](../src/game/sprites/spriteMetadata.ts) describe light crouching punch and medium jump punches and kicks. Other strengths using those sheets override the drawing durations during play. On light air attacks the third windup drawing is skipped. The contact drawings and landing transitions stay intact.
