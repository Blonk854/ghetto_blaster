import { useEffect, useRef } from 'react';
import { TITLE_TRACK } from '../game/audio/musicEngine';
import { soundEngine } from '../game/audio/soundEngine';
import type { CharacterId } from '../game/types';
import { versusPortrait } from '../game/versus';

// Local coordinates of the 754 × 941 portraits. Split in the transparent space
// above each guard, then follow the forearm to its pivot at the elbow.
const poses = {
  soy: {
    seam: 'M0 0 H754 V377 L465 399 L399 468 L379 548 L294 617 L198 666 L53 723 L0 776',
    arm: 'M754 374 L465 393 L397 466 L375 546 L292 613 L195 662 L50 719 L0 772',
    pivot: '90px 778px',
    lids: 'M339 226 Q372 215 398 240 L392 247 Q360 246 339 226 M438 244 L455 244 L450 256 L438 254Z',
    lash: 'M343 232 Q363 247 391 245 M439 252 L451 254',
  },
  dylan: {
    seam: 'M0 0 H754 V386 L445 406 L429 471 Q366 526 483 600 L538 653 Q564 686 494 793 L502 941',
    arm: 'M754 375 L438 403 L421 466 Q368 524 478 603 L531 663 Q561 685 487 791 L495 941',
    pivot: '612px 806px',
    lids: 'M315 251 Q349 243 378 275 L368 290 Q334 283 315 251 M406 295 L427 281 L420 302 L408 304Z',
    lash: 'M320 261 Q339 285 368 285 M409 302 L422 296',
  },
  damian: {
    seam: 'M0 0 H754 V394 L450 408 L406 462 L390 548 L354 610 L311 637 L262 708 L121 815 L76 941',
    arm: 'M754 388 L447 400 L403 454 L384 545 L348 603 L302 633 L256 704 L115 810 L66 941',
    pivot: '227px 825px',
    lids: 'M351 273 Q378 268 406 294 L401 305 Q368 304 351 273 M442 311 L458 302 L452 321 L444 321Z',
    lash: 'M355 282 Q374 303 400 302 M444 319 L454 315',
  },
  lorena: {
    seam: 'M0 0 H754 V339 L545 348 L481 472 L486 602 L523 662 L516 710 L543 775 L474 941',
    arm: 'M754 330 L544 341 L471 470 L479 601 L516 663 L510 709 L536 774 L467 941',
    pivot: '585px 837px',
    lids: 'M329 283 Q353 300 390 309 L381 338 Q353 333 329 283 M411 347 L426 336 L421 358 L413 360Z',
    lash: 'M338 301 Q351 329 379 334 M414 356 L423 350',
  },
};

function Portrait({ id }: { id: CharacterId }) {
  const pose = poses[id];
  const picture = '#' + id + '-art';
  return (
    <div className={`title-fighter title-${id}`}>
      <svg viewBox="0 0 754 941" overflow="visible">
        <defs>
          <image id={id + '-art'} href={versusPortrait(id)} width="754" height="941" />
          <clipPath id={id + '-body'}>
            <path d={pose.seam + ' H0 Z'} />
          </clipPath>
          <clipPath id={id + '-arm'}>
            <path d={pose.arm + ' V941 H754 Z'} />
          </clipPath>
          {id === 'lorena' && (
            <clipPath id="ribbons"><path d="M0 182 L144 177 L143 299 L113 396 L0 431Z" /></clipPath>
          )}
        </defs>
        <g className="title-breath">
          <g clipPath={`url(#${id}-body)`}>
            <use href={picture} className={id === 'lorena' ? 'title-lorena-base' : undefined} />
            {id === 'lorena' && (
              <use className="title-ribbons" href={picture} clipPath="url(#ribbons)" />
            )}
            <g className="title-lids">
              <path d={pose.lids} fill="#da854f" />
              <path d={pose.lash} fill="none" stroke="#241211" strokeWidth="5" strokeLinecap="round" />
            </g>
          </g>
          <g className="title-guard" style={{ transformOrigin: pose.pivot }}>
            <use href={picture} clipPath={`url(#${id}-arm)`} />
          </g>
        </g>
      </svg>
    </div>
  );
}

function Stereo() {
  const stereo = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const deck = stereo.current!;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    let last = -1;
    const tick = () => {
      frame = requestAnimationFrame(tick);
      const beat = soundEngine.getTitleBeat() ?? -1;
      if (beat === last) return;
      last = beat;
      const step = Math.floor(beat * 4);
      const kick = TITLE_TRACK.kickSteps[step % TITLE_TRACK.kickSteps.length];
      const pulse = kick ? Math.exp(-5 * (beat * 4 - step)) : 0;
      const level = beat < 0 ? 0 : 0.5 + 0.25 * Math.sin(beat * Math.PI * 2) + pulse * 0.25;
      deck.style.setProperty('--cone', String(1 + pulse * 0.065));
      deck.style.setProperty('--needle', (level * 52 - 26) + 'deg');
      deck.style.setProperty('--vu', String(level));
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <svg ref={stereo} viewBox="0 0 463 269" className="title-stereo">
      <defs>
        <image id="deck" href="/assets/title/stereo.webp" width="463" height="269" />
        <clipPath id="woofer"><ellipse cx="124" cy="178" rx="57" ry="62" /></clipPath>
        <clipPath id="tweeter"><ellipse cx="398" cy="189" rx="36" ry="50" /></clipPath>
      </defs>
      <use href="#deck" />
      <use href="#deck" className="title-cone" clipPath="url(#woofer)" style={{ transformOrigin: '124px 178px' }} />
      <use href="#deck" className="title-cone" clipPath="url(#tweeter)" style={{ transformOrigin: '398px 189px' }} />
      {[0, 1].map(i => (
        <g key={i} transform={`translate(${237 + i * 70} ${110 + i * 7}) rotate(6)`}>
          <rect x="-30" y="-27" width="60" height="30" fill="#ffbc28" opacity="var(--vu,0)" />
          <path className="title-needle" d="M0 0 V-23" stroke="#572311" strokeWidth="2" />
        </g>
      ))}
    </svg>
  );
}

export function TitleArt() {
  return (
    <div className="title-art" aria-hidden="true">
      <div className="title-city">
        <i /><i /><i />
      </div>
      <div className="title-haze" />
      <Portrait id="damian" />
      <Portrait id="lorena" />
      <Portrait id="soy" />
      <Portrait id="dylan" />
      <div className="title-logo">
        <img className="title-word" src="/assets/title/logo.webp" alt="" />
        <img className="title-two" src="/assets/title/logo.webp" alt="" />
        <i />
      </div>
      <Stereo />
      <img className="title-wall" src="/assets/title/wall.webp" alt="" />
      <div className="title-embers">
        {Array.from({ length: 20 }, (_, i) => (
          <i key={i} style={{ left: (i * 37 % 100) + '%', animationDelay: -i * 0.79 + 's' }} />
        ))}
      </div>
    </div>
  );
}
