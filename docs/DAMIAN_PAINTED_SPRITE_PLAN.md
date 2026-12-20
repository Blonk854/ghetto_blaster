# Dangerous Damian painted sprite plan

**December 19, 2026 · Standing heavy kick ready for review · 16 of 33 current animation IDs painted**

Review one move at a time. Only mark a box after the in-game comparison is approved.

Use the supplied [Zangief sheet](file:///C:/Users/s_sme/Documents/Zangief.png) for pose order, weight shifts and points of contact. Use [Damian's approved model](DAMIAN_MODEL.md) and [portrait](../public/assets/aistudio/Damian_6334dde1.png) for every drawing. The sheet gives no frame durations. Keep current combat timing, inputs and balance unless a gameplay change is approved.

## Standing heavy kick ready for review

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

The current game uses **12 attacks and 21 other animation IDs**. Shared poses can serve several IDs. Each box covers one review, even when one sheet serves several states. The numbers in the attack tables give startup / active / recovery in game ticks, excluding hitstop.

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
| [ ] | Roundhouse Sweep · `attack2H` | O | 15/5/20 | H. Kick pose study and playable low sweep ready for review. |
| [ ] | Crouch Poke · `crouchAttack1` | ↓ + J/K/L | 7/4/8 | Crouch L. Punch, reach from the knee and return to the approved crouch. |
| [ ] | Low Sweep · `crouchAttack2` | ↓ + U/I/O | 11/5/18 | Crouch L./M./H. Kick, support the weight on one hand and extend along the floor. |

### 4. Jump and air attacks

- [ ] **Jump** · `jumpAscent`, `jumpApex`, `jumpDescent` · Use the three Jump poses across neutral, forward and backward travel. All three directions use these phases today. Check the tuck at the apex and re-entry after early air attacks.
- [ ] **Landing** · `jumpLand` · Draw the missing compression and return to stance. Test late strikes that land before the full recovery plays.

| Approved | Move and animation | Input in air | Ticks | Zangief reference and adaptation |
| --- | --- | --- | --- | --- |
| [ ] | Jumping Fist · `airAttack1` | J/K/L | 5/8/9 | Jump L./M./H. Punch, reach down and forward, then tuck the arm back. |
| [ ] | Flying Kick · `airAttack2` | U/I/O | 6/10/10 | Jump L./M./H. Kick, extend both legs and recover. Check the horizontal silhouette against the active area and camera edges. |

### 5. Reactions and round flow

- [ ] **Hit reaction** · `hitstun` · Use Stunned for a short recoil and recovery. Check short hits, re-hits and hits while crouched. Damian currently shares one non-knockdown reaction.
- [ ] **Knockdown** · `knockdown` · Use Knockdown through impact. Check ground hits, launches, being thrown and lethal hits. K.O. currently shares this ID and must stay down.
- [ ] **Wakeup** · `wakeup` · Use the remaining Knockdown poses to rise through a knee to guard. Preserve 32 grounded stun ticks, 15 wakeup ticks and 14 invulnerable ticks.
- [ ] **Round intro** · `intro` · Original hoodie adjustment and step into the exact first idle pose. Check the Fight cue and banner clearance.
- [ ] **Round win** · `victory` · Borrow the broad stance from Victory 1 and finish in Damian's crossed-arm pose for a seamless match-end hold.
- [ ] **Results sequence** · `victoryIntro`, `victoryAction`, `victoryHold` · Shoulder brush for 36 ticks, power stomp for 36, then crossed-arm flex. Align the stomp with the existing effect at tick 18. Reuse the round-win finish.
- [ ] **Time over** · `defeat` · Use the upright Time Over pose. Check losses, draws and a timeout in midair.

## Additional moves on the supplied sheet

These need separate gameplay decisions. The order below prioritizes the two moves that most clearly establish Damian as a grappler. Keep the existing specials accessible.

| Priority | Sheet rows | Proposed use |
| --- | --- | --- |
| 1 | Spinning Piledriver | Review the straight Dockside Slam first. A rotating version would need its own input, spin count and release timing. |
| 2 | Spinning Lariat, Spinning Clothesline | Add a distinct rotating special. Reuse front, side and back poses for the loop. Define input, spin count, active arm positions and recovery before painting. |
| 3 | Forward L. Punch, Forward L. Kick, Forward H. Kick, Crouch M./H. Punch | Add directional normals and split the crouching punch by strength. Decide separately whether standing H. Kick should become a high kick. |
| 4 | Forward Jump H. Punch, Siberian Splash, Jump Headbutt, Knee Drop | Add airborne variants selected by direction and button. Define landing behavior and which side each move can hit. |
| 5 | Suplex, Face Grab, Chest Grab, Bite Grab, Grounder | Build close throws and repeatable holds on the paired throw system. Set a release rule for each hold. |
| 6 | Atomic Drop, Aerial Shoulder Toss, Double Russian Suplex | Add longer throws once grip tracking, airborne catches, camera framing and impact timing work. |
| 7 | Gut Hit, Face Hit, K.O., Victory 2 | Split reactions by contact and outcome, then add an alternate win. A dedicated turnaround would also need a new Damian transition. |

For each new command, document how it wins or loses against existing inputs, add controls and CPU support, and test selection, damage and recovery. Portraits and alternate palettes are outside move coverage.

## How to finish each move

1. **Plan the poses.** Inspect the relevant row and the previous approved Damian drawings. Identify the planted foot, facing, contact point and reused cells. Paint only the new poses with transparent backgrounds and room for fingertips, curls and slides.
2. **Pack and load.** Store horizontal PNGs and generation notes under `public/assets/animations/damian/`. With idle, add `damianSheets.ts` following [Dylan's loader](../src/game/sprites/dylanSheets.ts). Preload in [spriteRegistry.ts](../src/game/sprites/spriteRegistry.ts) before baking. Draw approved cells in [characterArtist.ts](../src/game/sprites/characterArtist.ts). Keep the rig available for unfinished moves.
3. **Register and time.** Add Damian overrides in [spriteMetadata.ts](../src/game/sprites/spriteMetadata.ts). At 2× bake scale, a 192 × 200 logical cell starts at 384 × 400 pixels. Enlarge cells and adjust pivots together where needed. For attacks, sample the move clock in [combatHelpers.ts](../src/game/engine/combatHelpers.ts) so hitstop freezes the contact pose and recovery follows the last active tick.
4. **Verify.** Compare every cell with the overlay-off inspector and baked game output in both facings. Check alpha edges, clipping, scale, floor contact and transitions. Test hit, block where applicable, miss, interrupt and recovery with hitboxes visible. Run focused engine tests, the full engine suite, `npm.cmd run lint` and `npm.cmd run build` for implementation changes.
5. **Review and stop.** Save a labeled reference strip, looping comparison and true-speed gameplay capture in `output/damian-<move>/`. Label any slowed playback or invented transitions. Record approval and corrections here before beginning the next authorized move.

**Completion check** — All 33 current IDs render painted art in matches or results. Every approved extension adds its own coverage check. Verify a full round, a KO, a timeout and the results screen with no unintended procedural fallback.
