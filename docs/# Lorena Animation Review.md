# Lorena Animation Review

I reviewed all **44 sprite sheets containing 175 frames**, compared her movements against the supplied Chun-Li reference sheet, inspected the artwork at full resolution, and checked animation timing, hitboxes, character positioning, and transitions.

I also ran all 90 existing Lorena animation and combat tests. They passed, although I identified several problems those tests currently miss.

**No changes were made to the project.**

## Overall assessment

Lorena has a strong character design and a generally good animation foundation. Her biggest weaknesses are inconsistent body proportions between movements, abrupt transitions, and several attacks where the artwork does not accurately communicate what is happening in the game.

| Category             | Rating   | Assessment                                               |
| -------------------- | --------:| -------------------------------------------------------- |
| Character design     | 9/10     | Distinctive and recognizable                             |
| Movement accuracy    | 7/10     | Several attacks need correction                          |
| Size consistency     | 6/10     | Noticeable changes between animations                    |
| Image cleanliness    | 8/10     | Generally clean, with specific transparency defects      |
| Animation smoothness | 6/10     | Too many abrupt pose changes                             |
| Hitbox alignment     | 6/10     | Several important mismatches                             |
| Visual impact        | 7/10     | Strong poses with uneven execution                       |
| **Overall**          | **7/10** | **Good foundation with significant room for refinement** |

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

I recommend using [Idle frame 0](C:/VS_Project/ghetto_blaster/public/assets/animations/lorena/idle.png) as the master reference for all future corrections.

The following measurements are taken from the original 2× artwork.

| Measurement                         | Reference            |
| ----------------------------------- | --------------------:|
| Idle character height               | 325 px               |
| Maximum idle height                 | 341 px               |
| Approximate idle head and bun width | 77 px                |
| Standing block head width           | 75 px                |
| Standing medium punch head width    | 80 px                |
| Walking head width                  | 73 px                |
| Standing ground contact             | Approximately 374 px |

Head measurements are approximate silhouette comparisons. Pose angle and perspective naturally affect them.

I would establish a model sheet covering her head, torso, arm thickness, leg thickness, hands, sneakers, and costume proportions from multiple angles.

## 2.2 Animations requiring size corrections

| Animation            | Problem                                               | Proposed correction                                     |
| -------------------- | ----------------------------------------------------- | ------------------------------------------------------- |
| Walking              | Appears smaller and slightly thinner than idle        | Increase overall body volume and match idle proportions |
| Crouching            | Head and upper body shrink noticeably                 | Preserve standing anatomy while bending the legs        |
| Crouching light kick | Particularly small head, torso, and hands             | Redraw using the crouching punch as a proportion guide  |
| Crouching heavy kick | Undersized body with an unusually long supporting arm | Correct anatomy and redistribute body weight            |
| Heavy kick           | Body becomes noticeably thinner during recovery       | Maintain consistent torso and head dimensions           |
| Kikouken             | Lorena shrinks during the overhead windup             | Normalize her body proportions across all four frames   |
| Forward medium kick  | Final inverted pose appears substantially larger      | Match the preceding rotation drawings                   |
| Jump punch           | Larger upper body than the ordinary jump              | Match the airborne character model                      |
| Forward jump punch   | Head, torso, and folded legs become bulkier           | Match the regular jump's proportions                    |
| Victory              | Body size changes between jumping poses               | Maintain consistent mass throughout the celebration     |

### Most noticeable examples

The crouching light kick's preparation drawing has an approximate head-and-bun width of **51 pixels**, compared with approximately **62 pixels** in her regular crouch and **77 pixels** in idle.

The standing heavy kick's final recovery drawing measures approximately **61 pixels** across the head.

Some reduction is expected from perspective. The differences are large enough to merit individual artwork corrections.

I would avoid applying a blanket resize to every animation. Correcting individual body proportions will produce better results.

---

# 3. Basic movement animations

## 3.1 Idle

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

**Priority — Low**

The existing wall-contact drawing is strong. The palm and shoes are well aligned to the contact edge.

**Proposed improvements**

- Add a compressed wall-contact pose.
- Show the legs extending as Lorena pushes away.
- Improve the transition into the forward somersault.
- Synchronize the dust effect with the visible contact point.

## 3.7 Turning around

**Priority — Medium**

Lorena instantly mirrors when the opponent crosses to her opposite side.

**Proposed changes**

- Add a brief dedicated turnaround drawing.
- Show the hips and shoulders rotating through the direction change.
- Preserve immediate input responsiveness.
- Prevent the turnaround from delaying attacks or movement.

---

# 4. Standing attacks

| Animation           | Priority | Proposed improvements                                                                       |
| ------------------- | -------- | ------------------------------------------------------------------------------------------- |
| Light punch         | Critical | Correct contact pose and hitbox alignment. Add proper retraction. x                         |
| Forward light punch | Medium   | Make the elbow strike more pronounced. Improve shoulder rotation and follow-through. x      |
| Medium punch        | Low      | Preserve the strong extended palm. Add a smoother transition into the lunge and recovery. x |
| Heavy punch         | Medium   | Add anticipation, clearer torso rotation, and a stronger recovery. x                        |
| Forward heavy punch | Medium   | Improve the double-palm extension and create a more powerful weight transfer. x             |
| Light kick          | Low      | Preserve the kick and smooth the transition from guard into the knee lift. x                 |
| Medium kick         | Low      | Maintain the current extension and improve supporting-foot rotation. x                      |
| Heavy kick          | High     | Correct anatomical inconsistencies, supporting-foot orientation, and recovery size. x       |
| Forward medium kick | Critical | Correct attack direction, contact timing, rotation, and landing. x                          |
| Forward heavy kick  | High     | Improve the landing, maintain body size, and smooth the transition back into guard. x       |

### Light kick

**Approved - December 15, 2026.** Lorena shifts her weight onto her supporting leg and lifts her front knee over four ticks. The original horizontal snap stays active on ticks 5-8. She draws the knee back, lowers her sneaker and settles into her idle guard on tick 16.

The move now uses 11 frames. Damage stays at 44, with the same reach, hitbox and chain into Medium kick. [Step through both versions with the supplied reference](../output/lorena-light-kick/review.html), [compare the knee lifts at quarter speed](../output/lorena-light-kick/before-after.gif) or [watch a miss and hits in both directions](../output/lorena-light-kick/gameplay.gif).

### Medium kick

**Approved - December 15, 2026.** Lorena starts with the same lift as Light kick. Her supporting heel turns outward as her knee rises, with the ball of the foot on the floor. She reaches the original high diagonal extension on ticks 8-11, then turns back through the bent-knee pose and settles into guard on tick 24.

The new sequence uses 13 frames. The strike drawing, 75 damage, hitbox and chain into Heavy kick are unchanged. [Compare both versions with the supplied reference](../output/lorena-medium-kick/review.html), [watch the supporting foot at quarter speed](../output/lorena-medium-kick/before-after.gif) or [see a miss and hits in both directions](../output/lorena-medium-kick/gameplay.gif).

### Standing heavy kick

This move deserves particular attention.

The startup drawing shows Lorena folded over, followed immediately by a fully extended high kick. Her costume color, facial appearance, torso shape, and supporting sneaker change noticeably during the attack.

I would add a distinct turning pose and a stronger follow-through, preserving the spinning-back-kick concept.

### Forward medium kick

**Approved - December 15, 2026.** Lorena now takes a short step, raises her knee and drives her heel forward. The two existing contact poses stay active on ticks 13-18. After the strike, she brings her feet together overhead, opens into the split from the reference, then folds forward. She lands on tick 27, bends her knees and returns to her idle guard on tick 30.

The move uses 19 drawings and retains its 80 damage, forward travel and overhead behavior. [Compare the 11- and 19-pose versions with the supplied reference](../output/lorena-forward-medium-kick/review.html) or [watch a miss and both contact poses at quarter speed](../output/lorena-forward-medium-kick/flip-kick.gif).

### Forward heavy kick

**Approved - December 15, 2026.** The game now uses 16 drawings over the original 35 ticks. The dive stays active on ticks 14-19. Lorena lands on tick 25, absorbs the impact, and turns back into her idle guard. [Compare both versions](../output/lorena-forward-heavy-kick/review.html) or [watch at quarter speed](../output/lorena-forward-heavy-kick/before-after.gif).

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

**Ready for review - December 15, 2026.** Lorena draws her near shoulder back, turns into the punch and holds the original extension on ticks 5-8. Her elbow then bends and the fist returns to her sash. She reaches the original guard on tick 15. Her knees and sneakers stay planted throughout the punch. The regular crouch has a wider stance, so the rear sneaker still shifts when entering and leaving the move.

All three punch buttons use the same 11 frames over 16 ticks. Damage stays at 41, with the same hitbox and chain into crouching medium kick. [Step through both versions with the supplied reference](../output/lorena-crouch-punch/review.html), [compare the retraction at quarter speed](../output/lorena-crouch-punch/before-after.gif) or [watch a miss and hits in both directions](../output/lorena-crouch-punch/gameplay.gif).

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

**Ready for review - December 15, 2026.** Lorena lowers both fists and plants them on tick 3 while her knee is still bent. She settles over her hands, extends the low kick on ticks 5–8 and draws the sneaker back under her knee by tick 11. She pushes up on tick 12 and reaches her regular crouching guard on tick 15.

The 12 frames keep the approved proportions from the earlier size correction. Her buns measure 75–79 pixels across, compared with 77 in idle. The original contact pose, low hitbox, 42 damage and 4/4/8 timing are unchanged. [Step through both versions with the supplied reference and hitbox](../output/lorena-crouch-light-kick/5.2/review.html), [compare at quarter speed](../output/lorena-crouch-light-kick/5.2/before-after.gif) or [watch a miss and hits in both directions](../output/lorena-crouch-light-kick/5.2/gameplay.gif).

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

**Ready for review - December 15, 2026.** Lorena keeps her eyes on her opponent as she turns through profile. She plants her left palm on tick 3 and pivots on her folded left leg. Her right sneaker sweeps low on ticks 7-10 with the toe pointing toward the opponent. She bends the knee and draws the foot back under it by tick 16, lifts her hand on tick 18 and reaches her usual crouching guard on tick 21.

The new sheet has 16 frames over the same 22 ticks. The low hitbox, 68 damage, 6/4/12 timing and kick chain are unchanged. [Step through both versions with the supplied reference and hitbox](../output/lorena-crouch-medium-kick/5.3/review.html), [compare at quarter speed](../output/lorena-crouch-medium-kick/5.3/before-after.gif) or [watch a miss and hits in both directions](../output/lorena-crouch-medium-kick/5.3/gameplay.gif).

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

**Ready for review - December 15, 2026.** Lorena plants her right palm on tick 3. Her elbow bends as she shifts her shoulder over the hand and kicks horizontally on ticks 8-12. The sneaker reaches the lower and outer edges of the low hitbox. She folds the leg, lands in a kneel on tick 20, lifts her hand on tick 24 and returns to her usual crouching guard on tick 28.

The 18 frames keep her buns 77 pixels across at 2x, matching idle. The sweep retains its 7/5/18 timing, low hitbox, 88 damage and knockdown. [Step through both versions with the supplied reference and hitbox](../output/lorena-crouch-heavy-kick/5.4/review.html), [compare at quarter speed](../output/lorena-crouch-heavy-kick/5.4/before-after.gif) or [watch a miss and knockdowns in both directions](../output/lorena-crouch-heavy-kick/5.4/gameplay.gif).

---

# 6. Air attacks

| Animation               | Priority | Proposed improvements                                                                     |
| ----------------------- | -------- | ----------------------------------------------------------------------------------------- |
| Jump punch              | Medium   | Normalize body size and improve transition from the jump into the punch.                  |
| Forward jump punch      | Medium   | Reduce apparent body growth, refine folded-leg anatomy, and clean enclosed white pixels.  |
| Jump kick               | Medium   | Improve the transition from the standard tuck into the vertical kick.                     |
| Jump heavy kick         | High     | Replace grounded preparation drawings and improve rotational continuity.                  |
| Forward jump kick       | Medium   | Clarify the leading leg and reduce the appearance of simultaneously punching and kicking. |
| Forward jump heavy kick | High     | Give the second kick a distinct extension, recoil, and directional progression.           |
| Stomp kick              | Medium   | Improve the downward extension, impact compression, and rebound.                          |

### Jump punch

**Ready for review - December 15, 2026.** Lorena starts in the same tuck as neutral jump frame 8, raises her fist, then turns her shoulder into a straight punch. The folded knees follow the supplied jump-punch row. Her fist stays level with the existing air-to-air hit spark. She draws the arm back on ticks 14-19. During the last three ticks she returns to the tuck or unfolds for landing, depending on how far she has descended.

The new sheet has 13 frames over the same 22 ticks. Neutral and backward jumps retain their 5/8/9 timing, 61 damage and overhead hitbox. [Step through both versions with the reference and hitbox](../output/lorena-jump-punch/6/review.html), [compare at quarter speed](../output/lorena-jump-punch/6/before-after.gif) or [watch a miss and air-to-air hits in both directions](../output/lorena-jump-punch/6/gameplay.gif).

### Forward jump punch

**Ready for review - December 15, 2026.** Lorena turns her shoulder into a downward punch while drawing one knee up and letting the other foot trail. The head and torso use the same proportions as Jump Punch. The darker rear leg sits behind the raised shin, with a transparent gap between the folded legs. The hit spark follows the knuckles in both directions.

The new sheet has 15 frames over 22 ticks. Lorena extends on ticks 1-5, holds full reach on 6-13, draws back on 14-18 and tucks on 19-20. She opens into the forward jump’s high guard over the last two ticks. Landing can interrupt the move. Forward momentum, 61 damage and the overhead hitbox are unchanged.

[Step through both versions with the hitbox](../output/lorena-forward-jump-punch/6/review.html), [compare the poses with the supplied reference](../output/lorena-forward-jump-punch/6/comparison.png), [watch at quarter speed](../output/lorena-forward-jump-punch/6/before-after.gif) or [see a miss and two hits in the arena](../output/lorena-forward-jump-punch/6/gameplay.gif).

### Jump kick

**Approved - December 15, 2026.** Lorena starts in neutral jump frame 8. She lifts her knee, swings her heel above her brow and keeps the other leg bent, following the supplied light/medium jump kick row. The gap behind the bent knee is transparent. The hit spark now lands on the raised sneaker in both directions.

The new sheet has 16 frames over the same 24 ticks. Lorena extends on ticks 1-6, holds the kick on 7-14 and folds her leg back on 15-21. On ticks 22-24 she returns to the tuck or opens for landing if she is already descending. Neutral and backward jumps keep their momentum, 74 damage and overhead hitbox.

[Step through both versions with the hitbox](../output/lorena-jump-kick/6/review.html), [compare the poses with the supplied reference](../output/lorena-jump-kick/6/comparison.png), [watch at quarter speed](../output/lorena-jump-kick/6/before-after.gif) or [see a miss and two hits in the arena](../output/lorena-jump-kick/6/gameplay.gif).

### Jump heavy kick

**Approved - December 16, 2026.** Lorena opens from her usual airborne tuck with both feet free. She extends one leg, leans back into the diagonal kick and draws her feet together overhead. The backward roll follows the supplied Jump H. Kick row and uses six drawings from her backward jump.

The full move uses 21 drawings over 28 ticks. The heel sweeps upward on ticks 7-16 and the spark follows the sneaker. Lorena rolls through the inversion and folds her knees on ticks 17-26. She returns to the tuck or opens for landing on ticks 27-28. Neutral and backward jumps keep the same momentum, overhead hitbox and 98 damage.

For late kicks, the recovery now fits the remaining airtime. With 8-11 recovery ticks available, Lorena shortens the roll and reaches down with both feet. With 1-7 ticks, she draws the kicking leg back instead of starting an inversion. Touchdown still interrupts the attack immediately, even during the strike. [Compare the landings at the apex and on descent](../output/lorena-jump-heavy-kick/6/landings.gif).

[Step through both versions with the hitbox](../output/lorena-jump-heavy-kick/6/review.html), [compare the poses with the supplied reference](../output/lorena-jump-heavy-kick/6/comparison.png), [watch at quarter speed](../output/lorena-jump-heavy-kick/6/before-after.gif) or [see a miss and two hits in the arena](../output/lorena-jump-heavy-kick/6/gameplay.gif).

### Forward jump kick

**Approved - December 16, 2026.** Lorena raises her guard and extends one sneaker forward and down. The gold-trimmed front panel hangs from the sash, behind the folded right shin. The right toe points slightly down. The three strike poses use the original painted lower body from Forward Jump Kick. The windup and recoil have redrawn leg contours and separate ankle poses. On ticks 6-17 the spark follows the lead sneaker. She pulls the knee back on tick 18, returns to the tuck on tick 23 and opens into forward jump guard.

The 15 drawings preserve the 5 startup, 12 active and 10 recovery ticks, forward momentum, overhead hitbox and 78 damage. Landing still ends a late attack immediately.

[Step through both versions with the hitbox](../output/lorena-forward-jump-kick/6/review.html), [compare the poses with the supplied reference](../output/lorena-forward-jump-kick/6/comparison.png), [watch at quarter speed](../output/lorena-forward-jump-kick/6/before-after.gif) or [see a miss and two hits in the arena](../output/lorena-forward-jump-kick/6/gameplay.gif).

### Forward jump heavy kick

**Approved - December 16, 2026.** Lorena lifts her heel above her head on ticks 7-10. She draws that leg back and switches legs on ticks 11-13, following the supplied Forward Jump H. Kick row. The other sneaker reaches farther forward on a lower diagonal on ticks 14-18. She pulls both knees in on ticks 19-22, tucks and opens into forward jump guard.

The 21 frames keep the original 6 startup, 12 active and 8 recovery ticks, forward momentum and overhead hitbox. Either leg can land the single 96-damage hit. The spark follows the leading sneaker and freezes with the pose on contact. Touchdown still ends a late kick.

[Step through both versions with the hitbox](../output/lorena-forward-jump-heavy-kick/6/review.html), [compare the poses with the supplied reference](../output/lorena-forward-jump-heavy-kick/6/comparison.png), [watch at quarter speed](../output/lorena-forward-jump-heavy-kick/6/before-after.gif) or [see a miss and one hit with each leg on separate jumps](../output/lorena-forward-jump-heavy-kick/6/gameplay.gif).

### Stomp kick

**Approved - December 16, 2026.** Lorena unfolds from the tuck and drives her heel down with the toe raised. On a hit or standing block, she bends over the planted heel. The spark stays on the sneaker during the impact pause. As she rebounds, she draws the knee up and tucks both feet beneath her. On a miss, she holds the extension through tick 16 and retracts without bouncing.

The 17 drawings keep the original 5 startup, 11 active and 8 recovery ticks, overhead hitbox and 56 damage. A standing block still takes no damage. Lorena can chain another stomp after the bounce. Landing still interrupts a late kick.

[Step through a hit, a block or a miss with the hitbox](../output/lorena-stomp-kick/6/review.html), [compare the poses with the supplied reference](../output/lorena-stomp-kick/6/comparison.png), [watch the impact at quarter speed](../output/lorena-stomp-kick/6/before-after.gif) or [see all three outcomes in the arena](../output/lorena-stomp-kick/6/gameplay.gif).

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

**Approved - December 16, 2026.** Lorena gathers pink energy between her hands, lifts her knee and arches back. She swings both arms overhead, sets her foot down and drives both palms forward. The orb leaves her hands on tick 13 at the original launch point. Her elbows bend on tick 16, her hands close on tick 21 and she settles into the first idle drawing on tick 33.

The 19 drawings keep the original 12 startup, 1 active and 22 recovery ticks. All three punch strengths keep their speed and range, 78 damage on hit and 14 on block. The supporting sole stays within 1.5 pixels of its target in the 2x sheet. Checked the inspector and both facing directions in the arena.

[Step through the move and toggle the orb](../output/lorena-kikouken/7.1/review.html), [compare the four key poses with the supplied reference](../output/lorena-kikouken/7.1/comparison.png), [watch the old and new versions at quarter speed](../output/lorena-kikouken/7.1/before-after.gif) or [see all three strengths in the arena](../output/lorena-kikouken/7.1/gameplay.gif).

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

**Ready for review — December 16, 2026.** The revised 16 drawings keep the full shin and sneaker visible. Pink and gold trails follow each extension. Lorena plants her supporting shoe through the flurry, folds her knee and steps back into idle. The light, medium and heavy versions retain their 4, 5 and 6 hits and their original durations of 47, 50 and 52 ticks before hit pauses.

[Step through all three strengths alongside the original and the supplied Chun-Li reference](../output/lorena-lightning-kicks/7.2/review.html), [watch the quarter-speed comparison](../output/lorena-lightning-kicks/7.2/before-after.gif) or [see the arena playback](../output/lorena-lightning-kicks/7.2/gameplay.gif).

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

**Ready for review — December 16, 2026.** Lorena opens her legs into a V as she pushes off her hands. Eight views carry the spin through both full splits. She closes her legs, catches herself on her palms, flips upright and bends her knees before settling into idle.

The spin sits lower so the legs can meet a crouching guard. The attack now reaches about 123 game units on either side, up from 84 ahead and 56 behind. Only the full splits can hit. After the last hit Lorena slows the final half-turn. Light, medium and heavy retain 3, 4 and 5 hits over 49, 65 and 73 ticks before impact pauses. Damage, chip, glide speed and final knockdown are unchanged.

[Step through all three strengths and toggle the range overlay](../output/lorena-spinning-bird-kick/7.3/review.html), [compare the rotation and reach with the supplied reference](../output/lorena-spinning-bird-kick/7.3/comparison.png), [watch both versions at quarter speed](../output/lorena-spinning-bird-kick/7.3/before-after.gif) or [see all three strengths in the arena](../output/lorena-spinning-bird-kick/7.3/gameplay.gif).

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

**Ready for review — December 16, 2026.** On each blocked hit, Lorena tucks her chin, raises her shoulders and draws her elbows in. Her ribbons trail as she eases back into the original guard. Both stances keep the original lower body and planted shoes throughout.

The recoil holds through the impact pause and the first tick afterward. Two ticks of release lead back to the original guard, which stays in place until the next hit or the end of blockstun. Guard rules, hurtboxes, chip damage and recovery timing are unchanged.

[Step through the standing block, crouching block and five consecutive kicks](../output/lorena-block/8.1/review.html), [compare both guards with the supplied Chun-Li poses](../output/lorena-block/8.1/comparison.png), [watch the recoil at quarter speed](../output/lorena-block/8.1/before-after.gif) or [see all three exchanges in the arena](../output/lorena-block/8.1/gameplay.gif).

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

**Ready for review — December 17, 2026.** Lorena now rocks back on head hits, folds forward on body hits and stays on one knee through crouching hits. The nine drawings keep the feet planted. Light hits skip the deepest recoil. Heavy hits use all three drawings. The return to guard follows the remaining hitstun.

For standing hits, the center of the overlap between the attack and Lorena’s hurtbox determines the reaction. The top 15% counts as a head hit. Crouching takes priority, including during interrupted crouching attacks and consecutive strikes. Holding Down keeps her low after recovery. Releasing it lets her rise while movement and guard are available.

[Step through all six exchanges](../output/lorena-hit-reactions/8.2/review.html), [compare the drawings with the supplied Chun-Li poses](../output/lorena-hit-reactions/8.2/comparison.png), [watch the before-and-after loop](../output/lorena-hit-reactions/8.2/before-after.gif) or [see the hits in the arena](../output/lorena-hit-reactions/8.2/gameplay.gif).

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

**Ready for review — December 17, 2026.** Lorena stays tucked during an ordinary fall. A knockout sends her back with both legs extended. She opens into the descent for up to four ticks before touchdown. Her back hits the floor on the same tick as the dust, shake and landing sound.

Impact, rebound and settling take 3, 2 and 3 ticks. A KO adds two ticks to each pose and a second puff of dust at the shoulders. The final pose keeps her hips and heel on the floor. The reference repeats the extended KO pose after impact. Lorena keeps the rebound low as her legs come down.

Grounded knockdowns now use the attack’s launch velocity. This changes travel and delays wakeup by the flight time on hits that previously kept Lorena in place. The 32 grounded ticks and the wakeup sequence are unchanged.

[Step through the midair hit, sweep and KO](../output/lorena-knockdown/8.3/review.html), [compare the supplied Chun-Li poses](../output/lorena-knockdown/8.3/comparison.png), [watch the before-and-after loop](../output/lorena-knockdown/8.3/before-after.gif) or [see the landings in the arena](../output/lorena-knockdown/8.3/gameplay.gif).

## 8.4 Wakeup

**Priority — Medium**

The existing seated recovery transitions directly into a guarded kneeling pose.

**Proposed changes**

- Add an intermediate drawing showing Lorena bringing her legs underneath her.
- Show the supporting hand pushing against the ground.
- Preserve body proportions while standing.
- Finish in a pose that transitions naturally into either idle or crouching.

**Ready for review — December 17, 2026.** Lorena braces on her arm, sits up, draws her foot in and folds her shin underneath her. She presses her palm into the floor to lift her hips, then brings her hand back to guard. The six drawings last 3, 2, 2, 3, 3 and 2 ticks. Wakeup still lasts 15 ticks, with 14 ticks of invulnerability.

The final drawing matches both exits. Holding Down keeps Lorena on one knee. With neutral input she rises through the six existing crouch poses. Movement, guard and attacks are available as soon as the rise begins.

[Step through both exits](../output/lorena-wakeup/8.4/review.html), [compare the supplied Chun-Li poses](../output/lorena-wakeup/8.4/comparison.png), [watch the before-and-after loop](../output/lorena-wakeup/8.4/before-after.gif) or [see both recoveries in the arena](../output/lorena-wakeup/8.4/gameplay.gif).

## 8.5 Defeat and time over

**Priority — Medium**

Lorena's current time-over animation goes from a suspended falling pose directly into the flat knockdown drawing.

The supplied reference uses a separate disappointed standing pose for time-over defeat.

**Proposed changes**

- Create a dedicated time-over reaction.
- Have Lorena lower her head and shoulders.
- Reserve the flat knockdown pose for physical defeat.
- Add a visibly exhausted or disappointed expression.

**Ready for review — December 17, 2026.** Lorena releases her guard, exhales, lowers her gaze and closes her eyes as her head tips to one side. The supplied Chun-Li sheet shows a single standing time-over pose. Lorena takes 5, 8 and 7 ticks to settle into her own version of it, then holds it through the result.

Time losses and draws use this reaction. If time runs out in the air, she finishes her jump and plays the five landing drawings first. The result banner sits low enough to see her face. Physical knockouts still end with her on the floor.

[Step through the reaction](../output/lorena-time-over/8.5/review.html), [compare the supplied Chun-Li pose](../output/lorena-time-over/8.5/comparison.png), [watch the before-and-after loop](../output/lorena-time-over/8.5/before-after.gif) or [see both timeouts in the arena](../output/lorena-time-over/8.5/gameplay.gif).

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

**Ready for review — December 17, 2026.** Lorena holds her original salute, blinks as she lowers her hands, then looks toward her opponent before turning her shoulders and stepping out. Her ribbons trail the turn. She plants her lead foot on the “Fight!” cue at tick 58 and raises her fists. The banners sit above her face throughout the introduction.

The eight drawings lead into the regular idle animation at tick 68. She completes one bounce before controls unlock at tick 96. The supplied Chun-Li sheet shows the salute and standing poses under Victory 1 and the guard under Idle. The transition and timing are specific to Lorena.

[Step through the introduction](../output/lorena-intro/9.1/review.html), [compare the supplied poses](../output/lorena-intro/9.1/comparison.png), [watch both versions at half speed](../output/lorena-intro/9.1/before-after.gif) or [see the arena at game speed](../output/lorena-intro/9.1/gameplay.gif).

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

**Ready for review — December 17, 2026.** Lorena now lands both jumps, bends her knees to absorb the impact, then stands and brings her hands together. Her ribbons lift on landing. Her shoes stay planted while she breathes and blinks in the salute. The victory banners sit beside her so both landings remain visible.

Round wins, match wins and the results replay share the same 18 drawings. Counting from the start of the celebration after hitstop, her feet touch down at ticks 30 and 57. She salutes at tick 70 and begins a two-second breathing cycle at tick 72. If she wins in midair, she finishes her current jump first. A late landing can delay the next round until the first 15 ticks of the hold have played.

The supplied Chun-Li sheet shows the jump under Victory 2 and the salute under Victory 1. The landing, transition and timing were designed for Lorena. All 45 frames across the four clips matched the inspector and both gameplay facings.

[Step through the victory](../output/lorena-victory/9.2/review.html), [compare the supplied poses](../output/lorena-victory/9.2/comparison.png) or [watch both versions at half speed](../output/lorena-victory/9.2/before-after.gif). Game-speed previews cover the [round win](../output/lorena-victory/9.2/gameplay.gif), [match win](../output/lorena-victory/9.2/match.gif) and [results replay](../output/lorena-victory/9.2/results.gif).

---

# 10. Artwork cleanliness and character identity

These corrections should be applied across the entire animation collection.

| Area         | Proposed improvement                                                           |
| ------------ | ------------------------------------------------------------------------------ |
| Face         | Maintain consistent eye size, jawline, nose, and apparent age.                 |
| Hair         | Standardize bun size, placement, highlights, and hair volume.                  |
| Ribbons      | Maintain consistent length, attachment points, and trailing direction.         |
| Skin         | Normalize skin color and shading, especially during heavy kicks and specials.  |
| Pink costume | Maintain the approved rose-pink color across all movements.                    |
| Gold trim    | Standardize line thickness and placement.                                      |
| Waist sash   | Preserve consistent width and wrapping direction.                              |
| Wrist cuffs  | Maintain cuff thickness, gold studs, and spike shapes.                         |
| Hands        | Correct unusually small hands, merged fingers, and ambiguous fist shapes.      |
| Leggings     | Maintain consistent charcoal coloring and anatomical thickness.                |
| Sneakers     | Preserve high-top construction, white surfaces, sole thickness, and laces.     |
| Outlines     | Normalize dark outline thickness and remove inconsistent soft edges.           |
| Transparency | Remove leftover white background fragments and repair missing interior pixels. |

### Specific cleanup locations

I identified small white background remnants in several enclosed areas.

- Neutral jump apex, beneath the fists.
- Forward jump punch, between the folded legs.
- Jump kick, behind the bent knee.
- Forward heavy kick, between the legs and costume panel.
- Certain reused airborne kick drawings.

These are relatively small defects, but they become more noticeable against dark arena backgrounds.

**Ready for review — December 17, 2026.** I checked all 620 cells in the 49 sheets Lorena uses in the game. The current jump apex, folded legs, bent knee and forward kick already have clear gaps where the earlier sheets showed white patches. The sneakers stay opaque in the shared tuck.

The new artwork closes a gap in the gold sash during Crouching Medium Kick (frames 2, 3, 11 and 12) and a narrow break in the leggings beside the front panel during Forward Heavy Kick (frame 0). The smaller opening between the two legs stays clear.

Across 30 sheets, 302 cells received color or detail corrections. I used [Idle 0](LORENA_MODEL.md) to match the rose fabric, skin, charcoal leggings and white high-tops. The shared Light Punch and Heavy Punch windup needed a separate skin adjustment. Kikouken retains its pink light. The poses, proportions, timing and collision areas are unchanged. All 647 frames, including reversed and shared clips, matched the inspector and both gameplay facings without clipping.

[Compare all 49 sheets](../output/lorena-artwork/10/review.html), [inspect the seams and palette](../output/lorena-artwork/10/comparison.png) or [watch the before-and-after loop](../output/lorena-artwork/10/before-after.gif). The viewer opens on frame 11 of Crouching Medium Kick. Click either pose to switch between the detail and the full drawing.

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

| Order | Animation or correction                                      | Priority   |
| -----:| ------------------------------------------------------------ | ---------- |
| 1     | Establish approved character proportions and color standards | Foundation |
| 2     | Standing Light Punch                                         | Critical   |
| 3     | Body Toss                                                    | Critical   |
| 4     | Forward Medium Kick                                          | Critical   |
| 5     | Neutral Jump and sneaker transparency                        | Critical   |
| 6     | Walking forward and backward                                 | High       |
| 7     | Crouching light kick                                         | High       |
| 8     | Crouching medium kick                                        | High       |
| 9     | Crouching heavy kick                                         | High       |
| 10    | Standing heavy kick                                          | High       |
| 11    | Forward heavy kick                                           | High       |
| 12    | Jump heavy kick                                              | High       |
| 13    | Forward jump heavy kick                                      | High       |
| 14    | Kikouken                                                     | High       |
| 15    | Hyaku Retsu Kyaku                                            | High       |
| 16    | Spinning Bird Kick                                           | High       |
| 17    | Hit reactions                                                | High       |
| 18    | Knockdown and recovery                                       | High       |
| 19    | Victory animation                                            | High       |
| 20    | Remaining transitions and artwork polish                     | Medium     |

## Final recommendation

**I would preserve Lorena's existing character design and use her idle artwork as the visual standard.** Her standing medium punch, light kick, medium kick, crouching punch, and blocking drawings are particularly good references for the quality the remaining animations should achieve.

The largest improvement will come from correcting her body-size consistency, synchronizing visible attacks with gameplay contact, and completing the missing transitional movements.

I would also preserve existing attack durations, damage, movement speeds, and gameplay balance wherever possible while improving the artwork and animation timing.

This review is based on frame-by-frame artwork inspection, measured sprite data, collision overlays, reference comparisons, and engine simulations. I did not perform a live full-speed gameplay playtest, so the final judgment on animation smoothness should be confirmed during individual movement reviews.

**All findings are proposals only. No artwork, code, or project files were changed.**
