# Lorena Animation Review

I reviewed all **44 sprite sheets containing 175 frames**, compared her movements against the supplied Chun-Li reference sheet, inspected the artwork at full resolution, and checked animation timing, hitboxes, character positioning, and transitions.

I also ran all 90 existing Lorena animation and combat tests. They passed, although I identified several problems those tests currently miss.

**No changes were made to the project.**

## Overall assessment

Lorena has a strong character design and a generally good animation foundation. Her biggest weaknesses are inconsistent body proportions between movements, abrupt transitions, and several attacks where the artwork does not accurately communicate what is happening in the game.

| Category | Rating | Assessment |
|---|---:|---|
| Character design | 9/10 | Distinctive and recognizable |
| Movement accuracy | 7/10 | Several attacks need correction |
| Size consistency | 6/10 | Noticeable changes between animations |
| Image cleanliness | 8/10 | Generally clean, with specific transparency defects |
| Animation smoothness | 6/10 | Too many abrupt pose changes |
| Hitbox alignment | 6/10 | Several important mismatches |
| Visual impact | 7/10 | Strong poses with uneven execution |
| **Overall** | **7/10** | **Good foundation with significant room for refinement** |

These are my subjective quality ratings based on the artwork and gameplay analysis.

---

# 1. Critical corrections

These are the improvements I would address first.

## 1.1 Body Toss — Ground and Air

**Priority — Critical**

The grounded Body Toss is the most significant functional problem I found.

I simulated both forward and backward throws in both facing directions. The opponent entered the knockdown state and received damage but remained at their original position throughout the throw.

The existing test verifies the opponent's assigned velocity, but it does not verify that the opponent actually travels through the air.

**Proposed changes**

- Synchronize the opponent's position with Lorena's grabbing and throwing motions.
- Show the opponent being lifted, carried over her body, released, and thrown.
- Make backward throws visibly send the opponent behind Lorena.
- Preserve the connection between Lorena's hands and the opponent during the grab.
- Create dedicated airborne throw poses to eliminate the appearance of kneeling in midair.
- Add a landing impact synchronized with the opponent hitting the ground.
- Test actual opponent displacement and trajectory in both directions.

Relevant code in [combatCollision.ts](C:/VS_Project/ghetto_blaster/src/game/engine/combatCollision.ts#L135) and [fighterControl.ts](C:/VS_Project/ghetto_blaster/src/game/engine/fighterControl.ts#L392).

## 1.2 Standing Light Punch

**Priority — Critical**

The current animation contains three frames.

1. Horizontal extended palm.
2. Upward backhand with Lorena's back turned.
3. Horizontal extended palm again.

This follows the supplied reference's general pose sequence. However, the game registers the hit during the second drawing, when her hand is above her head.

I measured the attack collision area against all three drawings. **None of the visible character pixels overlap the configured attack box at the current scale.**

**Proposed changes**

- Make the forward palm strike the primary contact drawing.
- Align the palm vertically with the attack area.
- Use the upward backhand as a preparatory or follow-through motion.
- Add a proper return to guard.
- Preserve the quick 14-tick attack duration.

The player should immediately understand why the opponent was hit.

## 1.3 Forward Medium Kick — Flip Kick

**Priority — Critical**

The horizontal kick occurs during startup, while the actual damaging frame shows Lorena upside down with both feet extending behind her.

The attack collision area covers much of her torso and leaves both attacking feet outside it.

The final pose also leaves her suspended in a bent-over position for approximately 200 milliseconds before suddenly returning to idle.

**Proposed changes**

- Synchronize the damaging portion with a visibly extended attacking leg.
- Correct the direction of the inverted kick.
- Improve the rotation between the horizontal thrust and inverted position.
- Add a recognizable landing drawing.
- Include a short recovery into fighting stance.
- Preserve the overhead attack behavior and existing gameplay duration.

## 1.4 Neutral Jump — Damaged sneakers

**Priority — Critical visual cleanup**

The tucked apex drawing in [jump.png](C:/VS_Project/ghetto_blaster/public/assets/animations/lorena/jump.png) contains transparent holes inside both white sneakers.

The arena background is visible through the shoes. I confirmed this by inspecting the alpha channel and displaying the artwork against a contrasting background.

The equivalent tucked drawing in [stomp-kick.png](C:/VS_Project/ghetto_blaster/public/assets/animations/lorena/stomp-kick.png) already has substantially better shoe transparency.

**Proposed changes**

- Restore the missing white sneaker surfaces.
- Use the corrected Stomp Kick drawing as the cleanup reference.
- Remove the small enclosed white background patch beneath her fists.
- Verify the corrected drawing against light, dark, and colorful backgrounds.

---

# 2. Character size and proportion consistency

**Priority — High**

All 44 sprite sheets have the correct technical dimensions for their animation definitions. I also found no artwork touching the outer boundaries of its frame cell.

The primary issue is the **size of Lorena within individual frames**.

Her body, head, arms, and footwear occasionally change proportions enough to make her appear to shrink or grow between movements.

## 2.1 Establish a consistent character model

**Approved December 13, 2026** — [Proportions, color samples and measurement guide](LORENA_MODEL.md) · [Idle master](lorena-model.png) · [Nine pose references](lorena-pose-references.png)

[Idle frame 0](../public/assets/animations/lorena/idle.png) is the approved master reference for all future Lorena corrections.

The following measurements are taken from the original 2× artwork.

| Measurement | Reference |
|---|---:|
| Idle character height | 325 px |
| Maximum idle height | 341 px |
| Approximate idle head and bun width | 77 px |
| Standing block head width | 75 px |
| Standing medium punch head width | 80 px |
| Walking head width | 73 px |
| Standing ground contact | Approximately 374 px |

Head measurements are approximate silhouette comparisons. Pose angle and perspective naturally affect them.

The model sheet covers her head, torso, arm thickness, leg thickness, hands, sneakers, and costume proportions from multiple angles.

## 2.2 Animations requiring size corrections

**Walking approved December 13, 2026** — [Before and after](../output/lorena-walk/before-after.gif) · [Pose comparison](../output/lorena-walk/comparison.png) · [Gameplay](../output/lorena-walk/gameplay.gif)

The [revised walk](../public/assets/animations/lorena/walking-v2.png) measures 325–341 px tall, up from 303–319 px. At 18 px below each bun top, the span is now 76–78 px against 77 px in Idle 0. All eight cells reach y = 374 at alpha ≥ 128. The five drawings retain the original forward and reverse playback. See section 3.2 for the subsequent cycle and footstep changes.

**Crouching approved December 13, 2026** — [Before and after](../output/lorena-crouch/before-after.gif) · [Pose comparison](../output/lorena-crouch/comparison.png) · [Gameplay](../output/lorena-crouch/gameplay.gif)

The [two crouch drawings](../public/assets/animations/lorena/crouch-down-v2.png) measure 270 and 235 px tall. Both match Idle 0’s 77 px bun width and reach y = 374. The [held crouch](../public/assets/animations/lorena/crouch-v2.png) matches the second drawing exactly. Lowering and rising still take six ticks each. The jump landing and crouching attacks retain their own drawings.

**Crouching light kick approved December 13, 2026** — [Before and after](../output/lorena-crouch-light-kick/before-after.gif) · [Pose and hitbox comparison](../output/lorena-crouch-light-kick/comparison.png) · [Gameplay](../output/lorena-crouch-light-kick/gameplay.gif)

The [revised light kick](../public/assets/animations/lorena/crouch-light-kick-v2.png) measures 78 px across the buns during setup and return, and 77 px during contact. The original drawings measured 46 and 47 px using the same row 18 px below the top at alpha ≥ 128. The extended sneaker reaches the attack box’s outer edge at x ≈ 334. The move retains its four startup ticks, four active ticks and eight recovery ticks. Recovery repeats the setup drawing as in the supplied reference.

**Crouching heavy kick approved December 13, 2026** — [Before and after](../output/lorena-crouch-heavy-kick/before-after.gif) · [Pose and hitbox comparison](../output/lorena-crouch-heavy-kick/comparison.png) · [Gameplay](../output/lorena-crouch-heavy-kick/gameplay.gif)

The [revised sweep](../public/assets/animations/lorena/crouch-heavy-kick-v2.png) measures 77, 76 and 77 px across the buns. The supporting elbow bends under the shoulder, and the hand reaches y = 374 in all three drawings. The attacking sneaker reaches x = 364 inside the existing low hitbox. Lorena recovers into a supported kneel instead of holding the airborne tuck. The move retains its 7 startup, 5 active and 18 recovery ticks, 88 damage and knockdown.

**Standing heavy kick approved December 13, 2026** — [Before and after](../output/lorena-heavy-kick/before-after.gif) · [Pose and hitbox comparison](../output/lorena-heavy-kick/comparison.png) · [Gameplay](../output/lorena-heavy-kick/gameplay.gif)

The [revised spinning back kick](../public/assets/animations/lorena/heavy-kick-v2.png) restores Lorena’s head and torso proportions as she returns to guard. The final pose measures 332 px tall, up from 312 px. The span across the buns increased from 58 to 77 px, matching idle at 18 px below the top of each drawing at alpha ≥ 128. The planted sole stays at y = 406 in all four poses. The attacking heel reaches x = 372 at the edge of the existing hitbox. Grounded hit sparks follow the shin or heel. The kick retains its 11 startup, 5 active and 20 recovery ticks and 108 damage.

**Kikouken approved December 13, 2026** — [Before and after](../output/lorena-kikouken/before-after.gif) · [Pose and projectile comparison](../output/lorena-kikouken/comparison.png) · [Gameplay](../output/lorena-kikouken/gameplay.gif)

The [four revised drawings](../public/assets/animations/lorena/kikouken-v2.png) keep Lorena’s build consistent through the back arch and overhead swing. At 2× the overhead pose measures 382 px from fist to sole, up from 309 px. The supporting calf measures 33 px across 80 px above the floor, up from 23 px. The supporting sneaker stays centered at x = 153 ± 1 at y = 396, and its sole reaches y = 406 in every drawing. The extra 32 px above the pivot leave room for the raised fists.

The orb launches at the palm after 12 startup ticks. The move retains its single release tick, 22 recovery ticks and 78 damage. The energy buildup, recoil and gradual return to guard proposed in section 7.1 remain open.

**Forward medium kick approved December 13, 2026** — [Before and after](../output/lorena-forward-medium-kick/before-after.gif) · [Pose and hitbox comparison](../output/lorena-forward-medium-kick/comparison.png) · [Gameplay](../output/lorena-forward-medium-kick/gameplay.gif)

The [revised Flip Kick](../public/assets/animations/lorena/forward-medium-kick-v2.png) keeps Lorena’s build more consistent through the rotation. From lift-off to the rising kick, the visible silhouette grew by 63% in the previous sheet and by 8% in this revision. Across all five airborne drawings, the silhouette covers 27,384–29,693 pixels at alpha ≥ 128, compared with 27,997 in Idle 0. The vertical inversion drawing is unchanged.

The two knee lifts measure 78 and 76 px across the buns, compared with 77 px in idle. Both contact drawings reach x = 353 at the heel. The landing uses the first approved crouch drawing, with the sole at y = 406. The overhead retains its 12 startup, 6 active and 12 recovery ticks, 80 damage and existing hitbox.

**Forward jump punch approved December 13, 2026** — [Before and after](../output/lorena-forward-jump-punch/before-after.gif) · [Pose and hitbox comparison](../output/lorena-forward-jump-punch/comparison.png) · [Gameplay](../output/lorena-forward-jump-punch/gameplay.gif)

The [revised punch](../public/assets/animations/lorena/forward-jump-punch-v2.png) opens and closes with the cleaned regular jump tuck at its original scale. Lorena keeps one knee high as she punches diagonally down and lets the other sneaker drop. The white sliver between the folded legs is gone. In the 2× artwork, her buns span 70 px in the tuck and 68 px during contact, measured 18 px below the top at alpha ≥ 128.

The knuckles reach x = 356, just inside the existing hitbox at x ≈ 357. The inspector now matches the 5 startup, 8 active and 9 recovery ticks in gameplay. The overhead still deals 61 damage.

**Jump punch approved December 13, 2026** — [Before and after](../output/lorena-jump-punch/before-after.gif) · [Pose and hitbox comparison](../output/lorena-jump-punch/comparison.png) · [Gameplay](../output/lorena-jump-punch/gameplay.gif)

The [revised Jump Punch](../public/assets/animations/lorena/jump-punch-v2.png) keeps both knees tucked through the guard, punch and return on neutral and backward jumps. In the 2× artwork, the span across the buns dropped from 78–79 px to 70 px in all three frames, matching the regular jump tuck at 18 px below the crown and alpha ≥ 128.

The supplied five-pose sweep guided the leg positions. Lorena keeps her horizontal air-to-air punch. The knuckles reach x = 348 inside the existing hitbox at x ≈ 349, and the hit spark follows the arm at y = 134. The inspector and gameplay use 5 startup, 8 active and 9 recovery ticks. Damage remains 61.

**Victory approved December 13, 2026** — [Before and after](../output/lorena-victory/before-after.gif) · [Pose comparison](../output/lorena-victory/comparison.png) · [Gameplay](../output/lorena-victory/gameplay.gif) · [Results screen](../output/lorena-victory/results.gif)

The [revised celebration](../public/assets/animations/lorena/victory-v2.png) keeps Lorena’s upper body the same size as she folds her heels behind her. At 2×, her buns span 74 px in both airborne drawings and her head rises 38 px from takeoff to the apex. Her visible silhouette shrinks by 4.7% as the legs fold, compared with a 34.7% increase in the original. Measurements use alpha ≥ 128.

The round and results screen share the revised drawings. The camera and banners leave her face and hands visible. The original timing remains in place. The second landing, transition and animated salute in section 9.2 remain open.

**10 of 10 moves approved.** Wait for the user to choose the next move.

| Animation | Problem | Proposed correction |
|---|---|---|
| Walking | Appears smaller and slightly thinner than idle | Increase overall body volume and match idle proportions |
| Crouching | Head and upper body shrink noticeably | Preserve standing anatomy while bending the legs |
| Crouching light kick | Particularly small head, torso, and hands | Redraw using the crouching punch as a proportion guide |
| Crouching heavy kick | Undersized body with an unusually long supporting arm | Correct anatomy and redistribute body weight |
| Heavy kick | Body becomes noticeably thinner during recovery | Maintain consistent torso and head dimensions |
| Kikouken | Lorena shrinks during the overhead windup | Normalize her body proportions across all four frames |
| Forward medium kick | Final inverted pose appears substantially larger | Match the preceding rotation drawings |
| Jump punch | Larger upper body than the ordinary jump | Match the airborne character model |
| Forward jump punch | Head, torso, and folded legs become bulkier | Match the regular jump's proportions |
| Victory | Body size changes between jumping poses | Maintain consistent mass throughout the celebration |

### Most noticeable examples

The crouching light kick's preparation drawing has an approximate head-and-bun width of **51 pixels**, compared with approximately **62 pixels** in her regular crouch and **77 pixels** in idle.

The standing heavy kick's final recovery drawing measures approximately **61 pixels** across the head.

Some reduction is expected from perspective. The differences are large enough to merit individual artwork corrections.

I would avoid applying a blanket resize to every animation. Correcting individual body proportions will produce better results.

---

# 3. Basic movement animations

## 3.1 Idle

**Approved December 14, 2026** — [Before and after](../output/lorena-idle/before-after.gif) · [Pose and reference comparison](../output/lorena-idle/comparison.png) · [Gameplay](../output/lorena-idle/gameplay.gif)

The [revised idle](../public/assets/animations/lorena/idle-v2.png) keeps the four beats of the supplied Chun-Li guard. Each pose lasts seven ticks. The ribbon tails and gold hems trail the bounce, and the fists shift independently. Lorena blinks on the fifth descent, once every 2.33 seconds of uninterrupted idle.

Frame 0 matches the [approved master](../public/assets/animations/lorena/idle.png) pixel for pixel. All 20 frames preserve the original sneaker pixels and the 325–341 px height range. The lowest sole stays at y = 374 in the 2× artwork.

**Priority — Low**

The idle animation is one of Lorena's strongest animations.

Her feet remain planted, the artwork is clean, and the character maintains a recognizable silhouette.

**Proposed improvements**

- Introduce subtle independent ribbon movement.
- Add slight delayed movement to the lower costume panels.
- Give the hands a little independent motion.
- Add an occasional blink.
- Preserve the existing stance, proportions, and overall rhythm.

I would retain this animation as her primary design reference.

## 3.2 Walking forward and backward

**Approved December 14, 2026** — [Playback with optional sound](../output/lorena-walk-cycle/review.html) · [Before and after](../output/lorena-walk-cycle/before-after.gif) · [Pose and reference comparison](../output/lorena-walk-cycle/comparison.png) · [Gameplay](../output/lorena-walk-cycle/gameplay.gif)

The [advance](../public/assets/animations/lorena/walk-forward.png) keeps the forward lean and crossing step from the supplied Chun-Li walk. The [retreat](../public/assets/animations/lorena/walk-backward.png) shifts Lorena’s weight back and raises both fists. Each direction has eight key poses with three in-between drawings per pose, preserving the 32-tick loop at full speed.

The supporting leg changes on frames 4 and 20, with one footstep sound at each contact. The walk slows when Lorena pushes an opponent and returns to guard when she cannot move. Free movement remains 4.55 units per tick forward and 3.85 backward.

Across both sheets, the bun span measures 76–78 px and the lowest sole stays at y = 374. Height ranges from 325–338 px forward and 327–336 px backward. Measured at the toe on row 373, each planted step varies by less than 0.6 game units at full speed before screen rounding.

### Original assessment

**Priority — High**

The walking animation uses five distinct drawings arranged into an eight-frame sequence.

`0 → 1 → 2 → 3 → 4 → 3 → 2 → 1`

This creates a repeated reversal of the same movement. Walking backward reverses the sequence again.

Her body also appears smaller than idle, with a measured height ranging from 303–319 pixels.

**Proposed changes**

- Create a complete eight-drawing walking cycle.
- Clearly alternate the supporting and advancing legs.
- Maintain consistent head and torso size.
- Correct foot sliding by matching planted-foot movement to gameplay travel speed.
- Introduce a slight weight transfer over each supporting leg.
- Create a more defensive backward walk with a different weight distribution.
- Synchronize footstep sounds with actual foot contact.

The current footstep triggers are separated by alternating intervals of 12 and 20 gameplay ticks. A more consistent cadence would improve the walking rhythm.

## 3.3 Crouching and standing up

**Approved December 14, 2026** — [Frame-by-frame playback](../output/lorena-crouch-cycle/review.html) · [Before and after](../output/lorena-crouch-cycle/before-after.gif) · [Pose and reference comparison](../output/lorena-crouch-cycle/comparison.png) · [Gameplay](../output/lorena-crouch-cycle/gameplay.gif)

The [six drawings](../public/assets/animations/lorena/crouch-down-v3.png) take one tick each in either direction. Lorena bends both knees and lowers her hips before her rear knee touches down. The first step from Idle 0 drops 10 px, down from 55 px. Her lead sneaker stays fixed and the span across her buns stays at 77 px in the 2× artwork.

The [held crouch](../public/assets/animations/lorena/crouch-v3.png) starts on the approved kneel. Her head, guard and ribbons move slightly over a 1.2-second breath while her knee and sneakers stay still.

Tapping Down or pressing it again as she rises reverses from the visible drawing. A partial reversal holds the final pose for the remaining ticks of the original six-tick transition. Hurtbox timing is unchanged.

### Original assessment

**Priority — Medium**

The transition uses two kneeling drawings and reuses the jump landing pose.

The initial transition from standing to kneeling is abrupt.

**Proposed changes**

- Add a halfway position with both knees bending.
- Show the pelvis lowering before the rear knee reaches the ground.
- Preserve head size during the descent.
- Add subtle movement to the held crouch.
- Preserve smooth reversal when the player releases Down midway through crouching.

## 3.4 Neutral jump

**Approved December 14, 2026** — [Frame-by-frame playback](../output/lorena-neutral-jump/review.html) · [Before and after](../output/lorena-neutral-jump/before-after.gif) · [Pose and reference comparison](../output/lorena-neutral-jump/comparison.png) · [Gameplay](../output/lorena-neutral-jump/gameplay.gif)

The [12-pose jump](../public/assets/animations/lorena/jump-v2.png) opens with a quick dip and push-off. Lorena lifts her knees in stages and holds the repaired tuck for 10 ticks, down from 22. The high guard and tuck match the previous sheet pixel for pixel. Where the supplied Chun-Li sequence repeats the high guard, Lorena opens her legs and reaches for the floor as her ribbons and panels lift.

The dip fits inside the original 45-tick arc, so air attacks remain available immediately. The [five-tick landing](../public/assets/animations/lorena/jump-land-v2.png) uses the approved knee bends from 3.3 to absorb the impact and rebound. The lead sole stays at y = 374 in the 2× artwork. Lorena also uses this landing after forward jumps and air attacks.

### Original assessment

**Priority — High**

The neutral jump has only two drawings. Lorena changes directly from a long extended pose to a tightly folded tuck.

The apex pose is held for roughly half the jump.

**Proposed changes**

- Add a takeoff compression pose.
- Add an intermediate knee-lift drawing.
- Retain the existing apex tuck after correcting the sneakers.
- Add a descending pose with the legs opening.
- Give the landing a visible impact and rebound.
- Improve ribbon and costume movement during changes in vertical direction.

## 3.5 Forward and backward jumps

**Approved December 14, 2026** — [Frame-by-frame playback](../output/lorena-travel-jumps/review.html) · [Before and after](../output/lorena-travel-jumps/before-after.gif) · [Pose and reference comparison](../output/lorena-travel-jumps/comparison.png) · [Gameplay](../output/lorena-travel-jumps/gameplay.gif)

The [forward jump](../public/assets/animations/lorena/forward-jump-v2.png) keeps the high guard, dive, diagonal split and vertical inversion from the supplied Chun-Li sequence. Lorena brings her fists below her face as she turns. The [backward jump](../public/assets/animations/lorena/backward-jump.png) opens with a raised guard and an arched back. Her panels sweep behind her as she rotates, then she folds forward to meet the floor.

Each sheet has 21 frames. Some adjacent frames share a drawing at different angles. Both jumps reach full inversion on ticks 22–24 and cover 225 game units over 45 ticks in open space. The [backward landing](../public/assets/animations/lorena/backward-jump-land.png) holds a wider stance for two ticks before returning to guard. Both landings take five ticks and keep the lead sole at y = 374 in the 2× artwork.

In the player, **Switch jump** compares the same tick in each direction. Turn off **Travel** to center Lorena for a closer look at the rotation.

### Original assessment

**Priority — Medium**

The seven-frame forward somersault generally follows the reference well.

The main weaknesses are changes in body volume, inconsistent rotational spacing, and the reversal of the same artwork for backward jumps.

**Proposed changes**

- Keep the hips moving along a consistent trajectory.
- Normalize the size of the inverted drawings.
- Smooth the transition into and out of the somersault.
- Improve the visibility of the arms and face during rotation.
- Give backward jumps their own takeoff and landing poses.
- Let costume panels trail the direction of rotation consistently.

## 3.6 Wall jump

**Approved December 14, 2026** — [Frame-by-frame playback](../output/lorena-wall-jump/review.html) · [Before and after](../output/lorena-wall-jump/before-after.gif) · [Pose and reference comparison](../output/lorena-wall-jump/comparison.png) · [Gameplay on both walls](../output/lorena-wall-jump/gameplay.gif)

The supplied Chun-Li sheet shows a single wall pose. The [eight-pose wall jump](../public/assets/animations/lorena/wall-jump-v2.png) keeps Lorena’s original first contact pixel for pixel. She compresses, lifts her palms and drives one knee forward. Her lower sole stays at x = 118 in the 2× artwork throughout the six contact ticks. Dust rises from that sneaker on contact and push-off.

Lorena extends her legs over seven airborne ticks and joins the approved forward somersault at its dive. The camera pulls back on high wall jumps to keep her sneakers below the fighter names. Launch speed, air attack timing and the five-tick landing are unchanged.

In the player, **Push-off loop** isolates the first 17 ticks. **Right wall** mirrors the comparison. The gameplay preview shows a low launch on the left and a high launch on the right.

### Original assessment

**Priority — Low**

The existing wall-contact drawing is strong. The palm and shoes are well aligned to the contact edge.

**Proposed improvements**

- Add a compressed wall-contact pose.
- Show the legs extending as Lorena pushes away.
- Improve the transition into the forward somersault.
- Synchronize the dust effect with the visible contact point.

## 3.7 Turning around

**Approved December 14, 2026** — [Frame-by-frame playback](../output/lorena-turnaround/review.html) · [Before and after](../output/lorena-turnaround/before-after.gif) · [Pose and reference comparison](../output/lorena-turnaround/comparison.png) · [Gameplay in both directions](../output/lorena-turnaround/gameplay.gif)

The supplied Chun-Li sheet has no dedicated turn. Lorena’s [new drawing](../public/assets/animations/lorena/turnaround.png) uses her idle guard and the front view from her introduction. She looks toward the opponent as her hips and shoulders square up. Both sneakers sit on the same floor line as idle.

The turn lasts three ticks (50 ms) while standing or walking. Facing and walking speed change immediately. A punch, jump or crouch can take over on any of the three ticks. The turn adds no recovery time. Crouching and airborne movement keep their existing poses.

The player opens on the first tick of the turn. **Play** alternates directions at one-tenth speed by default. Choose **Game speed** to see the original timing. The gameplay clip shows the grounded fighter turning as a second Lorena jumps over her at one-third speed.

### Original assessment

**Priority — Medium**

Lorena instantly mirrors when the opponent crosses to her opposite side.

**Proposed changes**

- Add a brief dedicated turnaround drawing.
- Show the hips and shoulders rotating through the direction change.
- Preserve immediate input responsiveness.
- Prevent the turnaround from delaying attacks or movement.

---

# 4. Standing attacks

| Animation | Priority | Proposed improvements |
|---|---|---|
| Light punch | Critical | Correct contact pose and hitbox alignment. Add proper retraction. |
| Forward light punch | Medium | Make the elbow strike more pronounced. Improve shoulder rotation and follow-through. |
| Medium punch | Low | Preserve the strong extended palm. Add a smoother transition into the lunge and recovery. |
| Heavy punch | Medium | Add anticipation, clearer torso rotation, and a stronger recovery. |
| Forward heavy punch | Medium | Improve the double-palm extension and create a more powerful weight transfer. |
| Light kick | Low | Preserve the existing kick. Improve the transition from grounded stance into the knee lift. |
| Medium kick | Low | Maintain the current extension and improve supporting-foot rotation. |
| Heavy kick | High | Correct anatomical inconsistencies, supporting-foot orientation, and recovery size. |
| Forward medium kick | Critical | Correct attack direction, contact timing, rotation, and landing. |
| Forward heavy kick | High | Improve the landing, maintain body size, and smooth the transition back into guard. |

### Standing heavy kick

This move deserves particular attention.

The startup drawing shows Lorena folded over, followed immediately by a fully extended high kick. Her costume color, facial appearance, torso shape, and supporting sneaker change noticeably during the attack.

I would add a distinct turning pose and a stronger follow-through, preserving the spinning-back-kick concept.

### Forward heavy kick

The extended attacking pose is visually impressive and aligns reasonably well with its attack area.

However, the final landing drawing shows Lorena still above the ground and facing away from her normal fighting direction. It is held for 16 ticks before returning to idle.

I would divide that recovery into three phases.

1. Descending and preparing to land.
2. Contacting the ground and absorbing the impact.
3. Turning back into fighting stance.

---

# 5. Crouching attacks

## 5.1 Crouching punch

**Priority — Low**

This is one of her better attacks. The lower body remains stable, and the extended fist aligns well with the attack area.

**Proposed improvements**

- Add slight shoulder movement during the punch.
- Improve hand retraction.
- Preserve the existing knee and sneaker positioning.

## 5.2 Crouching light kick

**Priority — High**

Lorena becomes noticeably smaller and younger-looking during this movement.

Her hands appear unusually small, and the transition into the supported low kick is abrupt.

**Proposed changes**

- Restore normal head and torso proportions.
- Increase hand and wrist-cuff size.
- Improve the supporting-arm anatomy.
- Show her transferring weight onto her hands before extending the leg.
- Add a clearer leg retraction.

## 5.3 Crouching medium kick

**Priority — High**

The opening pose faces away from the opponent, followed by a sudden transition into a rear-facing sweep.

The recovery drawing still has her attacking leg extended.

**Proposed changes**

- Add a readable turning motion.
- Clarify which hand and leg support her weight.
- Show the sweeping leg following a continuous path.
- Retract the leg before returning to crouch.
- Maintain consistent sneaker orientation throughout the sweep.

## 5.4 Crouching heavy kick

**Priority — High**

The supporting arm appears disproportionately long. The attacking foot also travels relatively high for a move classified as a low sweep.

The reference uses a pronounced horizontal, hand-supported kick, which should be retained.

**Proposed changes**

- Correct supporting-arm length and shoulder placement.
- Increase upper-body and head proportions.
- Position the attacking leg closer to the intended low attack area.
- Improve the visual connection between the planted palm and floor.
- Add an appropriate recovery pose instead of holding the starting pose throughout the 18-tick recovery.

---

# 6. Air attacks

| Animation | Priority | Proposed improvements |
|---|---|---|
| Jump punch | Medium | Normalize body size and improve transition from the jump into the punch. |
| Forward jump punch | Medium | Reduce apparent body growth, refine folded-leg anatomy, and clean enclosed white pixels. |
| Jump kick | Medium | Improve the transition from the standard tuck into the vertical kick. |
| Jump heavy kick | High | Replace grounded preparation drawings and improve rotational continuity. |
| Forward jump kick | Medium | Clarify the leading leg and reduce the appearance of simultaneously punching and kicking. |
| Forward jump heavy kick | High | Give the second kick a distinct extension, recoil, and directional progression. |
| Stomp kick | Medium | Improve the downward extension, impact compression, and rebound. |

### Jump heavy kick

Five of its six drawings reuse artwork from the grounded Forward Medium Kick.

The opening drawings show Lorena balancing on a supporting sneaker even though she is already airborne.

I would create dedicated airborne preparation and recovery drawings with both feet visibly free from the ground.

### Forward jump heavy kick

This animation visually performs two kicks, but the combat configuration currently allows one hit.

I recommend making the animation communicate that behavior more clearly, either by emphasizing one primary strike with a follow-through or deliberately designing a two-hit version after a separate gameplay balance review.

### Stomp kick

The stomp is recognizable, and its attack area follows the descending foot well.

I would improve the impact by showing Lorena compressing against the opponent and immediately drawing her knee upward as she rebounds.

---

# 7. Special moves

## 7.1 Kikouken

**Priority — High**

The four drawings show substantial changes in body proportions, especially during the overhead arm swing.

The projectile release itself is reasonably aligned with her palms.

The largest movement problem is that Lorena maintains the fully extended release drawing throughout the entire 22-tick recovery.

**Proposed changes**

- Normalize head, torso, leg, and arm thickness.
- Improve the transition into the backward arch.
- Correct the unusually thin overhead drawing.
- Maintain a more consistent supporting-foot position.
- Add visible energy gathering between her hands.
- Preserve the current projectile release position.
- Add recoil through the shoulders and elbows.
- Return gradually to guard after releasing the projectile.
- Keep the pink lighting consistent with the energy buildup.

## 7.2 Hyaku Retsu Kyaku — Lightning Kicks

**Priority — High**

The overall pose and supporting leg are strong. The motion-blur drawings need refinement.

Several frames show a shortened or apparently missing lower leg alongside disconnected blue energy streaks. At slower playback these can resemble detached projectiles.

The final recovery also returns to an extended kicking drawing.

**Proposed changes**

- Preserve a readable leg silhouette beneath the motion blur.
- Connect speed streaks more naturally to the sneaker's trajectory.
- Improve the continuity between high, middle, and low kicks.
- Keep the supporting sneaker locked.
- Synchronize the strongest extensions with actual registered hits.
- Add a distinct knee retraction and return to stance.
- Consider coordinating the blue motion accents more closely with Lorena's established pink-and-gold effects palette.

## 7.3 Spinning Bird Kick

**Priority — High**

This is one of Lorena's most ambitious animations, with 16 drawings. Its overall structure is good and follows the supplied reference closely.

However, the active rotation uses four repeated drawings with very large changes in perspective.

**Proposed changes**

- Add intermediate rotational positions.
- Maintain Lorena's head and hips on a consistent rotation axis.
- Improve foreshortening of the sneakers facing the camera.
- Keep leg thickness and length consistent through the rotation.
- Smooth the transition from handstand into the airborne spin.
- Improve the transition out of the spin and onto the floor.
- Correct the attacking range relative to the visible extended legs.
- Synchronize individual hits with outward leg extensions.

The current horizontal split extends considerably beyond the configured attack area on both sides. This can cause a visible sneaker to pass through an opponent without registering a hit.

I would review the artwork and collision alignment together before making any gameplay range changes.

---

# 8. Blocking, taking damage, and recovering

## 8.1 Standing and crouching block

**Priority — Medium**

Both blocking drawings are clean, readable, and consistent with their corresponding stances.

They are currently completely static during blockstun.

**Proposed changes**

- Add a brief impact recoil.
- Show the elbows moving slightly inward.
- Add subtle head and shoulder movement.
- Return to the original blocking pose during sustained pressure.
- Preserve the current defensive silhouette.

## 8.2 Hit reactions

**Priority — High**

Lorena currently plays a face-hit drawing followed by a body-hit drawing for ordinary hitstun.

This means a single strike can visually appear to hit two different parts of her body.

The supplied reference contains separate reactions for head hits, body hits, and crouching hits.

**Proposed changes**

- Create separate head-hit and body-hit sequences.
- Add a dedicated crouching hit reaction.
- Select the appropriate reaction according to the actual impact location.
- Distinguish light impacts from heavy impacts.
- Scale the recovery animation to the available hitstun duration.
- Prevent a crouching Lorena from instantly standing when struck.

## 8.3 Knockdown

**Priority — High**

The current knockdown progresses through its drawings on a fixed timer. This can cause Lorena to reach the ground-impact or flat resting pose before completing an airborne knockdown trajectory.

**Proposed changes**

- Keep the airborne falling pose until approaching the ground.
- Trigger the back-impact drawing at actual ground contact.
- Add a short bounce and settling motion.
- Synchronize dust and impact effects.
- Ensure the final resting pose consistently contacts the floor.
- Differentiate ordinary knockdowns from knockout impacts.

## 8.4 Wakeup

**Priority — Medium**

The existing seated recovery transitions directly into a guarded kneeling pose.

**Proposed changes**

- Add an intermediate drawing showing Lorena bringing her legs underneath her.
- Show the supporting hand pushing against the ground.
- Preserve body proportions while standing.
- Finish in a pose that transitions naturally into either idle or crouching.

## 8.5 Defeat and time over

**Priority — Medium**

Lorena's current time-over animation goes from a suspended falling pose directly into the flat knockdown drawing.

The supplied reference uses a separate disappointed standing pose for time-over defeat.

**Proposed changes**

- Create a dedicated time-over reaction.
- Have Lorena lower her head and shoulders.
- Reserve the flat knockdown pose for physical defeat.
- Add a visibly exhausted or disappointed expression.

---

# 9. Introduction and victory animations

## 9.1 Introduction

**Priority — Medium**

The six-frame introduction contains four distinct drawings, including repeated salute and standing poses.

The change from standing upright into a deep kneeling position is abrupt.

**Proposed changes**

- Add a natural hand-lowering motion after the salute.
- Show Lorena turning toward her opponent.
- Replace the sudden kneeling transition with a controlled fighting-stance adjustment.
- Add subtle ribbon movement and blinking.
- Allow the idle animation to begin once she reaches her guard.

## 9.2 Victory

**Priority — High**

The regular victory animation ends with Lorena suspended in her second celebratory jump.

I confirmed that during a standard round victory, this final airborne drawing can remain frozen for more than a second.

Her separate victory hold also contains two identical drawings.

**Proposed changes**

- Complete the second jump with a descent and landing.
- Add a visible transition into the final celebration.
- Maintain consistent body size throughout both jumps.
- Add independent hair and ribbon movement.
- Give the final salute a subtle breathing cycle.
- Add occasional blinking or a small confident smile.
- Ensure both the regular round victory and final match victory have visually complete endings.

---

# 10. Artwork cleanliness and character identity

These corrections should be applied across the entire animation collection.

| Area | Proposed improvement |
|---|---|
| Face | Maintain consistent eye size, jawline, nose, and apparent age. |
| Hair | Standardize bun size, placement, highlights, and hair volume. |
| Ribbons | Maintain consistent length, attachment points, and trailing direction. |
| Skin | Normalize skin color and shading, especially during heavy kicks and specials. |
| Pink costume | Maintain the approved rose-pink color across all movements. |
| Gold trim | Standardize line thickness and placement. |
| Waist sash | Preserve consistent width and wrapping direction. |
| Wrist cuffs | Maintain cuff thickness, gold studs, and spike shapes. |
| Hands | Correct unusually small hands, merged fingers, and ambiguous fist shapes. |
| Leggings | Maintain consistent charcoal coloring and anatomical thickness. |
| Sneakers | Preserve high-top construction, white surfaces, sole thickness, and laces. |
| Outlines | Normalize dark outline thickness and remove inconsistent soft edges. |
| Transparency | Remove leftover white background fragments and repair missing interior pixels. |

### Specific cleanup locations

I identified small white background remnants in several enclosed areas.

- Neutral jump apex, beneath the fists.
- Forward jump punch, between the folded legs.
- Jump kick, behind the bent knee.
- Forward heavy kick, between the legs and costume panel.
- Certain reused airborne kick drawings.

These are relatively small defects, but they become more noticeable against dark arena backgrounds.

---

# 11. Additional quality improvements

I recommend including the following criteria in every future animation review.

### Foot planting

Every grounded animation should maintain convincing contact with the floor. A planted sneaker should remain stationary until Lorena visibly transfers her weight.

### Weight and momentum

Heavy attacks should involve the entire body. The hips, shoulders, supporting foot, and attacking limb should work together.

### Anticipation and recovery

Many current attacks use the same drawing for preparation and recovery. Dedicated recovery poses would make the movements feel more intentional and powerful.

### Secondary motion

Ribbons, costume panels, and hair should respond to movement slightly after the body changes direction.

### Attack readability

Players should be able to recognize the following immediately.

- Which limb is attacking.
- Whether the attack is high or low.
- Which direction the attack is traveling.
- When it becomes dangerous.
- When Lorena has finished attacking.

### Animation transitions

Each movement should be reviewed entering and leaving other movements, particularly:

- Idle into walking.
- Walking into attacks.
- Crouching into kicks.
- Jumping into airborne attacks.
- Airborne attacks into landing.
- Knockdown into wakeup.
- Special attacks into idle.

### Automated quality checks

Additional tests should verify:

- Actual throw displacement and direction.
- Attack artwork alignment with collision areas.
- Consistent planted-foot positions.
- Accidental interior transparency.
- Ground contact during landings.
- Correct pose selection during hit reactions.
- Complete victory animation endings.

---

# 12. Recommended implementation order

I would address the animations in the following order, reviewing each completed movement individually before proceeding.

| Order | Animation or correction | Priority |
|---:|---|---|
| 1 | Establish approved character proportions and color standards | Foundation |
| 2 | Standing Light Punch | Critical |
| 3 | Body Toss | Critical |
| 4 | Forward Medium Kick | Critical |
| 5 | Neutral Jump and sneaker transparency | Critical |
| 6 | Walking forward and backward | High |
| 7 | Crouching light kick | High |
| 8 | Crouching medium kick | High |
| 9 | Crouching heavy kick | High |
| 10 | Standing heavy kick | High |
| 11 | Forward heavy kick | High |
| 12 | Jump heavy kick | High |
| 13 | Forward jump heavy kick | High |
| 14 | Kikouken | High |
| 15 | Hyaku Retsu Kyaku | High |
| 16 | Spinning Bird Kick | High |
| 17 | Hit reactions | High |
| 18 | Knockdown and recovery | High |
| 19 | Victory animation | High |
| 20 | Remaining transitions and artwork polish | Medium |

## Final recommendation

**I would preserve Lorena's existing character design and use her idle artwork as the visual standard.** Her standing medium punch, light kick, medium kick, crouching punch, and blocking drawings are particularly good references for the quality the remaining animations should achieve.

The largest improvement will come from correcting her body-size consistency, synchronizing visible attacks with gameplay contact, and completing the missing transitional movements.

I would also preserve existing attack durations, damage, movement speeds, and gameplay balance wherever possible while improving the artwork and animation timing.

This review is based on frame-by-frame artwork inspection, measured sprite data, collision overlays, reference comparisons, and engine simulations. I did not perform a live full-speed gameplay playtest, so the final judgment on animation smoothness should be confirmed during individual movement reviews.

**All findings are proposals only. No artwork, code, or project files were changed.**
