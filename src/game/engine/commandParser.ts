import { CHARACTERS } from '../characters';
import { SOY_CLOSE_RANGE, soyNormal } from '../soyMoves';
import { FighterRuntime, InputState, MatchState, MoveData } from '../types';
import { cueAt, cueMovement, setAnim } from './combatHelpers';
import { specialStart } from './specialAudio';
import { CHARGE_RELEASE_WINDOW, CHARGE_REQUIRED_FRAMES, GROUND_Y } from './constants';
import {
  captureInputToBuffer,
  clearInputBuffer,
  consumeBufferedCancelMove,
  consumeBufferedNormal,
  consumeBufferedSpecial,
  resolveNormalMove,
} from './inputBuffer';
import { getPressedButtons, toRelativeNumpad } from './inputs';
import { sampleRecovery } from './recovery';

export function updateChargeAndHistory(
  f: FighterRuntime,
  input: InputState,
  inHitstop = false
): void {
  const dir = toRelativeNumpad(input, f.facing);
  const presses = getPressedButtons(input, f.prevInput);
  // A recovery tap must not count as a punch, motion finisher or rapid kick.
  const pressedButtons = sampleRecovery(f, input, presses) ? [] : presses;

  f.inputHistory.push({ dir, pressedButtons });
  if (f.inputHistory.length > 45) {
    f.inputHistory.shift();
  }

  // Back charge ([4] or [1]) — freeze release-window decay during hitstop
  if (dir === 4 || dir === 1) {
    f.chargeBackFrames += 1;
    if (f.chargeBackFrames >= CHARGE_REQUIRED_FRAMES) {
      f.chargeBackWindow = CHARGE_RELEASE_WINDOW;
    }
  } else {
    f.chargeBackFrames = 0;
    if (!inHitstop && f.chargeBackWindow > 0) {
      f.chargeBackWindow -= 1;
    }
  }

  // Down charge ([2] or [1] or [3]) — freeze release-window decay during hitstop
  if (dir === 2 || dir === 1 || dir === 3) {
    f.chargeDownFrames += 1;
    if (f.chargeDownFrames >= CHARGE_REQUIRED_FRAMES) {
      f.chargeDownWindow = CHARGE_RELEASE_WINDOW;
    }
  } else {
    f.chargeDownFrames = 0;
    if (!inHitstop && f.chargeDownWindow > 0) {
      f.chargeDownWindow -= 1;
    }
  }

  // Rapid kick tap tracker for classic Hyaku Retsu Kyaku (Lightning Kicks)
  const pressedKicks = pressedButtons.filter((b) => b.startsWith('a2')).length;
  if (pressedKicks > 0) {
    f.kickMashCount = (f.kickMashTimer > 0 ? f.kickMashCount : 0) + pressedKicks;
    f.kickMashTimer = 36;
  } else if (!inHitstop && f.kickMashTimer > 0) {
    f.kickMashTimer -= 1;
    if (f.kickMashTimer === 0) {
      f.kickMashCount = 0;
    }
  }

  const airborne = f.y < GROUND_Y;
  captureInputToBuffer(f, input, pressedButtons, airborne, inHitstop);
}

export function tryStartSpecial(
  f: FighterRuntime,
  _input: InputState,
  airborne = false
): MoveData | null {
  return consumeBufferedSpecial(f, airborne);
}

function projectileLimitReached(state: MatchState, f: FighterRuntime, move: MoveData) {
  return move.projectile && (f.charId === 'soy' || f.charId === 'lorena') &&
    state.projectiles.some(p => p.ownerSlot === f.slot);
}

export function tryStartCancelMove(
  state: MatchState,
  f: FighterRuntime,
  currentMove: MoveData,
  input: InputState,
  airborne: boolean
): MoveData | null {
  const move = consumeBufferedCancelMove(f, currentMove, input, airborne);
  // The neutral fireball fallback would bypass strength and guard restrictions.
  return move && !projectileLimitReached(state, f, move) ? move : null;
}

export function tryStartAttack(
  f: FighterRuntime,
  input: InputState,
  airborne: boolean,
  opponent?: FighterRuntime
): MoveData | null {
  const special = consumeBufferedSpecial(f, airborne);
  if (special) return special;

  return consumeBufferedNormal(f, input, airborne, opponent);
}

export function beginMove(state: MatchState, f: FighterRuntime, move: MoveData): void {
  // World Warrior permits one owned fireball on screen. The button still produces a normal.
  if (projectileLimitReached(state, f, move)) {
    const sp = f.inputBuffer.special;
    const button = sp?.button ?? 'a1M';
    const crouching = sp?.crouching ?? false;
    const cfg = CHARACTERS[f.charId];
    if (f.charId === 'soy' && !crouching && (f.opponentDistance ?? Infinity) < SOY_CLOSE_RANGE && f.opponentGrounded) {
      move = soyNormal(cfg, button, 'close');
    } else {
      move = resolveNormalMove(cfg, button, crouching, false);
    }
  }
  f.state = 'ATTACK';
  f.stateFrame = 0;
  f.currentMove = move;
  f.cancelWindow = undefined;
  f.canceledInto = undefined;
  f.moveConnected = false;
  f.moveHasHit = false;
  f.moveHitCount = 0;
  f.nextHitFrame = move.startup;
  if (f.charId === 'lorena' && (move.id === 'special2' || move.id === 'special3')) {
    f.kickMashCount = 0;
    f.kickMashTimer = 0;
  }
  setAnim(f, move.anim, true);

  if (move.velocityX !== undefined) {
    f.vx = move.velocityX * f.facing;
  } else if (f.y >= GROUND_Y) {
    f.vx = 0;
  }
  if (move.velocityY !== undefined && !move.launchOnActive) {
    f.vy = move.velocityY;
  }
  if (move.invulnFrames) {
    f.invulnFrames = Math.max(f.invulnFrames, move.invulnFrames);
  }

  // Consume buffered actions & recent button presses so a single press never double-triggers
  clearInputBuffer(f);
  for (let i = Math.max(0, f.inputHistory.length - 7); i < f.inputHistory.length; i++) {
    f.inputHistory[i].pressedButtons = [];
  }

  const heavySwing = move.id.endsWith('H') || move.id === 'crouchA2' || move.id === 'airA2';
  if (!move.isCommandGrab && (move.isSpecial || heavySwing)) {
    state.fighterVoices.push({
      slot: f.slot, charId: f.charId, call: move.id === 'special1' ? 'special' : move.isSpecial ? 'power' : 'effort',
    });
  }
  if (move.isSpecial) {
    cueAt(state, specialStart(f.charId, move.id), f.x);
  } else if (move.isCommandGrab) {
    cueMovement(state, f, 'throwReach');
  } else {
    state.strikeSources[state.audioEvents.length] = { attacker: f.charId, move };
    cueAt(state, heavySwing ? 'swingHeavy' : 'swingLight', f.x);
  }
}

export { CHARACTERS };
