import { CHARACTERS } from '../characters';
import { COUNTER_FRAMES, cueMatchFeedback } from '../matchFeedback';
import { isFaceGrab, playsOut, waitingForThrowImpact } from '../damianThrows';
import { animationFor, frameTicks } from '../sprites/spriteMetadata';
import { CharacterId, Difficulty, FighterRuntime, InputState, MatchState, RoundOutcome } from '../types';
import { resolveCombatCollisions, resolvePushboxesAndBounds } from './combatCollision';
import { finishFootwork, footContact } from './footwork';
import { advanceAnimation, getFighterHurtbox, setAnim, triggerCombatShake } from './combatHelpers';
import { updateChargeAndHistory } from './commandParser';
import {
  ARENA_LEFT,
  ARENA_RIGHT,
  GROUND_Y,
  MATCH_WIN_ROUND_END_FRAMES,
  MATCH_WIN_SLOWMO_FRAMES,
  MATCH_WIN_SLOWMO_SCALE,
  ROUND_END_FRAMES,
  ROUND_INTRO_FRAMES,
  STAGE_HEIGHT,
  STAGE_WIDTH,
  TECH_FRAMES,
} from './constants';
import { playKnockdownImpact, stepFighterControl } from './fighterControl';
import { ageAttackTrails, recordAttackTrails } from './attackTrails';
import { ageGroundEffects, groundContact, recordGroundMotion } from './groundEffects';
import { stepHitsparks } from './hitsparks';
import { sampleGuard } from './guard';
import { chooseRecovery } from './recovery';
import { confirmThrow, tryBreakGrip } from './throwBreak';
import { createEmptyInputBuffer } from './inputBuffer';
import { createEmptyInput } from './inputs';
import { createScreenShakeState, screenShake, stepScreenShake } from './screenShake';

function createFighter(slot: 0 | 1, charId: CharacterId): FighterRuntime {
  const cfg = CHARACTERS[charId];
  return {
    slot,
    charId,
    x: slot === 0 ? 280 : 680,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing: slot === 0 ? 1 : -1,
    health: cfg.maxHealth,
    maxHealth: cfg.maxHealth,
    trailingHealth: cfg.maxHealth,
    state: 'INTRO',
    stateFrame: 0,
    animId: 'intro',
    animFrame: 0,
    animTick: 0,
    currentMove: null,
    moveHasHit: false,
    moveHitCount: 0,
    nextHitFrame: 0,
    stunFrames: 0,
    invulnFrames: 0,
    hitFlashFrames: 0,
    hitFlashColor: '#FFFFFF',
    hitShakeFrames: 0,
    wallJumpUsed: false,
    comboCount: 0,
    comboTimer: 0,
    chargeBackFrames: 0,
    chargeBackWindow: 0,
    chargeDownFrames: 0,
    chargeDownWindow: 0,
    kickMashCount: 0,
    kickMashTimer: 0,
    prevInput: createEmptyInput(),
    inputHistory: [],
    inputBuffer: createEmptyInputBuffer(),
  };
}

export function createMatchState(
  p1Char: CharacterId,
  p2Char: CharacterId,
  difficulty: Difficulty,
  isDemo = false,
  isLocal = false
): MatchState {
  screenShake.reset();
  return {
    frameCount: 0,
    roundNumber: 1,
    phase: 'INTRO',
    phaseFrame: 0,
    timerSeconds: 99,
    timerSubFrame: 0,
    hitstopFrames: 0,
    shake: createScreenShakeState(),
    p1Rounds: 0,
    p2Rounds: 0,
    roundHistory: [],
    lastRoundOutcome: null,
    fighters: [createFighter(0, p1Char), createFighter(1, p2Char)],
    projectiles: [],
    effects: [],
    hitsparks: [],
    attackTrails: [],
    groundImpacts: [],
    throwPaths: [[], []],
    nextEntityId: 1,
    difficulty,
    cameraX: 0,
    winnerSlot: null,
    pendingWinnerSlot: null,
    isMatchWinningFinish: false,
    slowMoFrames: 0,
    audioEvents: [],
    audioPositions: [],
    movementSources: [],
    strikeSources: [],
    fighterVoices: [],
    isDemo,
    isLocal,
  };
}

function resetForNextRound(state: MatchState): void {
  const p1Char = state.fighters[0].charId;
  const p2Char = state.fighters[1].charId;
  screenShake.reset();
  state.roundNumber += 1;
  state.healthWarning = undefined;
  state.phase = 'INTRO';
  state.phaseFrame = 0;
  state.timerSeconds = 99;
  state.timerSubFrame = 0;
  state.hitstopFrames = 0;
  state.throwWindow = undefined;
  state.shake = createScreenShakeState();
  state.lastRoundOutcome = null;
  state.pendingWinnerSlot = null;
  state.isMatchWinningFinish = false;
  state.slowMoFrames = 0;
  state.projectiles = [];
  state.effects = [];
  state.hitsparks = [];
  state.attackTrails = [];
  state.groundImpacts = [];
  state.throwPaths = [[], []];
  state.fighters = [createFighter(0, p1Char), createFighter(1, p2Char)];
  state.cameraX = 0;
}

function enterTimeOver(f: FighterRuntime): void {
  f.state = 'DEFEAT';
  // Finish the jump before starting the grounded defeat animation.
  if (f.y < GROUND_Y) {
    setAnim(f, 'neutralJump');
    if (f.charId !== 'soy') advanceAnimation(f);
    return;
  }
  f.vx = f.vy = 0;
  setAnim(f, 'defeat');
}

function enterVictory(f: FighterRuntime, roundNumber: number): void {
  f.state = 'VICTORY';
  f.victoryAnim = f.charId === 'damian' && roundNumber % 2 === 0 ? 'victory2' : 'victory';
  if (f.charId === 'lorena' || f.charId === 'dylan' || f.charId === 'damian') {
    // Start these celebrations with planted feet.
    if (f.y < GROUND_Y) {
      setAnim(f, 'neutralJump');
      advanceAnimation(f);
      return;
    }
    f.vx = f.vy = 0;
  }
  setAnim(f, f.victoryAnim);
}

function enterKnockout(f: FighterRuntime): void {
  f.state = 'KNOCKDOWN';
  f.pendingFall ??= 'bodyFall';
  setAnim(f, f.charId === 'damian' ? 'knockout' : 'knockdown');
  if ((f.charId !== 'lorena' && f.charId !== 'damian') || f.bodyToss) return;
  // A lethal jab or chip hit may have no launch of its own.
  if (f.y >= GROUND_Y) {
    f.y = GROUND_Y - 1;
    if (f.vy >= 0) f.vy = -5.4;
  }
  if (f.charId === 'lorena') f.animFrame = 1;
}

function finalizeRoundOutcome(state: MatchState, outcome: RoundOutcome): void {
  state.phase = 'ROUND_END';
  state.phaseFrame = 0;
  state.lastRoundOutcome = outcome;
  state.roundHistory.push(outcome);

  const [f1, f2] = state.fighters;
  f1.recovery = f2.recovery = undefined;

  // Keep a confirmed finishing throw on screen until impact.
  if (outcome.kind !== 'KO') {
    if (f1.bodyToss?.standing) f2.currentMove = null;
    if (f2.bodyToss?.standing) f1.currentMove = null;
    f1.bodyToss = f2.bodyToss = undefined;
  }
  if (outcome.kind === 'KO' || outcome.kind === 'TIME_OVER') {
    const winner = state.fighters[outcome.winner];
    const loser = state.fighters[1 - outcome.winner];
    // A projectile already in flight can KO the thrower during the lift.
    winner.bodyToss = undefined;
    if (outcome.winner === 0) state.p1Rounds += 1;
    else state.p2Rounds += 1;
    if (!loser.bodyToss) enterVictory(winner, state.roundNumber);
    if (outcome.kind === 'KO') {
      // Keep the standing reaction through all three bites before the KO fall.
      if (!loser.bodyToss?.standing) enterKnockout(loser);
    } else {
      enterTimeOver(loser);
    }
  } else {
    // DOUBLE_KO or TIME_DRAW
    if (outcome.kind === 'DOUBLE_KO') {
      enterKnockout(f1);
      enterKnockout(f2);
    } else {
      enterTimeOver(f1);
      enterTimeOver(f2);
    }
  }

  const decidedWinner: 0 | 1 | 'DRAW' | null =
    state.p1Rounds >= 2
      ? 0
      : state.p2Rounds >= 2
        ? 1
        : state.roundNumber >= 4
          ? state.p1Rounds > state.p2Rounds
            ? 0
            : state.p2Rounds > state.p1Rounds
              ? 1
              : 'DRAW'
          : null;

  state.isMatchWinningFinish = decidedWinner !== null;
  state.pendingWinnerSlot = decidedWinner;

  if (outcome.kind === 'KO' || outcome.kind === 'DOUBLE_KO') {
    state.hitstopFrames = 14;
    const isMatchWinningBlow =
      outcome.kind === 'KO' && (decidedWinner === 0 || decidedWinner === 1);
    if (isMatchWinningBlow) {
      state.slowMoFrames = MATCH_WIN_SLOWMO_FRAMES;
      const winner = state.fighters[outcome.winner];
      const loser = state.fighters[outcome.winner === 0 ? 1 : 0];
      // Ensure even light/projectile match-deciding blows launch into a clear slow-mo arc
      if (!loser.bodyToss?.standing && loser.y >= GROUND_Y && loser.vy >= 0) {
        loser.vy = -5.4;
      }
      if (!loser.bodyToss?.standing && Math.abs(loser.vx) < 4.5) {
        loser.vx = winner.facing * 5.8;
      }
    }
    const dir = outcome.kind === 'KO' ? state.fighters[outcome.winner].facing : 1;
    if (outcome.kind === 'DOUBLE_KO' ||
        !waitingForThrowImpact(state.fighters[outcome.winner], state.fighters[1 - outcome.winner])) {
      triggerCombatShake(state, isMatchWinningBlow ? 'winningBlow' : 'ko', dir);
      state.audioEvents.push('ko', 'announcerKo');
    }
  } else {
    state.audioEvents.push('roundBanner');
    if (outcome.kind === 'TIME_DRAW') state.audioEvents.push('announcerDraw');
  }
}

export function getMatchTimeScale(state: MatchState): number {
  if (state.hitstopFrames <= 0 && state.slowMoFrames > 0) {
    return MATCH_WIN_SLOWMO_SCALE;
  }
  return 1;
}

export function tickMatchSlowMo(state: MatchState): void {
  if (state.hitstopFrames <= 0 && state.slowMoFrames > 0) {
    state.slowMoFrames -= 1;
  }
}

/** Advance by actual distance traveled and cue footsteps on contact drawings. */
function advanceWalkByDistance(f: FighterRuntime, previousX: number): boolean {
  const travel = f.vx === 0 ? 0 : (f.x - previousX) / f.vx;
  if (travel <= 0) {
    setAnim(f, 'idle');
    return false;
  }
  const meta = animationFor(f.charId, f.animId);
  const duration = frameTicks(meta, f.animFrame);
  f.animTick += Math.min(1, travel);
  if (f.animTick < duration - 1e-9) return false;
  f.animTick = Math.max(0, f.animTick - duration);
  f.animFrame = (f.animFrame + 1) % meta.frameCount;
  if (f.charId === 'damian') {
    // Contact drawings 0 and 2 occur one beat later in the reversed walk.
    return f.animFrame % 2 === (f.animId === 'walkBackward' ? 1 : 0);
  }
  // Both of Lorena's cycles start four ticks before the first landing.
  return f.animFrame === 4 || f.animFrame === 20;
}

// A grounded sweep can play the entire fall in the painted cells. In that
// case there is no gravity landing to consume the pending contact.
function advanceWithFallContact(state: MatchState, f: FighterRuntime): boolean {
  const advanced = advanceAnimation(f);
  if (!advanced) return false;
  if (f.animId === 'wakeup' && f.animFrame === animationFor(f.charId, 'wakeup').frameCount - 1) {
    footContact(state, f, 'footPlant');
  }
  if (f.pendingFall && f.animId === 'knockdown' && f.y >= GROUND_Y && !f.bodyToss &&
      f.animFrame === (f.charId === 'soy' ? 2 : 3)) {
    groundContact(state, f, f.pendingFall);
    f.pendingFall = undefined;
  }
  return true;
}

export function stepMatch(state: MatchState, p1Input: InputState, p2Input: InputState): void {
  state.frameCount += 1;
  state.audioEvents = [];
  state.audioPositions.length = 0;
  state.movementSources.length = 0;
  state.strikeSources.length = 0;
  state.fighterVoices = [];

  stepScreenShake(state.shake);
  screenShake.step();

  // Update visual effects and per-fighter hit flash/shake every frame regardless of hitstop
  for (const fx of state.effects) {
    fx.frame += 1;
  }
  state.effects = state.effects.filter((fx) => fx.frame < fx.maxFrames);
  stepHitsparks(state);
  ageAttackTrails(state);
  ageGroundEffects(state);

  for (const f of state.fighters) {
    if (f.counterFeedback && state.frameCount - f.counterFeedback.hitFrame >= COUNTER_FRAMES) {
      f.counterFeedback = undefined;
    }
    if (f.defenseFeedback && state.frameCount - f.defenseFeedback.hitFrame >= COUNTER_FRAMES) {
      f.defenseFeedback = undefined;
    }
    if (f.hitFlashFrames > 0) f.hitFlashFrames -= 1;
    if (f.hitShakeFrames > 0) f.hitShakeFrames -= 1;
  }

  const [f1, f2] = state.fighters;

  if (state.hitstopFrames > 0) {
    state.hitstopFrames -= 1;
    // Keep sampling player inputs & motions during hitstop without decaying buffer TTLs
    if (state.phase === 'FIGHTING') {
      updateChargeAndHistory(f1, p1Input, true);
      updateChargeAndHistory(f2, p2Input, true);
      sampleGuard(f1, f2, p1Input, state.phaseFrame + 1);
      sampleGuard(f2, f1, p2Input, state.phaseFrame + 1);
      const pending = state.throwWindow;
      const escaped = tryBreakGrip(state, p1Input, p2Input);
      if (pending) {
        const spent = state.frameCount - pending.caught;
        if (escaped || spent >= TECH_FRAMES || !state.hitstopFrames) {
          if (!escaped) confirmThrow(state);
          finishFightTick(state, spent);
        }
      }
      f1.prevInput = { ...p1Input };
      f2.prevInput = { ...p2Input };
    }
    return;
  }

  if (state.phase === 'INTRO') {
    state.phaseFrame += 1;
    advanceAnimation(f1);
    advanceAnimation(f2);
    // Allow buffering round-start openers in the final 10 frames of INTRO
    if (state.phaseFrame >= ROUND_INTRO_FRAMES - 10) {
      updateChargeAndHistory(f1, p1Input, false);
      updateChargeAndHistory(f2, p2Input, false);
      f1.prevInput = { ...p1Input };
      f2.prevInput = { ...p2Input };
    }
    if (state.phaseFrame === 1) {
      state.audioEvents.push('roundBanner');
      state.audioEvents.push(
        state.roundNumber === 1
          ? 'announcerRound1'
          : state.roundNumber === 2
            ? 'announcerRound2'
            : 'announcerRound3'
      );
    }
    if (state.phaseFrame === 58) {
      state.audioEvents.push('fightBanner', 'announcerFight');
    }
    if (state.phaseFrame >= ROUND_INTRO_FRAMES) {
      state.phase = 'FIGHTING';
      state.phaseFrame = 0;
      f1.state = 'IDLE';
      f2.state = 'IDLE';
      setAnim(f1, 'idle', true);
      setAnim(f2, 'idle', true);
    }
    return;
  }

  if (state.phase === 'ROUND_END') {
    state.phaseFrame += 1;
    const ko = state.lastRoundOutcome;
    const waiting = ko?.kind === 'KO' &&
      waitingForThrowImpact(state.fighters[ko.winner], state.fighters[1 - ko.winner]);
    const tossed = state.fighters.find(f => f.bodyToss);
    // Damian finishes his close throws before he celebrates.
    const rising = tossed ? undefined : state.fighters.find(f => playsOut(f) && f.moveHasHit && f.health > 0);
    if (tossed) {
      const standing = tossed.bodyToss?.standing;
      const winner = state.fighters[1 - tossed.slot];
      const neutral = createEmptyInput();
      stepFighterControl(state, winner, tossed, neutral);
      stepFighterControl(state, tossed, winner, neutral);
      resolvePushboxesAndBounds(state);
      if (!tossed.bodyToss) {
        if (standing) {
          tossed.stateFrame = 0;
          tossed.vx = winner.facing * (isFaceGrab(winner) ? 9 : 4);
          tossed.vy = -5.4;
          tossed.y = GROUND_Y - 1;
          enterKnockout(tossed);
        }
        if (!playsOut(winner)) {
          winner.currentMove = null;
          enterVictory(winner, state.roundNumber);
        }
      }
    } else if (rising) {
      stepFighterControl(state, rising, state.fighters[1 - rising.slot], createEmptyInput());
      if (!playsOut(rising)) enterVictory(rising, state.roundNumber);
    }
    // Let falling KO fighter land on ground and slide naturally
    for (const f of state.fighters) {
      if (!tossed && f.y < GROUND_Y) {
        const cfg = CHARACTERS[f.charId];
        f.vy += cfg.gravity;
        f.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, f.x + f.vx * 0.6));
        f.y = Math.min(GROUND_Y, f.y + f.vy);
        if (f.y === GROUND_Y) {
          f.vy = 0;
          if ((f.charId === 'lorena' || f.charId === 'dylan' || f.charId === 'damian') &&
              f.state === 'KNOCKDOWN') playKnockdownImpact(state, f);
          if (f.charId === 'soy' && f.state === 'DEFEAT') enterTimeOver(f);
          if (f.charId !== 'soy' && (f.state === 'VICTORY' || f.state === 'DEFEAT')) {
            f.vx = 0;
            f.stateFrame = 0;
            setAnim(f, 'jumpLand');
          }
        }
      } else if (!tossed && Math.abs(f.vx) > 0.1) {
        f.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, f.x + f.vx * 0.6));
        f.vx *= 0.84;
      }
      if (f.trailingHealth > f.health) {
        f.trailingHealth = Math.max(f.health, f.trailingHealth - 6);
      }
      // A finishing throw just entered the first victory pose on this step.
      if (tossed && !tossed.bodyToss && (f.charId === 'dylan' || f.charId === 'damian') && f.animId === f.victoryAnim) continue;
      advanceWithFallContact(state, f);
    }

    recordGroundMotion(state);
    if (waiting && !waitingForThrowImpact(state.fighters[ko.winner], state.fighters[1 - ko.winner])) {
      const slam = state.groundImpacts.some(fx => fx.age === 0);
      triggerCombatShake(state, slam ? 'slamKO' : 'ko', state.fighters[ko.winner].facing);
      state.audioEvents.push('ko', 'announcerThrowKo');
    }
    const targetRoundEndFrames =
      state.isMatchWinningFinish && state.lastRoundOutcome?.kind === 'KO'
        ? MATCH_WIN_ROUND_END_FRAMES
        : ROUND_END_FRAMES;

    // MATCH_OVER advances drawings without physics. Finish even a high aerial KO or timeout first.
    const stillFalling = state.fighters.some(f =>
      f.y < GROUND_Y && (f.charId !== 'soy' || f.state === 'KNOCKDOWN') &&
      (f.state === 'KNOCKDOWN' || f.state === 'DEFEAT' || f.state === 'VICTORY'));
    // An airborne win can spend the first part of ROUND_END finishing a jump.
    // MATCH_OVER keeps animating, but a round reset would cut off the salute.
    const finishingSalute = !state.isMatchWinningFinish && state.fighters.some(f =>
      f.charId === 'lorena' && f.state === 'VICTORY' &&
      (f.animId === 'jumpLand' || f.animId === 'victory' || (f.animId === 'victoryHold' && f.animFrame === 0)));
    if (state.phaseFrame >= targetRoundEndFrames && !tossed && !rising && !stillFalling && !finishingSalute) {
      // Best of 3 (first to 2), cap at 4 rounds if repeated draws
      if (state.p1Rounds >= 2) {
        state.phase = 'MATCH_OVER';
        state.phaseFrame = 0;
        state.slowMoFrames = 0;
        state.winnerSlot = 0;
        state.audioEvents.push('victory', 'announcerWinner');
      } else if (state.p2Rounds >= 2) {
        state.phase = 'MATCH_OVER';
        state.phaseFrame = 0;
        state.slowMoFrames = 0;
        state.winnerSlot = 1;
        state.audioEvents.push('victory', 'announcerWinner');
      } else if (state.roundNumber >= 4) {
        state.phase = 'MATCH_OVER';
        state.phaseFrame = 0;
        state.slowMoFrames = 0;
        state.winnerSlot =
          state.p1Rounds > state.p2Rounds ? 0 : state.p2Rounds > state.p1Rounds ? 1 : 'DRAW';
        state.audioEvents.push('victory');
        if (state.winnerSlot !== 'DRAW') {
          state.audioEvents.push('announcerWinner');
        }
      } else {
        resetForNextRound(state);
      }
    }
    return;
  }

  if (state.phase === 'MATCH_OVER') {
    state.phaseFrame += 1;
    advanceAnimation(f1);
    advanceAnimation(f2);
    if (state.winnerSlot === 0 || state.winnerSlot === 1) {
      const winner = state.fighters[state.winnerSlot];
      // Damian and Dylan hold the final raise here. Their other poses belong to results.
      if (winner.charId === 'soy' && winner.animId === 'victory' &&
          winner.animFrame === animationFor(winner.charId, 'victory').frameCount - 1) {
        setAnim(winner, 'victoryHold', true);
      }
    }
    return;
  }

  // FIGHTING PHASE
  state.phaseFrame += 1;
  updateChargeAndHistory(f1, p1Input);
  updateChargeAndHistory(f2, p2Input);

  const startX1 = f1.x;
  const startX2 = f2.x;
  stepFighterControl(state, f1, f2, p1Input);
  stepFighterControl(state, f2, f1, p2Input);

  sampleGuard(f1, f2, p1Input, state.phaseFrame);
  sampleGuard(f2, f1, p2Input, state.phaseFrame);
  tryBreakGrip(state, p1Input, p2Input);
  resolvePushboxesAndBounds(state);
  resolveCombatCollisions(state, [p1Input, p2Input]);
  f1.prevInput = { ...p1Input };
  f2.prevInput = { ...p2Input };

  for (const f of [f1, f2]) {
    if ((f.charId === 'lorena' || f.charId === 'damian') &&
        (f.animId === 'walkForward' || f.animId === 'walkBackward')) {
      if (advanceWalkByDistance(f, f === f1 ? startX1 : startX2)) footContact(state, f, 'step');
      continue;
    }
    const previousFrame = f.animFrame;
    const advanced = advanceWithFallContact(state, f);
    if (f.recovery) chooseRecovery(f, state.fighters[1 - f.slot]);
    recordAttackTrails(state, f, previousFrame);
    if (
      advanced &&
      (f.state === 'WALK_FWD' || f.state === 'WALK_BACK') &&
      (f.x - (f === f1 ? startX1 : startX2)) * f.vx > 0 &&
      (f.animFrame === 1 || f.animFrame === 4)
    ) {
      footContact(state, f, 'step');
    }
  }

  finishFootwork(state, startX1, startX2);
  recordGroundMotion(state);

  // Subtle camera parallax offset based on midpoint
  const midX = (f1.x + f2.x) * 0.5 - STAGE_WIDTH * 0.5;
  state.cameraX = state.cameraX * 0.88 + midX * 0.12;

  if (state.throwWindow) {
    // A projectile on the catch tick can interrupt the grab or cause a double KO.
    const thrower = state.fighters[state.throwWindow.attacker];
    if (thrower.state === 'ATTACK' && f1.health > 0 && f2.health > 0 && state.hitstopFrames) return;
    confirmThrow(state);
  }
  finishFightTick(state);
}

function finishFightTick(state: MatchState, spent = 0) {
  const [f1, f2] = state.fighters;
  // Check KO / Simultaneous KO
  const p1Dead = f1.health <= 0;
  const p2Dead = f2.health <= 0;
  if (p1Dead || p2Dead) {
    finalizeRoundOutcome(state, p1Dead && p2Dead ? { kind: 'DOUBLE_KO' } : { kind: 'KO', winner: p1Dead ? 1 : 0 });
    // The tech window already consumed part of the KO freeze.
    state.hitstopFrames -= spent;
    return;
  }

  // 99-second timer tick (60 frames per second)
  state.timerSubFrame += 1;
  if (state.timerSubFrame >= 60) {
    state.timerSubFrame = 0;
    if (state.timerSeconds > 0) {
      state.timerSeconds -= 1;
    }
    if (state.timerSeconds === 0) {
      const p1Pct = f1.health / f1.maxHealth;
      const p2Pct = f2.health / f2.maxHealth;
      if (Math.abs(p1Pct - p2Pct) < 0.0001) {
        finalizeRoundOutcome(state, { kind: 'TIME_DRAW' });
      } else if (p1Pct > p2Pct) {
        finalizeRoundOutcome(state, { kind: 'TIME_OVER', winner: 0 });
      } else {
        finalizeRoundOutcome(state, { kind: 'TIME_OVER', winner: 1 });
      }
    }
  }
  if (state.phase === 'FIGHTING') cueMatchFeedback(state);
}

export { ARENA_LEFT, ARENA_RIGHT, GROUND_Y, STAGE_HEIGHT, STAGE_WIDTH, getFighterHurtbox };
