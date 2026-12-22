import type { CharacterId } from './types';

export type Exchange = readonly [challenge: string, reply: string, playerWin: string, cpuWin: string];

// Lines are paired in speaking order. Reversing a matchup gives the other fighter the opener.
const exchanges: Record<CharacterId, Record<CharacterId, Exchange[]>> = {
  soy: {
    soy: [
      ['Only room for one captain.', 'Good thing you’re retiring.', 'Captain’s still on deck.', 'Enjoy retirement, Captain.'],
      ['You even copied my footwork?', 'You still drop that left hand.', 'You saw the left. Missed the right.', 'Told you about that left hand.'],
      ['Same shirt, same stance…', 'Different plan for round two.', 'Might wanna rethink round two.', 'Same shirt. Better plan.'],
    ],
    damian: [
      ['Punch clock’s over there, Damian.', 'I’m working overtime tonight.', 'Overtime denied, Damian.', 'That’s time and a half, Captain.'],
      ['You still owe me for that fence.', 'Better make it two fences.', 'I’m adding that to your bill.', 'Send me the bill for both fences.'],
      ['Let’s see those feet, big man.', 'You’ll see ’em on the way down.', 'Feet planted. You weren’t.', 'How’d the boots look from down there?'],
    ],
    dylan: [
      ['Hope you brought more than that mouth, Dylan.', 'Relax, big guy. This won’t take long.', 'You said this wouldn’t take long. You were right.', 'Still think I’m all talk, big guy?'],
      ['Leave the disc in the bag this time.', 'Scared of a little plastic?', 'Go fetch your disc, Dylan.', 'Little plastic goes a long way, huh?'],
      ['Still hiding out on the roof?', 'Still taking the stairs, old man?', 'Those stairs paid off.', 'Elevator’s busted. Good luck getting home.'],
    ],
    lorena: [
      ['Stay on the ground for once.', 'Then who’s watching your back?', 'Knew you’d have to land sometime.', 'Eyes up here, Captain.'],
      ['I’ve been practicing that low guard.', 'Good. I’m going high.', 'I’ve been practicing that one too.', 'How’d that low guard work out?'],
      ['One clean hit. That’s all I need.', 'You said that last time, too.', 'One clean hit. Like I said.', 'Still waiting on that clean hit.'],
    ],
  },
  damian: {
    soy: [
      ['I move steel for a living, Captain.', 'Steel doesn’t duck.', 'Steel’s heavier than you, Captain.', 'Better stick to moving steel.'],
      ['Those boots look heavy.', 'Wait till you feel the heel.', 'Heavy enough for you?', 'Heel’s got a little kick to it.'],
      ['I’ll give you the first shot.', 'You always were generous.', 'First one’s free. Rest cost you.', 'Thanks for the head start, big man.'],
    ],
    damian: [
      ['Who put you in charge?', 'Same guy who just fired you.', 'I’m running this shift.', 'Clear out your locker.'],
      ['One of us has to cover the shift.', 'Loser takes the night crew.', 'Enjoy the night shift.', 'Night crew’s all yours.'],
      ['Nice hoodie. Where’d you get it?', 'Your locker.', 'You can keep the hoodie.', 'Guess it fits me better.'],
    ],
    dylan: [
      ['That disc comes near me, I’m keeping it.', 'Catch it first.', 'This one’s going in my locker.', 'Can’t keep what you can’t catch.'],
      ['Got you cornered now, kid.', 'That’s where I keep the traps.', 'Trap’s busted, kid.', 'Told you I liked that corner.'],
      ['Time to clock out, Dylan.', 'I just got here, boss.', 'Clock out. I’ll lock up.', 'Guess I’m the boss now.'],
    ],
    lorena: [
      ['You’re a long way from the market.', 'And you’re about to be a long way from standing.', 'Long walk back to the market.', 'Need a hand getting up, grandote?'],
      ['One grab and it’s over.', 'You’ll need both hands.', 'Two hands did the job.', 'Gotta catch me first, grandote.'],
      ['You can’t kick through steel.', 'Are those knees steel too?', 'Still standing. How about you?', 'Those knees sure didn’t sound like steel.'],
    ],
  },
  dylan: {
    soy: [
      ['Hey, Captain. Winded already?', 'Just tired of hearing you talk.', 'Still tired of hearing me, Captain?', 'Finally. A little peace and quiet.'],
      ['Think fast, Soy.', 'Try throwing straight.', 'Straight enough for you?', 'You telegraph every throw, kid.'],
      ['How’s that jaw feeling?', 'Ask me after you land one.', 'So, about that jaw…', 'Ask again when you land one.'],
    ],
    damian: [
      ['You turn like a forklift.', 'I hit like one too.', 'Forklift’s out of gas.', 'Told you I hit like one.'],
      ['How much for a dent in that gate?', 'Depends how hard you hit it.', 'Put that dent on my tab.', 'That gate’s coming out of your check.'],
      ['Bet I can bounce one off your head.', 'Bet I can bounce you higher.', 'Off the top. Just like I called it.', 'How was the view up there?'],
    ],
    dylan: [
      ['Finally, somebody with style.', 'Shame about your haircut.', 'Haircut looks good from up here.', 'I’m keeping the haircut.'],
      ['Loser buys the pizza.', 'You still owe me from Tuesday.', 'Extra cheese. You’re paying.', 'That’s two pizzas you owe me.'],
      ['I know all your tricks.', 'Then why’d you fall for that one?', 'Didn’t know that one, did you?', 'Same trick. Works every time.'],
    ],
    lorena: [
      ['Watch the disc, Lorena.', 'Watch my heel, Dylan.', 'Still watching my disc?', 'You took your eyes off my heel.'],
      ['No walls to save you this time.', 'Your shoulder will do.', 'No wall. No win. Sorry, Lorena.', 'Thanks for the boost, güero.'],
      ['Still mad about that rooftop game?', 'I’m here for my quarters.', 'Double or nothing on those quarters?', 'Pay up, Dylan. Every last quarter.'],
    ],
  },
  lorena: {
    soy: [
      ['Keep your eyes up, Captain.', 'That’s how you got me low last time.', 'Got you low again, Captain.', 'Caught you looking up this time.'],
      ['Ready for a little footwork?', 'I’ll lead this time.', 'I think I’ll lead from here.', 'You’re stepping on my toes, Lorena.'],
      ['Don’t blink, Soy.', 'Don’t land where I’m standing.', 'You blinked.', 'You landed right where I wanted.'],
    ],
    damian: [
      ['How’s the view up there?', 'Come on up and find out.', 'Better view from down there?', 'Long way down, isn’t it?'],
      ['Let’s see you catch this kick.', 'I’ll catch the second one.', 'Didn’t catch the second one either.', 'Caught the one that counted.'],
      ['You’re standing on my ribbon.', 'Make me move.', 'Got my ribbon back. Gracias.', 'Next time, tuck that ribbon in.'],
    ],
    dylan: [
      ['You owe me a rematch, güero.', 'Make it best of three.', 'Best of three, güero. Count ’em.', 'Want to make it best of five?'],
      ['I brought your disc back.', 'Why’s there a heel print in it?', 'Matching heel prints. One for each side.', 'Still flies straight, doesn’t it?'],
      ['All that talk for one lucky throw?', 'Want to see it twice?', 'Guess you ran out of luck.', 'Twice. Still calling it luck?'],
    ],
    lorena: [
      ['I thought I lost that ribbon.', 'You did. Come get it.', 'I’ll take my ribbon back now.', 'Finders keepers, hermana.'],
      ['You know the steps?', 'I taught you the steps.', 'You skipped a step.', 'Lesson’s over. See you tomorrow.'],
      ['First one to touch the floor loses.', '¡Va! You’re on.', 'Floor’s cold, huh?', 'You touched it first. I saw it.'],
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
