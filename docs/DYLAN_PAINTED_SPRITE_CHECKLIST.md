# Rude Dylan — Painted Sprite Checklist

Tracking painted sprite sheets for **Rude Dylan** (`public/assets/animations/dylan/` + `src/game/sprites/dylanSheets.ts` + `src/game/sprites/spriteMetadata.ts`).

**Complete.** All 56 gameplay animations use painted artwork across 54 PNG sheets. The backward walk and crouch rise play the forward walk and crouch transition in reverse.

---

## Completed Painted Sprites

- [x] `intro` — [Knuckle tap and step into guard](../output/dylan-intro/installed.gif) (`intro.png`, 10 frames). Dylan plants his lead foot on the fight cue at tick 58. The final pose matches idle frame 0. One idle cycle runs from tick 68 until controls unlock at tick 96.
- [x] `idle` — Standing idle (`idle.png`, 4 frames)
- [x] `walkForward` — Walk forward (`walking.png`, 8 frames)
- [x] `walkBackward` — Walk backward (`walking.png`, 8 frames reversed)
- [x] `crouchDown` — Crouch transition (`crouch-down.png`, 2 frames)
- [x] `crouchIdle` — Crouching idle (`crouch.png`, 1 frame)
- [x] `crouchUp` — Stand up from crouch (`crouch-down.png`, 2 frames reversed)
- [x] `neutralJump` — Neutral vertical jump (`jump.png`, 3 frames)
- [x] `forwardJump` — Forward diagonal jump (`forward-jump.png`, 7 frames)
- [x] `jumpAscent` — [Backward jump](../output/dylan-backward-jump/installed.gif) takeoff and tuck (`backward-jump-ascent.png`, 6 frames over 17 ticks)
- [x] `jumpApex` — Inverted tuck (`backward-jump-apex.png`, 1 frame over 6 ticks)
- [x] `jumpDescent` — Open out and reach for the floor (`backward-jump-descent.png`, 5 frames over 16 ticks)
- [x] `jumpLand` — Jump landing (`jump-land.png`, 1 frame)
- [x] `attack1L` — Jab (`light-punch.png`, 3 frames)
- [x] `attack1M` — Reverse Straight (`medium-punch.png`, 4 frames)
- [x] `attack1H` — Spinning Backfist (`heavy-punch.png`, 5 frames)
- [x] `attack2L` — Quick Snap Kick (`light-kick.png`, 3 frames)
- [x] `attack2M` — Side Thrust Kick (`medium-kick.png`, 7 frames)
- [x] `attack2H` — Standing Heavy Kick / Standing Roundhouse (`heavy-kick.png`, 7 frames)
- [x] `forwardAttack2H` — Reverse Spin Kick (`→ + HK`, `forward-heavy-kick.png`, 8 frames)
- [x] `crouchAttack1` — Crouch Poke (`↓ + J`, `crouch-light-punch.png`, 3 frames)
- [x] `crouchAttack1M` — Crouch Cross (`↓ + K`, `crouch-medium-punch.png`)
- [x] `crouchAttack1H` — Crouch Uppercut (`↓ + L`, `crouch-heavy-punch.png`)
- [x] `crouchAttack2L` — Crouch Light Kick (`↓ + L. Kick`, `crouch-light-kick.png`, 3 frames)
- [x] `crouchAttack2M` — Crouch medium kick (`crouch-medium-kick.png`)
- [x] `crouchAttack2` — Crouch heavy kick (`crouch-heavy-kick.png`)
- [x] `airAttack1` — Jump light punch (`jump-light-punch.png`)
- [x] `airAttack1M` — Jump medium punch (`jump-medium-punch.png`)
- [x] `airAttack1H` — Jump heavy punch (`jump-heavy-punch.png`)
- [x] `forwardAirAttack1` — Forward jump light punch (`forward-jump-light-punch.png`)
- [x] `forwardAirAttack1M` — Forward jump medium punch (`forward-jump-medium-punch.png`)
- [x] `forwardAirAttack1H` — Forward jump heavy punch (`forward-jump-heavy-punch.png`)
- [x] `airAttack2` — Jump light kick (`jump-light-kick.png`)
- [x] `airAttack2M` — Jump medium kick (`jump-medium-kick.png`)
- [x] `airAttack2H` — Jump heavy kick (`jump-heavy-kick.png`)
- [x] `forwardAirAttack2` — Forward jump light kick (`forward-jump-light-kick.png`)
- [x] `forwardAirAttack2M` — Forward jump medium kick (`forward-jump-medium-kick.png`)
- [x] `forwardAirAttack2H` — Forward jump heavy kick (`forward-jump-heavy-kick.png`)
- [x] `blockStand` — Standing guard (`block-stand.png`, 1 frame)
- [x] `blockCrouch` — Crouching guard (`block-crouch.png`, 1 frame)
- [x] `special1` — Disc Golf (Hold Back → Forward + Punch, `disc-golf.png`, 9 frames)
- [x] `special2` — Flash Upswing (Hold Down → Up + Kick, `flash-upswing.png`, 10 frames before `jumpLand`)
- [x] `hipThrow` — Suplex (close, forward or back + L, `suplex.png`, 9 frames)
- [x] `shoulderThrow` — Body Toss (close, forward or back + K, `body-toss.png`, 8 frames)
- [x] `airBodyToss` — Air Toss (both airborne, close, forward or back + K or L, `air-toss.png`, 6 frames)
- [x] `hitstun` — Light body hit (`hit.png`, 3 frames)
- [x] `closeAbdomenHit` — Heavy body hit (`heavy-hit.png`, 5 frames)
- [x] `closeHeadHit` — Face hit (`face-hit.png`, 5 frames)
- [x] `crouchingHit` — Crouching hit (`crouch-hit.png`, 3 frames)
- [x] `knockdown` — Fall, impact, bounce and rest (`knockdown.png`, 7 frames). Airborne hits wait for contact before bouncing.
- [x] `wakeup` — Shoulder roll and kip-up (`wakeup.png`, 8 frames over 15 ticks)
- [x] `victory` — Round win and match close-up (`victory.png`, 7 frames). Finish the landing and hold the raised fist.
- [x] `victoryIntro` — Results crescent kick (`victory-intro.png`, 7 frames over 36 ticks)
- [x] `victoryAction` — Hair sweep (`victory-action.png`, 6 frames over 36 ticks)
- [x] `victoryHold` — Buckle point (`victory-hold.png`, 6 frames with a 54-tick glint loop)
- [x] `defeat` — [Time-over kneel](../output/dylan-defeat/installed.gif) on a loss or draw (`defeat.png`, 9 frames). Land before kneeling and hold the final bow. Knockouts use `knockdown`.

---

## Crouching and jumping attacks

Each entry gives startup / active / recovery in 60 Hz ticks, followed by damage. The [move definitions](../src/game/dylanNormals.ts) use the same contact drawing for animation and collision. Landing can cut an air attack short.

| Attack | Light | Medium | Heavy |
| --- | --- | --- | --- |
| Crouching punch | 5 / 4 / 8 · 48 | 7 / 5 / 12 · 74 | 10 / 6 / 18 · 108 |
| Crouching kick | 4 / 4 / 8 · 44 | 7 / 5 / 13 · 72 | 9 / 6 / 20 · 102 |
| Jumping punch | 4 / 6 / 7 · 46 | 6 / 8 / 9 · 72 | 9 / 7 / 13 · 104 |
| Jumping kick | 5 / 7 / 8 · 50 | 7 / 9 / 10 · 80 | 10 / 8 / 14 · 110 |

On contact, crouching lights and mediums can chain into stronger normals. The heavy uppercut catches jump-ins but passes over crouching opponents. All crouching kicks hit low. Only the heavy sweep knocks down a grounded opponent.

Air attacks hit overhead. Mediums have the longest active window. Forward jumps use their own strike poses and hitboxes with the same damage and timing as the corresponding neutral attacks.

## Backward jump and air recovery

The [installed backflip](../output/dylan-backward-jump/installed.gif) uses the original 39 airborne ticks and five-tick landing. A backward air attack interrupts the rotation. Dylan then uses the upright `neutralJump` poses until touchdown. Forward air attacks still recover to the final `forwardJump` pose.

The [comparison](../output/dylan-backward-jump/backward-jump.gif), [slow replay](../output/dylan-backward-jump/backward-jump-slow.gif) and [pose breakdown](../output/dylan-backward-jump/backward-jump-frames.png) use Guile’s forward flip in reverse because the supplied sheet has no separate backward jump.

## Not Used by Dylan (Other Fighters Only)

For reference, these `AnimationId` entries exist in the shared sprite metadata for **Big Soy** or **Luscious Lorena** and are never triggered by Dylan in gameplay (though some remain visible in `LikenessBoard`):

- **Big Soy only:** `ryu_*` (all 24 `ryu_close_*`, `ryu_crouch_*`, `ryu_jump_*`, `ryu_neutral_*`)
- **Lorena only:** `backwardJump`, `backwardJumpLand`, `wallJump`, `forwardAttack1L`, `forwardAttack1H`, `forwardAttack2M`, `stompKick`
- **Soy & Lorena only:** `turnaround`, `special3`
