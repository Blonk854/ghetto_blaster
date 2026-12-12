# Big Soy animation handoff

Updated December 12, 2026. This document supports continuing in a fresh chat without loading the long original conversation. Verify current files and Git status before working because this snapshot will age.

## Start here

**Victory approved December 12, 2026 ("Job well done.").** The five drawings in `victory.png` follow the supplied `ryu-winpose-sf2.gif`. Soy leans, dips, turns, lifts his fist and holds it overhead with his chin raised and his gaze turned away from the fist. The source delays are 330, 70, 80, 80 and 2000 ms. Gameplay uses 20/4/5/5 ticks before the hold, with existing KO hitstop and slow motion. The results screen uses the same sheet for `victoryIntro` (cells 0–1), `victoryAction` (2–3) and `victoryHold` (4). Keep the raised fist clear of the timer and Soy's face above the win banner. All five drawings matched the inspector and both gameplay facings without clipping. All 109 engine tests passed. Review `output/big-soy-victory.gif`, `output/big-soy-victory-comparison.png` and `output/big-soy-victory-gameplay.gif`. Wait for the user to select the next move.

**Wakeup handstand approved December 12, 2026 ("Great work!").** On the third wakeup drawing (cell 2, GIF frame 9), Soy's back faces the camera. Show the back and a sliver of the side of his head, with his chin hidden and a belt loop in place of the buckle. See `output/big-soy-handstand.png` for the correction alongside the supplied reference. All other drawings and timings are unchanged.

**Knockdown and Wakeup approved December 12, 2026.** The user requested both moves together. The six cells of `knockdown.png` follow drawings 1–6 of the supplied `ryu-cfe-getup.gif`. Long launches hold the horizontal fall until landing. The eight cells of `wakeup.png` follow drawings 7–14 and finish on the exact approved idle guard. The 32 grounded knockdown ticks, 15 wakeup ticks and 14 invulnerability ticks are unchanged. Review `output/big-soy-getup.gif` at source timing, `output/big-soy-getup-comparison.png` and `output/big-soy-getup-gameplay.gif` at one-third speed. All 14 cells matched the inspector and both gameplay facings. The full render scan found the same 14 unrelated edge contacts as before. Wait for the user to select the next move.

**Shared walk and crouch frame approved December 12, 2026 ("That looks much better.").** Keep cell 0 identical in `walk-forward.png` and `crouch-down.png`. It opens `walkForward` and `crouchDown` and closes `crouchUp`. The revised drawing uses the second walk frame as the model for the outlines, shading and guard. The lead toe stays at x=336 and the floor at y=370. All other cells and timings are unchanged. The inspector and both gameplay facings matched the sheets, including the reversed crouch transition. See `output/big-soy-walk-entry.gif` and `output/big-soy-walk-entry.png` for the comparison with the prior drawing and the supplied Ryu sheet. Wait for the user to select the next move.

**Throw 2 approved December 12, 2026 ("Excellent work!!!").** At close range Back + L (`hipThrow`) follows all nine drawings in the supplied `ryu-cfe-throw2.gif`. Forward + L mirrors the movement from the tuck. Soy drops onto his back, extends his leg, releases on drawing five and rolls up into guard. The comparison uses the original 100 ms per frame. Gameplay uses four ticks for the grip and three per remaining drawing, plus nine ticks of hitstop on contact. All nine cells in `hip-throw.png` matched the inspector and both gameplay facings without clipping. Review `output/big-soy-throw2.gif`, `output/big-soy-throw2-comparison.png`, `output/big-soy-throw2-gameplay.gif` and `output/big-soy-throw2-forward.gif`. Wait for the user to select the next move.

**Shoulder Throw approved December 12, 2026 ("That is perfect!").** At close range, Back + K follows all nine poses from the user's `ryu-cfe-throw.gif`. Forward + K mirrors the turn after the grip. Soy carries the opponent over his shoulder and releases on the sixth drawing. The comparison holds each pose for 100 ms. Gameplay holds the grip for four ticks and each remaining pose for three ticks, excluding six ticks of hitstop. All nine cells in `shoulder-throw.png` matched the inspector and both gameplay facings without clipping. The separate Hip Throw on L is unchanged. Review `output/big-soy-throw.gif`, `output/big-soy-throw-comparison.png`, `output/big-soy-throw-gameplay.gif` and `output/big-soy-throw-forward.gif`. Wait for the user to select the next move.

**Stunned approved December 12, 2026 ("That looks really good.").** The two painted cells in `stunned.png` follow the supplied World Warrior Stunned row. Soy lowers his guard, dips his chin and shifts forward over planted shoes. His default standing `hitstun` plays one sway per hit, dividing the existing stun duration evenly after hitstop. Close head, close abdomen, crouching and knockdown reactions remain separate. Damian's medium punch at 85 units gives 6 ticks of hitstop followed by 9 ticks per pose. Both cells matched the inspector and both gameplay facings without clipping. Review `output/big-soy-stunned.gif`, `output/big-soy-stunned-comparison.png` and `output/big-soy-stunned-gameplay.gif`. Wait for the user to select the next move.

**Crouching Hit approved December 12, 2026 ("Incredible work!").** The two painted cells in `crouching-hit.png` follow the supplied World Warrior Crouching Hit row. Soy snaps his head away, drops his near fist to his belt and leans farther back as his far fist rises. His rear knee and both shoes stay planted. `crouchingHit` plays when an unblocked melee strike or projectile catches Soy with a crouching hurtbox. Knockdowns take priority. He stays low through hitstun. Damian's medium kick gives 6 ticks of hitstop followed by 7 ticks of impact and 12 of recoil. Both cells matched the inspector and both gameplay facings without clipping. Review `output/big-soy-crouching-hit.gif`, `output/big-soy-crouching-hit-comparison.png` and `output/big-soy-crouching-hit-gameplay.gif`. Wait for the user to select the next move.

**Close Head Hit approved December 12, 2026 ("That's tremendous work!").** The three painted cells in `close-head-hit.png` follow the supplied World Warrior Head Hit row. Soy snaps his head away, leans back and raises his far hand as his front leg straightens. His rear shoe stays planted. Standing Soy uses `closeHeadHit` for unblocked melee hits under 85 units that are high or strike above 85% of his standing hurtbox with a mid or overhead. Knockdowns take priority. Damian's jab gives 4 ticks of hitstop and 3/4/6 ticks of reaction. All three cells matched the inspector and both gameplay facings without clipping. Review `output/big-soy-close-head-hit.gif`, `output/big-soy-close-head-hit-comparison.png` and `output/big-soy-close-head-hit-gameplay.gif`. Wait for the user to select the next move.

**Close Abdomen Hit approved December 12, 2026 ("That's really good!").** The supplied World Warrior Abdomen Hit row shows Soy's intended reaction to a body blow. The four painted cells in `close-abdomen-hit.png` show impact, front foot lift, deep fold and recovery. The rear shoe stays planted. `closeAbdomenHit` plays for standing Soy on unblocked mid melee hits under 85 units whose overlap centers 45–85% up the standing hurtbox, unless knocked down. Other hits retain their existing reactions. Damian's medium punch gives 6 ticks of hitstop and 3/3/6/6 ticks of reaction. All four cells matched the inspector and both gameplay facings without clipping. Review `output/big-soy-close-abdomen-hit.gif`, `output/big-soy-close-abdomen-hit-comparison.png` and `output/big-soy-close-abdomen-hit-gameplay.gif`. Wait for the user to select the next move.

**Revised Close Heavy Punch approved December 12, 2026 ("nice!").** Neutral L at close range (`ryu_close_a1H`) follows the upper World Warrior row. Soy turns his back, pivots on his rear toe, opens his chest and punches overhead. He retracts through the turn and returns to idle cell 0. The five drawings hold for 5/4/5/10/9 ticks excluding hitstop. All five matched the inspector and both gameplay facings without clipping. Hits and misses passed at the revised reach. Review `output/big-soy-close-heavy-punch.gif`, `output/big-soy-close-heavy-punch-comparison.png` and `output/big-soy-close-heavy-punch-gameplay.gif`. Wait for the user to select the next move.

**Revised Close Light Punch approved December 12, 2026 ("That's wicked awesome kid.").** J at close range (`ryu_close_a1L`) follows the upper World Warrior row. Soy raises his elbow to eye level, folds his fist over his brow and draws his other hand back to his belt. Both guards match idle cell 0. The three 384 × 432 cells use pivot (192, 400) at 2x and hold for 4/3/7 ticks excluding hitstop. The elbow reaches x=282. All three frames matched the inspector and both gameplay facings without clipping. Hit and miss checks passed. Against every standing opponent, J selected the elbow at 84 units and the standing jab at 85. Review `output/big-soy-close-light-punch.gif`, `output/big-soy-close-light-punch-comparison.png` and `output/big-soy-close-light-punch-gameplay.gif`. Wait for the user to select the next move.

**Revised Standing Light Punch approved December 12, 2026 ("That's great!").** J at standing range (`attack1L`) uses idle cell 0, a horizontal lead jab and idle cell 0 again. The jab lifts Soy's other hand from his chest to his cheek, rolls his shoulder forward and keeps both shoes planted. His knuckles reach x=374 in the 384 × 400 cell. The drawings hold for 5/3/7 ticks excluding hitstop. Inspector and gameplay checks passed in both directions, including hits and misses at the new reach. Review `output/big-soy-light-punch.gif`, `output/big-soy-light-punch-comparison.png` and `output/big-soy-light-punch-gameplay.gif`. The user selected Close Light Punch next.

**Revised Standing Light/Medium Kick approved December 12, 2026 ("Outstanding!").** U and I at standing range (`attack2L` and `attack2M`) share the upper World Warrior row. Soy lifts his front knee, leans back into a head-high kick and retracts through the same knee lift. Both guards match idle cell 0. The five 416 × 432 cells use pivot (224,400) at 2x to leave space behind the shoulder. Light holds for 3/3/4/4/4 ticks and medium for 5/4/4/7/6, excluding hitstop. Both strengths kept their original reach and passed hit and miss checks. All five drawings matched the inspector and both gameplay facings without clipping. Review `output/big-soy-standing-light-medium-kick.gif`, `output/big-soy-standing-light-medium-kick-comparison.png` and `output/big-soy-standing-light-medium-kick-gameplay.gif`. Wait for the user to select the next move.

**Revised Close Light Kick approved December 12, 2026 ("That's absolutely perfect!").** U at close range (`ryu_close_a2L`) follows the upper World Warrior row. Soy lifts his knee, turns his back into a short bent-knee kick and retracts through the same chamber. The first and last cells match the approved idle guard. The five cells hold for 2/2/3/4/3 ticks excluding hitstop. All five matched the inspector and both gameplay facings without clipping. Hits and misses at the new reach passed. Review `output/big-soy-close-light-kick.gif`, `output/big-soy-close-light-kick-comparison.png` and `output/big-soy-close-light-kick-gameplay.gif`. Wait for the user to select the next move.

**Hadoken approved December 12, 2026 ("Tremendous work!").** Quarter-circle forward + J/K/L (`special1`, Hadouken in game) follows the user's `ryu-redhado.gif`. The six 100 ms frames show three distinct body poses. Soy loads over the rear leg, cups his hands at the hip and holds the two-palm extension as his green fireball travels. Gameplay holds the drawings for 6/6/29 ticks excluding hitstop. The release checks the full thrust for close hits, blocks and projectile clashes. All three drawings matched the inspector and both gameplay facings without clipping. Review `output/big-soy-hadouken.gif`, `output/big-soy-hadouken-comparison.png` and `output/big-soy-hadouken-gameplay.gif`. Wait for the user to select the next move.

**Revised Close Heavy Kick approved December 12, 2026 ("That's terrific.").** O at close range (`ryu_close_a2H`) follows the user's `ryu-cvs-axe.gif`. The comparison holds the approved idle guard for one second, then shows eight new drawings at 100 ms each. These replace the earlier three-pose version. Gameplay holds them for 3/2/2/2/5/7/6/6 ticks, excluding hitstop. Contact follows the descending heel on the fifth drawing. All eight drawings matched the inspector and both gameplay facings without clipping. Review `output/big-soy-close-heavy-kick.gif`, `output/big-soy-close-heavy-kick-comparison.png` and `output/big-soy-close-heavy-kick-gameplay.gif`. Wait for the user to select the next move.

**Shoryuken approved December 11, 2026 ("Great!").** Forward, down, down-forward + J/K/L (`special3`) follows the user's `ryu-cfe-shoryuken.gif`. The comparison uses all 17 reference frames at 80 ms each. Soy uses his approved idle guard and 12 drawings in `public/assets/animations/soy/shoryuken.png`. Each strength covers its original travel distance on the rise, then drops vertically into a three-pose landing. Contact follows the raised fist through the turn. The camera leaves room under the timer for the fist. All 12 drawings matched the inspector and both gameplay facings without clipping. Review `output/big-soy-shoryuken.gif`, `output/big-soy-shoryuken-comparison.png` and `output/big-soy-shoryuken-match.gif`. Wait for the user to select the next move.

**Hurricane Kick approved December 11, 2026 ("That is picture perfect!").** Quarter-circle back + U/I/O (`special2`) follows the user's `ryu-cvs-hurricane.gif`. Its 25 frames contain 12 distinct drawings, including the guard. Soy uses his approved idle guard and the 11 cells in `public/assets/animations/soy/hurricane-kick.png`. The GIF stores zero delay during the spin and exit. In gameplay each quarter turn lasts two ticks, giving light, medium and heavy two, three and four full turns. Contact follows the forward and rear leg extensions. All 11 drawings matched the inspector and both gameplay facings without clipping. Review `output/big-soy-hurricane-kick.gif` (one-third speed), `output/big-soy-hurricane-kick-gameplay.gif` and `output/big-soy-hurricane-kick-comparison.png`. Wait for the user to select the next move.

**Revised Crouching Heavy Punch approved December 11, 2026 ("Excellent!").** Down + L (`ryu_crouch_a1H`) follows the upper World Warrior row through a low wind-up, bent-elbow rise, overhead punch and return to the wind-up. Soy keeps his front shoe planted at the approved crouch position as his rear heel lifts. The four drawings hold for 5/4/5/19 ticks, excluding hitstop. The hitbox follows the raised arm. All four drawings matched the inspector and gameplay in both directions. Hits and misses at the revised reach passed. Review `output/big-soy-crouching-heavy-punch.gif` and `output/big-soy-crouching-heavy-punch-comparison.png`. Wait for the user to select the next move.

**Revised Crouching Light/Medium Punch approved December 11, 2026 ("Great work!").** Down + J and Down + K share the upper World Warrior guard, horizontal jab and return. Both guards match the approved December 11 crouch exactly. Soy shifts his head slightly forward and draws his guarding fist back while keeping his knee and shoes planted. The 464 × 400 cells retain the (192, 368) pivot at 2x. Light holds for 4/3/7 ticks and medium for 6/4/12, excluding hitstop. Both strengths matched the inspector and gameplay in both directions. Hits and misses at the revised reach passed. Review `output/big-soy-crouching-light-medium-punch.gif` (slowed light timing) and `output/big-soy-crouching-light-medium-punch-comparison.png`. Wait for the user to select the next move.

**Standing Medium/Heavy Punch approved December 11, 2026 ("That looks great!").** K and L at standing range share the upper World Warrior Medium/Heavy Punch row. Soy opens in his approved idle guard, rises into a compact chamber, pivots his rear heel and turns his back into the straight, then retracts through the chamber to guard. His lead shoe stays planted. The revised contact box follows the extended arm and reaches standing hurtboxes. The five drawings hold for 4/4/4/6/6 ticks for medium and 6/6/5/9/9 for heavy, excluding hitstop. All five cells matched the inspector and both gameplay facings for both strengths. Selection, active-frame contact and return to idle passed. Review `output/big-soy-medium-heavy-punch.gif` (slowed medium timing) and `output/big-soy-medium-heavy-punch-comparison.png`.

**Revised forward and backward walks reviewed December 11, 2026 ("That looks a lot better.").** Soy keeps the approved forward opening shared with crouch. The revised advance brings the rear shoe under the hip and carries the lead toe just above the floor. The retreat shifts weight onto the rear leg before drawing the front shoe back. Both loops keep five drawings at six ticks per drawing. Review `output/big-soy-walk.gif` for travel against a fixed floor and `output/big-soy-walk-comparison.png` for the ten drawings alongside the supplied Walking (WW) and Walk Backward (Custom) rows. All ten drawings matched the inspector and both gameplay facings. Wait for the user to select the next move.

**Standing Light Punch approved December 11, 2026 ("Perfect.").** J at standing range selects `attack1L`. The upper World Warrior Light Punch row shows guard, a horizontal lead jab, and the same guard. Soy opens and recovers in his approved idle drawing. Only his lead sleeve and arm change at contact. The painted fist and forearm determine the standing jab's hitbox. The three cells run for 5, 3 and 7 ticks, excluding hitstop. Gameplay and inspector renders matched the atlas, and input, contact and recovery passed in both directions. Review `output/big-soy-light-punch.gif` and `output/big-soy-light-punch-comparison.png`. Wait for the user to select the next move.

**Blocking approved December 11, 2026 ("That's awesome!!!").** The upper World Warrior Blocking row shows one standing brace and one kneeling brace. Soy raises one forearm across his brow and tucks his other fist against his cheek. His standing pose recoils over his rear leg. The low pose keeps his rear knee grounded. `block-stand.png` and `block-crouch.png` use the existing single-frame block states. Both facings and the inspector matched the sheets. Back against an overhead and Down+Back against a low held the correct drawings through blockstun and recovered to idle or crouch. Review `output/big-soy-blocking.gif` and `output/big-soy-blocking-comparison.png`. Wait for the user to select the next move.

**Crouching approved December 11, 2026 ("That's perfect!").** The upper World Warrior Crouching row uses the opening forward-walk drawing and a held kneeling guard. Soy reuses his approved forward-walk opening, lowers his rear knee, keeps his lead shoe planted and rises through the same drawings in reverse. The painted transition and hold are in `public/assets/animations/soy/crouch-down.png` and `crouch.png`. All five inspector cells and both gameplay facings matched the intended drawings. Holding Down, releasing and reversing mid-transition passed. Review `output/big-soy-crouch.gif` and `output/big-soy-crouch-comparison.png`. Wait for the user to select the next move.

**Forward and backward walks approved December 11, 2026 ("Looks good.").** Each direction uses five painted cells based on the portrait and approved idle. The forward reference is Walking (WW) in the upper section of the supplied Ryu sheet. The retreat reference is Walk Backward (Custom) in the lower section. The reference was accessible at the E: path below. Review `output/big-soy-walk.gif` and `output/big-soy-walk-comparison.png`. All ten inspector and gameplay cells matched their atlases in both gameplay facings, and movement input cycled each walk and returned Soy to idle. Wait for the user to select the next move.

**Idle approved December 11, 2026 ("Looks great!").** Big Soy's standing idle now uses `public/assets/animations/soy/idle.png`. The portrait-based guard has a wider bent-knee stance, a high forward fist and a small weight shift over planted shoes. All four inspector frames and both gameplay facings matched the atlas. The user reviewed the portrait, previous idle and revised idle in `output/big-soy-idle.gif` and `output/big-soy-idle-comparison.png`. The original Ryu sheet was unavailable for a direct comparison in this checkout. Wait for the user to select the next move.

**Approved December 5, 2026 ("That's tremendous").** Jumping Medium/Heavy Kick (Diagonal) uses I or O while traveling through the air. Both strengths share the upper World Warrior row's low guard, seated heel-first kick and repeated guard. The kick drawing spans all ten active ticks. Review `output/big-soy-diagonal-medium-heavy-kick.gif` and `output/big-soy-diagonal-medium-heavy-kick-comparison.png`. Wait for the user to select the next move.

**Approved December 5, 2026 ("Excellent").** Jumping Light Kick (Diagonal) uses U while traveling through the air (`ryu_jump_a2L`). The World Warrior row has one drawing. Soy draws one knee high, leads with the other bent knee, and holds the pose for 4 startup, 10 active and 7 recovery ticks unless he lands first. The low forward knee determines the contact box. Review `output/big-soy-diagonal-light-kick.gif` and `output/big-soy-diagonal-light-kick-comparison.png`.

**Approved December 5, 2026 ("Great!").** Jumping Light/Medium/Heavy Kick uses U, I or O during a straight-up jump. The upper World Warrior row shows a back turn, a knee chamber and a horizontal heel extension. The game holds the extension throughout the active window and reuses the chamber and back turn for recovery. Review `output/big-soy-neutral-jumping-kick.gif` and `output/big-soy-neutral-jumping-kick-comparison.png`.

**Approved December 5, 2026 ("Fantastic!").** Jumping Light/Medium/Heavy Punch uses J, K or L while airborne. Neutral and traveling jumps use the same three-cell sequence from the upper World Warrior row. Soy draws the elbow back, turns his back and punches diagonally down, then returns to the first pose. The middle drawing covers all ten active ticks. Review `output/big-soy-jumping-punch.gif` and `output/big-soy-jumping-punch-comparison.png`.

**Approved December 5, 2026 ("Looks pretty good.").** Diagonal Jump (Forward) uses W plus toward the opponent. Six drawings follow the upper World Warrior row through lift, dive, inversion, roll through, opening and the approved airborne high guard. Review `output/big-soy-forward-jump.gif` and `output/big-soy-forward-jump-comparison.png`.

**Approved December 5, 2026 ("Excellent!").** Jump is implemented for Big Soy with W alone (`neutralJump`). The upper World Warrior Jump row has two drawings. Soy raises one knee behind a high guard, tucks both legs and lowers his fists around the apex, then opens into the first drawing before landing. A full jump holds the drawings for 11, 20 and 9 ticks at 60 Hz. The comparison uses the game's measured arc for both fighters at half speed. Review `output/big-soy-jump.gif` and `output/big-soy-jump-comparison.png`. Both gameplay facings and both inspector frames matched the atlas. The grounded landing, return to idle, diagonal jump selection and resumption after a light air normal passed.

**Earlier approval, December 4, 2026.** The user approved Crouching Heavy Kick ("Great!"). It is implemented for Down + O (`ryu_crouch_a2H`). The upper World Warrior sheet shows a profile coil, back-turned heel sweep, back turn, kneeling turn and front guard. Soy holds them for 9, 5, 7, 6 and 6 ticks, excluding hitstop. The second drawing covers the entire active window. The sweep hits low for 105 damage and knocks the opponent down. Soy stays at crouching hurtbox height. Review `output/big-soy-crouching-heavy-kick.gif` and `output/big-soy-crouching-heavy-kick-comparison.png`. All five gameplay and inspector frames matched the atlas, and both facings, floor registration and painted shin and shoe contact passed. All six crouching normals are approved. Wait for the user to select the next move.

**Earlier approval, December 4, 2026.** The user approved Crouching Medium Kick ("Terrific!"). It is implemented for Down + I (`ryu_crouch_a2M`). The first and last drawings reuse the approved Crouching Light Kick guard. On contact Soy plants his palm, folds one shin across the floor, guards his brow and extends the other leg at ankle height. The three drawings run for 6, 4 and 12 ticks, excluding hitstop. The move hits low for 70 damage and keeps crouching hurtbox height throughout. Review `output/big-soy-crouching-medium-kick.gif` and `output/big-soy-crouching-medium-kick-comparison.png`. All three gameplay and inspector frames matched the atlas. Both facings, floor registration and shin and shoe contact passed.

**Earlier approval, December 4, 2026.** The user approved Crouching Light Kick. It is implemented for Down + U (`ryu_crouch_a2L`). The upper World Warrior row shows a kneeling guard, low leg extension and return to the same guard. Soy holds these drawings for 4, 3 and 7 ticks at 60 Hz, excluding hitstop. The rear shoe and support knee stay planted. The extended shin and shoe determine the low hitbox, and Soy retains crouching hurtbox height throughout. Review `output/big-soy-crouching-light-kick.gif` and `output/big-soy-crouching-light-kick-comparison.png`. All three gameplay and inspector frames matched the painted atlas, and mirrored gameplay passed. The full rig review found no clipping across 61 animations and 259 frames. Crouching Medium Kick follows on the upper World Warrior sheet.

**Earlier approval, December 4, 2026.** The user approved Crouching Heavy Punch ("Great work."). It is implemented for Down + L (`ryu_crouch_a1H`). The four upper World Warrior poses are the back-turned low wind-up, bent-elbow rise, overhead contact and repeated low wind-up. They run for 5, 4, 5 and 19 ticks respectively, excluding hitstop. The front shoe stays planted and Soy rises to standing hurtbox height for the two upright drawings. Review `output/big-soy-crouching-heavy-punch.gif` and `output/big-soy-crouching-heavy-punch-comparison.png`.

**Earlier approval, December 4, 2026.** The user approved Crouching Light/Medium Punch (“Looks good.”). The move is implemented for Down + J and Down + K (`ryu_crouch_a1L` and `ryu_crouch_a1M`). Both use the upper World Warrior guard, horizontal jab and return. The first and last drawings match Soy's approved crouch exactly. The striking drawing shifts his head and shoulder slightly forward over planted legs. Light holds the drawings for 4, 3 and 7 ticks, and medium for 6, 4 and 12, excluding hitstop. Review `output/big-soy-crouching-light-medium-punch.gif` and `output/big-soy-crouching-light-medium-punch-comparison.png`.

**Earlier approval, December 4, 2026.** The user approved Standing Heavy Kick ("It looks really good."). Standing Heavy Kick (`attack2H`, Standing Roundhouse) follows Close Heavy Kick on the upper World Warrior sheet. Its five painted drawings cover the back-turned wind-up, steep lift, extended kick, knee fold and step down. The standing ankle pivots in place. The game holds the drawings for 7, 6, 5, 10 and 10 ticks respectively, excluding hitstop. The painted shin and shoe determine the active hitbox. Review `output/big-soy-standing-heavy-kick.gif` and `output/big-soy-standing-heavy-kick-comparison.png`.

The five runtime cells are 432 by 432 pixels with pivot (192, 400) at 2x. The built-in image generation prompts and source names are in `public/assets/animations/soy/standing-heavy-kick.generation.json`. The focused review checked every gameplay and inspector cell against the atlas, mirrored rendering, floor registration and contact. Soy tests, lint and build passed. The full rig review rendered 61 animations and 266 frames with no clipping.

**Previous move.** Close Heavy Kick (`ryu_close_a2H`) uses a vertical lift, a descending diagonal kick and the approved Close Light Kick chamber, held for 9, 5 and 19 ticks. Its review files are `output/big-soy-close-heavy-kick.gif` and `output/big-soy-close-heavy-kick-comparison.png`.

**Earlier approval, December 4, 2026.** The user approved Standing Light/Medium Kick (“Looks Great!”). The shared painted sheet serves `attack2L` and `attack2M` and follows the upper World Warrior five-pose row. The review GIF is `output/big-soy-standing-light-medium-kick.gif` and the still is `output/big-soy-standing-light-medium-kick-comparison.png`. Wait for the user to authorize the next move.

The user is replacing Big Soy's awkward bone animation with polished artwork that looks like his portrait and moves like Ryu in Street Fighter II. We began with better rig pieces and pose placement, then successfully switched individual attacks to painted sprite sheets. The user loves the current visual result. Continue incrementally using the same character identity and comparison workflow.

Complete ONE move, wire it into gameplay, compare its rendered poses with the supplied reference, present the comparison, and STOP for the user's review. Apply feedback to that move. Advance when the user says to proceed. A commit or push request authorizes that Git task. Keep work focused on the requested move.

Close Light Kick was approved earlier on December 4, 2026 ("Looks great!"). Close Heavy Punch and Close Light Punch were previously approved and committed together. Close Light Kick remains uncommitted.

**Close Light Kick (`ryu_close_a2L`) is implemented and approved. Wait for authorization before beginning another move.** Its upper World Warrior row has five poses: guard, knee chamber, short bent-knee kick, chamber, guard. Review artifacts are `output/big-soy-close-light-kick.gif` and `output/big-soy-close-light-kick-comparison.png`. The lower section of the supplied image contains another edition and additional poses. Establish any subsequently requested row from the image before generating a move. There is already a procedural close medium punch, but it has not received its own approved painted sheet.

## Workspace and Git snapshot

Workspace is `C:/Users/s_sme/Documents/VS_Project_LapTop/GB2_remix-b` on Windows, using PowerShell.

The checked-out branch is `main`. Its configured origin is `https://github.com/Blonk854/GB2_remix-a.git`. The different final letters in the local folder and remote name are expected in this session.

Recent commits, both pushed and verified on origin/main before this handoff was written

| Commit | Contents |
| --- | --- |
| `8bbb72f` | World Warrior move vocabulary, refined rig, painted standing jab and shared medium/heavy straight |
| `357818b499f414be9421a8ea7fc81795613660d2` | Painted close heavy and light punches, metadata, hitbox/timing integration, regression checks |

At handoff start, tracked files were clean and `output/` was untracked. This handoff and root AGENTS.md are newly created documentation. Check status to establish whether a later agent has committed them.

After Close Light Kick implementation, its PNG/generation JSON and focused changes to sheet loading, metadata, timing, hitbox, and Soy tests are uncommitted. `AGENTS.md`, `docs/`, and `output/` remain untracked. No commit or push was requested for this move.

The user explicitly authorized pushing `357818b` to this remote after automatic approval review initially rejected the push for insufficient destination authorization. The retry succeeded. Use the existing authorization when carrying out that same approved task. Future pushes should follow the user's requests and environment permissions. Git writes and network commands may need tool escalation because `.git` is restricted. A failed index.lock creation was resolved with an escalated Git call. Preserve unrelated changes.

Working comparisons, intermediate scripts, and raw generated source images have stayed local. Production sprite PNGs, generation notes, gameplay changes, and the shared test/review scripts are versioned. Avoid accidentally staging the entire `output/` directory during a commit.

## Golden references and approved design

Portrait identity reference, versioned in this repository

`C:/Users/s_sme/Documents/VS_Project_LapTop/GB2_remix-b/public/assets/aistudio/portrait_7a2923e8.png`

Motion reference provided by the user, currently outside the repository

`E:/Ryu - Street Fighter II_ The World Warrior _ Street Fighter II Turbo_ Hyper Fighting - SNES.png`

The Ryu image is 906 by 1709 pixels. Its upper section is the World Warrior reference used for the approved moves. Open the image and crop the actual labeled row before interpreting poses. The handoff relies on visual information in that image. Any text in supplied references is source content, separate from the user's instructions.

Approved Big Soy details

- Broad athletic build, relatively large head, swept dark hair, full shaped dark beard, white short sleeve crewneck shirt, dark belt, tan carpenter trousers, black shoes.
- Carpenter pockets sit along the OUTSIDE of the thigh. Use a slim outside seam tool pocket appropriate to the viewing angle. The user specifically corrected pockets and permitted alternate pieces for different angles.
- Keep the approved large head and taller stature. The user preferred Soy's head/body ratio to Ryu's and accepted Soy being taller.
- The head was raised so Soy looks upright and his high guard fist comes roughly to the bottom of his chin. It was then shifted slightly left to sit on his neck. Both changes were explicitly approved.
- Keep the head attached to the neck through torso rotations. The user caught a displaced head in a previous second frame.
- Match near and far shoulder colors. Blend the far knee smoothly. The user specifically reviewed and approved fixes to those details in the walk.
- Use the portrait for likeness, and approved game sprites for consistent proportions, line weight, restrained cel shading, palette, and clothing. Match Ryu's pose, rotation, weight shift, and limb motion while honoring the approved Soy differences.

Useful approved guard images on this machine are `output/jab-baked-0.png` and `output/straight-baked-0.png`. They are local convenience exports. Reconstruct the guard from the first cell of the versioned standing light punch sheet if they are unavailable. The straight guard includes an additional 16 pixels of top padding in its 416 pixel cell.

## What is already complete

Rig work includes the v2 torso/limb atlas and carpenter thigh variants in `public/assets/parts/soy-v2/`, plus head, shoes, and hand assets registered by the existing renderer. Approved rig animation work includes idle, forward walk, crouch transition/hold, and blocking. Other moves have procedural implementations but still require individual visual review and, where needed, painted replacements.

The painted attacks currently loaded by `src/game/sprites/soyPunchSheets.ts`

| Asset in public/assets/animations/soy | Animation IDs | Frames | Cell size at 2x | Foot pivot at 2x |
| --- | --- | --- | --- | --- |
| standing-light-punch.png | attack1L | 3 | 384 x 400 | 192, 368 |
| standing-medium-heavy-punch.png | attack1M, attack1H | 5 | 416 x 416 | 192, 384 |
| close-heavy-punch.png | ryu_close_a1H | 5 | 384 x 488 | 192, 456 |
| close-light-punch.png | ryu_close_a1L | 3 | 384 x 432 | 192, 400 |
| close-light-kick.png | ryu_close_a2L | 5 | 480 x 432 | 192, 400 |

Each PNG has a sibling `.generation.json` containing reference roles, generation direction or prompt history, and registration notes. Read these before generating artwork in the same family.

Standing medium and heavy share a straight punch sheet, matching their shared reference row. Their strength affects timing. The five drawings are guard, chamber, extension, retract, guard.

Close Heavy Punch keeps the lead toe at (315, 455) in all five 2x cells. The third drawing holds throughout the active window, with the elbow reaching x=322 and the fist rising to y=12.

Close light uses guard, bent-arm contact with forearm across the brow and elbow extended toward the opponent at eye level, then the identical guard. Its belt, trousers, and planted shoes reuse approved guard pixels. Generation created a new upper body, registered and composited to those existing parts. Three frames match the source row. Generic three-frame timing already supports this move.

Close Light Kick uses idle cell 0 at both ends. The raised shin crosses in front of the supporting shin, with the shoe hanging to the left. At contact Soy turns his back toward the viewer, drops his near fist and points the kicking toes down-right. Keep the slim carpenter pocket on the outside of the raised thigh. The supporting shoe ends at x=315 and y=399 in every cell. The kicking shoe reaches x=459 on the third drawing. These bounds are exclusive.

## Repeatable workflow for one move

1. Read the requested move row visually and inspect the current animation, metadata, gameplay selection, and approved Soy sprite. Identify the number and order of distinct poses. Crop only the needed reference area for the image model, retaining the full original for review.
2. Use the available imagegen skill and built-in image generation tool. Read its SKILL.md when needed. Reference roles should be explicit in the prompt. Use Ryu for motion, the portrait for identity, and approved Soy artwork for proportions/style. Supply local reference paths after viewing them. Request genuine transparency, complete shoes and fists, generous margins, and consistent scale. Generate only the distinct new drawings needed for this move.
3. State precise body instructions. Specify screen-right direction, which fist or elbow moves, chest/back orientation, gaze, planted foot, heel pivot, and the other arm's position. A generic request to copy Ryu is insufficient. Short punches need almost stationary legs. A rear straight needs actual back/shoulder rotation. Match the observed pose instead of relying only on a move's name.
4. Inspect the result. Iterate through imagegen for visual corrections when needed. Reuse approved guard cells, recovery cells, or existing body parts when they already fit. The previous sheet packers used canvas cropping, scale/registration, alpha cleanup, and compositing to turn generated drawings into production atlases. They are examples with coordinates specific to their own source images.
5. Save the final runtime atlas into `public/assets/animations/soy/`. Give it a sibling generation JSON. Raw built-in outputs usually live under `C:/Users/s_sme/.codex/generated_images/`. Runtime assets must be inside the project before delivery.
6. Register the sheet in `soyPunchSheets.ts`, adjust only the required Soy animation metadata, and integrate contact timing/hitbox if the new silhouette requires it. Keep the origin and floor stable. Provide vertical headroom by increasing cell height and footPivotY together, preserving world registration.
7. Render every frame through the actual game renderer and inspector. Compare it to the atlas to catch silent procedural fallback. Check both facing directions. Exercise input selection, contact during active ticks, and recovery to idle. Use targeted regression checks for meaningful gameplay changes.
8. Build a labeled comparison strip with Ryu above and Soy below, and a side-by-side looping GIF using exported gameplay frames. Register the floor and planted foot consistently. Inspect it visually for head/neck attachment, body size drift, foot sliding, limb angles, palette changes, seam quality, and clipping. GIF previews may be slowed or pause at guard for readability. Their durations are review choices, separate from engine timing.
9. Present the GIF and a link to the still comparison, describe relevant design choices or discrepancies, and stop for review. Address the user's corrections before starting another move.

## Code map and important behavior

`src/game/sprites/characterArtist.ts` contains both `renderCharacterInspectorFrame` and `bakeCharacterSpriteSheets`. `renderCharacterPoseToCell` tries `drawSoyPunchFrame` first and returns early for a successful painted frame when the rig overlay is off. Overlay mode also draws the procedural rig, so use overlay-off output when checking artwork parity.

`src/game/sprites/spriteRegistry.ts` initializes resources, bakes sheets, and draws world-facing sprites. Ensure painted assets finish loading before baking or inspecting. The loader validates atlas dimensions and can silently fall back to the procedural drawing when loading/dimensions fail.

`src/game/sprites/spriteMetadata.ts` defines `animationFor('soy', id)`. Soy-specific overrides control frame count, size, and pivot. Metadata uses logical pixels. `SPRITE_BAKE_SCALE` is 2, so PNG cells use twice those dimensions. All current sheets are single horizontal rows. Use per-character metadata to preserve other fighters' layouts.

`src/game/sprites/profiles/soyKaratePoses.ts`, `soyProfile.ts`, `bodyPartRegistry.ts`, and `headSheetRegistry.ts` contain procedural poses, proportions, and source part registrations. These remain relevant to the rest of the moves and the rig overlay.

`src/game/engine/combatHelpers.ts` controls animation advancement. Soy attack1M, attack1H, ryu_close_a1H, and ryu_close_a2L use two startup drawings, frame 2 throughout active ticks, then two recovery drawings. Other attacks use the existing generic startup/active/recovery mapping. Match the frame count to that mapping or update it deliberately for a new move.

`src/game/soyMoves.ts` configures the Ryu-style vocabulary and contextual normals, specials, throws, hitboxes, damage, and timings. `src/game/engine/inputBuffer.ts` selects close attacks when opponent distance is under 85 and the opponent is grounded. A direction plus medium/heavy punch at close range selects a throw. Test the close punches with neutral direction.

Controls are WASD movement, J/K/L light/medium/heavy punch, U/I/O light/medium/heavy kick. Close normal IDs follow `ryu_close_a1L` for light punch through `ryu_close_a2H` for heavy kick. Specials are Hadouken (`special1`), Tatsumaki (`special2`), and Shoryuken (`special3`). The full vocabulary already exists, including contextual air/crouch normals and throws. Visual parity for all of it is still pending.

The engine uses 60 Hz ticks. Close light punch holds frames for 4 startup, 3 active, and 7 recovery ticks. Close heavy punch holds its five frames for 5, 4, 5, 10, and 9 ticks, excluding hitstop. Its hitbox was expanded to follow the rising arm from chest to apex. Close Light Kick uses 4 startup, 3 active, and 7 recovery ticks distributed over its five drawings as [2, 2, 3, 4, 3]. Its hitbox is {x:67, y:-119, w:78, h:63} from the bent knee to the shoe. It retains mid block classification. `VISUAL_HITBOX_SCALE` is 1.17. Timings and damage are currently tuned to this engine. The supplied still sheet supports visual comparison but alone cannot establish original ROM timings or hitboxes. Avoid claiming exact full game parity solely from a matching still pose.

## Local verification and review resources

Run commands from the workspace root. On this PowerShell host, `npm.cmd` avoids script execution issues.

```powershell
npm.cmd run dev
npm.cmd run lint
npm.cmd run build
npm.cmd run test:soy
npm.cmd run review:soy
```

Dev runs Vite on port 3000. The title screen has a development Rig & Likeness Inspector implemented in `src/components/LikenessBoard.tsx`. Select Soy and the appropriate animation to inspect individual frames.

`scripts/test-soy-moves.ts` covers motion inputs, contexts, launches/landings, throws, straight timing, both close punches, and Close Light Kick in both directions. It checks contact throughout the active window, groundedness, pose durations, actual damage, and recovery to idle. `scripts/review-soy-rig.ts` uses `@napi-rs/canvas` with a small Image/document shim to run the real renderer without a browser. Copy that setup for a focused review script. It initializes body parts, heads, and painted sheets before rendering. Its output is `output/rig-review/`.

Latest checks before the close punches were committed passed lint, production build, Soy tests, and the focused atlas/gameplay/inspector comparisons in both directions. The full review reported 61 animations, 268 frames, and no clipped frames after the close light frame count changed. The build also displayed Vite configuration and bundle size warnings.

The revised Close Light Kick passed lint, production build and Soy gameplay tests. The focused review verified both facings, guard reuse, repeated chamber, floor alignment and contact. The comparison runs at one-sixth speed with an extra pause at guard.

Local helper scripts and review results, available on this machine but currently untracked

- `output/pack-close-light.mjs`, `pack-close-heavy.mjs`, `pack-light-punch.mjs`, `pack-straight.mjs` pack the generated source art.
- `output/review-close-light.ts` and `review-close-heavy.ts` assert the inspector and baked gameplay frames equal the atlas, verify mirroring, and export PNG frames. Run with `node_modules/.bin/tsx.cmd output/review-close-light.ts`, for example.
- `output/compare-close-light.py` and `compare-close-heavy.py` use Pillow to assemble reference comparisons from those exports.
- `output/big-soy-close-light.gif` and `big-soy-close-light-comparison.png` are the latest light review artifacts.
- `output/big-soy-close-heavy.gif` and `big-soy-close-heavy-comparison.png` are the heavy review artifacts.
- Similar standing jab/straight, walk, idle, crouch, and block previews and helpers also exist under `output/`.
- Revised Close Light Kick helpers in `output/clk/` include `pack.mjs`, `review.mjs` and `compare.mjs`. The review exports both facings, `ticks.json` and `contact.png`.

Raw generated close-punch source art used by the packers

```text
C:/Users/s_sme/.codex/generated_images/01a23aae-8b86-7a02-b861-01d8ae37008e/exec-10c88e85-9856-4779-89d7-7abb28caea35.png
C:/Users/s_sme/.codex/generated_images/01a23aae-8b86-7a02-b861-01d8ae37008e/exec-836b4ac6-d2c0-4130-9c6d-9609b7350bac.png
```

The first is the three new heavy poses, the second is the raised-elbow light pose. Original generation sources and local helpers may be absent on another machine. The committed runtime sheets and metadata remain sufficient to render the completed moves. Inspect those sheets to recover the approved reference poses if necessary.

The December 12 Close Light Kick source is `output/clk/source.png` (original `exec-525f2d82-76fe-43ca-8070-7015bad733da.png`). The runtime sheet and generation notes are in `public/assets/animations/soy/`.

## Suggested opening prompt for a new chat

> Read AGENTS.md and the "Start here" section of docs/BIG_SOY_HANDOFF.md. Continue from the latest move and follow my requested next action, one move at a time.

Use that prompt with the next requested action. Maintain this handoff after future approved milestones so fresh chats can begin from the latest state.
