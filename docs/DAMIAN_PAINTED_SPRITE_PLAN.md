# Dangerous Damian painted sprite plan

**December 21, 2026 · All 46 current animation IDs painted and approved**

Review one move at a time. Only mark a box after the in-game comparison is approved.

Use the supplied [Zangief sheet](file:///C:/Users/s_sme/Documents/Zangief.png) for pose order, weight shifts and points of contact. Use [Damian's approved model](DAMIAN_MODEL.md) and [portrait](../public/assets/aistudio/Damian_6334dde1.png) for every drawing. The sheet gives no frame durations. Keep current combat timing, inputs and balance unless a gameplay change is approved.

## Results sequence approved December 21, 2026

[Original and painted results at half speed](../output/damian-results/before-vs-painted.gif) · [All 18 poses](../output/damian-results/sequence.png) · [Results stage at game speed](../output/damian-results/results.gif) · [Stage details](../output/damian-results/checks.png)

Damian brushes his shoulder, stamps his foot and folds his arms. All three sheets have six 416 × 480 cells with the floor pivot at (192, 448). The results stage uses one scale throughout. The [review script](../output/damian-results/review.mjs) checks each pose against the inspector and both game facings.

| Clip | Frame holds at 60 Hz | Action |
| --- | --- | --- |
| [Shoulder brush](../public/assets/animations/damian/victory-intro.png) | 6, 5, 5, 5, 7, 8 | Rise from guard and flick the hand outward on tick 16. |
| [Power stomp](../public/assets/animations/damian/victory-action.png) | 5, 6, 7, 7, 6, 5 | Lift the knee and plant the slide on tick 18 of the stomp, centered over the impact ring. |
| [Crossed-arm flex](../public/assets/animations/damian/victory-hold.png) | 8, 8, 42, 5, 12, 45 | Lift the chin, blink and settle. The legs stay fixed throughout the two-second loop. |

The [engine tests](../src/game/engine/damianResults.test.ts) check the existing sound cues at sequence ticks 16, 54 and 72, the impact shake and ring, the repeating flex and Replay. Generation notes accompany the [brush](../public/assets/animations/damian/victory-intro.generation.json), [stomp](../public/assets/animations/damian/victory-action.generation.json) and [flex](../public/assets/animations/damian/victory-hold.generation.json).

## Round intro approved December 21, 2026

[Original and painted intros at half speed](../output/damian-intro/before-vs-painted.gif) · [All seven poses](../output/damian-intro/sequence.png) · [Game speed](../output/damian-intro/gameplay.gif) · [Both players and a mirror match](../output/damian-intro/checks.png)

Damian sizes up his opponent, reaches for his hoodie, grips the collar, gives it a tug and lets go. He steps out into his approved low guard. The [painted sheet](../public/assets/animations/damian/intro.png) contains six original drawings and the exact first idle frame. Each 416 × 480 cell has a pivot at (192, 448). The [generation notes](../public/assets/animations/damian/intro.generation.json) record the prompt and references.

The seven frames last 16, 6, 9, 13, 7, 7 and 38 ticks. His lead foot plants on the Fight cue at tick 58. The round title clears his curls, and the first idle frame lines up when control unlocks at tick 96. The inspector and both game facings match the sheet. The [engine tests](../src/game/engine/damianIntro.test.ts) cover both players, the cue, a buffered opening punch and the next round.

## Time Over approved December 21, 2026

[Side-by-side comparison](../output/damian-time-over/comparison.png) · [Game speed](../output/damian-time-over/gameplay.gif) · [Airborne timeout](../output/damian-time-over/airborne.gif) · [Losses and draws](../output/damian-time-over/checks.png) · [Transparent sprite](../output/damian-time-over/time-over.png)

The [Time Over pose](../output/damian-time-over/reference.png) matches the opening Victory 2 drawing pixel for pixel. Damian's single-frame `defeat` animation holds the first cell of the [approved Victory 2 sheet](../public/assets/animations/damian/victory-2.png) at the same (192, 480) pivot. The [review script](../output/damian-time-over/review.mjs) compares the reference poses and checks the inspector and both game facings against the painted cell.

Damian plants his feet at timeout and holds the stance through a loss or draw. If airborne, he completes his jump and five landing ticks first. A compact banner below the health bars and a wide [match-end view](../output/damian-time-over/results.png) keep both fighters visible. The [engine tests](../src/game/engine/damianDefeat.test.ts) cover both player positions, losses, draws, camera framing and landing.

## Victory 2 approved December 21, 2026

[Side-by-side at one-third speed](../output/damian-victory-2/damian-vs-zangief.gif) · [Both poses](../output/damian-victory-2/sequence.png) · [Game speed](../output/damian-victory-2/gameplay.gif) · [Half speed](../output/damian-victory-2/slow.gif) · [Corner wins and timeouts](../output/damian-victory-2/framing.png)

The [painted sheet](../public/assets/animations/damian/victory-2.png) opens with the exact first frame of Victory 1. Damian pivots on his back foot, raises one fist and draws the other across his body. Both 416 × 512 cells keep the same (192, 480) pivot as Victory 1. The [generation notes](../public/assets/animations/damian/victory-2.generation.json) record the prompt and references.

Damian uses `victory2` on even rounds and `victory` on odd rounds. The inspector holds the two frames for 12 and 36 ticks. In a match he holds the flex until the screen changes. The results sequence is unchanged. Both facings matched the inspector. The [victory tests](../src/game/engine/damianVictory.test.ts) cover both animations, camera framing, knockouts, timeouts and airborne wins. The [Dockside Slam tests](../src/game/engine/damianDocksideSlam.test.ts) check that the stance starts after release.

## Victory 1 approved December 21, 2026

[Side-by-side at one-third speed](../output/damian-victory/damian-vs-zangief.gif) · [All six frames](../output/damian-victory/sequence.png) · [Game speed](../output/damian-victory/gameplay.gif) · [Half speed](../output/damian-victory/slow.gif) · [Match finish](../output/damian-victory/checks.png)

The [painted sheet](../public/assets/animations/damian/victory.png) repeats the two poses from Victory 1 in order **1 → 2 → 1 → 2 → 1 → 2**. Damian plants his feet wide, clenches his fists at his hips and points both index fingers overhead three times. Each 416 × 512 cell has a pivot at (192, 480) to give his hands room above his head. The [generation notes](../public/assets/animations/damian/victory.generation.json) record the prompt and references.

The inspector previews `victory` for 12, 12, 8, 12, 8 and 24 ticks. In a match Damian lands before starting the celebration and holds the last raise until the screen changes. The banner sits beside him. The separate results sequence is unchanged. Both facings matched the inspector. The [engine tests](../src/game/engine/damianVictory.test.ts) check both player positions, K.O. and timeout wins, camera framing and airborne finishes.

## K.O. approved December 20, 2026

[Side-by-side at one-third speed](../output/damian-ko/damian-vs-zangief.gif) · [All five frames](../output/damian-ko/sequence.png) · [Game speed](../output/damian-ko/gameplay.gif) · [Half speed](../output/damian-ko/slow.gif) · [Round finish](../output/damian-ko/checks.png)

The [painted sheet](../public/assets/animations/damian/ko.png) follows the K.O. row **1 → 2 → 1 → 3 → 4**. Damian flies back, lands on his shoulders, bounces once and settles with his knees bent. His head drops to the floor on the fifth frame. The 448 × 432 cells use the knockdown pivot at (224, 400). The [generation notes](../public/assets/animations/damian/ko.generation.json) record the prompt and references.

The inspector previews `knockout` with holds of 15, 5, 6, 8 and 24 ticks. In a match the first pose lasts until landing or throw release. Grounded finishes without an existing launch use a short arc. The last pose holds through the round end. A compact banner leaves the floor visible. Both facings matched the inspector. The [engine tests](../src/game/engine/damianKnockdown.test.ts) cover grounded and airborne KOs, ordinary falls and timeouts. The [Dockside Slam tests](../src/game/engine/damianDocksideSlam.test.ts) check finishing throws.

## Stunned approved December 20, 2026

[Side-by-side at one-fifth speed](../output/damian-stunned/damian-vs-zangief.gif) · [All four poses](../output/damian-stunned/sequence.png) · [Game speed](../output/damian-stunned/gameplay.gif) · [Slow motion](../output/damian-stunned/slow.gif) · [Low kicks from Lorena and Big Soy](../output/damian-stunned/checks.png)

The [painted sheet](../public/assets/animations/damian/stunned.png) follows the four Stunned poses. Damian leans back and widens his stance as his knees bend. His head drops forward, then he draws his feet back under him with his guard still loose. All four 416 × 432 cells share the idle pivot at (192, 400). The [generation notes](../public/assets/animations/damian/stunned.generation.json) record the prompt and references.

The inspector previews each cell for five ticks. Low hits and hits taken while crouching use `hitstun` unless blocked or knocked down. The first pose holds through hitstop, then the four frames divide the existing stun duration into quarters. Both facings matched the painted cells. The [engine tests](../src/game/engine/damianHitReactions.test.ts) cover short and repeated hits, a held crouch, both facings and the separate face and gut reactions.

## Knockdown approved December 20, 2026

[Quarter-speed side-by-side](../output/damian-knockdown/damian-vs-zangief.gif) · [All seven frames](../output/damian-knockdown/sequence.png) · [Game speed](../output/damian-knockdown/gameplay.gif) · [Slow motion](../output/damian-knockdown/slow.gif) · [Big Soy’s sweep through recovery](../output/damian-knockdown/checks.png)

The [painted sheet](../public/assets/animations/damian/knockdown.png) follows the seven Knockdown frames. Damian staggers, tumbles backward and falls flat. The third and fourth cells share a drawing with a 68-pixel drop onto the floor. He props himself on his elbow, braces on his knuckles and rises through one knee. Each 448 × 432 cell uses a pivot at (224, 400). The [generation notes](../public/assets/animations/damian/knockdown.generation.json) record the references and prompt.

The inspector previews all seven cells under `knockdown`. In combat, a grounded sweep spends 4, 6, 6 and 16 ticks on the first four cells after hitstop. Airborne knockdowns hold the horizontal fall until contact. Lethal hits now use the separate K.O. sheet. Only `wakeup` plays the remaining three drawings, five ticks each with the original 14 ticks of invulnerability. Both game facings matched the inspector. The [knockdown tests](../src/game/engine/damianKnockdown.test.ts) cover sweeps, air hits and KOs. The [Dockside Slam tests](../src/game/engine/damianDocksideSlam.test.ts) cover the throw release.

## Face Hit approved December 20, 2026

[Side-by-side at one-sixth speed](../output/damian-face-hit/damian-vs-zangief.gif) · [All four frames](../output/damian-face-hit/sequence.png) · [Game speed](../output/damian-face-hit/gameplay.gif) · [Slow motion](../output/damian-face-hit/slow.gif) · [Medium, light and heavy punches](../output/damian-face-hit/checks.png)

The [painted sheet](../public/assets/animations/damian/face-hit.png) follows the Face Hit row in order **1 → 2 → 3 → 2**. Damian turns his cheek away, leans back, throws his chin up as his front heel rises and returns to the second pose. The 416 × 448 cells use a pivot at (192, 416) to give the raised hand room above the head. The [generation notes](../public/assets/animations/damian/face-hit.generation.json) record the references and prompt.

Standing high strikes and non-low hits in the top 15% of Damian’s hurtbox select `closeHeadHit`. Big Soy’s standing punch sparks follow his painted knuckles. The first pose holds through hitstop, then the four frames share the incoming stun in the same proportions as Gut Hit. Both facings and the inspector matched the four cells. The [engine tests](../src/game/engine/damianHitReactions.test.ts) cover light, medium and heavy punches, repeat hits and switching between reactions.

## Gut Hit approved December 20, 2026

[Side-by-side at one-sixth speed](../output/damian-gut-hit/damian-vs-zangief.gif) · [All four poses](../output/damian-gut-hit/sequence.png) · [Game speed](../output/damian-gut-hit/gameplay.gif) · [Slow motion](../output/damian-gut-hit/slow.gif) · [Hits from Dylan, Lorena and Big Soy](../output/damian-gut-hit/checks.png)

The [painted sheet](../public/assets/animations/damian/gut-hit.png) follows the four Gut Hit drawings. Damian opens his hands on impact, lifts off his heels, doubles over with his front foot raised and draws both fists to his abdomen. The 416 × 432 cells use the idle pivot at (192, 400). The [generation notes](../public/assets/animations/damian/gut-hit.generation.json) record the prompt and references.

Standing torso hits use `closeAbdomenHit` when contact is at least 35% and below 85% of Damian’s pushbox height. Face Hit covers high strikes. Low attacks, blocks, crouching hits and knockdowns keep their existing reactions. The first pose holds through hitstop. An 18-tick stun spends 3, 3, 6 and 6 ticks on the four drawings, scaling to the incoming attack’s duration. Both facings and the inspector matched all four cells. The [engine tests](../src/game/engine/damianHitReactions.test.ts) check timing, repeated hits and reaction selection.

## Jumping heavy kick approved December 20, 2026

[Quarter-speed side-by-side](../output/damian-jumping-heavy-kick/damian-vs-zangief.gif) · [All five poses](../output/damian-jumping-heavy-kick/sequence.png) · [All three kicks in sync](../output/damian-jumping-heavy-kick/kick-strengths.gif) · [All three sets of poses](../output/damian-jumping-heavy-kick/kick-strengths.png) · [Game speed](../output/damian-jumping-heavy-kick/gameplay.gif) · [Hit, block and miss](../output/damian-jumping-heavy-kick/checks.png)

The [heavy kick sheet](../public/assets/animations/damian/jumping-heavy-kick.png) follows the five Jump L./M./H. Kick poses. Damian lifts his knee, throws his shoulders back and drives both heels forward. He recoils into the first pose, tucks his head behind his extended arm and reaches down through the arch. The [generation notes](../public/assets/animations/damian/jumping-heavy-kick.generation.json) record the approved medium kick drawings and reference crops.

Airborne O selects `airAttack2H`. The five poses hold for 6, 10, 3, 3 and 4 ticks, preserving Flying Kick’s active window, overhead hitbox and 99 damage. The spark sits on the lower heel at (416, 382) in a 480 × 512 cell with pivot (256, 480). All five cells matched the inspector and both game facings. The [engine tests](../src/game/engine/damianJumpingHeavyKick.test.ts) cover all three kick inputs, directional jumps, hits, guard height, hitstop, misses and landing.

## Jumping medium kick approved December 20, 2026

[Quarter-speed side-by-side](../output/damian-jumping-medium-kick/damian-vs-zangief.gif) · [All five poses](../output/damian-jumping-medium-kick/sequence.png) · [Light and medium loop](../output/damian-jumping-medium-kick/light-vs-medium.gif) · [Both strengths and reference](../output/damian-jumping-medium-kick/kick-strengths.png) · [Game speed](../output/damian-jumping-medium-kick/gameplay.gif) · [Hit, block and miss](../output/damian-jumping-medium-kick/checks.png)

The [medium kick sheet](../public/assets/animations/damian/jumping-medium-kick.png) follows the five Jump L./M./H. Kick poses. Damian pulls his knee closer to his chest and turns both soles forward for a heel-first strike. He recoils into the first pose, bends his knees more deeply through the flip and reaches down with both hands. The [generation notes](../public/assets/animations/damian/jumping-medium-kick.generation.json) record the approved light kick drawings and the two reference crops.

Airborne I selects `airAttack2M`. Flying Kick retains its 6/10/10 timing, overhead hitbox and 99 damage. The spark sits on the lower heel at (416, 377) in a 480 × 512 cell with pivot (256, 480). All five cells matched the inspector and both game facings. The [engine tests](../src/game/engine/damianJumpingMediumKick.test.ts) cover input selection, directional jumps, hits, guard height, hitstop, misses and landing.

## Jumping light kick approved December 20, 2026

[Quarter-speed side-by-side](../output/damian-jumping-light-kick/damian-vs-zangief.gif) · [All five poses](../output/damian-jumping-light-kick/sequence.png) · [Game speed](../output/damian-jumping-light-kick/gameplay.gif) · [Hit, block and miss](../output/damian-jumping-light-kick/checks.png)

The [light kick sheet](../public/assets/animations/damian/jumping-light-kick.png) follows the five Jump L./M./H. Kick poses. Damian lifts one knee, extends both feet and returns to the exact opening pose. He flips upside down and reaches toward the floor. The [generation notes](../public/assets/animations/damian/jumping-light-kick.generation.json) include both pairs of drawings and their references.

Airborne U selects the light kick artwork (`airAttack2`). The five drawings hold for 6, 10, 3, 3 and 4 ticks. Only the horizontal kick is active. The spark sits on the lower shoe at (416, 365) in a 480 × 512 cell with pivot (256, 480). All five cells matched the inspector and both game facings. The [engine tests](../src/game/engine/damianJumpingLightKick.test.ts) cover directional jumps, hits, guard height, hitstop, misses, descent and early landing. Late kicks can land before the flip finishes.

## Jumping heavy punch approved December 20, 2026

[Slowed side-by-side](../output/damian-jumping-heavy-punch/damian-vs-zangief.gif) · [All three poses](../output/damian-jumping-heavy-punch/sequence.png) · [All three strengths](../output/damian-jumping-heavy-punch/punch-strengths.png) · [Game speed](../output/damian-jumping-heavy-punch/gameplay.gif) · [Hit, block and miss](../output/damian-jumping-heavy-punch/checks.png)

The [heavy punch sheet](../public/assets/animations/damian/jumping-heavy-punch.png) follows the three Jump L./M./H. Punch poses. Damian winds up above his curls, drops his shoulder behind a larger fist and sweeps his open hand down past his feet. The [generation notes](../public/assets/animations/damian/jumping-heavy-punch.generation.json) record the approved medium punch and the supplied reference crop. The comparison plays both fighters at quarter speed.

Airborne L selects `airAttack1H` with Jumping Fist’s 5/8/9 timing, overhead hitbox and 83 damage. The spark follows the knuckles at (350, 283) in the 416 × 432 cell. All three drawings matched the inspector and both game facings. The [engine tests](../src/game/engine/damianJumpingHeavyPunch.test.ts) cover input selection, directional jumps, hits, guard height, misses, hitstop and landing.

## Jumping medium punch approved December 20, 2026

[Slowed side-by-side](../output/damian-jumping-medium-punch/damian-vs-zangief.gif) · [All three poses](../output/damian-jumping-medium-punch/sequence.png) · [Light and medium punches](../output/damian-jumping-medium-punch/punch-strengths.png) · [Game speed](../output/damian-jumping-medium-punch/gameplay.gif) · [Hit, block and miss](../output/damian-jumping-medium-punch/checks.png)

The [medium punch sheet](../public/assets/animations/damian/jumping-medium-punch.png) follows the three Jump L./M./H. Punch poses. Damian raises his fist higher, turns his shoulder into a steeper downward punch and opens his hand below his feet. The [generation notes](../public/assets/animations/damian/jumping-medium-punch.generation.json) record the approved light punch and the reference crop. The comparison plays both fighters at quarter speed.

Airborne K selects `airAttack1M` with the same 5/8/9 timing, overhead hitbox and 83 damage as Jumping Fist. The spark follows the fist at (350, 271) in the 416 × 432 cell. All three drawings matched the inspector and both game facings. The [engine tests](../src/game/engine/damianJumpingMediumPunch.test.ts) cover button selection, directional jumps, hits, guard height, misses, hitstop and landing.

## Jumping light punch approved December 20, 2026

[Slowed side-by-side](../output/damian-jumping-light-punch/damian-vs-zangief.gif) · [All three poses](../output/damian-jumping-light-punch/sequence.png) · [Game speed](../output/damian-jumping-light-punch/gameplay.gif) · [Hit, block and miss](../output/damian-jumping-light-punch/checks.png)

The [painted sheet](../public/assets/animations/damian/jumping-light-punch.png) follows the three Jump L./M./H. Punch poses. Damian coils his fist above his head, punches diagonally down and lets his open hand fall past his tucked feet. The comparison plays at quarter speed using Damian’s timing for both fighters. The [generation notes](../public/assets/animations/damian/jumping-light-punch.generation.json) record the prompt and references.

Airborne J selects the light punch artwork (`airAttack1`). The painted frames follow Jumping Fist’s five startup, eight active and nine recovery ticks. Ground contact still ends the attack early. The spark sits on the extended fist at (350, 240) in the 416 × 432 cell. All three poses matched the inspector and both game facings. The [engine tests](../src/game/engine/damianJumpingLightPunch.test.ts) cover hits, standing and crouching guards, misses, hitstop, descent and landing.

## Landing approved December 20, 2026

[Original and painted landings at one-tenth speed](../output/damian-landing/before-and-after.gif) · [All three poses](../output/damian-landing/poses.png) · [Game speed](../output/damian-landing/gameplay.gif) · [Descent through guard](../output/damian-landing/checks.png)

The [landing sheet](../public/assets/animations/damian/jump-land.png) bridges the approved descent and idle with three original drawings. Damian touches down with his feet apart for one tick, bends into a deep squat for two and raises his hands back toward guard for two. The [generation notes](../public/assets/animations/damian/jump-land.generation.json) include the prompt and reference poses.

The 416 × 432 cells keep the (192, 400) idle pivot at 2× scale. The landing still takes five ticks, including after late air strikes. All three cells matched the inspector and both game facings. The [engine tests](../src/game/engine/damianLanding.test.ts) cover planted feet, directional jumps, late air attacks, a held crouch and a buffered jump.

## Neutral jump approved December 19, 2026

[Slowed side-by-side](../output/damian-neutral-jump/damian-vs-zangief.gif) · [All three poses](../output/damian-neutral-jump/sequence.png) · [Game speed](../output/damian-neutral-jump/gameplay.gif) · [Jump and current landing](../output/damian-neutral-jump/checks.png)

The [jump sheet](../public/assets/animations/damian/neutral-jump.png) follows the three poses in the Jump row. Damian draws his feet together on the rise, pulls both knees up and spreads his elbows at the apex, then opens back into the first pose on descent. The comparison uses Damian’s trajectory for both fighters at one-third speed. See the [generation notes](../public/assets/animations/damian/neutral-jump.generation.json) for the prompt and references.

The 416 × 432 cells keep the (192, 400) idle pivot at 2× scale. The inspector previews all three cells under `neutralJump`. In matches, vertical speed selects the three existing phases shared by neutral, forward and backward jumps. Damian rises for 15 ticks, tucks for 6 and descends for 14. The original jump preview predates the painted landing. All three cells matched the inspector and both game facings. The [engine tests](../src/game/engine/damianNeutralJump.test.ts) cover the jump arc, directional travel, landing timing and the return from early air attacks.

## Crouching heavy kick approved December 19, 2026

[Slowed side-by-side](../output/damian-crouching-heavy-kick/damian-vs-zangief.gif) · [All three poses](../output/damian-crouching-heavy-kick/sequence.png) · [All three kick strengths](../output/damian-crouching-heavy-kick/kick-strengths.png) · [Game speed](../output/damian-crouching-heavy-kick/gameplay.gif) · [Hit, block and miss](../output/damian-crouching-heavy-kick/checks.png)

The [heavy kick sheet](../public/assets/animations/damian/crouching-heavy-kick.png) follows the Crouch L./M./H. Kick row. Damian starts and ends in the approved knee tuck. He leans over his planted hand, opens his chest and drives his heel across at ankle height. The slide extends 20 atlas pixels farther than medium. The [generation notes](../public/assets/animations/damian/crouching-heavy-kick.generation.json) record the prompt and references.

Down + O keeps Low Sweep’s 11/5/18 timing, 106 damage, low hitbox and knockdown. The 480 × 432 cells retain the (192, 400) pivot at 2× scale. The spark follows the heel at (394, 374) inside the hitbox. Both game facings and the inspector matched all three cells. The [engine tests](../src/game/engine/damianCrouchingHeavyKick.test.ts) cover button selection, guard height, hitstop, knockdown, misses, interruption, late contact and recovery.

## Crouching medium kick approved December 19, 2026

[Slowed side-by-side](../output/damian-crouching-medium-kick/damian-vs-zangief.gif) · [All three poses](../output/damian-crouching-medium-kick/sequence.png) · [Light and medium contact](../output/damian-crouching-medium-kick/light-vs-medium.png) · [Game speed](../output/damian-crouching-medium-kick/gameplay.gif) · [Hit, block and miss](../output/damian-crouching-medium-kick/checks.png)

The [medium kick sheet](../public/assets/animations/damian/crouching-medium-kick.png) follows the Crouch L./M./H. Kick row. Damian opens and closes in the approved light kick pose. He dips his head, shifts his hips forward and extends the slide 25 atlas pixels farther than the light kick. The [generation notes](../public/assets/animations/damian/crouching-medium-kick.generation.json) record the initial prompt and the correction to lower the heel.

Down + I keeps Low Sweep’s 11/5/18 timing, 106 damage, hitbox and knockdown. The 448 × 432 cells retain the (192, 400) pivot at 2× scale. The spark sits on the slide at (394, 371) inside the low hitbox. Both game facings and the inspector matched all three cells. The [engine tests](../src/game/engine/damianCrouchingMediumKick.test.ts) cover selection, guard height, spark placement, hitstop, knockdown, misses, interruption and recovery.

## Crouching light kick approved December 19, 2026

[Slowed side-by-side](../output/damian-crouching-light-kick/damian-vs-zangief.gif) · [All three poses](../output/damian-crouching-light-kick/sequence.png) · [Contact](../output/damian-crouching-light-kick/comparison.png) · [Game speed](../output/damian-crouching-light-kick/gameplay.gif) · [Hit, block and miss](../output/damian-crouching-light-kick/checks.png)

The [light kick sheet](../public/assets/animations/damian/crouching-light-kick.png) follows the Crouch L./M./H. Kick row. Damian plants one hand, raises the opposite arm for balance and extends the tucked leg at ankle height. The third cell repeats the first. See the [generation notes](../public/assets/animations/damian/crouching-light-kick.generation.json) for the prompt and references.

Down + U selects the painted animation with Low Sweep’s original 11/5/18 timing, 106 damage and low knockdown. The 432 × 432 cells retain the (192, 400) pivot at 2× scale. The spark sits on the slide at (388, 370) inside the low hitbox. Both game facings and the inspector matched all three cells. The [engine tests](../src/game/engine/damianCrouchingLightKick.test.ts) cover button selection, guard height, hitstop, knockdown, misses, interruption and recovery.

## Crouching heavy punch approved December 19, 2026

[Slowed side-by-side](../output/damian-crouching-heavy-punch/damian-vs-zangief.gif) · [All three poses](../output/damian-crouching-heavy-punch/sequence.png) · [Medium and heavy contact](../output/damian-crouching-heavy-punch/medium-vs-heavy.png) · [Game speed](../output/damian-crouching-heavy-punch/gameplay.gif) · [Hit, block and miss](../output/damian-crouching-heavy-punch/checks.png)

The [heavy punch sheet](../public/assets/animations/damian/crouching-heavy-punch.png) follows the same three Crouch M./H. Punch poses as medium. Damian starts and finishes in the approved medium guard. He leans farther over his raised knee and tucks his chin behind his punching shoulder. His fist extends 19 atlas pixels farther than medium. See the [generation notes](../public/assets/animations/damian/crouching-heavy-punch.generation.json) for the prompt and references.

Down + L keeps Crouch Poke’s 7/4/8 timing, 56 damage, mid hitbox and cancel rules. The 464 × 432 cells retain the (192, 400) pivot at 2× scale. The spark follows the knuckles at (427, 180), above and beyond the unchanged hitbox. Both facings and the inspector matched all three cells. The [engine tests](../src/game/engine/damianCrouchingHeavyPunch.test.ts) cover all three punch buttons, guard heights, hitstop, hits, misses, interruption and recovery.

## Crouching medium punch approved December 19, 2026

[Slowed side-by-side](../output/damian-crouching-medium-punch/damian-vs-zangief.gif) · [All three poses](../output/damian-crouching-medium-punch/sequence.png) · [Contact](../output/damian-crouching-medium-punch/comparison.png) · [Game speed](../output/damian-crouching-medium-punch/gameplay.gif) · [Hit, block and miss](../output/damian-crouching-medium-punch/checks.png)

The [medium punch sheet](../public/assets/animations/damian/crouching-medium-punch.png) follows the Crouch M./H. Punch row. Damian raises his fist to his cheek, rotates his shoulder into a straight cross from one knee and returns to the identical guard. See the [generation notes](../public/assets/animations/damian/crouching-medium-punch.generation.json) for the prompt and references.

Down + K selects this drawing while keeping Crouch Poke’s 7/4/8 timing, 56 damage, mid hitbox and cancel rules. The 448 × 432 cells retain the (192, 400) pivot at 2× scale. The spark follows the knuckles at (413, 178), above and beyond the original hitbox. Both facings and the inspector matched all three cells. The [engine tests](../src/game/engine/damianCrouchingMediumPunch.test.ts) cover button selection, hits, both guards, hitstop, misses, interruption and recovery.

## Crouching light punch approved December 19, 2026

[Contact pose](../output/damian-crouching-light-punch/comparison.png) · [Slowed side-by-side](../output/damian-crouching-light-punch/damian-vs-zangief.gif) · [Full sequence](../output/damian-crouching-light-punch/sequence.png) · [Game speed](../output/damian-crouching-light-punch/gameplay.gif) · [Hit, block and miss](../output/damian-crouching-light-punch/checks.png)

The [Crouch Poke sheet](../public/assets/animations/damian/crouching-light-punch.png) uses the single Crouch L. Punch pose for contact. Damian keeps one knee down, raises his near fist to his chest and punches over his other knee. The approved crouch opens and closes the move. The reference loop pairs the sheet’s full crouch with its punch. See the [generation notes](../public/assets/animations/damian/crouching-light-punch.generation.json) for the artwork and prompt.

The 416 × 432 cells keep the (192, 400) crouch pivot at 2× scale. The jab extends on ticks 7–10 and returns to held crouch on tick 19. The spark follows the knuckles at (383, 208), above the unchanged mid hitbox. All three crouching punch buttons still share this move. Both facings and the inspector matched the painted cells. The [engine tests](../src/game/engine/damianCrouchingLightPunch.test.ts) cover damage, hitstop, both guards, misses, interruption and recovery.

## Standing heavy kick approved December 19, 2026

[Slowed side-by-side](../output/damian-standing-heavy-kick/damian-vs-zangief.gif) · [All three poses and both versions](../output/damian-standing-heavy-kick/comparison.png) · [High and low contact](../output/damian-standing-heavy-kick/high-vs-low.png) · [Game speed](../output/damian-standing-heavy-kick/gameplay.gif) · [Hit, low block and miss](../output/damian-standing-heavy-kick/checks.png)

The [high kick study](../output/damian-standing-heavy-kick/high-kick.png) follows the H. Kick row at head height. The [in-game Roundhouse Sweep](../public/assets/animations/damian/standing-heavy-kick.png) keeps the guard and hip turn but bends the supporting knee and extends at shin height to match the existing low knockdown. Both use Damian’s approved heavy punch step for the first and third poses. The [generation notes](../public/assets/animations/damian/standing-heavy-kick.generation.json) record the prompt and source images.

The 480 × 448 cells use a (200, 416) pivot at 2× scale. The step lasts 15 ticks, the sweep hits on ticks 15–19 and recovery lasts 20 ticks. The spark follows the slide at (405, 346) inside the low attack box. The inspector and both game facings matched the sweep cells. The [engine tests](../src/game/engine/damianStandingHeavyKick.test.ts) cover damage, knockdown, guard height, hitstop, misses and late contact.

## Standing medium kick approved December 19, 2026

[Slowed side-by-side](../output/damian-standing-medium-kick/damian-vs-zangief.gif) · [All five poses](../output/damian-standing-medium-kick/comparison.png) · [Game speed](../output/damian-standing-medium-kick/gameplay.gif) · [Light and medium kicks](../output/damian-standing-medium-kick/light-vs-medium.png) · [Hit, block and miss](../output/damian-standing-medium-kick/checks.png)

The [Side Thrust Kick sheet](../public/assets/animations/damian/standing-medium-kick.png) follows the M. Kick row. Damian starts and ends in the approved light kick guard. He raises his knee, drives the slide horizontally and folds the knee back in. The support heel stays planted through the middle three drawings. See the [generation notes](../public/assets/animations/damian/standing-medium-kick.generation.json) for the prompt and references.

The 464 × 432 cells retain the idle pivot of (192, 400) at 2× scale. The five drawings last 5, 6, 4, 6 and 7 ticks. Damian extends on ticks 11–14 and returns to idle on tick 28. The spark follows the slide at (399, 181), above the original mid hitbox. Both game facings and the inspector matched the painted cells. The [engine tests](../src/game/engine/damianStandingMediumKick.test.ts) cover damage, hitstop, standing and crouching blocks, misses and a buffered heavy kick.

## Standing light kick approved December 19, 2026

[Slowed side-by-side](../output/damian-standing-light-kick/damian-vs-zangief.gif) · [Both poses](../output/damian-standing-light-kick/comparison.png) · [Game speed](../output/damian-standing-light-kick/gameplay.gif) · [One-third speed](../output/damian-standing-light-kick/slow.gif) · [Hit, low block and miss](../output/damian-standing-light-kick/checks.png)

The [Quick Snap Kick sheet](../public/assets/animations/damian/standing-light-kick.png) uses both drawings from the L. Kick row. Damian raises his guard and pushes off the rear foot, then leans back to snap his slide toward the opponent’s shin. The opening pose repeats during recovery. The [generation notes](../public/assets/animations/damian/standing-light-kick.generation.json) include the prompt and source crop.

The 416 × 432 cells use the idle pivot of (192, 400) at 2× scale. The kick extends on ticks 8–11 and retracts on tick 12. Damian returns to idle on tick 20. The spark follows the sole at (352, 330) inside the original low hitbox. Both game facings and the inspector matched the painted cells. The [engine tests](../src/game/engine/damianStandingLightKick.test.ts) cover damage, standing and low guards, misses, hitstop and a buffered medium kick.

## Standing heavy punch approved December 19, 2026

[Slowed side-by-side](../output/damian-standing-heavy-punch/damian-vs-zangief.gif) · [All seven poses](../output/damian-standing-heavy-punch/comparison.png) · [Game speed](../output/damian-standing-heavy-punch/gameplay.gif) · [All three punch strengths](../output/damian-standing-heavy-punch/punches.png) · [Hit, block and miss](../output/damian-standing-heavy-punch/checks.png)

The [Heavy Haymaker sheet](../public/assets/animations/damian/standing-heavy-punch.png) follows the H. Punch row. Damian lifts his lead foot, draws his elbow back, extends the punch and turns through it with his rear foot off the ground. The last three frames retrace the first three. Frames two and six reuse the approved windup. The [generation notes](../public/assets/animations/damian/standing-heavy-punch.generation.json) include the three new drawings’ prompt and references.

The 480 × 432 cells use a (200, 400) pivot at 2× scale. The seven drawings last 6, 7, 5, 5, 3, 6 and 6 ticks. Only the first extension can hit, on ticks 13–17. The original mid hitbox checks the torso and the spark follows the fist at (432, 127). All cells matched the inspector and both game facings. The [engine tests](../src/game/engine/damianStandingHeavyPunch.test.ts) cover hitstop, knockdown, blocking, a miss followed by the opponent stepping into range, and a buffered Bouncer Barge.

## Standing medium punch approved December 19, 2026

[Slowed side-by-side](../output/damian-standing-medium-punch/damian-vs-zangief.gif) · [All three poses](../output/damian-standing-medium-punch/comparison.png) · [Light and medium contact](../output/damian-standing-medium-punch/light-vs-medium.png) · [Game speed](../output/damian-standing-medium-punch/gameplay.gif) · [Hit, block and miss](../output/damian-standing-medium-punch/checks.png)

The [painted Strong Straight](../public/assets/animations/damian/standing-medium-punch.png) shares the approved jab’s opening and return, following the L./M. Punch row. Damian turns through the shoulder and leans farther over his front knee. His fist reaches 36 atlas pixels farther and 12 pixels lower than the jab. The lead foot stays planted. See the [generation notes](../public/assets/animations/damian/standing-medium-punch.generation.json).

The 416 × 432 cells retain the (192, 400) pivot at 2× scale. The arm extends on ticks 10–13, retracts on tick 14 and returns to idle on tick 26. Sparks follow the fist at (383, 128). The original mid hitbox still checks the torso below the visible fist. Both game facings and the inspector matched the painted cells. The [engine tests](../src/game/engine/damianStandingMediumPunch.test.ts) cover damage, timing, hitstop, standing and crouching blocks, misses and a buffered heavy follow-up.

## Standing light punch approved December 19, 2026

[Slowed side-by-side](../output/damian-standing-light-punch/damian-vs-zangief.gif) · [All three poses](../output/damian-standing-light-punch/comparison.png) · [Game speed](../output/damian-standing-light-punch/gameplay.gif) · [One-third speed](../output/damian-standing-light-punch/slow.gif) · [Hit, block and miss](../output/damian-standing-light-punch/checks.png)

The [painted jab](../public/assets/animations/damian/standing-light-punch.png) uses the three poses from the L./M. Punch row. The opening and return drawings in the reference are identical, so the third cell repeats the first. Damian raises the near elbow, turns through the shoulder as his rear heel lifts and comes back to the same stance. The lead foot stays planted. See the [generation notes](../public/assets/animations/damian/standing-light-punch.generation.json).

Each 416 × 432 cell uses the idle pivot of (192, 400) at 2× scale. The jab extends on ticks 7–9, retracts on tick 10 and returns to idle on tick 17. Hit and block sparks follow the fist at (347, 116). Collision still checks the original torso area below the fist. Both game facings and the inspector matched each cell. The [engine tests](../src/game/engine/damianStandingLightPunch.test.ts) cover hitstop, damage, blocking, misses, recovery and a buffered follow-up.

## Bouncer Barge approved December 19, 2026

[Original and painted at one-third speed](../output/damian-bouncer-barge/before-vs-painted.gif) · [Six poses](../output/damian-bouncer-barge/poses.png) · [Game speed](../output/damian-bouncer-barge/gameplay.gif) · [Hit, block and miss](../output/damian-bouncer-barge/checks.png)

The [six paintings](../public/assets/animations/damian/bouncer-barge.png) are original shoulder-charge poses based on the approved idle. The [generation notes](../public/assets/animations/damian/bouncer-barge.generation.json) include the prompt. The larger 496 × 448 cells leave space for the extended rear leg and the braking heel. The floor pivot is (272, 416) at 2× scale.

Damian lowers his weight on ticks 0–4 and turns his shoulder into the push-off on 5–12. His long stride on 13–18 and bent rear knee on 19–25 keep the shoulder forward for all 13 active ticks. He brakes on 26–33 and returns to guard on 34–44. The original orange circle is absent from the painted poses. Contact sparks follow the outside of his sleeve.

The comparison uses the previous in-game drawings and their recorded frame timing on the left. Travel matches on every tick. All six cells match the inspector and both game facings. The [tests](../src/game/engine/damianBouncerBarge.test.ts) check the three punch strengths, 12 ticks of armor, interruption, hitstop, early and late contacts, chip damage, misses and recovery.

## Dockside Slam approved December 19, 2026

[Slowed side-by-side](../output/damian-dockside-slam/damian-vs-zangief.gif) · [All five poses](../output/damian-dockside-slam/comparison.png) · [Game speed](../output/damian-dockside-slam/gameplay.gif) · [All opponents](../output/damian-dockside-slam/roster.png)

The [painted sheet](../public/assets/animations/damian/dockside-slam.png) follows the five drawings in the supplied Piledriver row. The [generation notes](../public/assets/animations/damian/dockside-slam.generation.json) record the references and prompt. Each 448 × 448 cell uses a floor pivot of (192, 416) at 2× scale. The comparison uses longer holds for review.

Damian reaches on ticks 0–10, scoops on 11–16, lifts on 17–22, lands seated on 23–28 and rebounds on 29–36. A miss returns visually to guard after tick 10 and retains full recovery. A successful grab deals 175 damage once at the catch, with 12 ticks of hitstop. During the hold, the game turns an existing opponent sprite around the waist and keeps the pair together near walls. The ground shake and dust start on tick 23. The hold counts toward the 32 knockdown ticks. A finishing throw goes to victory at release.

The five cells matched the inspector and both game facings. The [engine tests](../src/game/engine/damianDocksideSlam.test.ts) cover contact, corners, late catches, misses, interruptions and KOs.

## Crouching block approved December 19, 2026

[Side-by-side pose](../output/damian-block-crouch/comparison.png) · [Crouch to block](../output/damian-block-crouch/damian-vs-zangief.gif) · [Gameplay](../output/damian-block-crouch/gameplay.gif) · [One-third speed](../output/damian-block-crouch/slow.gif)

The [crouching block](../public/assets/animations/damian/block-crouch.png) follows the kneeling pose in the Block row. Damian brings his fists up to his cheek and brow, bracing his far elbow over the raised knee. His wider stance carries over from the approved crouch. The grounded knee and slides stay fixed. See the [generation notes](../public/assets/animations/damian/block-crouch.generation.json).

Both facings and the inspector matched the painted cell. Against Soy's crouching medium kick, Damian holds the guard for four ticks of hitstop and 14 of blockstun. Holding Down returns him to the original kneel. Releasing it returns him to idle. Wait for the user to select the next move.

## Standing block approved December 19, 2026

[Side-by-side pose](../output/damian-block-stand/comparison.png) · [Idle to block](../output/damian-block-stand/damian-vs-zangief.gif) · [Gameplay](../output/damian-block-stand/gameplay.gif) · [One-third speed](../output/damian-block-stand/slow.gif)

The single [standing guard](../public/assets/animations/damian/block-stand.png) follows the standing pose in the Block row. Damian tucks one fist against his cheek and lifts the other to his brow. The [generation notes](../public/assets/animations/damian/block-stand.generation.json) describe how the guard shares the approved idle legs and slides. His lowest sole stays at y = 401.

Both facings and the inspector matched the sheet. Against Soy's medium straight, Damian holds the pose through four ticks of hitstop and 13 of blockstun. The block spark for Soy's standing punches sits on Damian's raised sleeve.

## Crouch approved December 19, 2026

[Slowed side-by-side loop](../output/damian-crouch/damian-vs-zangief.gif) · [Both drawings](../output/damian-crouch/comparison.png) · [Gameplay at normal speed](../output/damian-crouch/gameplay.gif)

The [crouch sheet](../public/assets/animations/damian/crouch.png) uses the two poses in the supplied Crouch row. Damian lowers his near knee, then plants it on the floor. His stance is wider than the reference. Keep his front toe aligned with idle at x = 326. The [generation notes](../public/assets/animations/damian/crouch.generation.json) record the source, scale and placement.

`crouchDown` shows each pose for three ticks, `crouchIdle` holds the second pose and `crouchUp` reverses the drawings. A direction change keeps the current drawing. Both facings and the inspector matched the sheet.

## Backward walk approved December 19, 2026

[Side-by-side loop](../output/damian-walk-backward/damian-vs-zangief.gif) · [Half speed](../output/damian-walk-backward/half-speed.gif) · [All four poses](../output/damian-walk-backward/comparison.png) · [Gameplay](../output/damian-walk-backward/gameplay.gif)

Damian's `walkBackward` reuses the [approved walking sheet](../public/assets/animations/damian/walk-forward.png) in **4 → 3 → 2 → 1** order. The comparison plays the Walking row in the same order. Each pose lasts 11 ticks at the existing retreat speed of 2.15 units per tick. That keeps travel per drawing close to the forward walk. Footsteps sound on the second and fourth poses. At the wall Damian settles into guard.

The inspector and both gameplay facings matched the four reversed cells.

## Forward walk approved December 19, 2026

[Side-by-side loop](../output/damian-walk-forward/damian-vs-zangief.gif) · [Half speed](../output/damian-walk-forward/half-speed.gif) · [All four poses](../output/damian-walk-forward/comparison.png) · [Gameplay](../output/damian-walk-forward/gameplay.gif)

The [forward walk](../public/assets/animations/damian/walk-forward.png) uses the four Walking poses in order and shares the approved idle pivot. In pose 2 the near leg passes in front of the planted far leg. In pose 4 the far leg passes behind. Damian takes wider steps than the reference, especially in pose 3. The [generation notes](../public/assets/animations/damian/walk-forward.generation.json) include the correction to pose 2.

At 2.65 units per tick, each drawing holds for nine ticks. The full cycle takes 36 ticks. The walk slows when pushing and the footstep sounds follow the heel strikes on drawings 1 and 3. Both facings and the inspector matched all four cells.

## Idle approved December 19, 2026

Implemented in [idle.png](../public/assets/animations/damian/idle.png) with [generation notes](../public/assets/animations/damian/idle.generation.json). The first three cells are unique and the fourth repeats the middle pose. The 416 × 432 px cells use a pivot at (192, 400) and the lowest sole at y = 401. Both facings and the inspector match the atlas. The stance is wider and the open hand reaches farther than in the reference.

[Side-by-side loop](../output/damian-idle/damian-vs-zangief.gif) · [All three poses](../output/damian-idle/comparison.png) · [Match with Big Soy](../output/damian-idle/gameplay.gif)

The three right-facing poses follow the top-left Idle row. Keep a wide base, knees bent, chin tucked and near hand guarding the ribs. Rise slightly through the hips, then reach with the open lead hand as the weight shifts forward. Both slides stay planted. The approved loop uses **1 → 2 → 3 → 2** with holds of **14 / 7 / 14 / 7 ticks** at 60 Hz.

Keep the brown curls, green eyes, broad shoulders, flat waist, long legs, charcoal hoodie, sage joggers, white socks and black slides. Let the sleeves and hem follow the motion. Keep the fingers readable against the hoodie. Leave the shadow to the game.

![Approved height and clothing guide](damian-height.png)

Compare both fighters on the same floor at game scale. Damian stands about 7% taller in comparable poses. His lower guard can bring his head down. Account for the existing sprite scales of 1.31 for Damian and 1.27 for Soy before sizing the drawings. Save the approved first cell, floor line, pivot, head size and limb lengths as references for every return to guard.

## Production order

The current game uses **20 attack animations and 26 other animation IDs**. Shared poses can serve several IDs. Each box covers one review, even when one sheet serves several states. The numbers in the attack tables give startup / active / recovery in game ticks, excluding hitstop.

### 1. Stance, movement and guard

- [x] **Idle** · `idle` · Approved December 19, 2026.
- [x] **Walk forward** · `walkForward` · Approved December 19, 2026.
- [x] **Walk backward** · `walkBackward` · Approved December 19, 2026.
- [x] **Crouch** · `crouchDown`, `crouchIdle`, `crouchUp` · Approved December 19, 2026.
- [x] **Standing block** · `blockStand` · Approved December 19, 2026.
- [x] **Crouching block** · `blockCrouch` · Approved December 19, 2026.

### 2. Establish the grappler

| Approved | Move and animation | Input | Ticks | Drawing and gameplay check |
| --- | --- | --- | --- | --- |
| [x] | Dockside Slam · `special2` | ↓↙← + kick | 7/4/26 | Five Piledriver drawings and paired lift through seated impact. Approved December 19, 2026. |
| [x] | Bouncer Barge · `special1` | ↓↘→ + punch | 13/13/19 | Six original drawings with two driving strides and a heel-first stop. Approved December 19, 2026. |

Inputs assume facing right.

### 3. Standing and crouching attacks

| Approved | Move and animation | Input | Ticks | Zangief reference and adaptation |
| --- | --- | --- | --- | --- |
| [x] | Jab · `attack1L` | J | 7/3/7 | Three L./M. Punch poses with an identical opening and return. Approved December 19, 2026. |
| [x] | Strong Straight · `attack1M` | K | 10/4/12 | Shared chamber and return with a longer, lower punch. Approved December 19, 2026. |
| [x] | Heavy Haymaker · `attack1H` | L | 13/5/20 | Seven H. Punch frames with a weight shift and turning follow-through. Approved December 19, 2026. |
| [x] | Quick Snap Kick · `attack2L` | U | 8/4/8 | Both L. Kick poses with the raised guard repeated on recovery. Approved December 19, 2026. |
| [x] | Side Thrust Kick · `attack2M` | I | 11/4/13 | Five M. Kick frames with a horizontal thrust and a return through the raised knee. Approved December 19, 2026. |
| [x] | Roundhouse Sweep · `attack2H` | O | 15/5/20 | H. Kick pose study and playable low sweep. Approved December 19, 2026. |
| [x] | Crouch Poke · `crouchAttack1` | ↓ + J | 7/4/8 | Crouch L. Punch from the approved crouch and back. Approved December 19, 2026. |
| [x] | Crouching medium punch · `crouchAttack1M` | ↓ + K | 7/4/8 | Three Crouch M./H. Punch poses with shared Crouch Poke mechanics. Approved December 19, 2026. |
| [x] | Crouching heavy punch · `crouchAttack1H` | ↓ + L | 7/4/8 | Three Crouch M./H. Punch poses with a stronger shoulder turn. Approved December 19, 2026. |
| [x] | Crouching light kick · `crouchAttack2L` | ↓ + U | 11/5/18 | Three Crouch L./M./H. Kick poses with a planted hand and ankle-height strike. Approved December 19, 2026. |
| [x] | Crouching medium kick · `crouchAttack2M` | ↓ + I | 11/5/18 | Three Crouch L./M./H. Kick poses with the approved tuck and a longer extension. Approved December 19, 2026. |
| [x] | Low Sweep · `crouchAttack2` | ↓ + O | 11/5/18 | Three Crouch L./M./H. Kick poses with a planted hand and a heel-first sweep. Approved December 19, 2026. |

### 4. Jump and air attacks

- [x] **Jump** · `neutralJump`, `jumpAscent`, `jumpApex`, `jumpDescent` · Three Jump poses shared across neutral, forward and backward travel. Approved December 19, 2026.
- [x] **Landing** · `jumpLand` · Touchdown, compression and rebound in five ticks. Approved December 20, 2026.

| Approved | Move and animation | Input in air | Ticks | Zangief reference and adaptation |
| --- | --- | --- | --- | --- |
| [x] | Jumping light punch · `airAttack1` | J | 5/8/9 | Three Jump L./M./H. Punch poses with a diagonal strike and open-hand follow-through. Approved December 20, 2026. |
| [x] | Jumping medium punch · `airAttack1M` | K | 5/8/9 | Three Jump L./M./H. Punch poses with a higher windup and a steeper strike. Approved December 20, 2026. |
| [x] | Jumping heavy punch · `airAttack1H` | L | 5/8/9 | Three Jump L./M./H. Punch poses with a larger fist and a lower follow-through. Approved December 20, 2026. |
| [x] | Jumping light kick · `airAttack2` | U | 6/10/10 | Five Jump L./M./H. Kick poses with a two-footed strike and a flip. Approved December 20, 2026. |
| [x] | Jumping medium kick · `airAttack2M` | I | 6/10/10 | Five Jump L./M./H. Kick poses with a tight knee lift, heel-first kick and bent-knee flip. Approved December 20, 2026. |
| [x] | Jumping heavy kick · `airAttack2H` | O | 6/10/10 | Five Jump L./M./H. Kick poses with both heels driven forward and a one-arm inversion. Approved December 20, 2026. |

### 5. Reactions and round flow

- [x] **Gut Hit** · `closeAbdomenHit` · Four poses for standing body shots. Approved December 20, 2026.
- [x] **Face Hit** · `closeHeadHit` · Four frames for standing head hits. Approved December 20, 2026.
- [x] **Stunned** · `hitstun` · Four poses for low and crouched hits. Approved December 20, 2026.
- [x] **Knockdown** · `knockdown` · Four poses through back impact. Approved December 20, 2026.
- [x] **Wakeup** · `wakeup` · The final three poses of the Knockdown row. Approved with Knockdown December 20, 2026.
- [x] **K.O.** · `knockout` · Five frames through the final head drop. Approved December 20, 2026.
- [x] **Round intro** · `intro` · Hoodie tug and step into the first idle pose on the Fight cue. Approved December 21, 2026.
- [x] **Round win** · `victory` · Six Victory 1 frames with three overhead raises and a final hold. Approved December 21, 2026.
- [x] **Alternate round win** · `victory2` · Two Victory 2 poses with a pivot and raised fist. Approved December 21, 2026.
- [x] **Results sequence** · `victoryIntro`, `victoryAction`, `victoryHold` · Shoulder brush for 36 ticks, power stomp for 36 ticks and a looping crossed-arm flex. Approved December 21, 2026.
- [x] **Time over** · `defeat` · Hold the upright stance after landing for losses and draws. Approved December 21, 2026.

## Additional moves on the supplied sheet

These need separate gameplay decisions. The order below prioritizes the two moves that most clearly establish Damian as a grappler. Keep the existing specials accessible.

| Priority | Sheet rows | Proposed use |
| --- | --- | --- |
| 1 | Spinning Piledriver | Review the straight Dockside Slam first. A rotating version would need its own input, spin count and release timing. |
| 2 | Spinning Lariat, Spinning Clothesline | Add a distinct rotating special. Reuse front, side and back poses for the loop. Define input, spin count, active arm positions and recovery before painting. |
| 3 | Forward L. Punch, Forward L. Kick, Forward H. Kick | Add directional normals. Decide separately whether standing H. Kick should become a high kick. |
| 4 | Forward Jump H. Punch, Siberian Splash, Jump Headbutt, Knee Drop | Add airborne variants selected by direction and button. Define landing behavior and which side each move can hit. |
| 5 | Suplex, Face Grab, Chest Grab, Bite Grab, Grounder | Build close throws and repeatable holds on the paired throw system. Set a release rule for each hold. |
| 6 | Atomic Drop, Aerial Shoulder Toss, Double Russian Suplex | Add longer throws once grip tracking, airborne catches, camera framing and impact timing work. |

For each new command, document how it wins or loses against existing inputs, add controls and CPU support, and test selection, damage and recovery. Portraits and alternate palettes are outside move coverage.

## How to finish each move

1. **Plan the poses.** Inspect the relevant row and the previous approved Damian drawings. Identify the planted foot, facing, contact point and reused cells. Paint only the new poses with transparent backgrounds and room for fingertips, curls and slides.
2. **Pack and load.** Store horizontal PNGs and generation notes under `public/assets/animations/damian/`. With idle, add `damianSheets.ts` following [Dylan's loader](../src/game/sprites/dylanSheets.ts). Preload in [spriteRegistry.ts](../src/game/sprites/spriteRegistry.ts) before baking. Draw approved cells in [characterArtist.ts](../src/game/sprites/characterArtist.ts). Keep the rig available for unfinished moves.
3. **Register and time.** Add Damian overrides in [spriteMetadata.ts](../src/game/sprites/spriteMetadata.ts). At 2× bake scale, a 192 × 200 logical cell starts at 384 × 400 pixels. Enlarge cells and adjust pivots together where needed. For attacks, sample the move clock in [combatHelpers.ts](../src/game/engine/combatHelpers.ts) so hitstop freezes the contact pose and recovery follows the last active tick.
4. **Verify.** Compare every cell with the overlay-off inspector and baked game output in both facings. Check alpha edges, clipping, scale, floor contact and transitions. Test hit, block where applicable, miss, interrupt and recovery with hitboxes visible. Run focused engine tests, the full engine suite, `npm.cmd run lint` and `npm.cmd run build` for implementation changes.
5. **Review and stop.** Save a labeled reference strip, looping comparison and true-speed gameplay capture in `output/damian-<move>/`. Label any slowed playback or invented transitions. Record approval and corrections here before beginning the next authorized move.

**Completion check** — The [coverage script](../output/damian-results/coverage.mjs) checks all 166 frames across 46 IDs against the painted sheets. The count includes the full `neutralJump` clip as well as its three individual phases.
