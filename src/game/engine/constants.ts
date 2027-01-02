export const STAGE_WIDTH = 960;
export const STAGE_HEIGHT = 540;
export const GROUND_Y = 468;
export const ARENA_LEFT = 54;
export const ARENA_RIGHT = 906;
export const VISUAL_HITBOX_SCALE = 1.17;

export const ROUND_INTRO_FRAMES = 96;
export const ROUND_END_FRAMES = 114;
export const MATCH_WIN_SLOWMO_FRAMES = 52;
export const MATCH_WIN_SLOWMO_SCALE = 0.34;
export const MATCH_WIN_ROUND_END_FRAMES = 54;
export const MATCH_OVER_WINNER_FRAMES = 78;
export const CHARGE_REQUIRED_FRAMES = 28;
export const CHARGE_RELEASE_WINDOW = 15;

// The tech window fits inside even the shortest normal throw's hitstop.
export const TECH_FRAMES = 5;
export const GRAB_ESCAPE_ADVANTAGE = 6;
export const COMBO_RULES = {
  hitCancel: 6, blockCancel: 3, scaleStep: 10, minimumScale: 60, juggleHits: 2,
} as const;

export const WAKEUP_FRAMES = 15;
export const RISE = {
  early: 5, late: 7, quickFrames: 8, delayFrames: 12, backDistance: 72,
} as const;

export const NORMAL_BUFFER_FRAMES = 8;
export const SPECIAL_BUFFER_FRAMES = 10;
export const JUMP_BUFFER_FRAMES = 6;
export const MOTION_WINDOW_FRAMES = 16;
