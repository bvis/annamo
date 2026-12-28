/** The lift to the roofs one can fly from. */
export function makeRoofLift({ $, me, trip, flight, way, journeys, say }, game) {
  const button = $('#lift'), takeoff = $('#takeoff');

  /** The roof whose lift one stands at. */
  function site() {
    if (game.below.on || game.onboard.aboard || flight.elevated || game.courier?.on || me.h > .1) return null;
    return me.travel === 'foot' || me.travel === 'glider' ? flight.near() : null;
  }
  async function use() {
    if (trip.mode !== 'ride' || flight.running) return;
    const roof = site();
    if (!roof && !me.roof) return;
    trip.mode = 'wait';
    button.hidden = takeoff.hidden = true;
    way.stopPilot();
    await journeys.shade(true);
    if (roof) {
      game.onboard.hide();
      flight.ascend(roof);
      say(roof.name, me.travel === 'glider' ? 'Turn to aim, then launch' : 'Choose Hang glider to fly');
    } else {
      flight.descend();
      say('Back on the street');
    }
    journeys.lookAhead();
    trip.mode = 'ride';
    await journeys.shade(false);
  }
  return { site, use };
}
