/** The simulations catalogue, shared by the hub (/challenges) and the site search index. */
export type GameId = 'radar' | 'silhouette2' | 'physics' | 'deck' | 'order' | 'place' | 'britain' | 'airlift' | 'refuel' | 'landing' | 'sonar' | 'sar' | 'cipher';

export const GAMES: { id: GameId; n: string; title: string; brief: string; teaches: string }[] = [
  { id: 'radar', n: '01', title: 'Radar Operator', brief: 'Read speed, altitude, echo and transponder replies on a sweeping scope, and classify each contact.', teaches: 'How radar and IFF work' },
  { id: 'silhouette2', n: '02', title: 'Identify the Silhouette 2.0', brief: 'Real aircraft silhouettes bank and turn against skies from dawn to night. Three levels, timer and streaks.', teaches: 'Aircraft recognition' },
  { id: 'physics', n: '03', title: 'Projectile Lab', brief: 'Gravity, air resistance and wind: land a ball in the zone across five levels — including one on the Moon.', teaches: 'Projectile physics' },
  { id: 'deck', n: '04', title: 'Carrier Deck Control', brief: 'Sequence a catapult launch, keep the landing area clear and time the hook to catch the wire.', teaches: 'Launch and recovery at sea' },
  { id: 'order', n: '05', title: 'Order the Timeline', brief: 'Drag five events from different eras into chronological order.', teaches: 'Military history' },
  { id: 'place', n: '06', title: 'Place it in Time', brief: 'Drop aircraft, ships and vehicles into the period they first flew, sailed or entered service.', teaches: 'Technology through time' },
  { id: 'britain', n: '07', title: 'Battle of Britain: the radar chain', brief: 'Four decisions from summer 1940, each followed by the historical record — and the debates.', teaches: 'The Dowding system' },
  { id: 'airlift', n: '08', title: 'Berlin Airlift', brief: 'Real time: route transports down the three air corridors to Tempelhof, Gatow and Tegel. One chance to land — keep the city fed and heated for five days.', teaches: 'Logistics and air traffic, 1948–49' },
  { id: 'refuel', n: '09', title: 'Aerial Refuelling', brief: 'Fly the probe into a tanker’s basket at walking-pace closure, then hold position until full — in calm air, chop, at night and on a deadline.', teaches: 'Probe-and-drogue refuelling' },
  { id: 'landing', n: '10', title: 'Carrier Landing', brief: 'Call the ball from ¾ mile and fly the glide slope with power. Catch the 3-wire through crosswind, a heaving deck and night. Graded like an LSO would.', teaches: 'The meatball and the LSO' },
  { id: 'sonar', n: '11', title: 'Sonar Watch', brief: 'Read a scrolling bearing–time waterfall and each contact’s frequency lines; classify ships, whales, rain and a quiet submarine before they fade.', teaches: 'How passive sonar works' },
  { id: 'sar', n: '12', title: 'Search and Rescue', brief: 'Fly a helicopter over open sea, search around a drifting datum, and hold a steady hover while the winch lifts each survivor — by day, in fog and at night.', teaches: 'Search patterns and the hover' },
  { id: 'cipher', n: '13', title: 'Code Room', brief: 'Four timed rooms: Caesar’s shift, frequency analysis, the Vigenère cipher and placing an Enigma crib.', teaches: 'Two thousand years of codebreaking' },
];
