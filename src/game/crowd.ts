import { waitingForThrowImpact } from './damianThrows';
import { GROUND_Y, STAGE_WIDTH } from './engine/constants';
import type { MatchState } from './types';

export type CrowdCue = 'glance' | 'gasp' | 'cheer' | 'roar' | 'draw' | 'finish';

// Audio sees every simulation tick. The arena can skip a tick or paint it
// twice. Each observer keeps its own history so neither consumes the other's cue.
export class CrowdTracker {
  tick = -1;
  round = -1;
  private health = [0, 0];
  private falling?: 0 | 1;
  private finished = false;

  observe(match: MatchState, t = match.frameCount): { cue: CrowdCue; position: number } | undefined {
    const [a, b] = match.fighters;
    if (this.round !== match.roundNumber || t < this.tick) {
      this.round = match.roundNumber;
      this.tick = -1;
      this.finished = false;
      this.falling = undefined;
      this.health = [a.health, b.health];
    }
    if (this.tick === t) return;
    const skipped = t > this.tick + 1;
    this.tick = t;
    if (this.finished) return;
    const damageA = this.health[0] - a.health;
    const damageB = this.health[1] - b.health;
    this.health[0] = a.health;
    this.health[1] = b.health;
    const damage = Math.max(damageA, damageB);
    // The landing sound lasts just one tick. Recover a missed contact when
    // a renderer samples the fall and the grounded pose on either side of it.
    const falling = this.falling === undefined ? undefined : match.fighters[this.falling];
    this.falling = match.fighters.find(f => f.state === 'KNOCKDOWN' && f.y < GROUND_Y)?.slot;
    const slam = match.audioEvents.includes('slam') || match.audioEvents.includes('bodyFall') ||
      (skipped && falling?.state === 'KNOCKDOWN' && falling.y >= GROUND_Y);
    const target = damage > 0 ? (damageA > damageB ? a : b)
      : slam ? match.fighters.find(f => f.state === 'KNOCKDOWN') : undefined;
    const position = (target?.x ?? (a.x + b.x) / 2) / STAGE_WIDTH;

    if (match.phase === 'ROUND_END' || match.phase === 'MATCH_OVER') {
      const outcome = match.lastRoundOutcome;
      if (outcome?.kind === 'KO' && waitingForThrowImpact(match.fighters[outcome.winner], match.fighters[1 - outcome.winner])) {
        return match.audioEvents.includes('grab') ? { cue: 'gasp', position } : undefined;
      }
      this.finished = true;
      const kind = match.lastRoundOutcome?.kind;
      return { cue: kind === 'TIME_DRAW' || kind === 'DOUBLE_KO' ? 'draw' : 'finish', position };
    }
    if (slam) return { cue: 'roar', position };
    // A clash has no damaged fighter. Spectators on both sides turn towards
    // the collision, even when the two shots travelled different distances.
    const clash = match.audioEvents.indexOf('projectileClash');
    if (!target && clash >= 0) {
      const strike = match.strikeSources[clash];
      const x = strike && strike !== 'projectile' && 'collision' in strike ? strike.x : undefined;
      return { cue: 'cheer', position: x === undefined ? position : x / STAGE_WIDTH };
    }
    if (!target || target.state === 'BLOCK_STAND' || target.state === 'BLOCK_CROUCH') return;

    const combo = (target === a ? b : a).comboCount;
    if (match.audioEvents.includes('grab') || target.bodyToss) return { cue: 'gasp', position };
    if (combo >= 3 || target.health <= target.maxHealth * 0.15) return { cue: 'roar', position };
    if (match.audioEvents.includes('armor')) return { cue: 'gasp', position };
    if (combo >= 2 || target.state === 'KNOCKDOWN') return { cue: 'cheer', position };
    return { cue: damage >= 80 || match.audioEvents.includes('hitHeavy') ? 'gasp' : 'glance', position };
  }
}
