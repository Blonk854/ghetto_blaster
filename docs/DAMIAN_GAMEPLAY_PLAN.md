# Damian gameplay integration

**18 moves approved**

The [artwork checklist](DAMIAN_PAINTED_SPRITE_PLAN.md) covers 64 animation IDs. Integrate and review one move at a time. The live values below are for playtesting.

## Crouching and jumping attacks

Each entry gives startup / active / recovery in 60 Hz ticks, followed by damage. Hitstop pauses both fighters. The [move definitions](../src/game/damianNormals.ts) drive the painted frame timing and the hit windows.

| Attack | Light | Medium | Heavy |
| --- | --- | --- | --- |
| Crouching punch | 7 / 4 / 8 · 56 | 9 / 5 / 14 · 87 | 12 / 6 / 21 · 128 |
| Crouching kick | 7 / 4 / 10 · 54 | 9 / 5 / 15 · 84 | 11 / 5 / 18 · 118 |
| Neutral or backward jump punch | 5 / 7 / 9 · 54 | 7 / 8 / 11 · 83 | 10 / 7 / 14 · 121 |
| Forward jump punch | 5 / 7 / 9 · 54 | 7 / 8 / 11 · 83 | 9 / 8 / 15 · 114 |
| Jump kick in any direction | 6 / 8 / 10 · 60 | 8 / 10 / 12 · 94 | 10 / 8 / 14 · 128 |

At close range, hold down and press J, K, L on contact to chain punches. U, I, O chains low kicks and finishes with a knockdown. Both guards stop the punches. Only crouching guard stops the kicks. Heavy attacks end the chain and leave Damian open after a miss.

Air normals hit overhead. The medium kick has the longest active window. Forward jumping heavy punch trades seven damage for a longer reach and one less tick of startup. An uninterrupted jump lands on tick 35 and returns control on tick 40. Touchdown ends an unfinished attack. Down commands and Aerial Shoulder Toss retain their existing priority.

## Double Russian Suplex gameplay review

- [x] Gameplay approved after review of the [60 fps gameplay video](../output/damian-double-russian-suplex/gameplay.mp4), [one-sixth-speed replay](../output/damian-double-russian-suplex/slow.gif), [contact overlay](../output/damian-double-russian-suplex/contact.png) and [grip on all four opponents](../output/damian-double-russian-suplex/align.png).

While grounded, roll ← ↙ ↓ ↘ → and press O within the 20-tick motion window. Mirror the directions when facing left. Both back directions are required. A plain ↓ ↘ → with O still gives Spinning Clothesline, including from a backward walk. U or I on the half-circle gives Atomic Drop. The throw cannot cancel a normal.

This is Damian’s strongest throw, with his slowest grab and shortest reach. He grabs on ticks 13–15 within 85 pixels, without stepping in, and deals 230 damage once, on the catch. The slams add no damage.

He steps around the opponent on tick 16, lifts on 25 and slams them behind his new stance on 34. He rolls over them through a handstand while they lie on the floor, picks them up from tick 50 and leaps into the second suplex on 56. The second slam lands on tick 65. He recovers through another handstand and lands on 82. He can act on tick 87 and the opponent on tick 112, 177 pixels away. Timings exclude twelve ticks of hitstop on the catch, or fourteen on a knockout.

The reach holds seven ticks longer than the staged preview to make the grab slower. Every pose after it keeps its proposed length. The staged path moves the opponent about 340 pixels forward in open space. Near a wall the pair slides back together so both throws finish inside the arena.

Guarding loses to the throw. Jumping or walking back out of reach avoids it, and Damian stays open until tick 52. It cannot catch an opponent in hitstun, blockstun, landing or wakeup. A projectile that hits Damian breaks either throw. The CPU uses it only at point-blank range.

| Match capture | Result |
| --- | --- |
| [Close catch](../output/damian-double-russian-suplex/hit.gif) | Damian suplexes Big Soy, rolls over him and suplexes him again. |
| [Low guard](../output/damian-double-russian-suplex/guard.gif) | Facing left, Damian catches Dylan holding down-back. |
| [From the wall](../output/damian-double-russian-suplex/wall.gif) | Damian starts at the wall and drives Big Soy back across the arena. |
| [Corner](../output/damian-double-russian-suplex/corner.gif) | Both slams finish with Lorena in the corner. |
| [Jump escape](../output/damian-double-russian-suplex/escape.gif) | Big Soy jumps on tick 7 and Damian misses. |
| [Knockout](../output/damian-double-russian-suplex/ko.gif) | Both slams play out before the KO banner. Damian lands on his feet before he celebrates. |

The silent [capture](../output/damian-double-russian-suplex/gameplay.mjs) uses scripted inputs with the match simulation, camera and renderer. Gold marks the grab box and cyan marks the opponent’s hurtbox. The [gameplay tests](../src/game/engine/damianDoubleRussianSuplex.test.ts) cover both player slots, all four opponents, both walls, every catch tick, competing motions, pose order, hand alignment, misses, cancels, CPU use, projectile interruptions, knockouts and timeouts.

## Atomic Drop gameplay review

- [x] Gameplay approved after review of the [60 fps gameplay video](../output/damian-atomic-drop/gameplay.mp4), [one-sixth-speed replay](../output/damian-atomic-drop/slow.gif), [contact overlay](../output/damian-atomic-drop/contact.png) and [grip on all four opponents](../output/damian-atomic-drop/align.png).

While grounded, roll ← ↙ ↓ ↘ → and press U or I within the 20-tick motion window. Mirror the directions when facing left. Both back directions are required. Walking back into ↓ ↘ → or skipping the back diagonal still gives Spinning Lariat. The half-circle with O gives [Double Russian Suplex](#double-russian-suplex-gameplay-review), and rolling back again gives Dockside Slam. The throw cannot cancel a normal.

Damian steps in up to 30 pixels, reaching opponents up to 114 pixels away. He grabs on ticks 11–14 and deals 180 damage once, on the catch. He scoops on tick 15, lifts on 21, leaps on 31 and dives from 39. Both hit the floor on tick 43. He plants his hands, hops back from tick 49 and lands on 58. He can act on tick 63 and the opponent on tick 90, 205 pixels away. The live timing matches the approved holds. Timings exclude ten ticks of hitstop on the catch, or fourteen on a knockout.

The throw moves the opponent 211–227 pixels forward, depending on the starting distance. At a wall the leap stops short and leaves them in the corner.

Guarding loses to the throw. Jumping or staying out of reach avoids it, and Damian stays open until tick 43. It cannot catch an opponent in hitstun, blockstun, landing or wakeup. A projectile that hits Damian breaks the throw at any height. The CPU rolls the same motion up close and mixes it with Spinning Piledriver and Dockside Slam.

| Throw | Damage | Damian acts before the opponent by | Result |
| --- | --- | --- | --- |
| Dockside Slam | 175 | 17 ticks | Fastest of the three, with 7 ticks of startup |
| Atomic Drop | 180 | 27 ticks | Carries the opponent 211–227 pixels forward |
| Spinning Piledriver | 210 | 33 ticks | Two spins in place and 32 recovery ticks on a miss |
| Double Russian Suplex | 230 | 25 ticks | Slowest grab, shortest reach and the longest carry at about 340 pixels |

| Match capture | Result |
| --- | --- |
| [Close catch](../output/damian-atomic-drop/hit.gif) | Damian lifts Big Soy, leaps forward and dives on top. |
| [Low guard](../output/damian-atomic-drop/guard.gif) | Facing left, Damian catches Dylan holding down-back. |
| [Step in](../output/damian-atomic-drop/step.gif) | From 114 pixels away the step brings Big Soy into reach. |
| [Corner](../output/damian-atomic-drop/corner.gif) | The leap stops short and leaves Lorena in the corner. |
| [Jump escape](../output/damian-atomic-drop/escape.gif) | Big Soy jumps on tick 7 and Damian misses. |
| [Knockout](../output/damian-atomic-drop/ko.gif) | The KO banner waits for the impact. Damian lands on his feet before he celebrates. |

The silent [capture](../output/damian-atomic-drop/gameplay.mjs) uses scripted inputs with the match simulation, camera and renderer. Gold marks the grab box and cyan marks the opponent’s hurtbox. The [gameplay tests](../src/game/engine/damianAtomicDrop.test.ts) cover both player slots, all four opponents, both walls, every catch tick, competing motions, hand alignment, reach, misses, cancels, CPU use, projectile interruptions, knockouts and timeouts.

## Aerial Shoulder Toss gameplay review

- [x] Gameplay approved after review of the [60 fps gameplay video](../output/damian-aerial-shoulder-toss/gameplay.mp4), [one-sixth-speed replay](../output/damian-aerial-shoulder-toss/slow.gif), [contact overlay](../output/damian-aerial-shoulder-toss/contact.png) and [grip on all four opponents](../output/damian-aerial-shoulder-toss/align.png).

While airborne, hold toward an airborne opponent and tap medium punch (D + K on the keyboard facing right). The opponent must be in front, within 85 pixels across and 110 pixels up or down. Otherwise the same input gives the regular jumping medium punch. Down + K still gives Jump Headbutt.

Damian reaches on ticks 3–6 and deals 120 damage once, on the catch. He grips the belt, lifts from tick 8 and releases overhead on tick 13. The opponent turns head-down in flight and lands behind him on ticks 31–34. Damian finishes the toss on tick 20, turns to face them and lands from his own jump. Depending on the height of the catch, he can act on ticks 26–34 and the opponent on ticks 78–81, 177–201 pixels away. Timings exclude eight ticks of hitstop on the catch, or fourteen on a knockout.

A catch near the top of the jump keeps Damian’s normal arc and landing. A low catch lifts him just enough to finish the toss before touchdown. With a wall behind him, he shifts forward to make room. The artwork reaches left, so the live move mirrors it toward the opponent.

A grounded opponent cannot be caught. A miss does no damage. Damian stays in the same jump and cannot attack again until tick 13. A projectile that hits Damian breaks the hold. After the release it no longer matters. The CPU sometimes waits for an approaching jumper and catches them in place of a headbutt.

| Match capture | Result |
| --- | --- |
| [Neutral jumps](../output/damian-aerial-shoulder-toss/hit.gif) | Damian catches Big Soy near the top and throws him over his head. |
| [Jumping in](../output/damian-aerial-shoulder-toss/chase.gif) | Facing left, Damian jumps toward Dylan and catches him on the way. |
| [Low catch](../output/damian-aerial-shoulder-toss/low.gif) | Damian catches Lorena on his way down and still completes the toss. |
| [Out of the corner](../output/damian-aerial-shoulder-toss/wall.gif) | Damian starts at the wall and leaves Big Soy there. |
| [Out of range](../output/damian-aerial-shoulder-toss/miss.gif) | At 150 pixels Damian throws his regular jumping medium punch. |
| [Knockout](../output/damian-aerial-shoulder-toss/ko.gif) | The KO banner and celebration wait for the landing. |

The silent [capture](../output/damian-aerial-shoulder-toss/gameplay.mjs) uses scripted inputs with the match simulation, camera and renderer. Gold marks the grab box and cyan marks the opponent’s hurtbox. The [gameplay tests](../src/game/engine/damianAerialShoulderToss.test.ts) cover both player slots, all four opponents, both walls, every catch tick, high and low catches, hand alignment, competing inputs, misses, CPU use, projectile interruptions, knockouts and timeouts.

## Chest Grab gameplay review

- [x] Gameplay approved after review of the [60 fps gameplay video](../output/damian-chest-grab/gameplay.mp4), [one-sixth-speed replay](../output/damian-chest-grab/slow.gif), [contact overlay](../output/damian-chest-grab/contact.png) and [grip on all four opponents](../output/damian-chest-grab/align.png).

Stand within 85 pixels of a grounded opponent, hold away from them and tap medium punch (A + K on the keyboard facing right). Farther out the same input gives the regular medium punch. Spinning Piledriver’s half-circle takes priority.

Damian kneels, grabs on ticks 3–5 and deals 110 damage once, on the catch. He pulls the opponent in by the collar, drives into the chest on tick 10 and tips them back on tick 19. They land on tick 22, 92 pixels in front. Damian lowers his hands on tick 26 and can act on tick 34. If left idle, he rises over three ticks. The opponent can act on tick 59, seven pixels outside close throw range. Timings exclude six ticks of hitstop on the catch, or fourteen on a knockout.

Each opponent has their own recoil drawings, spacing and lift so the hands meet the collar and then the chest. Lorena and Dylan are pulled off their feet. The staged preview ended with a standing recoil. The live throw finishes with the drop.

Guarding loses to the throw. Jumping or stepping out of range before it connects avoids it, and Damian stays open until tick 26. It cannot catch an opponent in hitstun, blockstun, landing or wakeup. A projectile that hits Damian breaks the throw and drops the opponent. The CPU picks evenly between its five close throws, and still chooses Suplex when its back is near a wall.

| Match capture | Result |
| --- | --- |
| [Standing catch](../output/damian-chest-grab/hit.gif) | Damian pulls Big Soy in, drives into his chest and drops him by the raised knee. |
| [Low guard](../output/damian-chest-grab/guard.gif) | Facing left, Damian catches Dylan holding down-back. |
| [Corner](../output/damian-chest-grab/corner.gif) | Damian makes room and keeps Lorena in the corner. |
| [Jump escape](../output/damian-chest-grab/escape.gif) | Big Soy jumps on tick 2 and takes no damage. |
| [Out of range](../output/damian-chest-grab/range.gif) | At 106 pixels Damian throws his regular medium punch. |
| [Knockout](../output/damian-chest-grab/ko.gif) | The KO banner waits for the impact. Damian gets up before he celebrates. |

The silent [capture](../output/damian-chest-grab/gameplay.mjs) uses scripted inputs with the match simulation, camera and renderer. Gold marks the grab box and cyan marks the opponent’s hurtbox. The [gameplay tests](../src/game/engine/damianChestGrab.test.ts) cover both player slots, all four opponents, both walls, every catch tick, hand alignment, competing inputs, escapes, recovery, CPU use, projectile interruptions, knockouts and timeouts.

## Face Grab gameplay review

- [x] Gameplay approved after review of the [60 fps gameplay video](../output/damian-face-grab/gameplay.mp4), [one-sixth-speed replay](../output/damian-face-grab/slow.gif), [contact overlay](../output/damian-face-grab/contact.png) and [grip on all four opponents](../output/damian-face-grab/align.png).

Stand within 85 pixels of a grounded opponent, hold toward them and tap medium punch (D + K on the keyboard facing right). Farther out the same input gives the regular medium punch. Bouncer Barge’s quarter-circle takes priority. Jumping medium punch and Jump Headbutt are unchanged.

Damian grabs on ticks 3–5 and deals 95 damage once, on the catch. He clamps the face on tick 8 and lifts the opponent off their feet, then shoves them away on tick 20. The shove reuses the reaching drawing. It pushes them to 168 pixels by tick 25 and leaves them standing. Damian can act on tick 30 and the opponent on tick 34. Holding or mashing the command cannot grab again from that distance. Timings exclude five ticks of hitstop on the catch, or fourteen on a knockout.

Each opponent has their own spacing and lift so the forehead sits under Damian’s fingers. Big Soy rises 14 pixels, Damian 39, Lorena 60 and Dylan 64. The lift only moves the drawing. The opponent counts as grounded throughout. A cornered opponent stays at the wall and the shove sends Damian back instead.

Guarding loses to the grab. Jumping or stepping out of range before it connects avoids it, and Damian stays open until tick 26. It cannot catch an opponent in hitstun, blockstun, landing or wakeup. A projectile that hits Damian breaks the hold. The CPU picks evenly between its close throws, and still chooses Suplex when its back is near a wall.

| Match capture | Result |
| --- | --- |
| [Standing catch](../output/damian-face-grab/hit.gif) | Damian clamps Big Soy’s face, lifts him and shoves him away. |
| [Low guard](../output/damian-face-grab/guard.gif) | Facing left, Damian catches Dylan holding down-back and lifts him by the face. |
| [Corner](../output/damian-face-grab/corner.gif) | Lorena stays at the wall and Damian slides back. |
| [Jump escape](../output/damian-face-grab/escape.gif) | Big Soy jumps on tick 2 and takes no damage. |
| [Out of range](../output/damian-face-grab/range.gif) | At 106 pixels Damian throws his regular medium punch. |
| [Knockout](../output/damian-face-grab/ko.gif) | The shove knocks the opponent down and brings up the KO banner. |

The silent [capture](../output/damian-face-grab/gameplay.mjs) uses scripted inputs with the match simulation, camera and renderer. Gold marks the grab box and cyan marks the opponent’s hurtbox. The [gameplay tests](../src/game/engine/damianFaceGrab.test.ts) cover both player slots, all four opponents, both walls, every catch tick, hand alignment, competing inputs, escapes, repeat attempts, CPU use, projectile interruptions, knockouts and timeouts.

## Grounder gameplay review

- [x] Gameplay approved after review of the [60 fps gameplay video](../output/damian-grounder/gameplay.mp4), [one-sixth-speed replay](../output/damian-grounder/slow.gif), [contact overlay](../output/damian-grounder/contact.png) and [grip on all four opponents](../output/damian-grounder/align.png).

Stand within 85 pixels of a grounded opponent, hold toward them and tap medium kick (D + I on the keyboard facing right). Farther out the same input gives the regular medium kick. Spinning Lariat’s quarter-circle takes priority.

Damian grabs on ticks 3–5 and deals 105 damage once, on the catch. He hoists the opponent from tick 6 and slams them down in front on tick 14. He holds the squat until tick 26, when he can act. If left idle, he rises over three ticks. The opponent lands 128 pixels away and can act on tick 53. Timings exclude seven ticks of hitstop on the catch, or fourteen on a knockout.

The windup drawing reaches behind Damian’s back. The live throw mirrors it so both hands hold the opponent in front, and he finishes on the side he started. Both drawings are the approved artwork. The inspector still plays the original strip.

Guarding loses to the throw. Jumping or stepping out of range before it connects avoids it, and Damian stays open until tick 26. It cannot catch an opponent in hitstun, blockstun, landing or wakeup. A projectile that hits Damian breaks the throw and drops the opponent. The CPU mixes Grounder into its close throws.

| Throw | Damage | Damian acts before the opponent by | Opponent finishes |
| --- | --- | --- | --- |
| Grounder | 105 | 27 ticks | On the floor in front |
| Bite Grab | 120 | −6 ticks | Standing in front |
| Suplex | 130 | 33 ticks | On the floor behind |
| Face Grab | 95 | 4 ticks | Standing 168 pixels away |
| Chest Grab | 110 | 25 ticks | On the floor, 92 pixels in front |

| Match capture | Result |
| --- | --- |
| [Standing catch](../output/damian-grounder/hit.gif) | Damian hoists Big Soy and slams him down in front. |
| [Low guard](../output/damian-grounder/guard.gif) | Facing left, Damian catches Dylan holding down-back. |
| [Corner](../output/damian-grounder/corner.gif) | Damian steps back to make room and keeps Lorena in the corner. |
| [Jump escape](../output/damian-grounder/escape.gif) | Big Soy jumps on tick 2 and takes no damage. |
| [Out of range](../output/damian-grounder/range.gif) | At 106 pixels Damian throws his regular medium kick. |
| [Knockout](../output/damian-grounder/ko.gif) | The KO banner waits for the impact. Damian rises from the squat before he celebrates. |

The silent [capture](../output/damian-grounder/gameplay.mjs) uses scripted inputs with the match simulation, camera and renderer. Gold marks the grab box and cyan marks the opponent’s hurtbox. The [gameplay tests](../src/game/engine/damianGrounder.test.ts) cover both player slots, all four opponents, both walls, every catch tick, competing inputs, escapes, recovery, CPU use, projectile interruptions, knockouts and timeouts.

## Suplex gameplay review

- [x] Gameplay approved after review of the [60 fps gameplay video](../output/damian-suplex/gameplay.mp4), [one-sixth-speed replay](../output/damian-suplex/slow.gif), [contact overlay](../output/damian-suplex/contact.png) and [grip on all four opponents](../output/damian-suplex/align.png).

Stand within 85 pixels of a grounded opponent, hold away from them and tap heavy punch (A + L on the keyboard facing right). Farther out the same input gives the regular heavy punch. Spinning Piledriver’s half-circle takes priority. Toward + L still gives Bite Grab.

Damian grabs on ticks 3–5 and deals 130 damage once, on the catch. He scoops on tick 6, lifts the opponent overhead on 12, arches back on 17 and falls from 21. Both backs hit the floor on tick 26, with the opponent now behind him. Damian kneels, rises and turns to face them on tick 40, when he can act. The opponent can act on tick 73, 158–164 pixels away. The same timing applies to all four. Timings exclude eight ticks of hitstop on the catch, or fourteen on a knockout.

With a wall behind him, Damian shuffles out during the scoop and lift to make room, then leaves the opponent in the corner. Guarding loses to the throw. Jumping or stepping out of range before it connects avoids it, and Damian stays open until tick 26. It cannot catch an opponent in hitstun, blockstun, landing or wakeup. A projectile that hits Damian breaks the throw and drops the opponent.

The CPU mixes its close throws, and always chooses Suplex when its back is near a wall.

| Match capture | Result |
| --- | --- |
| [Standing catch](../output/damian-suplex/hit.gif) | Damian throws Big Soy behind him and turns to face him. |
| [Low guard](../output/damian-suplex/guard.gif) | Facing left, Damian catches Dylan holding down-back. |
| [Out of the corner](../output/damian-suplex/wall.gif) | Damian starts with his back to the wall and trades places with Lorena. |
| [Jump escape](../output/damian-suplex/escape.gif) | Big Soy jumps on tick 2 and takes no damage. |
| [Out of range](../output/damian-suplex/range.gif) | At 106 pixels Damian throws his regular heavy punch. |
| [Knockout](../output/damian-suplex/ko.gif) | The KO banner waits for the impact. Damian gets up and turns around before he celebrates. |

The silent [capture](../output/damian-suplex/gameplay.mjs) uses scripted inputs with the match simulation, camera and renderer. Gold marks the grab box and cyan marks the opponent’s hurtbox. The [gameplay tests](../src/game/engine/damianSuplex.test.ts) cover both player slots, all four opponents, both walls, every catch tick, hand alignment, competing inputs, escapes, CPU use, projectile interruptions, knockouts and timeouts.

## Bite Grab gameplay review

- [x] Gameplay approved after review of the [60 fps gameplay video](../output/damian-bite-grab/gameplay.mp4), [quarter-speed replay](../output/damian-bite-grab/slow.gif) and [contact overlay](../output/damian-bite-grab/contact.png).

Stand within 85 pixels of a grounded opponent, hold toward them and tap heavy punch (D + L on the keyboard facing right). Farther out the same input gives the regular heavy punch. Bouncer Barge and Spinning Piledriver motions take priority. The CPU can use the same command up close.

Damian grabs on ticks 3–5 and deals 120 damage once, on the catch. He pulls the opponent in and bites on ticks 18, 36 and 54. The bites add no damage. He lets go on tick 64, leaving the opponent standing 112 pixels away. The opponent can act on tick 70 and Damian on tick 76, so the opponent moves first. Holding or mashing the command cannot grab again from that distance. Timings exclude five ticks of hitstop on the catch, or fourteen on a knockout.

Guarding and Bouncer Barge’s armor both lose to the grab. Jumping or stepping out of range before it connects avoids it, and Damian stays open until tick 26. It cannot catch an opponent in hitstun, blockstun, landing or wakeup. A projectile that hits Damian breaks the hold.

| Match capture | Result |
| --- | --- |
| [Standing catch](../output/damian-bite-grab/hit.gif) | Damian catches Big Soy on tick 3, bites three times and lets go. |
| [Low guard](../output/damian-bite-grab/guard.gif) | Dylan holds down-back and still gets caught. He is pulled upright for the bites. |
| [Jump escape](../output/damian-bite-grab/escape.gif) | Big Soy jumps on tick 2 and takes no damage. |
| [Out of range](../output/damian-bite-grab/range.gif) | At 106 pixels Damian throws his regular heavy punch. |
| [Corner knockout](../output/damian-bite-grab/ko.gif) | The catch decides the round. Lorena falls after the third bite, then Damian celebrates. |

The silent [capture](../output/damian-bite-grab/gameplay.mjs) uses scripted inputs with the match simulation, camera and renderer. Gold marks the grab box and cyan marks the opponent’s hurtbox. The [gameplay tests](../src/game/engine/damianBiteGrab.test.ts) cover both player slots, all four opponents, both walls, every catch tick, competing inputs, escapes, repeat attempts, CPU use, projectile interruptions, knockouts and timeouts.

## Knee Drop gameplay review

- [x] Gameplay approved after review of the [60 fps gameplay video](../output/damian-knee-drop/gameplay.mp4), [guard comparison](../output/damian-knee-drop/guard-comparison.gif), [one-sixth-speed replay](../output/damian-knee-drop/slow.gif) and [contact overlay](../output/damian-knee-drop/contact.png).

After Damian starts falling, hold down and tap heavy kick (S + O on the keyboard). This works on forward, neutral and backward jumps. Pressing too early gives his regular jumping heavy kick. The CPU can use the same command on a short approach.

The knee has three ticks of startup and can hit once on ticks 3–13 for 99 damage. Only the leading knee hits. Stand and hold away to block without chip damage. A crouching guard loses to the overhead, and an airborne opponent gets knocked down. Damian keeps his jump arc and cannot attack again before landing. The pose lasts up to 14 ticks, ending on touchdown at the latest. Damian lands on jump tick 35 and regains control on tick 40. Timings exclude seven ticks of hitstop on hit or five on block.

| Match capture | Result |
| --- | --- |
| [Forward jump](../output/damian-knee-drop/hit.gif) | Damian presses on jump tick 21 and hits Big Soy on tick 26. Big Soy recovers on tick 46. |
| [Low guard](../output/damian-knee-drop/low.gif) | Dylan takes 99 damage on tick 24 and recovers on tick 44. |
| [Standing guard](../output/damian-knee-drop/block.gif) | At the same starting distance Dylan blocks on tick 24 and can act on tick 38. |
| [Airborne hit](../output/damian-knee-drop/air.gif) | Facing left, Damian knocks Lorena out of her jump. |
| [Late contact](../output/damian-knee-drop/late.gif) | Damian reaches Big Soy on tick 34, just before landing. Big Soy recovers on tick 54. |
| [Miss](../output/damian-knee-drop/miss.gif) | Big Soy stays beyond the knee’s reach. |

The silent [capture](../output/damian-knee-drop/gameplay.mjs) uses scripted inputs with the match simulation, camera and renderer. The [gameplay tests](../src/game/engine/damianKneeDrop.test.ts) cover both player slots, all four opponents, both walls, input timing, CPU use, guard, landing, projectile interruptions, knockouts and timeouts.

## Jump Headbutt gameplay review

- [x] Gameplay approved after review of the [60 fps gameplay video](../output/damian-jump-headbutt/gameplay.mp4), [one-sixth-speed replay](../output/damian-jump-headbutt/slow.gif) and [contact overlay](../output/damian-jump-headbutt/contact.png).

During any jump, hold down and tap medium punch (S + K on the keyboard). Aim to meet an airborne opponent in front of Damian near the top of his jump. K alone still gives the regular jumping medium punch. Down + L still gives Siberian Splash.

The painted pose lasts 12 ticks. After three ticks of startup, the forehead can connect on ticks 3–7. One hit deals 83 damage, freezes both fighters for six ticks and knocks the opponent down. Recovery takes four ticks. Damian keeps his jump momentum throughout. Touchdown ends the attack and starts his usual five-tick landing.

| Match capture | Result |
| --- | --- |
| [Forward jump](../output/damian-jump-headbutt/hit.gif) | Damian starts on jump tick 11 and catches Big Soy on tick 14, the first active tick. |
| [Neutral jump](../output/damian-jump-headbutt/intercept.gif) | Facing left, Damian jumps straight up to intercept Lorena. |
| [Late contact](../output/damian-jump-headbutt/late.gif) | Damian reaches Dylan on jump tick 18, the last active tick. |
| [Grounded opponent](../output/damian-jump-headbutt/ground.gif) | Big Soy stays on his feet and takes no damage. |
| [Miss](../output/damian-jump-headbutt/miss.gif) | Dylan jumps beyond Damian’s reach. |

The silent [capture](../output/damian-jump-headbutt/gameplay.mjs) uses scripted inputs with the match simulation, camera and renderer. The [gameplay tests](../src/game/engine/damianJumpHeadbutt.test.ts) cover all four opponents, both facings, CPU use, landing, projectile interruptions, corner knockouts and timeouts.

## Siberian Splash gameplay review

- [x] Gameplay approved after review of the [60 fps gameplay video](../output/damian-siberian-splash/gameplay.mp4), [cross-up guard comparison](../output/damian-siberian-splash/guard-comparison.gif), [one-sixth-speed replay](../output/damian-siberian-splash/slow.gif) and [contact overlay](../output/damian-siberian-splash/contact.png).

During any jump, hold down and tap L. On the keyboard use S + L after takeoff. Down takes priority over Forward Jumping Heavy Punch. A forward jump gives Damian the momentum to cross over a nearby opponent. To block, stand and hold away from Damian’s position at contact. A defender pinned to the wall keeps the original guard direction.

Damian winds up for five ticks. His chest and trailing legs share one attack box on ticks 5–21, dealing 83 damage once. He keeps his jump arc and faces the opponent on landing. An early Splash returns to the descent pose when its attack window ends. A late Splash ends on touchdown. Damian cannot attack again until jump tick 40, after landing on tick 35. Timings exclude six ticks of hitstop on hit or four on block.

| Match capture | Result |
| --- | --- |
| [Front hit](../output/damian-siberian-splash/hit.gif) | Damian starts on jump tick 13 and hits on tick 26. Big Soy recovers on tick 43. |
| [Cross-up](../output/damian-siberian-splash/cross.gif) | Big Soy walks under Damian, then holds the original guard direction and gets hit. |
| [Cross-up blocked](../output/damian-siberian-splash/cross-block.gif) | Holding away from the new side blocks the dive without chip damage. Big Soy can act on tick 38. |
| [Low guard](../output/damian-siberian-splash/crouch.gif) | The overhead catches Dylan on tick 32. |
| [Air-to-air hit](../output/damian-siberian-splash/air.gif) | An earlier Splash knocks Lorena out of the air. |
| [Miss](../output/damian-siberian-splash/miss.gif) | Damian finishes his jump out of range. |

The silent [capture](../output/damian-siberian-splash/gameplay.mjs) uses scripted inputs in the match simulation, camera and renderer. Gold marks Damian’s attack box and cyan marks the opponent’s hurtbox. The [gameplay tests](../src/game/engine/damianSiberianSplash.test.ts) cover both player slots, corner spacing, guard changes, landing, CPU use and interruptions.

## Forward Jumping Heavy Punch gameplay review

- [x] Gameplay approved after review of the [60 fps gameplay video](../output/damian-forward-jumping-heavy-punch/gameplay.mp4), [one-sixth-speed replay](../output/damian-forward-jumping-heavy-punch/slow.gif) and [contact overlay](../output/damian-forward-jumping-heavy-punch/contact.png).

Jump toward the opponent and tap L once airborne. The direction comes from Damian’s jump velocity at takeoff. Releasing forward or holding back during flight keeps the horizontal punch. Neutral and backward jumps retain their regular heavy punch. Down + L selects Siberian Splash.

The punch now has nine ticks of windup, eight of extension and fifteen of recovery. Only the forward arm hits on ticks 9–16, dealing 114 damage once. A hit freezes both fighters for nine ticks, a block for seven. It knocks down an airborne opponent and beats crouch guard on a late jump-in. Standing guard takes no damage. Press L on jump tick 20 for contact on tick 29 at the tested 260-unit spacing.

The archived review clips below show the original 5/8/9 timing and 83 damage.

| Match capture | Result |
| --- | --- |
| [Air-to-air hit](../output/damian-forward-jumping-heavy-punch/air.gif) | Pressing L on jump tick 8 catches Big Soy on tick 13. |
| [Standing hit](../output/damian-forward-jumping-heavy-punch/hit.gif) | Pressing L on tick 24 connects on tick 29. Big Soy can act again on tick 46. |
| [Standing guard](../output/damian-forward-jumping-heavy-punch/block.gif) | Lorena blocks on tick 29 and regains control on tick 41. |
| [Low guard](../output/damian-forward-jumping-heavy-punch/crouch.gif) | Dylan holds down-back. The punch connects on tick 34, just before touchdown. |
| [Miss](../output/damian-forward-jumping-heavy-punch/miss.gif) | Damian pulls back his arm, descends and lands out of range. |

Original capture timings exclude six ticks of hitstop on hit or four on block. The silent [capture](../output/damian-forward-jumping-heavy-punch/gameplay.mjs) runs scripted inputs through the match simulation, camera and renderer. Gold marks the attack box and cyan marks the opponent’s hurtbox. The [gameplay tests](../src/game/engine/damianForwardJumpingHeavyPunch.test.ts) cover both facings, all four opponents, CPU jump-ins, interruptions and round endings.

## Forward Heavy Kick gameplay review

- [x] Gameplay approved after review of the [60 fps gameplay video](../output/damian-forward-heavy-kick/gameplay.mp4), [one-sixth-speed replay](../output/damian-forward-heavy-kick/slow.gif) and [contact overlay](../output/damian-forward-heavy-kick/contact.png).

Hold toward the opponent and tap O while grounded to punish low guard. Neutral or back + O keeps Roundhouse Sweep. Down-forward + O still sweeps low. The buffered direction comes from the button press. Completed Spinning Clothesline and Dockside Slam motions take priority. The overhead cannot chain into or out of another attack.

The step, pivot and knee lift each take five ticks. Only the extended leg on ticks 15–19 can deal 129 damage and knock down. The tuck takes six ticks. Damian advances up to 112 pixels before settling into a vulnerable crouch on tick 26. The painted poses supply the lift and Damian remains grounded for combat. At tick 40 he can move, guard or attack immediately. If left idle, he rises over three ticks.

On first-tick contact, standing guard recovers on tick 32 with no chip damage. A grounded hit lets Soy, Dylan and Damian act again on tick 62. Lorena’s airborne knockdown takes until tick 79. These counts exclude nine ticks of hitstop on hit or seven on block.

| Match capture | Result |
| --- | --- |
| [Standing hit](../output/damian-forward-heavy-kick/hit.gif) | Damian steps into Big Soy and knocks him down on tick 15. |
| [Low guard](../output/damian-forward-heavy-kick/crouch.gif) | Dylan holds down-back and the overhead connects. |
| [Standing guard](../output/damian-forward-heavy-kick/block.gif) | Lorena blocks and recovers eight ticks before Damian. |
| [Late hit](../output/damian-forward-heavy-kick/range.gif) | At 179 pixels the last active tick catches Big Soy. |
| [Miss](../output/damian-forward-heavy-kick/miss.gif) | Damian completes the full advance and lands in a crouch. |

The silent [capture](../output/damian-forward-heavy-kick/gameplay.mjs) uses scripted inputs in the match simulation, camera and renderer. Gold marks the attack box and cyan marks the opponent’s hurtbox. The [gameplay tests](../src/game/engine/damianForwardHeavyKick.test.ts) include both facings, all four opponents and CPU use against low guard beyond chop range.

## Forward Light Kick gameplay review

- [x] Gameplay approved after review of the [60 fps gameplay video](../output/damian-forward-light-kick/gameplay.mp4), [one-sixth-speed replay](../output/damian-forward-light-kick/slow.gif) and [contact overlay](../output/damian-forward-light-kick/contact.png).

While grounded, hold toward the opponent and tap U. The buffer uses the direction at the press. Neutral or back + U keeps the low snap kick. Down-forward + U keeps the crouching light kick. Jumping U, Spinning Lariat and Dockside Slam retain their inputs.

Damian hops up to 80 pixels forward and rises 30 pixels. His advance stops at the opponent or wall. The knee deals 53 damage once during the tuck on ticks 8–11. The descent takes eight ticks and Damian can act on landing at tick 20. The hop cannot be canceled. On first-tick contact the defender can act on tick 22 after a hit or tick 18 after guarding. These counts exclude four ticks of hitstop on hit or three on block.

| Match capture | Result |
| --- | --- |
| [Close hit](../output/damian-forward-light-kick/hit.gif) | The knee connects with Big Soy on tick 8. |
| [Late hit](../output/damian-forward-light-kick/range.gif) | From 135 pixels away, the last active tick connects. |
| [Standing guard](../output/damian-forward-light-kick/block.gif) | Lorena blocks without taking damage. |
| [Crouch](../output/damian-forward-light-kick/crouch.gif) | Dylan ducks under the knee. The CPU can choose the chop against crouchers. |
| [Miss](../output/damian-forward-light-kick/miss.gif) | Damian advances the full distance and lands in guard. |

The silent [capture](../output/damian-forward-light-kick/gameplay.mjs) runs scripted inputs through the match simulation, camera and renderer. Gold marks the knee attack box and cyan marks the opponent’s hurtbox. See the [gameplay tests](../src/game/engine/damianForwardLightKick.test.ts).

## Forward Light Punch gameplay review

- [x] Gameplay approved after review of the [60 fps gameplay video](../output/damian-forward-light-punch/gameplay.mp4), [one-sixth-speed replay](../output/damian-forward-light-punch/slow.gif) and [contact overlay](../output/damian-forward-light-punch/contact.png).

Hold toward the opponent and tap J while standing or walking. The input buffer remembers the direction at the button press. Neutral and back + J keep the jab. Down-forward + J keeps the crouch poke. Completed Bouncer Barge and Spinning Piledriver motions take priority.

The chop deals 51 damage once. The raise and swing take seven ticks, the hand connects on ticks 7–9, and the follow-through takes seven ticks. Damian regains control on tick 17, excluding four ticks of hitstop or three on block. The hand reaches about 21 world pixels farther than the jab. Damian stays planted and must finish recovery. The CPU can use the chop at midrange.

| Match capture | Result |
| --- | --- |
| [Walk-in against Big Soy](../output/damian-forward-light-punch/hit.gif) | Damian stops walking to chop at waist height. |
| [Jab and chop at 143 pixels](../output/damian-forward-light-punch/range.gif) | From identical positions the jab misses and the chop lands. |
| [Lorena blocks](../output/damian-forward-light-punch/block.gif) | Both standing and low guard prevent all damage. |
| [Dylan crouches](../output/damian-forward-light-punch/crouch.gif) | A crouch without guard is vulnerable. |
| [Miss](../output/damian-forward-light-punch/miss.gif) | Damian follows through without stepping forward. |

The silent [capture](../output/damian-forward-light-punch/gameplay.mjs) uses scripted inputs in the match simulation, camera and renderer. Gold marks the attack box and cyan marks the opponent’s hurtbox. See the [gameplay tests](../src/game/engine/damianForwardLightPunch.test.ts).

## Spinning Clothesline gameplay review

- [x] Gameplay approved after the [60 fps gameplay video](../output/damian-spinning-clothesline/gameplay.mp4) and [sweep timing](../output/damian-spinning-clothesline/contact.png).

While grounded, roll ↓ ↘ → and press O. Mirror the motion when facing left. U and I still give Spinning Lariat. A plain O keeps the low sweep, and quarter-circle back plus O keeps Dockside Slam. The CPU can choose Clothesline against a player walking in from midrange.

Each phase can connect once on either side, including on block. The opening sweeps cover ticks 9–11, 15–17 and 21–23. The extra turn covers ticks 27–29 and 33–35. A clean hit during the extra turn knocks down and returns control on tick 39. A block or miss on that turn leaves Damian vulnerable until tick 48. Timings exclude hitstop.

| Match capture | Result |
| --- | --- |
| [Two hits against Big Soy](../output/damian-spinning-clothesline/two-hit.gif) | The opener deals 80 damage and holds a grounded target for the 80-damage finish. The two hits freeze for 6 and 9 ticks respectively. |
| [Lorena walks in late](../output/damian-spinning-clothesline/late-entry.gif) | The last sweep alone scores one 80-damage knockdown. |
| [Dylan blocks both hits](../output/damian-spinning-clothesline/guard.gif) | Each block costs 8 health. Dylan can also duck after the first block. |
| [Dylan counters low](../output/damian-spinning-clothesline/counter.gif) | Crouching avoids both phases. Dylan sweeps Damian during the extra recovery. |

The [capture script](../output/damian-spinning-clothesline/gameplay.mjs) drives the match simulation, camera and renderer with scripted inputs. The video is silent. Gold boxes identify the hits, gray boxes show sweeps that cannot hit again in that phase, and cyan shows the opponent’s hurtbox. See [move data](../src/game/damianSpins.ts) and [gameplay tests](../src/game/engine/damianSpinningClothesline.test.ts).

## Spinning Lariat gameplay review

- [x] Gameplay approved after the [60 fps match capture](../output/damian-spinning-lariat/gameplay.mp4) and [sweep timing and contact boxes](../output/damian-spinning-lariat/contact.png).

Roll ↓ ↘ → and press U or I while grounded. Mirror the motion when facing left. The CPU uses the same command against jump-ins. The same motion with O selects Spinning Clothesline.

Damian stays in place for 27 simulation ticks. The three sweeps can hit on ticks 9–11, 15–17 and 21–23. The side views have no attack boxes. Only one sweep can connect, even on block. Control returns on tick 27, excluding hitstop. There is no armor, projectile immunity or cancel from a normal.

| Match capture | Outcome |
| --- | --- |
| [Big Soy jumps in](../output/damian-spinning-lariat/anti-air.gif) | One 120-damage knockdown with 9 ticks of hitstop. A rear hit launches the opponent away from Damian. |
| [Lorena guards](../output/damian-spinning-lariat/guard.gif) | Standing guard takes 12 chip damage with 7 ticks of hitstop and 12 ticks of blockstun. |
| [Dylan sweeps](../output/damian-spinning-lariat/sweep.gif) | The high strike misses a crouched target. A low kick interrupts Damian. |

The [capture script](../output/damian-spinning-lariat/gameplay.mjs) sends scripted inputs through the match simulation, camera and renderer. The clips are silent. Gold marks the sweep areas or counterattack and cyan shows the opponent’s hurtbox. See [move data](../src/game/damianSpins.ts) and [tests](../src/game/engine/damianSpinningLariat.test.ts).

## Spinning Piledriver gameplay review

- [x] Gameplay approved after the [60 fps match capture](../output/damian-spinning-piledriver/gameplay.mp4) and [contact overlay](../output/damian-spinning-piledriver/contact.png).

At close range, roll → ↘ ↓ ↙ ← and press J, K or L within the 20-tick motion window. Mirror the directions when facing left. The CPU uses the same command. The throw cannot cancel a normal. It beats guard and misses a jumping opponent. Both existing quarter-circles remain available.

| Outcome | Live behavior at 60 Hz, excluding hitstop |
| --- | --- |
| [Catch against Big Soy](../output/damian-spinning-piledriver/catch.gif) | Grab on ticks 11–14. Award 210 damage once and freeze for 12 ticks. Scoop on 15, spin twice from 21, slam on 45, release on 51 and recover on 59. |
| [Miss against Lorena](../output/damian-spinning-piledriver/miss.gif) | Return to the guard drawing on tick 15. Controls remain locked for 32 recovery ticks until tick 47. |
| [Corner KO against Dylan](../output/damian-spinning-piledriver/finish.gif) | Lock in the result on catch, show the KO banner on impact and start victory upon release. |

The [capture script](../output/damian-spinning-piledriver/gameplay.mjs) sets starting positions, match point and health, then runs scripted controls through the live simulation, camera and renderer. The silent video includes the game's match-winning slow motion. In the overlay, gold marks the grab box and opponent pivot, and cyan marks the target hurtbox. See the [throw timing](../src/game/damianThrows.ts) and [regression tests](../src/game/engine/damianSpinningPiledriver.test.ts).

## Keep Damian’s existing game intact

| Live command | Keep | Reason to choose it |
| --- | --- | --- |
| ↓ ↘ → + punch | Bouncer Barge · 145 damage | Armored approach and existing normal cancels |
| ↓ ↙ ← + kick | Dockside Slam · 175 damage | Reliable grab with 7 ticks of startup, 4 active and 26 recovery |
| Neutral O or ↓ + O | Standing or crouching low sweep | Preserve low pressure while → + O adds a high attack |

Directions are relative to Damian, shown facing right. A/D move, S crouches and W jumps. J/K/L are light, medium and heavy punches. U/I/O are light, medium and heavy kicks. In the tables, commas mean any one of the listed buttons. Timings use the 60 Hz simulation and exclude hitstop.

## Proposed move order and controls

### 1. Signature moves

| Move | Command | First playable version |
| --- | --- | --- |
| Spinning Piledriver | → ↘ ↓ ↙ ← + J, K or L | Close, unblockable punish. Two spins. Start at 210 damage with less reach and more recovery on a miss than Dockside Slam. |
| Spinning Lariat | ↓ ↘ → + U or I | Short spin to intercept jump-ins. Use the 27-tick clip. One hit maximum. Leave the legs vulnerable. |
| Spinning Clothesline | ↓ ↘ → + O | Longer spin to catch a delayed approach. Use the 39-tick clip. Allow a second hit only on the extra turn. Increase recovery on block or miss. |

For both spins, enable arm contact only on the extended front and back drawings. Mirror the two arm boxes from the current pose and count a simultaneous overlap once. Keep the attack blockable from either side. Start without projectile immunity.

### 2. Ground approaches

| Move | Command | First playable version |
| --- | --- | --- |
| Forward Light Punch | → + J | Fast mid chop. Use 7/3/7 startup, active and recovery ticks. Make the descending hand the contact point. |
| Forward Light Kick | → + U | Short hopping knee. Use 8/4/8 with up to 80 px forward travel and 30 px rise. Standing guard blocks it and crouchers duck under it. |
| Forward Heavy Kick | → + O | Advancing overhead to punish crouch guard. Use 15/5/20 with up to 112 px of travel. The high kick hits, the tuck and crouch recover. |

Stop travel against the opponent or wall. The hop uses its own arc and returns to guard on schedule. Prevent an extra jump or air attack during these moves. Test the standing sweep and all six crouching buttons after adding direction checks.

### 3. Air attacks

| Move | Command once airborne | First playable version |
| --- | --- | --- |
| Forward Jumping Heavy Punch | L during a forward jump | Horizontal fist with 9/8/15 timing. Use takeoff direction even if the player releases forward. Neutral and backward jumps keep the old heavy punch. |
| Siberian Splash | ↓ + L | Five-tick windup, then a chest-first dive. Allow a single cross-up as Damian passes over the opponent. End contact on landing. |
| Jump Headbutt | ↓ + K | Short forward air-to-air strike near the apex. The forehead hits once on ticks 3–7 of the 12-tick pose. |
| Knee Drop | ↓ + O while descending | Overhead with three ticks of startup and up to eleven active ticks. Before descent, use the regular jumping heavy kick. |

Keep normal jump momentum through recovery and use Damian’s five-tick landing. Only Splash can hit behind Damian. Check guard direction at contact, lock the side for hitstop, and remove attack boxes on touchdown. Start with standing guard required for jump-ins against grounded targets.

### 4. Close throws and holds

Require a standing Damian and an eligible grounded opponent in front, initially less than 85 world pixels apart, measured center to center. The direction describes the input. The result column specifies where the opponent finishes.

| Move | Close command | Result and release rule |
| --- | --- | --- |
| Suplex | ← + L | Throw behind Damian, switch sides and turn after the kneeling recovery. |
| Grounder | → + I | Fast knockdown in front. Release on the second pose and rise from the crouch. |
| Face Grab | → + K | Lift briefly, then push away in front. Play the 8 + 12 ticks once. |
| Chest Grab | ← + K | Kneel and press once for 8 + 12 ticks. Drop the opponent close in front and recover from crouch. |
| Bite Grab | → + L | Pull in once, repeat the last two poses for three bites total, then separate. No button mashing or indefinite hold. |

Start close throws below Dockside Slam’s damage, around 95–135. Reward positioning and give the defender time to act after a standing release. Test that holding the original command cannot recapture them.

### 5. Air catch and traveling throws

| Move | Command | First playable version |
| --- | --- | --- |
| Aerial Shoulder Toss | Airborne → + K near an airborne opponent | Require a target in front within 85 px horizontally and 110 px vertically. Catch, lift and release on the third pose. Finish low catches before landing. |
| Atomic Drop | ← ↙ ↓ ↘ → + U or I | Carry forward for corner positioning. Start with the 58-tick sequence, impact at tick 43 and normal landing. Aim near Dockside Slam damage. |
| Double Russian Suplex | ← ↙ ↓ ↘ → + O | Shortest reach and slowest grab startup. One capture through both slams. Try the 75-tick sequence with impacts at ticks 27 and 58, then land. Start near 230 damage total. |

## Resolve inputs consistently

1. **Ground motions first.** Prefer a completed half-circle over an overlapping quarter-circle. For kicks, test ← ↙ ↓ ↘ → before ↓ ↘ →. For punches, test → ↘ ↓ ↙ ← before a buffered ↓ ↘ →. Require both diagonals in order for half-circles and try a 20-tick window. Preserve the existing 16-tick quarter-circle window. Consume the matched motion once. A deliberate throw motion out of reach produces a punishable miss.
2. **Then context.** Down with a grounded button keeps the crouching normal unless a motion won. Check standing close throws before forward attacks. Out of range, use the original button’s normal. Check eligibility again on the active tick. If the target escaped after startup, finish the miss.
3. **In the air**, down commands beat travel variants and the air catch. Without down, check the air catch, then forward-jump L, then the usual air button. A failed range check for → + K gives the normal jumping medium punch. Discard stale air commands at landing.
4. **Buffer once.** Store the direction at button press and the jump direction at takeoff. Keep the 8-tick normal and 10-tick special buffers and hitstop behavior. Start new moves from neutral without chain cancels. Preserve existing Barge and Dockside cancel routes. Reject new grabs against hitstun, blockstun, invulnerability, landing, knockdown or a held target. Holding guard alone remains throwable.

## First implementation milestone · approved

Use Spinning Piledriver to verify a whole throw before adding the others.

- Register Damian’s existing `special3` animation as a move in [characters.ts](../src/game/characters.ts). Add the half-circle to [inputBuffer.ts](../src/game/engine/inputBuffer.ts). Start with 11 startup ticks, 4 active ticks and 32 recovery ticks on a miss. Stop the missed animation before the scoop.
- On catch, align the grip to the actual catch distance. Play poses 5–8 twice, hit the floor at tick 45 and release at tick 51. Keep the one-turn inspector intact. Test the earliest and latest possible catches.
- Compare with Dockside Slam at the same distance. A jump beats the grab, a blocking opponent gets caught, and a miss leaves a clear punish window. Show a normal-speed match, a miss, a corner finish and an overlay with grip and contact boxes. Stop for review.

## Shared engine work

- **Move selection.** Add a Damian move table following the existing [Soy](../src/game/soyMoves.ts) and [Dylan](../src/game/dylanThrows.ts) examples. Use a typed Damian command key for extra specials and throws so [types.ts](../src/game/types.ts) does not require unused moves on every fighter. Resolve commands in the live input and cancel paths.
- **Paired movement.** Extend the existing `bodyToss` path in [combatCollision.ts](../src/game/engine/combatCollision.ts) and [fighterControl.ts](../src/game/engine/fighterControl.ts). Share one timeline for grip offsets, rotation, side changes, impact cues and release. Advance from simulation ticks, freeze both players in hitstop, and move the pair together at walls. Clear the grip on interruption or round reset.
- **Damage and presentation.** Follow Dockside’s single damage award on catch for the first pass. Repeated bites and slam impacts get separate effects without additional health deductions. Keep a finishing throw visible until release. Use [combatHelpers.ts](../src/game/engine/combatHelpers.ts), [matchRenderer.ts](../src/game/rendering/matchRenderer.ts), [camera.ts](../src/game/engine/camera.ts) and [simulation.ts](../src/game/engine/simulation.ts) to keep contact, shadows, camera and victory timing aligned.
- **Controls and CPU.** Add each playable command to [ControlsReference.tsx](../src/components/ControlsReference.tsx), grouped by ground, air and throws. In [cpu.ts](../src/game/engine/cpu.ts), issue the same inputs as a player. Prefer spins against approaches, tosses against nearby jumpers and grabs against grounded guards. Limit repeat grabs and preserve mistakes at lower difficulties.

## Approval checklist for each move

- [ ] Verify the input and fallback in both facings, including early presses, hitstop, competing motions and holding a button. Test the CPU with the same rules.
- [ ] Test walking backward into a spin and walking forward into Dockside Slam. Check that a partial half-circle never steals either command. Test a full half-circle plus kick at close range and at a distance to verify throw priority and miss recovery.
- [ ] Check startup, active contact, hit, guard where applicable, miss, recovery and interruption. Record damage and the first tick each fighter regains control.
- [ ] Test against Soy, Dylan, Lorena and Damian at center stage and both walls. Check height differences, side changes, projectile interruption, timeout, KO and the next round.
- [ ] Add focused engine tests. Run the full suite, TypeScript check and production build. Confirm existing moves still pass.
- [ ] Save actual gameplay at normal speed and an annotated replay under `output/damian-<move>/`. Record approved values here before continuing to the next move.
