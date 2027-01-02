import { useLayoutEffect, useRef, useState } from 'react';
import { GamepadReader, getPads, padLabels, type PadAction, type PlayerSlot } from '../game/gamepad';

// Each screen owns one poll loop. The reader survives screen transitions.
export const gamepad = new GamepadReader();

function connections() {
  return { status: gamepad.status, p1: gamepad.playerStatus(0), p2: gamepad.playerStatus(1) };
}

export function useGamepad(onAction: (action: PadAction, slot: PlayerSlot) => void, independent = false) {
  const handler = useRef(onAction);
  const [{ status, p1, p2 }, setConnections] = useState(connections);
  useLayoutEffect(() => { handler.current = onAction; });
  useLayoutEffect(() => {
    let frame: number;
    let last = connections();
    let focused = document.hasFocus();
    const blur = () => { focused = false; gamepad.blockHeld(); };
    const focus = () => { focused = true; };
    function poll() {
      frame = requestAnimationFrame(poll);
      if (!focused || document.hidden) return;
      gamepad.poll(getPads());
      if (last.status !== gamepad.status || last.p1 !== gamepad.playerStatus(0) || last.p2 !== gamepad.playerStatus(1)) {
        last = connections();
        setConnections(last);
      }
      const events = gamepad.events;
      if (independent) {
        for (const event of events) handler.current(event.action, event.slot);
      } else if (events.length) {
        // Shared menus advance once, even when both players press together.
        const event = events.find(e => e.action === 'disconnect' || e.action === 'start') ?? events[0];
        handler.current(event.action, event.slot);
      }
    }
    window.addEventListener('blur', blur);
    window.addEventListener('focus', focus);
    frame = requestAnimationFrame(poll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('blur', blur);
      window.removeEventListener('focus', focus);
    };
  }, [independent]);
  return { status, pad: padLabels(status), p1, p2 };
}

// Dialogs and pause panels may be taller than a TV viewport.
export function navigatePanel(panel: HTMLElement, action: PadAction) {
  if (action === 'pageUp' || action === 'pageDown') {
    const content = panel.querySelector<HTMLElement>('.guide-content');
    const scroll = content && content.scrollHeight > content.clientHeight ? content : panel;
    scroll.scrollBy(0, scroll.clientHeight * (action === 'pageUp' ? -0.75 : 0.75));
    return;
  }
  const items = Array.from(panel.querySelectorAll<HTMLElement>('button:enabled, input[type=range]'))
    .filter(item => item.tabIndex >= 0 || item === document.activeElement);
  const index = items.indexOf(document.activeElement as HTMLElement);
  const selected = items[index];
  const group = selected?.closest('[data-choice]');
  if (group && (action === 'left' || action === 'right')) {
    const choices = Array.from(group.querySelectorAll('button'));
    const pos = choices.indexOf(selected as HTMLButtonElement);
    const next = choices[(pos + (action === 'right' ? 1 : -1) + choices.length) % choices.length];
    next.focus();
    next.click();
  } else if (action === 'confirm') {
    (selected ?? items[0])?.click();
  } else if (selected instanceof HTMLInputElement && (action === 'left' || action === 'right')) {
    if (action === 'left') selected.stepDown(5);
    else selected.stepUp(5);
    selected.dispatchEvent(new Event('input', { bubbles: true }));
  } else if (action === 'left' || action === 'right' || action === 'up' || action === 'down') {
    const step = action === 'left' || action === 'up' ? -1 : 1;
    const next = items[(Math.max(index, 0) + step + items.length) % items.length];
    next?.focus();
    next?.scrollIntoView({ block: 'nearest' });
  }
}
