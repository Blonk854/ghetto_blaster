import { BITE, CHEST_GRAB, FACE_GRAB } from '../damianThrows';
import { registerComboHit } from '../matchFeedback';
import type { FighterRuntime, InputState, MatchState, MoveData } from '../types';
import { cueAt, setAnim, spawnEffect } from './combatHelpers';
import { GRAB_ESCAPE_ADVANTAGE, GROUND_Y } from './constants';
import { clearInputBuffer } from './inputBuffer';

function normalThrow(move: MoveData | null) {
  return move?.isCommandGrab && !move.isAirGrab && !move.isSpecial;
}

function pressedThrow(f: FighterRuntime, input: InputState) {
  return input.left !== input.right && !input.up && !input.down &&
    ((input.a1M && !f.prevInput.a1M) || (input.a1H && !f.prevInput.a1H));
}

function separate(state: MatchState, a: FighterRuntime, b: FighterRuntime, kind: 'mutual' | 'throwTech' | 'grabEscape') {
  state.throwWindow = undefined;
  const late = kind === 'grabEscape';
  const x = (a.x + b.x) / 2;
  for (const f of [a, b]) {
    f.state = 'THROW_BREAK';
    f.stateFrame = 0;
    f.stunFrames = late ? 8 + (f === a ? GRAB_ESCAPE_ADVANTAGE : 0) : 10;
    f.currentMove = null;
    f.moveHasHit = false;
    f.moveHitCount = f.nextHitFrame = 0;
    f.bodyToss = undefined;
    f.pendingFall = undefined;
    f.guardPress = undefined;
    f.hitFlashFrames = f.hitShakeFrames = 0;
    f.y = GROUND_Y;
    f.vx = f.vy = 0;
    f.facing = f.x < x ? 1 : -1;
    state.throwPaths[f.slot].length = 0;
    clearInputBuffer(f);
    for (const sample of f.inputHistory) sample.pressedButtons = [];
    setAnim(f, 'blockStand');
    if (kind === 'mutual' || f === b) {
      f.defenseFeedback = { kind: late ? 'grabEscape' : 'throwTech', hitFrame: state.frameCount };
    }
  }
  state.hitstopFrames = 4;
  spawnEffect(state, 'throwBreak', x, GROUND_Y - 112, late ? '#FFBE55' : '#8FEDFF');
  cueAt(state, 'throwBreak', x);
}

// Called after actual overlap. An opposing throw in startup or active frames
// breaks the tie regardless of which fighter's collision is processed first.
export function resolveThrowContact(state: MatchState, a: FighterRuntime, b: FighterRuntime, input: InputState) {
  const move = a.currentMove;
  if (!move || !normalThrow(move) || b.bodyToss || b.health <= 0) return false;
  const reply = b.currentMove;
  if (b.state === 'ATTACK') {
    const mutual = reply && normalThrow(reply) && !b.moveHasHit && b.stateFrame < reply.startup + reply.active;
    // Some directional punches resolve as normals, e.g. Lorena's forward heavy.
    const onContact = b.stateFrame === 0 && !reply?.isSpecial && pressedThrow(b, input);
    if (!mutual && !onContact) return false;
    separate(state, a, b, mutual ? 'mutual' : 'throwTech');
    return true;
  }
  if (b.state !== 'IDLE' && b.state !== 'WALK_FWD' && b.state !== 'WALK_BACK' &&
      b.state !== 'CROUCH' && b.state !== 'CROUCH_DOWN' && b.state !== 'CROUCH_UP') return false;
  state.throwWindow = { attacker: a.slot, caught: state.frameCount, damage: move.damage };
  return false;
}

// The catch pose and sound start immediately. Delay damage, combo credit and
// round adjudication so even a lethal throw can be teched without rolling back.
export function confirmThrow(state: MatchState) {
  const pending = state.throwWindow;
  if (!pending) return;
  state.throwWindow = undefined;
  const a = state.fighters[pending.attacker];
  const b = state.fighters[1 - pending.attacker];
  const damage = Math.min(b.health, pending.damage);
  b.health -= damage;
  registerComboHit(a, damage, state.frameCount, undefined, { linked: false, scale: 100 });
  if (b.charId === 'dylan') cueAt(state, 'dylanHit', b.x);
}

export function canEscapeHold(a: FighterRuntime, b: FighterRuntime) {
  if (!b.bodyToss || a.state !== 'ATTACK' || !a.moveHasHit || b.health <= 0) return false;
  switch (a.currentMove?.anim) {
    case 'biteGrab': return a.stateFrame < BITE.first + 2 * BITE.period;
    case 'faceGrab': return a.stateFrame < FACE_GRAB.shove;
    case 'chestGrab': return a.stateFrame < CHEST_GRAB.topple;
    default: return false;
  }
}

export function tryBreakGrip(state: MatchState, input1: InputState, input2: InputState) {
  for (const b of state.fighters) {
    const a = state.fighters[1 - b.slot];
    const tech = state.throwWindow?.attacker === a.slot;
    if (!tech && !canEscapeHold(a, b)) continue;
    if (!pressedThrow(b, b.slot === 0 ? input1 : input2)) continue;
    separate(state, a, b, tech ? 'throwTech' : 'grabEscape');
    return true;
  }
  return false;
}
