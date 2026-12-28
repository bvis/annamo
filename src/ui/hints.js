import { PHONE } from '../shared/util.js';

const RIDE = PHONE
  ? ['Hold and slide a thumb to ride and steer', 'Flick up with a second thumb to hop', 'Tap the little map to open the big one']
  : ['W for the throttle, A and D to steer, S to brake', 'Shift for full power, Space to hop', 'X for a wheelie, C to skid, B for the horn', 'V changes the view, M opens the map'];
const SWING = PHONE
  ? ['Hold a thumb to walk, slide it up to run', 'Walls work the same: just keep going up', 'Hold Swing with the other thumb, let go to fly', 'Zip pulls you up to a roof', 'Push gives you a shove in mid-air']
  : ['W to walk, Shift to run, up walls too', 'Walk over a roof edge to climb down', 'Hold Space to swing, let go to fly', 'Keep holding and the next line comes by itself', 'E pulls you to a roof, Shift hauls the line in', 'F pushes you on in mid-air'];

/** Says how to play with what one plays with: hands, a gamepad or a glider. `launches()` tells whether the city has places to launch from. */
export function makeHints({ trip, me, pad, say, launches }) {
  const swings = () => me.travel === 'aranya';
  function flight() {
    const launch = pad.on ? pad.buttonName('hop') : PHONE ? 'Launch' : 'Space';
    say('Hang glider', launch + ' to launch from a roof or steep slope' + (launches() ? ' · Search “launch” on the map' : ''));
  }
  function gamepad() {
    say(swings() ? 'Hold ' + pad.buttonName('hop') + ' to swing' : 'RT / R2 to move · Left stick to steer',
      pad.buttonName('map') + ' opens the map · ' + pad.buttonName('menu') + ' pauses');
  }
  /** One line after the other, as long as they still fit what one does. */
  function lines() {
    const list = swings() ? SWING : RIDE;
    const fits = () => trip.mode === 'ride' && !trip.bare && !pad.on && me.travel !== 'glider' && !me.roof && swings() === (list === SWING);
    list.forEach((line, i) => setTimeout(() => { if (fits()) say(line); }, 700 + i * 4200));
  }
  return {
    flight,
    ride() {
      if (me.travel === 'glider') flight();
      else if (pad.on) gamepad();
      else lines();
    }
  };
}
