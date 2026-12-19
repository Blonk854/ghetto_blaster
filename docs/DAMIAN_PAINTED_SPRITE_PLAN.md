# Dangerous Damian painted sprite plan

**December 19, 2026 · Crouching block awaiting review · 8 of 33 current animation IDs painted**

Review one move at a time. Only mark a box after the in-game comparison is approved.

Use the supplied [Zangief sheet](file:///C:/Users/s_sme/Documents/Zangief.png) for pose order, weight shifts and points of contact. Use [Damian's approved model](DAMIAN_MODEL.md) and [portrait](../public/assets/aistudio/Damian_6334dde1.png) for every drawing. The sheet gives no frame durations. Keep current combat timing, inputs and balance unless a gameplay change is approved.

## Crouching block awaiting review

[Side-by-side pose](../output/damian-block-crouch/comparison.png) · [Crouch to block](../output/damian-block-crouch/damian-vs-zangief.gif) · [Gameplay](../output/damian-block-crouch/gameplay.gif) · [One-third speed](../output/damian-block-crouch/slow.gif)

The [crouching block](../public/assets/animations/damian/block-crouch.png) follows the kneeling pose in the Block row. Damian brings his fists up to his cheek and brow, bracing his far elbow over the raised knee. His wider stance carries over from the approved crouch. The grounded knee and slides stay fixed. See the [generation notes](../public/assets/animations/damian/block-crouch.generation.json).

Both facings and the inspector matched the painted cell. Against Soy's crouching medium kick, Damian holds the guard for four ticks of hitstop and 14 of blockstun. Holding Down returns him to the original kneel. Releasing it returns him to idle. Wait for review before starting another move.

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
- [ ] **Crouching block** · `blockCrouch` · Single kneeling guard ready for review.

### 2. Establish the grappler

| Approved | Move and animation | Input | Ticks | Drawing and gameplay check |
| --- | --- | --- | --- | --- |
| [ ] | Dockside Slam · `special2` | ↓↙← + kick | 7/4/26 | Use the Piledriver reach and drop in weight. Show open hands on a miss. On contact, snap the arms down into the existing knockdown. |
| [ ] | Bouncer Barge · `special1` | ↓↘→ + punch | 13/13/19 | Original shoulder charge. Lower the center of gravity, lead with the shoulder, drive through contact and brake on the front foot. Check all 12 armor ticks and the moving hitbox. |

Inputs assume facing right. **Dockside Slam is the main design decision.** Today the grab applies knockdown without attaching the opponent. For a full piledriver, pair the fighters from catch through lift, inversion and impact, then release into knockdown. I recommend that upgrade as the first gameplay extension. Decide before painting the lift. A miss must never play the lift.

### 3. Standing and crouching attacks

| Approved | Move and animation | Input | Ticks | Zangief reference and adaptation |
| --- | --- | --- | --- | --- |
| [ ] | Jab · `attack1L` | J | 7/3/7 | L./M. Punch, short reach and quick return. |
| [ ] | Strong Straight · `attack1M` | K | 10/4/12 | Same row, more shoulder rotation and a longer reach. Check the mid hitbox separately. |
| [ ] | Heavy Haymaker · `attack1H` | L | 13/5/20 | H. Punch, show the back turning through the swing and the weight settling afterward. |
| [ ] | Quick Snap Kick · `attack2L` | U | 8/4/8 | L. Kick, lean away and snap the slide into the low target. |
| [ ] | Side Thrust Kick · `attack2M` | I | 11/4/13 | M. Kick, chamber, extend horizontally and rechamber. |
| [ ] | Roundhouse Sweep · `attack2H` | O | 15/5/20 | Keep the H. Kick hip turn but sweep at shin height. The sheet's head-high kick would misrepresent the current low knockdown. |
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
| 1 | Piledriver, Spinning Piledriver | Upgrade Dockside Slam with a paired throw. Establish a readable straight lift before adding the rotating version. Test both corners, release direction, late catches, interruption and finishing KOs against every fighter. |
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
