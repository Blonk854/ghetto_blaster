# Dangerous Damian painted sprite plan

**64 animation IDs approved · Double Russian Suplex artwork approved**

Review one move at a time. Only mark a box after the in-game comparison is approved.

Use the supplied [Zangief sheet](file:///C:/Users/s_sme/Documents/Zangief.png) for pose order, weight shifts and points of contact. Use [Damian's approved model](DAMIAN_MODEL.md) and [portrait](../public/assets/aistudio/Damian_6334dde1.png) for every drawing. The sheet gives no frame durations. Keep current combat timing, inputs and balance unless a gameplay change is approved.

## Double Russian Suplex artwork approved

[Seventeen poses side by side](../output/damian-double-russian-suplex/comparison.png) · [Quarter-speed comparison](../output/damian-double-russian-suplex/damian-vs-zangief.gif) · [Staged arena preview](../output/damian-double-russian-suplex/arena.gif) · [Both throws](../output/damian-double-russian-suplex/checks.png)

- [x] Damian’s **Specials & Defense → doubleRussianSuplex** artwork approved.

The [painted strip](../public/assets/animations/damian/double-russian-suplex.png) follows the [seventeen Double Russian Suplex poses](../output/damian-double-russian-suplex/reference.png). Frames 3–9 use seven new drawings for the pivot, scoop, lift, arch, bridge, roll and handstand. Frames 11–14 repeat the scoop, arch, roll and handstand, with the second arch and roll raised by 96 and 120 pixels. The remaining six frames reuse existing paintings. Each 480 × 544 cell has a (240, 512) pivot. See the [generation notes](../public/assets/animations/damian/double-russian-suplex.generation.json).

The [comparison](../output/damian-double-russian-suplex/review.mjs) checks both facings and the inspector. The [arena preview](../output/damian-double-russian-suplex/pair.mjs) stages Big Soy’s reactions and uses a proposed 75-tick sequence followed by Damian’s existing landing. The [live Double Russian Suplex](DAMIAN_GAMEPLAY_PLAN.md#double-russian-suplex-gameplay-review) uses a half-circle forward + O and holds the reach seven ticks longer. It has gameplay approval.

## Aerial Shoulder Toss artwork approved

[Three poses side by side](../output/damian-aerial-shoulder-toss/comparison.png) · [Quarter-speed comparison](../output/damian-aerial-shoulder-toss/damian-vs-zangief.gif) · [Staged arena preview](../output/damian-aerial-shoulder-toss/arena.gif) · [Catch, release and landing](../output/damian-aerial-shoulder-toss/checks.png)

- [x] Damian’s **Specials & Defense → aerialShoulderToss** artwork approved.

The [painted strip](../public/assets/animations/damian/aerial-shoulder-toss.png) follows the [three Aerial Shoulder Toss poses](../output/damian-aerial-shoulder-toss/reference.png). The catch mirrors the seventh Atomic Drop drawing. The two new poses show Damian raising his grip to shoulder height, then swinging it overhead. All three cells share the 512 × 512 dimensions and (256, 480) pivot of Atomic Drop. See the [generation notes](../public/assets/animations/damian/aerial-shoulder-toss.generation.json).

The [comparison](../output/damian-aerial-shoulder-toss/review.mjs) checks both facings and the inspector. The proposed holds are 5, 5 and 7 ticks. The [arena preview](../output/damian-aerial-shoulder-toss/pair.mjs) stages the catch, release and Big Soy’s fall using Damian’s existing jump and landing. The [live Aerial Shoulder Toss](DAMIAN_GAMEPLAY_PLAN.md#aerial-shoulder-toss-gameplay-review) uses toward + K in the air near a jumping opponent. It has gameplay approval.

## Grounder artwork approved

[Two poses side by side](../output/damian-grounder/comparison.png) · [Quarter-speed comparison](../output/damian-grounder/damian-vs-zangief.gif) · [Staged arena preview](../output/damian-grounder/arena.gif) · [Throw and landing](../output/damian-grounder/checks.png)

- [x] Damian’s **Specials & Defense → grounder** artwork approved.

The [painted strip](../public/assets/animations/damian/grounder.png) follows the [two Grounder poses](../output/damian-grounder/reference.png). Damian winds up with one arm across his chest and the other supporting the opponent, then turns into a deep squat and drives his hand down. Both 512 × 512 cells use the Atomic Drop pivot at (256, 480). See the [generation notes](../public/assets/animations/damian/grounder.generation.json).

The [comparison](../output/damian-grounder/review.mjs) checks the inspector and both facings. The proposed holds are 8 ticks for the windup and 12 for the slam. The [arena preview](../output/damian-grounder/pair.mjs) stages Big Soy’s trip over Damian’s shoulder and uses Damian’s existing crouch recovery. The [live Grounder](DAMIAN_GAMEPLAY_PLAN.md#grounder-gameplay-review) uses toward + I up close. It mirrors the windup and slams the opponent down on the same side. It has gameplay approval.

## Atomic Drop artwork approved

[Twelve poses side by side](../output/damian-atomic-drop/comparison.png) · [Quarter-speed comparison](../output/damian-atomic-drop/damian-vs-zangief.gif) · [Staged arena preview](../output/damian-atomic-drop/arena.gif) · [Contact and landing](../output/damian-atomic-drop/checks.png)

- [x] Damian’s **Specials & Defense → atomicDrop** artwork approved.

The [painted strip](../public/assets/animations/damian/atomic-drop.png) follows the [twelve Atomic Drop poses](../output/damian-atomic-drop/reference.png). The first five use the Spinning Piledriver opening and Suplex lift. Poses 6–9 are new drawings of Damian bracing with his hands high, launching forward, tucking and diving. He plants his hands, rebounds and recovers using the end of Jumping Light Kick, the first Siberian Splash pose and the last Neutral Jump pose. All cells use the Spinning Piledriver dimensions of 512 × 512 and pivot at (256, 480). See the [generation notes](../public/assets/animations/damian/atomic-drop.generation.json).

The [comparison](../output/damian-atomic-drop/review.mjs) checks both facings and the inspector. The proposed holds are 6, 5, 4, 6, 5, 5, 4, 4, 4, 6, 4 and 5 ticks. The [arena preview](../output/damian-atomic-drop/pair.mjs) stages the forward travel and Big Soy’s fall, then uses Damian’s existing landing. The [live Atomic Drop](DAMIAN_GAMEPLAY_PLAN.md#atomic-drop-gameplay-review) uses a half-circle forward + U or I with the same holds. It has gameplay approval.

## Chest Grab artwork approved

[Two poses side by side](../output/damian-chest-grab/comparison.png) · [Quarter-speed comparison](../output/damian-chest-grab/damian-vs-zangief.gif) · [Staged arena preview](../output/damian-chest-grab/arena.gif) · [Both facings](../output/damian-chest-grab/checks.png)

- [x] Damian’s **Specials & Defense → chestGrab** artwork approved.

The [two painted poses](../public/assets/animations/damian/chest-grab.png) follow the [Chest Grab reference](../output/damian-chest-grab/reference.png). Damian kneels, hooks his fingers at the collar, then drives his shoulder forward and presses into the chest. His knee and feet stay planted. The 448 × 448 cells share the Dockside Slam pivot at (192, 416). See the [generation notes](../public/assets/animations/damian/chest-grab.generation.json).

The [comparison](../output/damian-chest-grab/review.mjs) checks the inspector and both facings. The proposed timing gives the grip 8 ticks and the press 12 ticks. The [arena preview](../output/damian-chest-grab/pair.mjs) uses Damian’s existing crouch for the entry and release and stages Big Soy’s recoil. The [live Chest Grab](DAMIAN_GAMEPLAY_PLAN.md#chest-grab-gameplay-review) uses back + K up close and ends with a drop. It has gameplay approval.

## Face Grab artwork approved

[Two poses side by side](../output/damian-face-grab/comparison.png) · [Quarter-speed comparison](../output/damian-face-grab/damian-vs-zangief.gif) · [Staged arena preview](../output/damian-face-grab/arena.gif) · [Both facings](../output/damian-face-grab/checks.png)

- [x] Damian’s **Specials & Defense → faceGrab** artwork approved.

The [two painted poses](../public/assets/animations/damian/face-grab.png) follow the [Face Grab reference](../output/damian-face-grab/reference.png). Damian reaches at eye level, then raises his elbow and curls his fingers over the forehead. Both feet stay planted. The 448 × 448 cells share the Dockside Slam pivot at (192, 416). See the [generation notes](../public/assets/animations/damian/face-grab.generation.json).

The [comparison](../output/damian-face-grab/review.mjs) checks the inspector and both facings. The proposed timing gives the reach 8 ticks and the clamp 12 ticks. The [arena preview](../output/damian-face-grab/pair.mjs) stages a slight lift and release with Big Soy. The [live Face Grab](DAMIAN_GAMEPLAY_PLAN.md#face-grab-gameplay-review) uses toward + K up close and repeats the reach as a shove. It has gameplay approval.

## Suplex artwork approved

[Seven poses side by side](../output/damian-suplex/comparison.png) · [Quarter-speed comparison](../output/damian-suplex/damian-vs-zangief.gif) · [Staged arena preview](../output/damian-suplex/arena.gif) · [Throw and landing](../output/damian-suplex/checks.png)

- [x] Damian’s **Specials & Defense → suplex** artwork approved.

The [painted strip](../public/assets/animations/damian/suplex.png) follows the [seven Suplex poses](../output/damian-suplex/reference.png). Damian starts with the reach and scoop from Dockside Slam, then lifts, arches back on one leg and throws his opponent overhead. The last two drawings reuse the kneeling recovery from Knockdown. The 512 × 512 cells share the Spinning Piledriver pivot at (256, 480). See the [generation notes](../public/assets/animations/damian/suplex.generation.json).

The [comparison](../output/damian-suplex/review.mjs) checks both facings and the inspector. The proposed holds are 6, 6, 5, 4, 6, 7 and 6 ticks. The [arena preview with Big Soy](../output/damian-suplex/pair.mjs) stages the backward travel, grip, release and turn after recovery. The [live Suplex](DAMIAN_GAMEPLAY_PLAN.md#suplex-gameplay-review) uses back + L up close and has gameplay approval.

## Bite Grab artwork approved

[Three poses side by side](../output/damian-bite-grab/comparison.png) · [Quarter-speed comparison](../output/damian-bite-grab/damian-vs-zangief.gif) · [Staged arena preview](../output/damian-bite-grab/arena.gif) · [Both facings](../output/damian-bite-grab/checks.png)

- [x] Damian’s **Specials & Defense → biteGrab** artwork approved.

The [painted strip](../public/assets/animations/damian/bite-grab.png) follows the [three Bite Grab poses](../output/damian-bite-grab/reference.png). Damian starts with the approved Dockside Slam reach, draws his hands in and opens his jaw, then snaps his head forward to bite. All three 448 × 448 cells use the same pivot at (192, 416). See the [generation notes](../public/assets/animations/damian/bite-grab.generation.json).

The inspector plays each pose once for 10, 8 and 10 ticks respectively. The [comparison](../output/damian-bite-grab/review.mjs) and [arena preview with Big Soy](../output/damian-bite-grab/pair.mjs) repeat the last two poses for three bites total. The timing, opponent positioning and release are staged for review. The [live Bite Grab](DAMIAN_GAMEPLAY_PLAN.md#bite-grab-gameplay-review) uses toward + L up close and has gameplay approval.

## Knee Drop artwork approved

[Side-by-side pose](../output/damian-knee-drop/comparison.png) · [Staged jump at one-quarter speed](../output/damian-knee-drop/damian-vs-zangief.gif) · [Arena preview](../output/damian-knee-drop/arena.gif) · [Both facings](../output/damian-knee-drop/checks.png)

- [x] Damian’s **Crouch & Air → kneeDrop** artwork approved.

Damian’s [painted sprite](../public/assets/animations/damian/knee-drop.png) follows the single [Knee Drop pose](../output/damian-knee-drop/reference.png). He spreads his elbows, folds both feet back and drops one knee below the other. The 416 × 432 cell shares the jump pivot at (192, 400). See the [generation notes](../public/assets/animations/damian/knee-drop.generation.json).

The [review script](../output/damian-knee-drop/review.mjs) checks the inspector and both game facings. The comparison uses each fighter’s existing rise and apex drawings. For the preview, Damian holds the knee drop for the final 14 airborne ticks (0.23 seconds) before his usual landing. The [live Knee Drop](DAMIAN_GAMEPLAY_PLAN.md#knee-drop-gameplay-review) uses down + O while descending and has gameplay approval.

## Jump Headbutt artwork approved

[Side-by-side pose](../output/damian-jump-headbutt/comparison.png) · [Staged jump at one-quarter speed](../output/damian-jump-headbutt/damian-vs-zangief.gif) · [Arena preview](../output/damian-jump-headbutt/arena.gif) · [Both facings](../output/damian-jump-headbutt/checks.png)

- [x] Damian’s **Crouch & Air → jumpHeadbutt** artwork approved.

The [painted sprite](../public/assets/animations/damian/jump-headbutt.png) follows the single [Jump Headbutt pose](../output/damian-jump-headbutt/reference.png). Damian leads with his forehead, tucks his chin and keeps both fists near his waist. The 416 × 432 cell shares the jump pivot at (192, 400). See the [generation notes](../public/assets/animations/damian/jump-headbutt.generation.json).

The [review script](../output/damian-jump-headbutt/review.mjs) checks the inspector and both game facings. The staged comparison uses each fighter’s existing rise and descent drawings around the new pose. The arena preview holds the headbutt for 12 ticks (0.2 seconds) near the apex of Damian’s forward jump and keeps his usual landing. The [live Jump Headbutt](DAMIAN_GAMEPLAY_PLAN.md#jump-headbutt-gameplay-review) uses down + K during any jump and has gameplay approval.

## Siberian Splash artwork approved

[Side-by-side comparison at one-quarter speed](../output/damian-siberian-splash/damian-vs-zangief.gif) · [Both poses](../output/damian-siberian-splash/sequence.png) · [Arena preview](../output/damian-siberian-splash/arena.gif) · [Both facings](../output/damian-siberian-splash/checks.png)

- [x] Damian’s **Crouch & Air → siberianSplash**.

The [Siberian Splash row](../output/damian-siberian-splash/reference.png) opens with the same windup as Forward Jump H. Punch. The [painted sheet](../public/assets/animations/damian/siberian-splash.png) reuses Damian’s approved windup and adds a chest-first dive with raised fists and trailing feet. Both cells measure 576 × 432 and share the forward punch pivot at (256, 400). See the [generation notes](../public/assets/animations/damian/siberian-splash.generation.json).

The [review script](../output/damian-siberian-splash/review.mjs) verifies the shared opening, inspector and both game facings. The [live Siberian Splash](DAMIAN_GAMEPLAY_PLAN.md#siberian-splash-gameplay-review) uses down + L during any jump. The windup lasts five ticks and the dive can hit once from either side over the next seventeen ticks. Gameplay approved.

## Forward Jumping Heavy Punch artwork approved

[Side-by-side comparison at one-quarter speed](../output/damian-forward-jumping-heavy-punch/damian-vs-zangief.gif) · [Three poses](../output/damian-forward-jumping-heavy-punch/sequence.png) · [Arena preview](../output/damian-forward-jumping-heavy-punch/arena.gif) · [Both facings](../output/damian-forward-jumping-heavy-punch/checks.png)

- [x] Damian’s **Crouch & Air → forwardAirAttack1H**.

The [painted sheet](../public/assets/animations/damian/forward-jumping-heavy-punch.png) follows the three [Forward Jump H. Punch poses](../output/damian-forward-jumping-heavy-punch/reference.png). Damian pulls his fist back, rotates his shoulder into a horizontal punch and returns to the first drawing. The first and third poses match exactly on both sheets. The 576 × 432 cells use a pivot at (256, 400) to leave space for the trailing feet and extended fist. See the [generation notes](../public/assets/animations/damian/forward-jumping-heavy-punch.generation.json).

The [review script](../output/damian-forward-jumping-heavy-punch/review.mjs) checks the inspector and both game facings. The arena preview uses the existing forward jump and substitutes the new artwork during Jumping Fist’s five ticks of windup, eight of extension and nine of recovery. The normal descent and landing follow. The [live Forward Jumping Heavy Punch](DAMIAN_GAMEPLAY_PLAN.md#forward-jumping-heavy-punch-gameplay-review) uses L during a forward jump and has gameplay approval.

## Forward Heavy Kick artwork approved

[Side-by-side comparison at one-quarter speed](../output/damian-forward-heavy-kick/damian-vs-zangief.gif) · [Six poses](../output/damian-forward-heavy-kick/sequence.png) · [Arena preview](../output/damian-forward-heavy-kick/arena.gif) · [Both facings](../output/damian-forward-heavy-kick/checks.png)

- [x] Damian’s **Standing Attacks → forwardAttack2H**.

The [painted sheet](../public/assets/animations/damian/forward-heavy-kick.png) follows the six [Forward H. Kick poses](../output/damian-forward-heavy-kick/reference.png). Poses 1, 3 and 6 reuse the second forward walk drawing, first jumping heavy kick drawing and full crouch. The knee lift sits 36 atlas pixels higher to match the reference. Poses 2, 4 and 5 are the newly painted pivot, high kick and airborne tuck. Each 512 × 512 cell uses a floor pivot at (256, 480). See the [generation notes](../public/assets/animations/damian/forward-heavy-kick.generation.json).

The preview uses the standing heavy kick’s 40 ticks at 60 Hz. The first four drawings each hold for five ticks, followed by six ticks for the tuck and fourteen for the landing. The [review script](../output/damian-forward-heavy-kick/review.mjs) checks the reused drawings, inspector and both game facings. The [live Forward Heavy Kick](DAMIAN_GAMEPLAY_PLAN.md#forward-heavy-kick-gameplay-review) uses toward + O, advances up to 112 pixels and knocks down through low guard. Gameplay approved.

## Forward Light Kick artwork approved

[Side-by-side comparison at one-sixth speed](../output/damian-forward-light-kick/damian-vs-zangief.gif) · [Three poses](../output/damian-forward-light-kick/sequence.png) · [Arena preview](../output/damian-forward-light-kick/arena.gif) · [Both facings](../output/damian-forward-light-kick/checks.png)

- [x] Damian’s **Standing Attacks → forwardAttack2L**.

The [Forward L. Kick row](../output/damian-forward-light-kick/reference.png) repeats the three Jump drawings with floor shadows. The [review script](../output/damian-forward-light-kick/review.mjs) checks those source pixels and verifies the inspector and both game facings against Damian’s [approved jump sheet](../public/assets/animations/damian/neutral-jump.png).

The preview uses the standing light kick’s 20 ticks at 60 Hz. Damian lifts off for eight ticks, tucks his knees for four and descends for eight. The [live Forward Light Kick](DAMIAN_GAMEPLAY_PLAN.md#forward-light-kick-gameplay-review) uses toward + U, advances up to 80 pixels and rises 30 pixels. Gameplay approved.

## Forward Light Punch artwork approved

[Side-by-side comparison at one-sixth speed](../output/damian-forward-light-punch/damian-vs-zangief.gif) · [Four poses](../output/damian-forward-light-punch/sequence.png) · [Arena preview](../output/damian-forward-light-punch/arena.gif) · [Both facings](../output/damian-forward-light-punch/checks.png)

- [x] Damian’s **Standing Attacks → forwardAttack1L**.

The [painted sheet](../public/assets/animations/damian/forward-light-punch.png) follows the four [Forward L. Punch poses](../output/damian-forward-light-punch/reference.png). Damian raises his open hand above his curls, swings forward, chops down at waist height and follows through beside his front knee. Each 448 × 480 cell uses a floor pivot at (192, 448). The [generation notes](../public/assets/animations/damian/forward-light-punch.generation.json) include the prompt and references.

The preview uses the standing jab’s 17 ticks at 60 Hz. It holds the raise for four ticks, swing for three, chop for three and follow-through for seven. The [review script](../output/damian-forward-light-punch/review.mjs) checks the inspector, both game facings and the floor line. The [live Forward Light Punch](DAMIAN_GAMEPLAY_PLAN.md#forward-light-punch-gameplay-review) uses toward + J and has gameplay approval.

## Spinning Clothesline artwork approved

[Side-by-side comparison at one-fifth speed](../output/damian-spinning-clothesline/damian-vs-zangief.gif) · [Four added poses](../output/damian-spinning-clothesline/added-poses.png) · [All twelve poses](../output/damian-spinning-clothesline/sequence.png) · [Arena preview](../output/damian-spinning-clothesline/arena.gif)

- [x] Damian’s **Specials & Defense → spinningClothesline**.

The [four poses after the divider](../output/damian-spinning-clothesline/reference.png) match Lariat poses 5–8 pixel for pixel. Damian starts with all eight approved [Lariat drawings](../public/assets/animations/damian/spinning-lariat.png), then repeats the front sweep, right profile, back sweep and left profile. Both clips share the same sheet and floor pivot. The [review script](../output/damian-spinning-clothesline/review.mjs) verifies the source poses, inspector output and [both game facings](../output/damian-spinning-clothesline/checks.png).

The animation holds guard for six ticks and each turning pose for three ticks at 60 Hz. The extra turn starts on tick 27 and adds 12 ticks, bringing the full clip to 39 ticks (0.65 seconds). The [Spinning Clothesline gameplay](DAMIAN_GAMEPLAY_PLAN.md#spinning-clothesline-gameplay-review) is approved.

## Spinning Lariat artwork approved

[Side-by-side comparison at one-fifth speed](../output/damian-spinning-lariat/damian-vs-zangief.gif) · [Eight poses](../output/damian-spinning-lariat/sequence.png) · [Arena preview at proposed speed](../output/damian-spinning-lariat/arena.gif) · [Both facings](../output/damian-spinning-lariat/checks.png)

- [x] Spinning Lariat in Damian’s **Specials & Defense → spinningLariat**.

The [painted sheet](../public/assets/animations/damian/spinning-lariat.png) follows the eight poses before the dashed divider in the [supplied reference](../output/damian-spinning-lariat/reference.png). Pose 1 reuses the opening guard from standing heavy kick. Four new drawings show the right profile, back sweep, left profile and front sweep. Poses 6–8 repeat poses 2–4 exactly. Each 512 × 448 cell has its floor pivot at (256, 416). The [generation notes](../public/assets/animations/damian/spinning-lariat.generation.json) include the art prompt and references.

The preview holds guard for six ticks and each turning pose for three ticks at 60 Hz, for a total of 27 ticks. The [review script](../output/damian-spinning-lariat/review.mjs) checks the inspector, both game facings, the floor line and repeated cells. The [approved Spinning Lariat gameplay](DAMIAN_GAMEPLAY_PLAN.md#spinning-lariat-gameplay-review) follows the same 27 ticks.

## Spinning Piledriver artwork approved

[Side-by-side comparison in slow motion](../output/damian-spinning-piledriver/damian-vs-zangief.gif) · [Ten poses](../output/damian-spinning-piledriver/sequence.png) · [Staged throw with Big Soy](../output/damian-spinning-piledriver/paired-preview.gif) · [Both facings across the roster](../output/damian-spinning-piledriver/turns.png)

- [x] Damian’s Spinning Piledriver animation in **Specials & Defense → special3**.

The [painted sheet](../public/assets/animations/damian/spinning-piledriver.png) follows the ten drawings on the supplied sheet. Poses 1, 2, 6 and 8 are new. Dockside Slam supplies the grab, scoop, right profile, impact and rebound. Pose 7 mirrors the right profile. Each 512 × 512 cell uses a floor pivot at (256, 480). See the [generation notes](../public/assets/animations/damian/spinning-piledriver.generation.json).

The inspector plays one rotation with holds of 6, 5, 4, 6, 3, 3, 3, 3, 6 and 8 ticks at 60 Hz. The [paired preview](../output/damian-spinning-piledriver/pair.mjs) stages two rotations by repeating poses 5–8. It pauses on the catch, lands on animation tick 45 and releases on tick 51. The [comparison](../output/damian-spinning-piledriver/review.mjs) slows both fighters for review. All timing is proposed.

The [live Spinning Piledriver](DAMIAN_GAMEPLAY_PLAN.md#spinning-piledriver-gameplay-review) now uses half-circle back plus punch. Matches play two rotations and the inspector retains the original single rotation. Gameplay approved.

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

See the [gameplay integration plan](DAMIAN_GAMEPLAY_PLAN.md) for proposed commands, combat rules and the review order for all 18 moves. Artwork approval and gameplay approval are tracked separately.

These need separate gameplay decisions. The order below prioritizes the two moves that most clearly establish Damian as a grappler. Keep the existing specials accessible.

| Priority | Sheet rows | Proposed use |
| --- | --- | --- |
| 1 | Spinning Piledriver | [Animation approved](#spinning-piledriver-artwork-approved). [Gameplay approved](DAMIAN_GAMEPLAY_PLAN.md#spinning-piledriver-gameplay-review). |
| 2 | Spinning Lariat, Spinning Clothesline | [Lariat artwork approved](#spinning-lariat-artwork-approved). [Lariat gameplay approved](DAMIAN_GAMEPLAY_PLAN.md#spinning-lariat-gameplay-review). [Clothesline artwork approved](#spinning-clothesline-artwork-approved). [Clothesline gameplay approved](DAMIAN_GAMEPLAY_PLAN.md#spinning-clothesline-gameplay-review). |
| 3 | Forward L. Punch, Forward L. Kick, Forward H. Kick | [Forward Light Punch](#forward-light-punch-artwork-approved), [Forward Light Kick](#forward-light-kick-artwork-approved) and [Forward Heavy Kick](#forward-heavy-kick-artwork-approved) artwork approved. [Forward Light Punch gameplay approved](DAMIAN_GAMEPLAY_PLAN.md#forward-light-punch-gameplay-review). [Forward Light Kick gameplay approved](DAMIAN_GAMEPLAY_PLAN.md#forward-light-kick-gameplay-review). [Forward Heavy Kick gameplay approved](DAMIAN_GAMEPLAY_PLAN.md#forward-heavy-kick-gameplay-review). Decide separately whether standing H. Kick should become a high kick. |
| 4 | Forward Jump H. Punch, Siberian Splash, Jump Headbutt, Knee Drop | [Forward Jumping Heavy Punch](#forward-jumping-heavy-punch-artwork-approved), [Siberian Splash](#siberian-splash-artwork-approved), [Jump Headbutt](#jump-headbutt-artwork-approved) and [Knee Drop](#knee-drop-artwork-approved) artwork approved. [Forward Jumping Heavy Punch gameplay approved](DAMIAN_GAMEPLAY_PLAN.md#forward-jumping-heavy-punch-gameplay-review). [Siberian Splash gameplay approved](DAMIAN_GAMEPLAY_PLAN.md#siberian-splash-gameplay-review). [Jump Headbutt gameplay approved](DAMIAN_GAMEPLAY_PLAN.md#jump-headbutt-gameplay-review). [Knee Drop gameplay approved](DAMIAN_GAMEPLAY_PLAN.md#knee-drop-gameplay-review). |
| 5 | Suplex, Face Grab, Chest Grab, Bite Grab, Grounder | [Bite Grab artwork approved](#bite-grab-artwork-approved). [Bite Grab gameplay approved](DAMIAN_GAMEPLAY_PLAN.md#bite-grab-gameplay-review). [Suplex artwork approved](#suplex-artwork-approved). [Suplex gameplay approved](DAMIAN_GAMEPLAY_PLAN.md#suplex-gameplay-review). [Face Grab artwork approved](#face-grab-artwork-approved). [Face Grab gameplay approved](DAMIAN_GAMEPLAY_PLAN.md#face-grab-gameplay-review). [Chest Grab artwork approved](#chest-grab-artwork-approved). [Chest Grab gameplay approved](DAMIAN_GAMEPLAY_PLAN.md#chest-grab-gameplay-review). [Grounder artwork approved](#grounder-artwork-approved). [Grounder gameplay approved](DAMIAN_GAMEPLAY_PLAN.md#grounder-gameplay-review). Build close throws and repeatable holds on the paired throw system. Set a release rule for each hold. |
| 6 | Atomic Drop, Aerial Shoulder Toss, Double Russian Suplex | [Atomic Drop artwork approved](#atomic-drop-artwork-approved). [Atomic Drop gameplay approved](DAMIAN_GAMEPLAY_PLAN.md#atomic-drop-gameplay-review). [Aerial Shoulder Toss artwork approved](#aerial-shoulder-toss-artwork-approved). [Aerial Shoulder Toss gameplay approved](DAMIAN_GAMEPLAY_PLAN.md#aerial-shoulder-toss-gameplay-review). [Double Russian Suplex artwork approved](#double-russian-suplex-artwork-approved). [Double Russian Suplex gameplay approved](DAMIAN_GAMEPLAY_PLAN.md#double-russian-suplex-gameplay-review). Add longer throws once grip tracking, airborne catches, camera framing and impact timing work. |

For each new command, document how it wins or loses against existing inputs, add controls and CPU support, and test selection, damage and recovery. Portraits and alternate palettes are outside move coverage.

## How to finish each move

1. **Plan the poses.** Inspect the relevant row and the previous approved Damian drawings. Identify the planted foot, facing, contact point and reused cells. Paint only the new poses with transparent backgrounds and room for fingertips, curls and slides.
2. **Pack and load.** Store horizontal PNGs and generation notes under `public/assets/animations/damian/`. With idle, add `damianSheets.ts` following [Dylan's loader](../src/game/sprites/dylanSheets.ts). Preload in [spriteRegistry.ts](../src/game/sprites/spriteRegistry.ts) before baking. Draw approved cells in [characterArtist.ts](../src/game/sprites/characterArtist.ts). Keep the rig available for unfinished moves.
3. **Register and time.** Add Damian overrides in [spriteMetadata.ts](../src/game/sprites/spriteMetadata.ts). At 2× bake scale, a 192 × 200 logical cell starts at 384 × 400 pixels. Enlarge cells and adjust pivots together where needed. For attacks, sample the move clock in [combatHelpers.ts](../src/game/engine/combatHelpers.ts) so hitstop freezes the contact pose and recovery follows the last active tick.
4. **Verify.** Compare every cell with the overlay-off inspector and baked game output in both facings. Check alpha edges, clipping, scale, floor contact and transitions. Test hit, block where applicable, miss, interrupt and recovery with hitboxes visible. Run focused engine tests, the full engine suite, `npm.cmd run lint` and `npm.cmd run build` for implementation changes.
5. **Review and stop.** Save a labeled reference strip, looping comparison and true-speed gameplay capture in `output/damian-<move>/`. Label any slowed playback or invented transitions. Record approval and corrections here before beginning the next authorized move.

**Completion check** — The [coverage script](../output/damian-double-russian-suplex/coverage.mjs) checks 264 frames across 64 IDs against the painted sheets. It counts shared drawings each time they appear in a clip, including the shared reach for Dockside Slam, Bite Grab, Suplex and Atomic Drop.
