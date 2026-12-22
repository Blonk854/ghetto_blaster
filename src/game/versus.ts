import type { CharacterId } from './types';

export type Exchange = readonly [challenge: string, reply: string];

// Lines are paired in speaking order. Reversing a matchup gives the other fighter the opener.
const exchanges: Record<CharacterId, Record<CharacterId, Exchange[]>> = {
  soy: {
    soy: [
      ['Only room for one captain.', 'Good thing you’re retiring.'],
      ['You even copied my footwork?', 'You still drop that left hand.'],
      ['Same shirt, same stance…', 'Different plan for round two.'],
    ],
    damian: [
      ['Punch clock’s over there, Damian.', 'I’m working overtime tonight.'],
      ['You still owe me for that fence.', 'Better make it two fences.'],
      ['Let’s see those feet, big man.', 'You’ll see ’em on the way down.'],
    ],
    dylan: [
      ['Hope you brought more than that mouth, Dylan.', 'Relax, big guy. This won’t take long.'],
      ['Leave the disc in the bag this time.', 'Scared of a little plastic?'],
      ['Still hiding out on the roof?', 'Still taking the stairs, old man?'],
    ],
    lorena: [
      ['Stay on the ground for once.', 'Then who’s watching your back?'],
      ['I’ve been practicing that low guard.', 'Good. I’m going high.'],
      ['One clean hit. That’s all I need.', 'You said that last time, too.'],
    ],
  },
  damian: {
    soy: [
      ['I move steel for a living, Captain.', 'Steel doesn’t duck.'],
      ['Those boots look heavy.', 'Wait till you feel the heel.'],
      ['I’ll give you the first shot.', 'You always were generous.'],
    ],
    damian: [
      ['Who put you in charge?', 'Same guy who just fired you.'],
      ['One of us has to cover the shift.', 'Loser takes the night crew.'],
      ['Nice hoodie. Where’d you get it?', 'Your locker.'],
    ],
    dylan: [
      ['That disc comes near me, I’m keeping it.', 'Catch it first.'],
      ['Got you cornered now, kid.', 'That’s where I keep the traps.'],
      ['Time to clock out, Dylan.', 'I just got here, boss.'],
    ],
    lorena: [
      ['You’re a long way from the market.', 'And you’re about to be a long way from standing.'],
      ['One grab and it’s over.', 'You’ll need both hands.'],
      ['You can’t kick through steel.', 'Are those knees steel too?'],
    ],
  },
  dylan: {
    soy: [
      ['Hey, Captain. Winded already?', 'Just tired of hearing you talk.'],
      ['Think fast, Soy.', 'Try throwing straight.'],
      ['How’s that jaw feeling?', 'Ask me after you land one.'],
    ],
    damian: [
      ['You turn like a forklift.', 'I hit like one too.'],
      ['How much for a dent in that gate?', 'Depends how hard you hit it.'],
      ['Bet I can bounce one off your head.', 'Bet I can bounce you higher.'],
    ],
    dylan: [
      ['Finally, somebody with style.', 'Shame about your haircut.'],
      ['Loser buys the pizza.', 'You still owe me from Tuesday.'],
      ['I know all your tricks.', 'Then why’d you fall for that one?'],
    ],
    lorena: [
      ['Watch the disc, Lorena.', 'Watch my heel, Dylan.'],
      ['No walls to save you this time.', 'Your shoulder will do.'],
      ['Still mad about that rooftop game?', 'I’m here for my quarters.'],
    ],
  },
  lorena: {
    soy: [
      ['Keep your eyes up, Captain.', 'That’s how you got me low last time.'],
      ['Ready for a little footwork?', 'I’ll lead this time.'],
      ['Don’t blink, Soy.', 'Don’t land where I’m standing.'],
    ],
    damian: [
      ['How’s the view up there?', 'Come on up and find out.'],
      ['Let’s see you catch this kick.', 'I’ll catch the second one.'],
      ['You’re standing on my ribbon.', 'Make me move.'],
    ],
    dylan: [
      ['You owe me a rematch, güero.', 'Make it best of three.'],
      ['I brought your disc back.', 'Why’s there a heel print in it?'],
      ['All that talk for one lucky throw?', 'Want to see it twice?'],
    ],
    lorena: [
      ['I thought I lost that ribbon.', 'You did. Come get it.'],
      ['You know the steps?', 'I taught you the steps.'],
      ['First one to touch the floor loses.', '¡Va! You’re on.'],
    ],
  },
};

export function chooseExchange(player: CharacterId, cpu: CharacterId): Exchange {
  const options = exchanges[player][cpu];
  return options[Math.floor(Math.random() * options.length)];
}

export function versusPortrait(id: CharacterId) {
  return `/assets/versus/${id}.webp`;
}
