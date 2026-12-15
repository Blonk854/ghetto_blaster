# Rude Dylan — Painted Sprite Checklist

Tracking painted sprite sheets for **Rude Dylan** (`public/assets/animations/dylan/` + `src/game/sprites/dylanSheets.ts` + `src/game/sprites/spriteMetadata.ts`).

- **Painted & wired:** 20 gameplay animation IDs (across 17 PNG sprite sheets)
- **Missing (using procedural rig fallback):** 17 gameplay animation IDs

---

## Completed Painted Sprites

- [x] `idle` — Standing idle (`idle.png`, 4 frames)
- [x] `walkForward` — Walk forward (`walking.png`, 8 frames)
- [x] `walkBackward` — Walk backward (`walking.png`, 8 frames reversed)
- [x] `crouchDown` — Crouch transition (`crouch-down.png`, 2 frames)
- [x] `crouchIdle` — Crouching idle (`crouch.png`, 1 frame)
- [x] `crouchUp` — Stand up from crouch (`crouch-down.png`, 2 frames reversed)
- [x] `neutralJump` — Neutral vertical jump (`jump.png`, 3 frames)
- [x] `forwardJump` — Forward diagonal jump (`forward-jump.png`, 7 frames)
- [x] `jumpLand` — Jump landing (`jump-land.png`, 1 frame)
- [x] `attack1L` — Jab (`light-punch.png`, 3 frames)
- [x] `attack1M` — Reverse Straight (`medium-punch.png`, 4 frames)
- [x] `attack1H` — Spinning Backfist (`heavy-punch.png`, 5 frames)
- [x] `attack2L` — Quick Snap Kick (`light-kick.png`, 3 frames)
- [x] `attack2M` — Side Thrust Kick (`medium-kick.png`, 7 frames)
- [x] `attack2H` — Standing Heavy Kick / Standing Roundhouse (`heavy-kick.png`, 7 frames)
- [x] `forwardAttack2H` — Reverse Spin Kick (`→ + HK`, `forward-heavy-kick.png`, 8 frames)
- [x] `crouchAttack1` — Crouch Poke (`↓ + Punch`, `crouch-light-punch.png`, 3 frames)
- [x] `crouchAttack2L` — Crouch Light Kick (`↓ + L. Kick`, `crouch-light-kick.png`, 3 frames)
- [x] `blockStand` — Standing guard (`block-stand.png`, 1 frame)
- [x] `blockCrouch` — Crouching guard (`block-crouch.png`, 1 frame)

---

## Missing Painted Sprites (Gameplay Moves & States)

### Movement & Air Recovery
- [ ] `jumpAscent` — Backward jump ascent (and airborne rise fallback)
- [ ] `jumpApex` — Backward jump apex / post-air-attack hang transition
- [ ] `jumpDescent` — Backward jump descent / post-air-attack fall

### Standing & Crouching Normals
- [ ] `crouchAttack2` — Low Sweep (`↓ + M/H Kick`)

### Aerial Normals
- [ ] `airAttack1` — Jumping Fist (Air Punch)
- [ ] `airAttack2` — Flying Kick (Air Kick)

### Specials
- [ ] `special1` — Curb Cutter (Hold Back → Forward + Punch)
- [ ] `special2` — Flash Upswing (Hold Down → Up + Kick)

### Hit & Knockdown Reactions
- [ ] `hitstun` — Standing/air hit reaction
- [ ] `knockdown` — Knockdown launch, tumble, and ground impact
- [ ] `wakeup` — Getting up from knockdown

### Match Flow & Victory Sequence
- [ ] `intro` — Round-start entrance
- [ ] `victory` — End-of-round win pose
- [ ] `victoryIntro` — Results screen step 1 (`CRESCENT_SHOWOFF`)
- [ ] `victoryAction` — Results screen step 2 (`HAIR_SWEEP`)
- [ ] `victoryHold` — Results screen step 3 (`BUCKLE_POINT`)
- [ ] `defeat` — Time Over defeat pose

---

## Not Used by Dylan (Other Fighters Only)

For reference, these `AnimationId` entries exist in the shared sprite metadata for **Big Soy** or **Luscious Lorena** and are never triggered by Dylan in gameplay (though some remain visible in `LikenessBoard`):

- **Big Soy only:** `ryu_*` (all 24 `ryu_close_*`, `ryu_crouch_*`, `ryu_jump_*`, `ryu_neutral_*`), `hipThrow`, `closeAbdomenHit`, `closeHeadHit`, `crouchingHit`
- **Lorena only:** `backwardJump`, `backwardJumpLand`, `wallJump`, `forwardAttack1L`, `forwardAttack1H`, `forwardAttack2M`, `crouchAttack2M`, `forwardAirAttack1`, `airAttack2H`, `forwardAirAttack2`, `forwardAirAttack2H`, `stompKick`, `special3`, `airBodyToss`
- **Soy & Lorena only:** `turnaround`, `shoulderThrow`
