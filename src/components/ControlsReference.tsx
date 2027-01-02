import { Fragment, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import {
  ArrowDown, ArrowDownLeft, ArrowDownRight, ArrowLeft, ArrowRight, ArrowUp, ArrowUpLeft,
  ArrowUpRight, ArrowLeftRight, Gamepad2, Keyboard, List, SlidersHorizontal, Swords, Volume2, X,
} from 'lucide-react';
import { CHARACTER_ORDER, CHARACTERS } from '../game/characters';
import { COUNTERS } from '../game/engine/counters';
import { PERFECT_BLOCK } from '../game/engine/guard';
import { COMBO_RULES, GRAB_ESCAPE_ADVANTAGE, RISE, TECH_FRAMES } from '../game/engine/constants';
import { bindings, devices, directionKey, kicks, moveGuides, punches, type Command, type Device, type Direction } from '../game/moveGuide';
import type { CharacterId, MoveButton } from '../game/types';
import { padLabels, type PadStatus } from '../game/gamepad';
import { navigatePanel } from './useGamepad';
import { VolumeControls } from './VolumeControls';
import './ControlsReference.css';

const pages = [
  ['Moves', Swords], ['Basics', Gamepad2], ['Fight tips', List], ['Setup', SlidersHorizontal], ['Audio', Volume2],
] as const;
const deviceNames = { PlayStation: 'PS4 / PS5', 'Fire TV': 'Fire TV', Gamepad: 'Gamepad', Keyboard: 'Keyboard' };
const arrows = { '↑': ArrowUp, '↓': ArrowDown, '←': ArrowLeft, '→': ArrowRight,
  '↗': ArrowUpRight, '↖': ArrowUpLeft, '↘': ArrowDownRight, '↙': ArrowDownLeft };
const directions = { '↑': 'Up', '↓': 'Down', '←': 'Left', '→': 'Right',
  '↗': 'Up-right', '↖': 'Up-left', '↘': 'Down-right', '↙': 'Down-left' };
const shapes: Record<string, string> = { '○': 'Circle', '×': 'Cross', '△': 'Triangle', '□': 'Square' };

interface GuideProps {
  characterId?: CharacterId;
  status: PadStatus;
}

export function handleGuideKeys(e: KeyboardEvent<HTMLElement>) {
  if (e.altKey || e.metaKey || e.ctrlKey) return;
  const keys = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
    PageUp: 'pageUp', PageDown: 'pageDown' } as const;
  const action = keys[e.code as keyof typeof keys];
  if (!action || (e.target instanceof HTMLInputElement && (action === 'left' || action === 'right'))) return;
  e.preventDefault();
  navigatePanel(e.currentTarget, action);
}

export function GuideDialog({ characterId, status, close }: GuideProps & { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    dialog.querySelector<HTMLButtonElement>('.guide-roster [aria-pressed=true]')?.focus({ preventScroll: true });
    return () => dialog.close();
  }, []);
  return (
    <dialog className="fighter-guide" aria-labelledby="guide-title" ref={ref} onCancel={close}
      onClick={e => { if (e.target === ref.current) close(); }}
      onKeyDown={handleGuideKeys}>
      <div className="guide-shell">
        <header className="guide-heading">
          <h2 id="guide-title">{characterId ? 'Move list' : 'Controls & Audio'}</h2>
          <button type="button" onClick={close} aria-label="Close guide">
            {padLabels(status)?.back ?? 'Esc'} <X size={18} />
          </button>
        </header>
        <ControlsReference characterId={characterId} status={status} />
      </div>
    </dialog>
  );
}

function Choice({ active, select, children }: { active: boolean; select: () => void; children: ReactNode }) {
  return <button type="button" aria-pressed={active} tabIndex={active ? 0 : -1} onClick={select}>{children}</button>;
}

interface Layout {
  device: Device;
  left: boolean;
}

function DirectionKey({ dir, layout }: { dir: Direction; layout: Layout }) {
  const key = directionKey(dir, layout.device, layout.left);
  if (layout.device === 'Keyboard') return <kbd>{key}</kbd>;
  const Icon = arrows[key as Direction];
  return <kbd aria-label={directions[key as Direction]}><Icon size={18} strokeWidth={2.6} /></kbd>;
}

function AttackKeys({ buttons, device }: { buttons: MoveButton[]; device: Device }) {
  const labels = bindings(device);
  return <>{buttons.map((button, index) => {
    const label = labels[button];
    return <Fragment key={button}>
      {index > 0 && <span className="guide-or">/</span>}
      <kbd data-kind={button.startsWith('a1') ? 'punch' : 'kick'} aria-label={shapes[label]}
        data-shape={!!shapes[label]}>{label}</kbd>
    </Fragment>;
  })}</>;
}

function Input({ command, layout }: { command: Command; layout: Layout }) {
  const { motion, buttons, charge, rapid, eitherSide } = command;
  return <span className="guide-input">
    {charge && <small>Hold</small>}
    {motion.map((dir, i) => <Fragment key={i}>
      {i > 0 && (charge ? <small>0.5s then</small> : eitherSide ? <small>or</small> : null)}
      <DirectionKey dir={dir} layout={layout} />
    </Fragment>)}
    {motion.length > 0 && buttons.length > 0 && <b>+</b>}
    <AttackKeys buttons={buttons} device={layout.device} />
    {rapid && <small>× 4 fast</small>}
  </span>;
}

function Moves({ id, layout }: { id: CharacterId; layout: Layout }) {
  return <>
    {moveGuides[id].map(group => <section key={group.title}>
      <h3>{group.title}</h3>
      <dl>{group.moves.map(move =>
        <div key={move.name} className="guide-move">
          <dt><strong>{move.name}</strong><span>{move.summary}</span></dt>
          <dd>{move.input.map((command, i) =>
            <Fragment key={i}>{i > 0 && <small>or</small>}<Input command={command} layout={layout} /></Fragment>
          )}</dd>
        </div>
      )}</dl>
    </section>)}
  </>;
}

function Basics({ layout }: { layout: Layout }) {
  const keys = bindings(layout.device);
  const actions: [string, Command][] = [
    ['Walk back or forward', { motion: ['←', '→'], buttons: [], eitherSide: true }],
    ['Jump', { motion: ['↑'], buttons: [] }],
    ['Crouch', { motion: ['↓'], buttons: [] }],
    ['Standing guard · Hold back', { motion: ['←'], buttons: [] }],
    ['Low guard · Hold down-back', { motion: ['↙'], buttons: [] }],
    ['Break a throw or grab', { motion: ['←', '→'], buttons: ['a1M', 'a1H'], eitherSide: true }],
  ];
  return <>
    <section>
      <h3>Attacks</h3>
      <table className="guide-attacks">
        <thead><tr><th>Button</th><th>Light</th><th>Medium</th><th>Heavy</th></tr></thead>
        <tbody>{[punches, kicks].map((buttons, i) =>
          <tr key={i}><th>{i ? 'Kick' : 'Punch'}</th>
            {buttons.map(b => <td key={b}><AttackKeys buttons={[b]} device={layout.device} /></td>)}
          </tr>)}</tbody>
      </table>
      <p>Use these buttons while standing, crouching or jumping. {layout.device !== 'Keyboard' && 'Use the D-pad or left stick for directions.'}</p>
    </section>
    <section><h3>Movement & guard</h3>
      {actions.map(([label, command]) => <div className="guide-basic" key={label}>
        {label}<Input command={command} layout={layout} />
      </div>)}
    </section>
    <section><h3>Menus</h3>
      {Object.entries({ Confirm: keys.confirm, Back: keys.back, 'Pause / Resume': keys.pause,
        'Random selection': keys.random, 'Move list on character select': keys.guide }).map(([name, key]) =>
          <div className="guide-basic" key={name}>{name}<kbd>{key}</kbd></div>)}
    </section>
  </>;
}

function FightTips({ layout }: { layout: Layout }) {
  const keys = bindings(layout.device);
  const down = directionKey('↓', layout.device, layout.left);
  return <div className="guide-notes">
    <section>
      <h3>Combos & cancels</h3>
      <p>Up close, try <strong>{keys.a1L} → {keys.a1M} → {down} + {keys.a1H} → {keys.a1M} → {keys.a1H}</strong>.
        Press each button as the previous hit lands. Release down after the launcher.</p>
      <p>Cancel eligible hits into stronger attacks or specials within {COMBO_RULES.hitCancel} frames.
        On block, only specials work within {COMBO_RULES.blockCancel} frames. Perfect blocks stop cancels.</p>
      <p>Down + heavy punch launches during a combo or against a jumper. Land up to {COMBO_RULES.juggleHits} air hits.
        A heavy or special ends the juggle. Each new move drops damage by {COMBO_RULES.scaleStep} percentage points
        to a minimum of {COMBO_RULES.minimumScale}%. A multi-hit move keeps one rate.</p>
    </section>
    <section>
      <h3>Defense</h3>
      <p><strong>Perfect block</strong> · Hold back for overheads or down-back for lows. Time it on impact
        or up to {PERFECT_BLOCK.window - 1} frames earlier to avoid chip damage and recover {PERFECT_BLOCK.stunReduction} frames sooner.
        Release between hits. An early press locks out another attempt for {PERFECT_BLOCK.retry} frames.</p>
      <p><strong>Throw break</strong> · Hold left or right and tap {keys.a1M} or {keys.a1H} within {TECH_FRAMES} frames of the catch.
        Two ordinary ground throws also break each other. Air throws and special grabs cannot be broken.</p>
      <p><strong>Grab escape</strong> · Use the same input before Damian’s last bite, face shove or chest takedown.
        You take damage but recover {GRAB_ESCAPE_ADVANTAGE} frames before Damian.</p>
    </section>
    <section>
      <h3>Knockdown recovery</h3>
      <p>After a strike, tap from {RISE.early} frames before landing through {RISE.late} frames after.
        Leave the buttons alone for a normal rise. Throws have fixed timing.</p>
      <p><strong>{keys.a1L}</strong> · Rise {RISE.quickFrames} frames sooner.<br />
        <strong>Back + {keys.a1L}</strong> · Retreat as you rise.<br />
        <strong>{keys.a2L}</strong> · Stay down {RISE.delayFrames} extra frames.</p>
      <p>Hold guard as you rise or buffer a special to reverse on the first free frame.</p>
    </section>
    <section>
      <h3>Counter hits</h3>
      <p><strong>{COUNTERS.counter.label}</strong> · Interrupt an attack before it becomes active for
        +{COUNTERS.counter.damagePercent}% damage and {COUNTERS.counter.hitstun} extra frames of hitstun.</p>
      <p><strong>{COUNTERS.punish.label}</strong> · Hit a recovering opponent for
        +{COUNTERS.punish.damagePercent}% damage and {COUNTERS.punish.hitstun} extra frames of hitstun.</p>
      <p>Clean strikes and projectiles earn bonuses. Throws and absorbed hits don’t count. Knockdowns gain damage only.</p>
    </section>
  </div>;
}

function Setup({ status }: { status: PadStatus }) {
  return <div className="guide-notes">
    <section><h3>Connect a controller</h3>
      <p role="status"><strong>{status === 'unavailable' ? 'Gamepad access unavailable' : status ? status + ' connected' : 'Press a button to detect your controller'}</strong></p>
      <p>Pair through your device’s Bluetooth settings. Open the game on localhost or HTTPS in a browser with gamepad support.</p>
      <p><strong>PS4 / PS5</strong> · With the controller off and unplugged, hold Share + PS on PS4 or Create + PS on PS5 until the light flashes.</p>
      <p><strong>Fire TV</strong> · Add a game controller in device settings, then press a button in the game.</p>
    </section>
    <section><h3>Local multiplayer</h3>
      <p>Choose <strong>2 Players</strong> with the first controller. Press × or A on the second to join.
        Each player moves left or right and confirms their fighter.</p>
      <p>Press □ or X for a random fighter, or △ or Y for the move list.
        Either player can pause. If a pad disconnects, press × or A on it to rejoin.</p>
    </section>
  </div>;
}

export function ControlsReference({ characterId = 'soy', status }: GuideProps) {
  const [fighter, setFighter] = useState(characterId);
  const [manual, setManual] = useState<Device>();
  const [left, setLeft] = useState(false);
  const [page, setPage] = useState<typeof pages[number][0]>('Moves');
  const device = manual ?? (status && status !== 'unavailable' ? status : 'Keyboard');
  const layout = { device, left };
  const showDevice = page !== 'Audio' && page !== 'Setup';

  return <div className="controls-reference">
    <nav className="guide-tabs" data-choice aria-label="Guide sections">
      {pages.map(([name, Icon]) => <Choice key={name} active={page === name} select={() => setPage(name)}>
        <Icon size={17} />{name}
      </Choice>)}
    </nav>
    {page === 'Moves' && <div className="guide-roster" role="group" aria-label="Fighter" data-choice>
      {CHARACTER_ORDER.map(id => <Choice key={id} active={fighter === id} select={() => setFighter(id)}>
        <span className="guide-portrait" data-fighter={id}><img alt="" src={CHARACTERS[id].portraitUrl} /></span>
        <span>{CHARACTERS[id].name}</span>
      </Choice>)}
    </div>}
    {showDevice && <div className="guide-tools">
      <div role="group" aria-label="Controller layout" data-choice className="guide-devices">
        {devices.map(d => <Choice key={d} active={device === d} select={() => setManual(d)}>
          {d === 'Keyboard' ? <Keyboard size={16} /> : <Gamepad2 size={16} />}{deviceNames[d]}
        </Choice>)}
      </div>
      {page !== 'Fight tips' && <button type="button" className="guide-facing" onClick={() => setLeft(!left)}
        title="Mirror the directions for the other side">
        <ArrowLeftRight size={16} /> Facing {left ? 'left' : 'right'}
      </button>}
    </div>}
    {page === 'Moves' && <div className="guide-legend">
      <span>Press one of the shown buttons with the final direction.</span>
      <span><i /> Punch <i /> Kick</span>
    </div>}
    <div className="guide-content" key={page + fighter} tabIndex={0} role="region"
      aria-label={page === 'Moves' ? CHARACTERS[fighter].name + ' moves' : page}>
      {page === 'Moves' && <Moves id={fighter} layout={layout} />}
      {page === 'Basics' && <Basics layout={layout} />}
      {page === 'Fight tips' && <FightTips layout={layout} />}
      {page === 'Setup' && <Setup status={status} />}
      {page === 'Audio' && <div className="guide-audio"><VolumeControls /></div>}
    </div>
    <div className="guide-hints">
      <span>↑ ↓ Choose row</span><span>← → {page === 'Audio' ? 'Adjust volume' : 'Change selection'}</span>
      {page !== 'Audio' && <span>{padLabels(status) ? 'Shoulder buttons' : 'PgUp / PgDn'} to scroll</span>}
    </div>
  </div>;
}
