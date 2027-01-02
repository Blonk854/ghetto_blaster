import { CHARACTERS } from '../characters';
import { BITE } from '../damianThrows';
import { damianForwardPunch } from '../damianNormals';
import {
  CharacterId,
  Difficulty,
  FighterStateKind,
  InputState,
  MatchState,
} from '../types';
import { createEmptyInput } from './inputs';
import { canEscapeHold } from './throwBreak';
import { cancelAvailable } from './combos';
import { normalStrike } from '../normalStrike';
import { ARENA_LEFT, ARENA_RIGHT, GROUND_Y, RISE, TECH_FRAMES } from './constants';

interface DelayedPerception {
  playerX: number;
  playerY: number;
  playerState: FighterStateKind;
  playerAttacking: boolean;
  playerAirborne: boolean;
  incomingProjectile: boolean;
  dist: number;
}

interface DifficultyParams {
  reactionDelay: number;
  techRate: number;
  blockRate: number;
  antiAirRate: number;
  mistakeRate: number;
  aggression: number;
  specialRate: number;
}

const DIFF_CONFIG: Record<Difficulty, DifficultyParams> = {
  easy: {
    reactionDelay: 18,
    techRate: 0.08,
    blockRate: 0.3,
    antiAirRate: 0.2,
    mistakeRate: 0.24,
    aggression: 0.45,
    specialRate: 0.25,
  },
  medium: {
    reactionDelay: 11,
    techRate: 0.24,
    blockRate: 0.58,
    antiAirRate: 0.52,
    mistakeRate: 0.12,
    aggression: 0.68,
    specialRate: 0.45,
  },
  hard: {
    reactionDelay: 6,
    techRate: 0.44,
    blockRate: 0.82,
    antiAirRate: 0.8,
    mistakeRate: 0.04,
    aggression: 0.86,
    specialRate: 0.68,
  },
};

export class CpuController {
  private perceptionQueue: DelayedPerception[] = [];
  private activeScript: InputState[] = [];
  private decisionCooldown = 0;
  private rngState = 1337;
  private currentHold: InputState = createEmptyInput();
  private readonly slot: 0 | 1;

  constructor(slot: 0 | 1 = 1) {
    this.slot = slot;
  }

  public reset(seed = 1337): void {
    this.perceptionQueue = [];
    this.activeScript = [];
    this.decisionCooldown = 0;
    this.rngState = seed;
    this.currentHold = createEmptyInput();
  }

  private rand(): number {
    this.rngState = (this.rngState * 1664525 + 1013904223) >>> 0;
    return this.rngState / 4294967296;
  }

  private dirToInput(facing: 1 | -1, relHoriz: -1 | 0 | 1, down = false, up = false): InputState {
    const inp = createEmptyInput();
    if (relHoriz === 1) {
      if (facing === 1) inp.right = true;
      else inp.left = true;
    } else if (relHoriz === -1) {
      if (facing === 1) inp.left = true;
      else inp.right = true;
    }
    inp.down = down;
    inp.up = up;
    return inp;
  }

  private queueQuarterCircle(facing: 1 | -1, forward: boolean, btn: 'a1M' | 'a2M' | 'a2H'): void {
    const horiz: -1 | 1 = forward ? 1 : -1;
    const f1 = this.dirToInput(facing, 0, true);
    const f2 = this.dirToInput(facing, horiz, true);
    const f3 = this.dirToInput(facing, horiz, false);
    const f4 = this.dirToInput(facing, horiz, false);
    f4[btn] = true;
    this.activeScript.push(f1, f1, f2, f2, f3, f4, f4);
  }

  public sampleInput(state: MatchState): InputState {
    if (state.phase !== 'FIGHTING') {
      this.activeScript = [];
      this.perceptionQueue = [];
      return createEmptyInput();
    }

    const params = DIFF_CONFIG[state.difficulty];
    const oppSlot: 0 | 1 = this.slot === 0 ? 1 : 0;
    const p1 = state.fighters[oppSlot];
    const cpu = state.fighters[this.slot];

    // React once to a visible catch, then once to a sustained grip. Use the
    // same physical buttons as a player and discard any interrupted script.
    const caught = state.throwWindow?.attacker === oppSlot ? state.throwWindow : undefined;
    if (caught || canEscapeHold(p1, cpu)) {
      this.activeScript = [];
      this.currentHold = createEmptyInput();
      this.decisionCooldown = 0;
      const attempt = caught
        ? state.frameCount - caught.caught === TECH_FRAMES - 1
        : !state.hitstopFrames && p1.stateFrame === 12;
      if (attempt && this.rand() < (caught ? params.techRate : params.blockRate)) {
        return { ...this.dirToInput(cpu.facing, 1), a1M: true };
      }
      return createEmptyInput();
    }

    // A single decision during the impact freeze, using the same normal
    // inputs as the player. Leave scripted specials and guarded hits alone.
    if (state.hitstopFrames === 2 && cancelAvailable(cpu) && cpu.cancelWindow?.kind !== 'block' &&
        cpu.currentMove && !this.activeScript.length && this.rand() < params.aggression) {
      const tier = normalStrike[cpu.currentMove.id]?.strength;
      const mid = cpu.cancelWindow?.kind === 'launch' || tier === 'light';
      const launch = tier === 'medium' && p1.state === 'HITSTUN' &&
        Math.abs(cpu.x - p1.x) <= 112 && this.rand() < params.specialRate;
      if (mid || tier === 'medium') {
        this.currentHold = createEmptyInput();
        this.decisionCooldown = 8;
        return { ...this.currentHold, a1M: mid, a1H: !mid, down: launch };
      }
    }

    // Record snapshot from opponent WITHOUT inspecting raw current-frame buttons
    const dist = Math.abs(p1.x - cpu.x);
    if (cpu.state === 'KNOCKDOWN') {
      this.activeScript = [];
      this.currentHold = createEmptyInput();
      this.decisionCooldown = 0;
      this.perceptionQueue = [];
      const impact = cpu.recovery?.impact;
      // One choice per landing. Leave enough room to retreat and keep
      // ordinary wake-ups in the mix, especially on easy.
      if (impact !== undefined && !state.hitstopFrames && cpu.stateFrame === impact + 3 &&
          this.rand() < params.aggression) {
        const away = cpu.x < p1.x ? -1 : 1;
        const room = away === -1 ? cpu.x - ARENA_LEFT : ARENA_RIGHT - cpu.x;
        const roll = this.rand();
        if (roll < 0.25) return { ...createEmptyInput(), a2L: true };
        const retreat = dist < 190 && room >= RISE.backDistance && roll < 0.65;
        return { ...createEmptyInput(), a1L: true, left: retreat && away < 0, right: retreat && away > 0 };
      }
      return createEmptyInput();
    }
    const incomingProj = state.projectiles.some(
      (pr) => pr.ownerSlot === oppSlot && Math.abs(pr.x - cpu.x) < 230
    );

    this.perceptionQueue.push({
      playerX: p1.x,
      playerY: p1.y,
      playerState: p1.state,
      playerAttacking: p1.state === 'ATTACK',
      playerAirborne: p1.y < GROUND_Y - 14,
      incomingProjectile: incomingProj,
      dist,
    });

    if (this.perceptionQueue.length <= params.reactionDelay) {
      return createEmptyInput();
    }
    const obs = this.perceptionQueue.shift()!;

    // Execute queued multi-frame motion/charge script if any
    if (this.activeScript.length > 0) {
      return this.activeScript.shift()!;
    }

    if (this.decisionCooldown > 0) {
      this.decisionCooldown -= 1;
      return { ...this.currentHold };
    }

    const cfg = CHARACTERS[cpu.charId];
    const r = this.rand();

    // 1. Defensive reaction to delayed observed attack / projectile
    if ((obs.playerAttacking && obs.dist < 168) || obs.incomingProjectile) {
      if (r < params.blockRate) {
        const crouchGuard = !obs.playerAirborne && this.rand() < 0.45;
        this.currentHold = this.dirToInput(cpu.facing, -1, crouchGuard, false);
        this.decisionCooldown = 10 + Math.floor(this.rand() * 8);
        return { ...this.currentHold };
      }
    }

    // 2. Occasional deliberate mistake / whiff
    if (r < params.mistakeRate) {
      const whiff = this.dirToInput(cpu.facing, 0, false, false);
      whiff[this.rand() < 0.5 ? 'a1H' : 'a2H'] = true;
      this.currentHold = createEmptyInput();
      this.decisionCooldown = 16;
      return whiff;
    }

    // Catch most jumpers within arm's reach. Headbutt the rest.
    if (cpu.charId === 'damian' && cpu.state === 'JUMP' && obs.playerAirborne && cpu.y < GROUND_Y - 40 &&
        obs.dist < BITE.range && Math.abs(obs.playerY - cpu.y) < 90 && (obs.playerX - cpu.x) * cpu.facing > 0 &&
        this.rand() < 0.75) {
      this.currentHold = createEmptyInput();
      this.decisionCooldown = 20;
      return { ...this.dirToInput(cpu.facing, 1), a1M: true };
    }

    // Intercept a nearby jumper before committing to a splash or a flying punch.
    if (cpu.charId === 'damian' && cpu.state === 'JUMP' && obs.playerAirborne &&
        cpu.stateFrame >= 6 && cpu.stateFrame <= 23 && obs.dist < 155 &&
        (obs.playerX - cpu.x) * cpu.facing > 0) {
      this.currentHold = createEmptyInput();
      // Sometimes let the opponent drift into range for the catch instead.
      if (obs.dist >= BITE.range && cpu.stateFrame <= 14 && this.rand() < 0.45) {
        this.decisionCooldown = 5;
        return { ...this.currentHold };
      }
      this.decisionCooldown = 12;
      return { ...this.currentHold, down: true, a1M: true };
    }

    // Start the splash near the apex when the opponent is within body range.
    if (cpu.charId === 'damian' && cpu.state === 'JUMP' && cpu.vx * cpu.facing > 0 &&
        cpu.stateFrame === 12 && obs.dist < 210) {
      this.currentHold = createEmptyInput();
      this.decisionCooldown = 26;
      return { ...this.currentHold, down: true, a1H: true };
    }

    // Commit to the shorter knee only if the opponent is still in front on descent.
    if (cpu.charId === 'damian' && cpu.state === 'JUMP' && cpu.vy > 0 &&
        cpu.stateFrame <= 29 && !obs.playerAirborne &&
        (obs.playerX - cpu.x) * cpu.facing > 0 && Math.abs(obs.playerX - cpu.x) < 130) {
      this.currentHold = createEmptyInput();
      this.decisionCooldown = 18;
      return { ...this.currentHold, down: true, a2H: true };
    }

    // Time the flying punch so the fist is still extended on the way down.
    if (cpu.charId === 'damian' && cpu.state === 'JUMP' && cpu.vx * cpu.facing > 0 &&
        cpu.stateFrame >= 21 && cpu.stateFrame + damianForwardPunch.startup < 35 && obs.dist < 238) {
      this.currentHold = createEmptyInput();
      this.decisionCooldown = 18;
      return { ...this.currentHold, a1H: true };
    }

    // 3. Lorena wall-jump when airborne near edge
    if (
      cpu.charId === 'lorena' &&
      cpu.y < GROUND_Y - 45 &&
      !cpu.wallJumpUsed &&
      (cpu.x <= ARENA_LEFT + 26 || cpu.x >= ARENA_RIGHT - 26)
    ) {
      const wj = this.dirToInput(cpu.facing, 1, false, true);
      this.decisionCooldown = 8;
      return wj;
    }

    // 4. Anti-air response when opponent jumps in
    if (obs.playerAirborne && obs.dist < 172 && this.rand() < params.antiAirRate) {
      if (cpu.charId === 'damian' && cpu.y >= GROUND_Y) {
        this.queueQuarterCircle(cpu.facing, true, 'a2M');
        this.currentHold = createEmptyInput();
        this.decisionCooldown = 27;
        return this.activeScript.shift()!;
      }
      if (cpu.charId === 'dylan' && cpu.chargeDownWindow > 0) {
        const flash = this.dirToInput(cpu.facing, 0, false, true);
        flash.a2H = true;
        this.decisionCooldown = 14;
        return flash;
      }
      if (cpu.charId === 'soy') {
        const end = this.dirToInput(cpu.facing, 1, true); end.a1M = true;
        this.activeScript.push(this.dirToInput(cpu.facing, 1), this.dirToInput(cpu.facing, 0, true), end);
        return this.activeScript.shift()!;
      }
      const aa = this.dirToInput(cpu.facing, 0, false, false);
      aa.a1M = true;
      this.decisionCooldown = 12;
      return aa;
    }

    // 5. Charge character logic (Rude Dylan)
    if (cpu.charId === 'dylan') {
      if (obs.dist > 220) {
        // Hold down-back to charge both specials!
        if (cpu.chargeBackWindow > 0 && this.rand() < params.specialRate) {
          const shot = this.dirToInput(cpu.facing, 1, false, false);
          shot.a1M = true;
          this.currentHold = this.dirToInput(cpu.facing, -1, true, false);
          this.decisionCooldown = 12;
          return shot;
        }
        this.currentHold = this.dirToInput(cpu.facing, -1, true, false);
        this.decisionCooldown = 16;
        return { ...this.currentHold };
      }
    }

    // 6. Close-range combat (< 124px)
    if (obs.dist < 124) {
      const roll = this.rand();
      if (cpu.charId === 'damian' && (cpu.state === 'IDLE' || cpu.state === 'WALK_FWD') &&
          obs.dist < BITE.range && (obs.playerX - cpu.x) * cpu.facing > 0 && !obs.playerAirborne &&
          (obs.playerState === 'CROUCH' || obs.playerState === 'WALK_BACK' || obs.playerState === 'IDLE') &&
          roll >= 0.5 && roll < 0.5 + params.aggression * 0.24) {
        // Trade places when his back is near the wall. Otherwise mix the five throws evenly.
        const behind = cpu.facing > 0 ? cpu.x - ARENA_LEFT : ARENA_RIGHT - cpu.x;
        const pick = Math.floor((roll - 0.5) / (params.aggression * 0.048));
        const suplexing = behind < 160 || pick === 1;
        this.currentHold = createEmptyInput();
        this.decisionCooldown = 26;
        if (!suplexing && pick === 2) return { ...this.dirToInput(cpu.facing, 1), a2M: true };
        if (!suplexing && pick === 3) return { ...this.dirToInput(cpu.facing, 1), a1M: true };
        if (!suplexing && pick === 4) return { ...this.dirToInput(cpu.facing, -1), a1M: true };
        return { ...this.dirToInput(cpu.facing, suplexing ? -1 : 1), a1H: true };
      }
      if (cpu.charId === 'damian' && roll < params.specialRate * 0.65) {
        // Finish the same five directions as the player. Keep Dockside for longer reaches.
        if (obs.dist < 92 && !obs.playerAirborne && roll < params.specialRate * 0.3) {
          this.activeScript.push(this.dirToInput(cpu.facing, 1), this.dirToInput(cpu.facing, 1, true));
          this.queueQuarterCircle(cpu.facing, false, 'a1M');
          this.currentHold = createEmptyInput();
          this.decisionCooldown = 60;
          return this.activeScript.shift()!;
        }
        // Half-circle forward: the double suplex at point-blank range, or drive them toward the wall in front.
        const pointBlank = obs.dist < 82 && roll >= params.specialRate * 0.42;
        if (obs.dist < 105 && !obs.playerAirborne && roll < params.specialRate * (pointBlank ? 0.52 : 0.42)) {
          this.activeScript.push(this.dirToInput(cpu.facing, -1), this.dirToInput(cpu.facing, -1, true));
          this.queueQuarterCircle(cpu.facing, true, pointBlank ? 'a2H' : 'a2M');
          this.currentHold = createEmptyInput();
          this.decisionCooldown = 50;
          return this.activeScript.shift()!;
        }
        this.queueQuarterCircle(cpu.facing, false, 'a2M'); // Dockside Slam
        this.decisionCooldown = 14;
        return this.activeScript.shift()!;
      }
      if (cpu.charId === 'lorena' && roll < params.specialRate * 0.6) {
        this.queueQuarterCircle(cpu.facing, false, 'a2M'); // Ribbon Flurry
        this.decisionCooldown = 14;
        return this.activeScript.shift()!;
      }
      if (roll < 0.25) {
        const atk = this.dirToInput(cpu.facing, 0, true, false);
        atk.a2M = true; // Low sweep
        this.currentHold = createEmptyInput();
        this.decisionCooldown = 14;
        return atk;
      }
      if (roll < 0.65) {
        const atk = createEmptyInput();
        const pool: Array<'a1L' | 'a1M' | 'a2L' | 'a2M'> = ['a1L', 'a1M', 'a2L', 'a2M'];
        atk[pool[Math.floor(this.rand() * pool.length)]] = true;
        this.currentHold = createEmptyInput();
        this.decisionCooldown = 10 + Math.floor(this.rand() * 8);
        return atk;
      }
      const heavy = createEmptyInput();
      heavy[this.rand() < 0.5 ? 'a1H' : 'a2H'] = true;
      this.currentHold = createEmptyInput();
      this.decisionCooldown = 18;
      return heavy;
    }

    // 7. Mid-range (124 - 275px)
    if (obs.dist < 275) {
      const roll = this.rand();
      // Wait for descent at knee or punch range. Use the earlier splash in between.
      if (cpu.charId === 'damian' && cpu.y >= GROUND_Y && obs.dist >= 175 &&
          !obs.playerAirborne && obs.playerState !== 'WALK_FWD' && roll < params.aggression * 0.4) {
        this.currentHold = createEmptyInput();
        this.decisionCooldown = obs.dist >= 185 && obs.dist < 210 ? 12 : 21;
        return this.dirToInput(cpu.facing, 1, false, true);
      }
      // Reach a low guard beyond the chop with the advancing overhead.
      if (cpu.charId === 'damian' && cpu.y >= GROUND_Y && obs.dist >= 151 && obs.dist < 175 &&
          (obs.playerState === 'CROUCH' || obs.playerState === 'BLOCK_CROUCH' || obs.playerState === 'CROUCH_DOWN') &&
          roll < params.aggression * 0.55) {
        const overhead = this.dirToInput(cpu.facing, 1);
        overhead.a2H = true;
        this.currentHold = createEmptyInput();
        this.decisionCooldown = 40;
        return overhead;
      }
      // Hop into range against a standing target. Crouchers duck the knee.
      if (cpu.charId === 'damian' && cpu.y >= GROUND_Y && obs.playerState === 'IDLE' &&
          obs.dist < 133 && roll < params.aggression * 0.35) {
        const knee = this.dirToInput(cpu.facing, 1);
        knee.a2L = true;
        this.currentHold = createEmptyInput();
        this.decisionCooldown = 20;
        return knee;
      }
      // The chop reaches past Damian's jab and can connect against a crouch.
      if (cpu.charId === 'damian' && cpu.y >= GROUND_Y && !obs.playerAirborne &&
          obs.dist < 151 && obs.playerState !== 'WALK_FWD' && roll < params.aggression * 0.5) {
        const chop = this.dirToInput(cpu.facing, 1);
        chop.a1L = true;
        this.currentHold = createEmptyInput();
        this.decisionCooldown = 17;
        return chop;
      }
      // The longer spin covers a walk-in. Use delayed perception, just like the anti-air.
      if (cpu.charId === 'damian' && cpu.y >= GROUND_Y && obs.playerState === 'WALK_FWD' &&
          obs.dist < 210 && roll < params.specialRate) {
        this.queueQuarterCircle(cpu.facing, true, 'a2H');
        this.currentHold = createEmptyInput();
        this.decisionCooldown = 48;
        return this.activeScript.shift()!;
      }
      if (cfg.specialInputType === 'motion' && roll < params.specialRate * 0.45) {
        const useS1 = this.rand() < 0.55;
        this.queueQuarterCircle(cpu.facing, useS1, useS1 ? 'a1M' : 'a2M');
        this.decisionCooldown = 14;
        return this.activeScript.shift()!;
      }
      if (roll < params.aggression * 0.55) {
        // Walk forward or jump-in (especially Lorena)
        const jumpIn = cpu.charId === 'lorena' && this.rand() < 0.28;
        this.currentHold = this.dirToInput(cpu.facing, 1, false, jumpIn);
        this.decisionCooldown = jumpIn ? 14 : 12 + Math.floor(this.rand() * 10);
        return { ...this.currentHold };
      }
      if (roll < 0.85) {
        const poke = createEmptyInput();
        poke[this.rand() < 0.5 ? 'a2M' : 'a1M'] = true;
        this.currentHold = createEmptyInput();
        this.decisionCooldown = 15;
        return poke;
      }
      this.currentHold = this.dirToInput(cpu.facing, -1, false, false);
      this.decisionCooldown = 10;
      return { ...this.currentHold };
    }

    // 8. Far range (>= 250px)
    if (cpu.charId === 'soy' && this.rand() < params.specialRate * 0.65) {
      this.queueQuarterCircle(cpu.facing, true, 'a1M');
      this.decisionCooldown = 16;
      return this.activeScript.shift()!;
    }
    if (cpu.charId === 'lorena' && this.rand() < 0.35) {
      // Aggressive jump approach
      this.currentHold = this.dirToInput(cpu.facing, 1, false, true);
      this.decisionCooldown = 15;
      return { ...this.currentHold };
    }

    // Default close the gap
    this.currentHold = this.dirToInput(cpu.facing, 1, false, false);
    this.decisionCooldown = 14 + Math.floor(this.rand() * 10);
    return { ...this.currentHold };
  }
}

export function getCharacterAiSummary(charId: CharacterId): string {
  switch (charId) {
    case 'soy':
      return 'Balanced spacing & fireballs';
    case 'damian':
      return 'Relentless pressure & slams';
    case 'dylan':
      return 'Patient zoning & anti-airs';
    case 'lorena':
      return 'Fast rushdown & wall jumps';
  }
}
