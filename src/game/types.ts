import type { Stride } from './footwork';
import type { ScreenShakeState } from './engine/screenShake';
import type { SpecialEffect } from './audio/specialEffects';
import type { RoundEffect } from './audio/roundEffects';
import type { ThrowCue } from './audio/throwEffects';
import type { CollisionEffect } from './audio/strikeEffects';
import type { FeedbackCue } from './matchFeedback';

export type CharacterId = 'soy' | 'damian' | 'dylan' | 'lorena';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type ScreenFlow = 'TITLE' | 'SELECT' | 'STAGE_SELECT' | 'VERSUS' | 'MATCH' | 'RESULTS';

export type RyuNormalContext = 'close' | 'crouch' | 'jump' | 'neutral';
export type RyuNormalAnimation = `ryu_${RyuNormalContext}_${MoveButton}`;
export type AnimationId =
  | RyuNormalAnimation
  | 'shoulderThrow'
  | 'airBodyToss'
  | 'hipThrow'
  | 'special3'
  | 'spinningLariat'
  | 'spinningClothesline'
  | 'biteGrab'
  | 'suplex'
  | 'faceGrab'
  | 'chestGrab'
  | 'atomicDrop'
  | 'grounder'
  | 'aerialShoulderToss'
  | 'doubleRussianSuplex'
  | 'idle'
  | 'turnaround'
  | 'walkForward'
  | 'walkBackward'
  | 'crouchDown'
  | 'crouchIdle'
  | 'crouchUp'
  | 'neutralJump'
  | 'forwardJump'
  | 'backwardJump'
  | 'jumpAscent'
  | 'jumpApex'
  | 'jumpDescent'
  | 'jumpLand'
  | 'backwardJumpLand'
  | 'wallJump'
  | 'attack1L'
  | 'forwardAttack1L'
  | 'attack1M'
  | 'attack1H'
  | 'forwardAttack1H'
  | 'attack2L'
  | 'forwardAttack2L'
  | 'attack2M'
  | 'forwardAttack2M'
  | 'attack2H'
  | 'forwardAttack2H'
  | 'crouchAttack1'
  | 'crouchAttack1M'
  | 'crouchAttack1H'
  | 'crouchAttack2L'
  | 'crouchAttack2M'
  | 'crouchAttack2'
  | 'airAttack1'
  | 'airAttack1M'
  | 'airAttack1H'
  | 'forwardAirAttack1'
  | 'forwardAirAttack1M'
  | 'forwardAirAttack1H'
  | 'siberianSplash'
  | 'jumpHeadbutt'
  | 'kneeDrop'
  | 'airAttack2'
  | 'airAttack2M'
  | 'airAttack2H'
  | 'forwardAirAttack2'
  | 'forwardAirAttack2M'
  | 'forwardAirAttack2H'
  | 'stompKick'
  | 'special1'
  | 'special2'
  | 'blockStand'
  | 'blockCrouch'
  | 'hitstun'
  | 'closeAbdomenHit'
  | 'closeHeadHit'
  | 'crouchingHit'
  | 'knockdown'
  | 'knockout'
  | 'wakeup'
  | 'intro'
  | 'victory'
  | 'victory2'
  | 'victoryIntro'
  | 'victoryAction'
  | 'victoryHold'
  | 'defeat';

export type ExtraSpecialId = 'special3' | 'spinningLariat' | 'spinningClothesline' | 'atomicDrop' | 'doubleRussianSuplex';
export type SpecialMoveId = 'special1' | 'special2' | ExtraSpecialId;

export type MoveId =
  | 'a1L'
  | 'a1M'
  | 'a1H'
  | 'a2L'
  | 'a2M'
  | 'a2H'
  | 'crouchA1'
  | 'crouchA2'
  | 'airA1'
  | 'airA2'
  | SpecialMoveId;

export type HitLevel = 'high' | 'mid' | 'low' | 'overhead';
export type CounterKind = 'counter' | 'punish';

export interface Box {
  x: number; // relative to fighter x in facing direction (positive = forward)
  y: number; // relative to ground/feet y (negative = up)
  w: number;
  h: number;
}

export interface MoveData {
  id: MoveId;
  name: string;
  anim: AnimationId;
  startup: number;
  active: number;
  recovery: number;
  damage: number;
  chipDamage: number;
  hitstun: number;
  blockstun: number;
  hitstop: number;
  knockbackX: number;
  knockbackY: number;
  knockdown: boolean;
  /** Launches on a combo or anti-air hit. */
  launcher?: boolean;
  hitLevel: HitLevel;
  cancelable: boolean;
  isSpecial?: boolean;
  isCommandGrab?: boolean;
  /** Command grab that targets airborne opponents instead of grounded ones. */
  isAirGrab?: boolean;
  armorFrames?: number;
  invulnFrames?: number;
  velocityX?: number;
  velocityY?: number;
  /** Launch on the first active frame and remain committed until landing. */
  launchOnActive?: boolean;
  /** Delay grounded horizontal velocityX travel until the first active frame. */
  advanceOnActive?: boolean;
  hoverFrames?: number;
  landRecovery?: number;
  /** Upward velocity rebound applied to the attacker when an airborne hit or block connects. */
  bounceVy?: number;
  /** Maximum total hits for a multi-hit flurry move (defaults to 1). */
  maxHits?: number;
  /** Minimum 60Hz ticks between consecutive hits of a multi-hit move. */
  hitInterval?: number;
  /** Overrides applied on the final strike of a multi-hit move. */
  finalKnockbackX?: number;
  finalKnockbackY?: number;
  finalKnockdown?: boolean;
  finalHitstop?: number;
  finalHitstun?: number;
  finalBlockstun?: number;
  /** 60Hz ticks per animation frame for strength-scaled flurry loops. */
  animTicksPerFrame?: number;
  /** Per-drawing holds when different strengths share a painted sheet. */
  animFrameDurations?: readonly number[];
  hitbox: Box;
  projectile?: {
    speed: number;
    radius: number;
    damage: number;
    chipDamage: number;
    hitstun: number;
    blockstun: number;
    color: string;
    coreColor: string;
    lifetime: number;
    offsetX: number;
    offsetY: number;
  };
}

export interface SpecialMoveGuide {
  name: string;
  input: string;
  summary: string;
}

export interface CharacterConfig {
  id: CharacterId;
  name: string;
  title: string;
  archetype: string;
  description: string;
  portraitUrl: string;
  accentColor: string;
  secondaryColor: string;
  fxSecondaryColor?: string;
  arenaName: string;
  arenaSubtitle: string;
  winQuote: string;
  winQuotes: string[];
  rivalWinQuotes?: Partial<Record<CharacterId, string[]>>;
  stats: {
    power: number;
    speed: number;
    range: number;
    mobility: number;
  };
  maxHealth: number;
  walkForwardSpeed: number;
  walkBackwardSpeed: number;
  jumpVelocityY: number;
  jumpVelocityX: number;
  gravity: number;
  canWallJump: boolean;
  wallJumpVx: number;
  wallJumpVy: number;
  pushWidth: number;
  pushHeight: number;
  spriteScale: number;
  specialInputType: 'motion' | 'charge';
  specialGuides: SpecialMoveGuide[];
  moves: Record<Exclude<MoveId, ExtraSpecialId>, MoveData> & Partial<Record<ExtraSpecialId, MoveData>>;
}

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  a1L: boolean;
  a1M: boolean;
  a1H: boolean;
  a2L: boolean;
  a2M: boolean;
  a2H: boolean;
}

export interface InputHistorySample {
  dir: number; // numpad 1..9 relative to facing (6=forward, 4=back, 2=down, 8=up, 5=neutral)
  pressedButtons: MoveButton[];
}

export type MoveButton = 'a1L' | 'a1M' | 'a1H' | 'a2L' | 'a2M' | 'a2H';

export interface BufferedMoveIntent {
  kind: 'special' | 'normal';
  moveId: MoveId;
  button: MoveButton;
  crouching: boolean;
  ttl: number;
}

export interface BufferedJumpIntent {
  horiz: -1 | 0 | 1;
  ttl: number;
}

export interface FighterInputBuffer {
  special: BufferedMoveIntent | null;
  // Relative direction at the button press, even if the stick returns to neutral.
  normal: (BufferedMoveIntent & { direction: number }) | null;
  jump: BufferedJumpIntent | null;
}

export type FighterStateKind =
  | 'INTRO'
  | 'IDLE'
  | 'WALK_FWD'
  | 'WALK_BACK'
  | 'CROUCH_DOWN'
  | 'CROUCH'
  | 'CROUCH_UP'
  | 'JUMP'
  | 'LAND'
  | 'WALL_JUMP'
  | 'ATTACK'
  | 'BLOCK_STAND'
  | 'BLOCK_CROUCH'
  | 'THROW_BREAK'
  | 'HITSTUN'
  | 'KNOCKDOWN'
  | 'WAKEUP'
  | 'VICTORY'
  | 'DEFEAT';

export type RiseChoice = 'quickRise' | 'backRise' | 'delayedRise';
export type ComboTechnique = 'chain' | 'link' | 'specialCancel' | 'launcher' | 'juggle';

export interface FighterRuntime {
  /** Only a non-lethal strike knockdown accepts recovery inputs. */
  recovery?: {
    impact?: number;
    tap?: { tick: number; delay: boolean; horizontal: number };
    choice?: RiseChoice;
    retreat?: number;
    airHitsLeft?: number;
  };
  stride?: Stride;
  /** Cleared on floor contact, even when a throw releases before the landing. */
  pendingFall?: 'bodyFall' | 'slam';
  /** Defender's offset at the catch, and the tick of release relative to that catch. */
  bodyToss?: { dx: number; dy: number; releaseTick: number; slamImpactTick?: number; dylanRotation?: number; standing?: boolean; flight?: number };
  opponentDistance?: number;
  opponentGrounded?: boolean;
  opponentInAirGrabRange?: boolean;
  slot: 0 | 1;
  charId: CharacterId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  health: number;
  maxHealth: number;
  trailingHealth: number;
  state: FighterStateKind;
  stateFrame: number;
  animId: AnimationId;
  animFrame: number;
  animTick: number;
  /** Selected at round end so an airborne winner keeps the same choice after landing. */
  victoryAnim?: 'victory' | 'victory2';
  currentMove: MoveData | null;
  moveHasHit: boolean;
  cancelWindow?: { contact: number; kind: 'hit' | 'block' | 'launch' };
  canceledInto?: 'chain' | 'specialCancel';
  moveConnected?: boolean;
  moveHitCount: number;
  nextHitFrame: number;
  stunFrames: number;
  invulnFrames: number;
  hitFlashFrames: number;
  hitFlashColor: string;
  hitShakeFrames: number;
  wallJumpUsed: boolean;
  comboCount: number;
  comboTimer: number;
  comboFeedback?: { damage: number; hitFrame: number; scale: number; technique?: ComboTechnique };
  counterFeedback?: { kind: CounterKind; hitFrame: number };
  guardPress?: { tick: number; back: -1 | 0 | 1 };
  defenseFeedback?: { kind: 'perfectBlock' | 'throwTech' | 'grabEscape' | RiseChoice | 'reversal'; hitFrame: number };
  criticalPulseFrame?: number;
  chargeBackFrames: number;
  chargeBackWindow: number;
  chargeDownFrames: number;
  chargeDownWindow: number;
  kickMashCount: number;
  kickMashTimer: number;
  prevInput: InputState;
  inputHistory: InputHistorySample[];
  inputBuffer: FighterInputBuffer;
}

export interface Projectile {
  canceled?: boolean;
  /** Start of a horizontal sweep, consumed on the release tick. */
  launchX?: number;
  id: number;
  ownerSlot: 0 | 1;
  x: number;
  y: number;
  vx: number;
  radius: number;
  damage: number;
  chipDamage: number;
  hitstun: number;
  blockstun: number;
  color: string;
  coreColor: string;
  secondaryColor?: string;
  framesLeft: number;
}

export interface FootContact {
  kind: MovementCue | 'footPlant' | 'pivot' | 'stop';
  slot: 0 | 1;
  direction: number;
}

export interface VisualEffect {
  perfectBlock?: boolean;
  contact?: FootContact;
  id: number;
  kind: 'hit' | 'heavyHit' | 'block' | 'throwBreak' | 'dust' | 'wallDust' | 'special' | 'punchWake' | 'kickWake';
  scale?: number;
  x: number;
  y: number;
  frame: number;
  maxFrames: number;
  color: string;
  secondaryColor?: string;
  facing: 1 | -1;
}

export type HitsparkTier = 'light' | 'medium' | 'heavy' | 'special' | 'block' | 'armor';

export type ShotVisual = Pick<Projectile, 'color' | 'coreColor' | 'secondaryColor'> & {
  kind: 'wave' | 'ki' | 'disc';
};

export type CollisionVisual =
  | { kind: 'clash'; left: ShotVisual; right: ShotVisual }
  | { kind: 'projectile'; facing: 1 | -1; shot: ShotVisual }
  | { kind: 'armor'; facing: 1 | -1; heavy: boolean; shot?: ShotVisual };

export interface HitsparkParticle {
  collision?: CollisionVisual;
  discFragment?: boolean;
  id: number;
  kind: 'streak' | 'shard' | 'ember' | 'ring' | 'flare';
  tier: HitsparkTier;
  strike?: 'punch' | 'kick';
  attacker?: CharacterId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  drag: number;
  gravity: number;
  angle: number;
  spin: number;
  length: number;
  size: number;
  color: string;
  coreColor: string;
  frame: number;
  maxFrames: number;
}

export type RoundPhase = 'INTRO' | 'FIGHTING' | 'ROUND_END' | 'MATCH_OVER';

export type RoundOutcome =
  | { kind: 'KO'; winner: 0 | 1 }
  | { kind: 'DOUBLE_KO' }
  | { kind: 'TIME_OVER'; winner: 0 | 1 }
  | { kind: 'TIME_DRAW' };

export interface MatchResultSummary {
  winner: 0 | 1 | 'DRAW';
  p1Char: CharacterId;
  p2Char: CharacterId;
  p1Rounds: number;
  p2Rounds: number;
  difficulty: Difficulty;
  roundHistory: RoundOutcome[];
  isDemo?: boolean;
}

export interface SessionStreak {
  consecutiveWins: number;
  consecutiveLosses: number;
  bestWinStreak: number;
  wins: number;
  losses: number;
  draws: number;
}

export type AttackTrail = {
  slot: 0 | 1;
  x: number;
  y: number;
  facing: 1 | -1;
  age: number;
  lifetime: number;
} & (
  | { kind: 'echo'; animId: AnimationId; animFrame: number }
  | { kind: 'punch' | 'kick'; angle: number; length: number; width: number; low: boolean }
);

export interface ThrowPoint { x: number; y: number }

export interface GroundImpact {
  slot: 0 | 1;
  kind: 'bodyFall' | 'slam';
  knockout: boolean;
  age: number;
  x: number;
  skidX: number;
}

export interface MatchState {
  frameCount: number;
  roundNumber: number;
  phase: RoundPhase;
  phaseFrame: number;
  timerSeconds: number;
  timerSubFrame: number;
  hitstopFrames: number;
  throwWindow?: { attacker: 0 | 1; caught: number; damage: number };
  shake: ScreenShakeState;
  p1Rounds: number;
  p2Rounds: number;
  roundHistory: RoundOutcome[];
  lastRoundOutcome: RoundOutcome | null;
  fighters: [FighterRuntime, FighterRuntime];
  projectiles: Projectile[];
  effects: VisualEffect[];
  hitsparks: HitsparkParticle[];
  attackTrails: AttackTrail[];
  groundImpacts: GroundImpact[];
  throwPaths: [ThrowPoint[], ThrowPoint[]];
  nextEntityId: number;
  difficulty: Difficulty;
  cameraX: number;
  winnerSlot: 0 | 1 | 'DRAW' | null;
  pendingWinnerSlot: 0 | 1 | 'DRAW' | null;
  isMatchWinningFinish: boolean;
  slowMoFrames: number;
  audioEvents: AudioCue[];
  /** World positions for cues emitted at a specific point, indexed by audioEvents. */
  audioPositions: (number | undefined)[];
  healthWarning?: { side: 0 | 1 | 'both'; next: number; last?: number };
  /** Fighter slot by audioEvents index for movement, throws and HUD feedback. */
  movementSources: (0 | 1 | undefined)[];
  /** Strike responsible for each swing, hit or guard, indexed like movementSources. */
  strikeSources: (StrikeSource | undefined)[];
  fighterVoices: FighterVoice[];
  isDemo?: boolean;
}

export type StrikeSource =
  | { attacker: CharacterId; move: MoveData }
  | { collision: CollisionEffect; x: number }
  | 'projectile';

export interface FighterVoice {
  slot: 0 | 1;
  charId: CharacterId;
  call: 'effort' | 'power' | 'special' | 'grab' | 'hurt' | 'hurtHeavy'
    | 'brace' | 'bodyFall' | 'slam' | 'recover';
}

export type MovementCue = 'step' | 'jump' | 'land' | 'wallJump' | 'wallPush';

export type AudioCue =
  | MovementCue
  | FeedbackCue
  | ThrowCue
  | 'swingLight'
  | 'swingHeavy'
  | 'hitLight'
  | 'hitHeavy'
  | 'bite'
  | 'block'
  | 'perfectBlock'
  | 'throwBreak'
  | 'armor'
  | 'projectileClash'
  | 'special'
  | SpecialEffect
  | 'dylanHit'
  | 'projectile'
  | RoundEffect
  | 'announcerRound1'
  | 'announcerRound2'
  | 'announcerRound3'
  | 'announcerFight'
  | 'announcerKo'
  | 'announcerThrowKo'
  | 'announcerDraw'
  | 'announcerWinner';
