import { InputHistorySample, InputState, MoveButton } from '../types';

export function createEmptyInput(): InputState {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    a1L: false,
    a1M: false,
    a1H: false,
    a2L: false,
    a2M: false,
    a2H: false,
  };
}

export class KeyboardInputManager {
  private heldKeys = new Set<string>();
  private activeGameplayFocus = false;
  private onPauseRequested: (() => void) | null = null;
  private onConfirmRequested: (() => void) | null = null;

  private handleKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    const isGameKey =
      code === 'KeyA' ||
      code === 'KeyD' ||
      code === 'KeyW' ||
      code === 'KeyS' ||
      code === 'KeyJ' ||
      code === 'KeyK' ||
      code === 'KeyL' ||
      code === 'KeyU' ||
      code === 'KeyI' ||
      code === 'KeyO' ||
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight';

    if (this.activeGameplayFocus && isGameKey) {
      e.preventDefault();
    }

    if (e.repeat) return;

    // Escape also resumes while the pause menu owns focus.
    if (code === 'Escape' && !e.defaultPrevented) {
      e.preventDefault();
      this.onPauseRequested?.();
      return;
    }

    if (code === 'Enter') {
      this.onConfirmRequested?.();
    }

    this.heldKeys.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.heldKeys.delete(e.code);
  };

  private handleWindowBlur = () => {
    this.clearAll();
    if (this.activeGameplayFocus) {
      this.onPauseRequested?.();
    }
  };

  private handleVisibilityChange = () => {
    if (document.hidden) {
      this.clearAll();
      if (this.activeGameplayFocus) {
        this.onPauseRequested?.();
      }
    }
  };

  public attach(
    onPause: () => void,
    onConfirm?: () => void
  ): () => void {
    this.onPauseRequested = onPause;
    this.onConfirmRequested = onConfirm ?? null;
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    return () => {
      window.removeEventListener('keydown', this.handleKeyDown);
      window.removeEventListener('keyup', this.handleKeyUp);
      window.removeEventListener('blur', this.handleWindowBlur);
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
      this.clearAll();
    };
  }

  public setGameplayFocus(focused: boolean): void {
    this.activeGameplayFocus = focused;
    if (!focused) {
      this.clearAll();
    }
  }

  public clearAll(): void {
    this.heldKeys.clear();
  }

  public sample(pad?: InputState): InputState {
    const input = {
      left: this.heldKeys.has('KeyA'),
      right: this.heldKeys.has('KeyD'),
      up: this.heldKeys.has('KeyW'),
      down: this.heldKeys.has('KeyS'),
      a1L: this.heldKeys.has('KeyJ'),
      a1M: this.heldKeys.has('KeyK'),
      a1H: this.heldKeys.has('KeyL'),
      a2L: this.heldKeys.has('KeyU'),
      a2M: this.heldKeys.has('KeyI'),
      a2H: this.heldKeys.has('KeyO'),
    };
    if (pad) {
      for (const key of Object.keys(input) as (keyof InputState)[]) input[key] ||= pad[key];
    }
    return input;
  }
}

export function toRelativeNumpad(input: InputState, facing: 1 | -1): number {
  const horiz = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const fwd = horiz * facing; // +1 forward, -1 back, 0 neutral
  const vert = (input.up ? 1 : 0) - (input.down ? 1 : 0); // +1 up, -1 down, 0 neutral

  if (vert < 0) {
    if (fwd < 0) return 1;
    if (fwd > 0) return 3;
    return 2;
  }
  if (vert > 0) {
    if (fwd < 0) return 7;
    if (fwd > 0) return 9;
    return 8;
  }
  if (fwd < 0) return 4;
  if (fwd > 0) return 6;
  return 5;
}

export const BUTTON_LIST: MoveButton[] = ['a1L', 'a1M', 'a1H', 'a2L', 'a2M', 'a2H'];

export function getPressedButtons(curr: InputState, prev: InputState): MoveButton[] {
  const pressed: MoveButton[] = [];
  for (const b of BUTTON_LIST) {
    if (curr[b] && !prev[b]) {
      pressed.push(b);
    }
  }
  return pressed;
}

/**
 * Checks if a sequence of relative directions (e.g. [2, 3, 6] or [2, 1, 4])
 * occurred within the last `windowFrames` samples of the input history.
 */
export function hasDirectionalSequence(
  history: InputHistorySample[],
  sequence: number[],
  windowFrames = 15
): boolean {
  if (history.length === 0) return false;
  const startIdx = Math.max(0, history.length - windowFrames);
  let seqIdx = 0;

  for (let i = startIdx; i < history.length; i++) {
    const dir = history[i].dir;
    if (dir === sequence[seqIdx]) {
      seqIdx++;
      if (seqIdx === sequence.length) return true;
    }
  }
  return false;
}

/**
 * Checks for a buffered button press within the last `bufferFrames` ticks.
 */
export function findBufferedButton(
  history: InputHistorySample[],
  category: 1 | 2 | 'any',
  bufferFrames = 6
): MoveButton | null {
  const startIdx = Math.max(0, history.length - bufferFrames);
  for (let i = history.length - 1; i >= startIdx; i--) {
    for (const btn of history[i].pressedButtons) {
      if (category === 'any') return btn;
      if (category === 1 && btn.startsWith('a1')) return btn;
      if (category === 2 && btn.startsWith('a2')) return btn;
    }
  }
  return null;
}
