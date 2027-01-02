import type { InputState } from './types';
import { createEmptyInput } from './engine/inputs';

export type PadStatus = 'PlayStation' | 'Fire TV' | 'Gamepad' | 'unavailable' | null;
export type PadAction = 'up' | 'down' | 'left' | 'right' | 'confirm' | 'back' | 'start'
  | 'random' | 'guide' | 'pageUp' | 'pageDown' | 'other' | 'disconnect';
export type PadDevice = Pick<Gamepad, 'id' | 'index' | 'connected' | 'mapping' | 'buttons' | 'axes'>;

export const PAD_LABELS = {
  PlayStation: { confirm: '×', back: '○', random: '□', guide: '△', pause: 'Options', punch: '□ / △ / R1', kick: '× / ○ / R2' },
  'Fire TV': { confirm: 'A', back: 'B', random: 'X', guide: 'Y', pause: 'Menu', punch: 'X / Y / R1', kick: 'A / B / R2' },
  Gamepad: { confirm: 'A', back: 'B', random: 'X', guide: 'Y', pause: 'Start', punch: 'X / Y / RB', kick: 'A / B / RT' },
};

export function padLabels(status: PadStatus) {
  return status && status !== 'unavailable' ? PAD_LABELS[status] : null;
}

// Prefer the browser's standard mapping, including Amazon's Fire TV WebView.
// Windows HID reports can instead expose an eight-way hat on axis 9.
function hatDirection(value: number) {
  if (!(value >= -1 && value <= 1)) return -1;
  const pos = (value + 1) * 3.5;
  return Math.abs(pos - Math.round(pos)) < 0.1 ? Math.round(pos) : -1;
}

export function readPad(pad: PadDevice) {
  const { id, mapping, axes, buttons } = pad;
  const sony = /dualshock|dualsense|playstation|054c|^wireless controller\b/i.test(id);
  const fire = /amazon|fire (?:tv|game|controller)|luna controller|1949/i.test(id);
  const status: PadStatus = sony ? 'PlayStation' : fire ? 'Fire TV' : 'Gamepad';
  const raw = mapping !== 'standard';
  const rawSony = raw && sony && (axes.length >= 10 || buttons.length < 16);
  const rawFire = raw && /1949.*0402|fire (?:tv )?(?:game )?controller/i.test(id) && axes.length >= 8;
  const hat = raw ? hatDirection(axes[9]) : -1;
  const pressed = (n: number) => !!buttons[n]?.pressed || buttons[n]?.value >= 0.5;
  const dpad = !rawSony && !rawFire && hat < 0;
  const dx = rawFire && axes.length === 8 ? axes[6] : 0;
  const dy = rawFire && axes.length === 8 ? axes[7] : 0;
  // Independent thresholds preserve diagonals for guards and quarter circles.
  const input: InputState = {
    left: axes[0] < -0.45 || dx < -0.5 || (dpad && pressed(14)) || (hat >= 5 && hat <= 7),
    right: axes[0] > 0.45 || dx > 0.5 || (dpad && pressed(15)) || (hat >= 1 && hat <= 3),
    up: axes[1] < -0.45 || dy < -0.5 || (dpad && pressed(12)) || hat === 7 || hat === 0 || hat === 1,
    down: axes[1] > 0.45 || dy > 0.5 || (dpad && pressed(13)) || (hat >= 3 && hat <= 5),
    a1L: pressed(rawSony ? 0 : rawFire ? 3 : 2),
    a1M: pressed(rawFire ? 4 : 3),
    a1H: pressed(rawFire ? 7 : 5),
    a2L: pressed(rawSony ? 1 : 0),
    a2M: pressed(rawSony ? 2 : 1),
    a2H: rawFire ? axes[4] > 0.1 : pressed(7) || (rawSony && axes[4] > 0.1),
  };
  const actions: Record<Exclude<PadAction, 'disconnect'>, boolean> = {
    start: pressed(rawFire ? 11 : 9),
    back: input.a2M || pressed(rawFire ? 10 : 8),
    confirm: input.a2L, random: input.a1L, guide: input.a1M,
    pageUp: pressed(rawFire ? 6 : 4), pageDown: input.a1H,
    up: input.up, down: input.down, left: input.left, right: input.right,
    other: input.a2H || buttons.some(button => button.pressed),
  };
  return { status, input, actions };
}

type Snapshot = ReturnType<typeof readPad>;
const idle = createEmptyInput();
export type PlayerSlot = 0 | 1;
const slots = [0, 1] as const;
type PadEvent = { slot: PlayerSlot; action: PadAction };

// Keep button edges across screen changes. A held confirm must only advance once.
export class GamepadReader {
  private previous = new Map<number, Snapshot>();
  private active?: number;
  private assigned?: [number | undefined, number | undefined];
  private blocked = new Map<number, Set<keyof InputState>>();
  events: PadEvent[] = [];
  status: PadStatus = null;
  input: InputState = idle;

  get activeIndex() {
    return this.active;
  }

  beginLocal(firstIndex?: number) {
    this.assigned = [firstIndex, undefined];
    this.blockHeld();
  }

  endLocal() {
    this.assigned = undefined;
    this.blockHeld();
  }

  private player(slot: PlayerSlot) {
    const index = this.assigned?.[slot];
    return index === undefined ? undefined : this.previous.get(index);
  }

  playerStatus(slot: PlayerSlot) {
    return this.player(slot)?.status ?? null;
  }

  playerInput(slot: PlayerSlot) {
    return this.player(slot)?.input ?? idle;
  }

  get bothConnected() {
    return !!this.player(0) && !!this.player(1);
  }

  blockHeld() {
    for (const [index, state] of this.previous) {
      const held = this.blocked.get(index) ?? new Set<keyof InputState>();
      for (const key of Object.keys(state.input) as (keyof InputState)[]) {
        if (state.input[key]) held.add(key);
      }
      this.blocked.set(index, held);
      state.input = idle;
    }
    this.input = idle;
  }

  poll(pads: readonly (PadDevice | null)[] | null): PadAction | undefined {
    const current = new Map<number, Snapshot>();
    const presses = new Map<number, PadAction>();
    this.events = [];
    let action: PadAction | undefined;
    for (const pad of pads ?? []) {
      if (!pad?.connected) continue;
      const state = readPad(pad);
      current.set(pad.index, state);
      const prev = this.previous.get(pad.index);
      for (const key of Object.keys(state.actions) as (keyof Snapshot['actions'])[]) {
        if (state.actions[key] && !prev?.actions[key]) {
          presses.set(pad.index, key);
          break;
        }
      }
      const held = this.blocked.get(pad.index);
      if (held) {
        for (const key of held) {
          if (!state.input[key]) held.delete(key);
          else state.input[key] = false;
        }
        if (!held.size) this.blocked.delete(pad.index);
      }
    }
    for (const index of this.blocked.keys()) if (!current.has(index)) this.blocked.delete(index);
    this.previous = current;
    if (this.assigned) {
      // Never compact the slots. A missing P1 must not turn P2 into P1.
      const assigned = this.assigned;
      for (const slot of slots) {
        if (assigned[slot] !== undefined && !this.player(slot)) {
          assigned[slot] = undefined;
          this.events.push({ slot, action: 'disconnect' });
        }
      }
      for (const [index, press] of presses) {
        const slot = slots.find(s => assigned[s] === index);
        if (slot !== undefined) {
          this.events.push({ slot, action: press });
        } else if (press === 'back' && assigned.every(index => index === undefined)) {
          this.events.push({ slot: 0, action: 'back' });
        } else if (press === 'confirm' || press === 'start') {
          // Joining consumes this press, so it cannot also lock in or resume.
          const open = slots.find(s => assigned[s] === undefined);
          if (open !== undefined) assigned[open] = index;
        }
      }
      this.active = assigned[0] ?? assigned[1];
      this.status = this.playerStatus(0) ?? this.playerStatus(1) ?? (pads ? null : 'unavailable');
      this.input = this.playerInput(0);
      return this.events[0]?.action;
    }
    for (const [index, press] of presses) {
      this.active = index;
      action = press;
    }
    if (this.active !== undefined && !current.has(this.active)) {
      action = 'disconnect';
      this.active = undefined;
    }
    this.active ??= current.keys().next().value;
    const selected = this.active === undefined ? undefined : current.get(this.active);
    this.status = selected?.status ?? (pads ? null : 'unavailable');
    this.input = selected?.input ?? idle;
    if (action) this.events.push({ slot: 0, action });
    return action;
  }
}

export function getPads(): (Gamepad | null)[] | null {
  try {
    return navigator.getGamepads?.() ?? null;
  } catch {
    // Permissions Policy may disable the API in embedded browsers.
    return null;
  }
}
