/** The simulations catalogue, shared by the hub (/challenges), the in-game help and the site search index. */
export type GameId = 'radar' | 'silhouette2' | 'physics' | 'deck' | 'order' | 'place' | 'britain' | 'airlift' | 'refuel' | 'landing' | 'sonar' | 'sar' | 'cipher';

export type Kind = 'Action' | 'Puzzle' | 'Quiz' | 'Decision';

export interface HowTo {
  /** one sentence: what winning looks like */
  goal: string;
  /** what to do, in order */
  steps: string[];
  /** input → effect; shown as a key table */
  controls: { keys: string; does: string }[];
  /** how the score is worked out */
  scoring: string;
  /** rough length of one game */
  minutes: number;
  kind: Kind;
  /** optional tip shown last */
  tip?: string;
}

export interface GameInfo {
  id: GameId;
  n: string;
  title: string;
  brief: string;
  teaches: string;
  how: HowTo;
}

export const GAMES: GameInfo[] = [
  {
    id: 'radar', n: '01', title: 'Radar Operator',
    brief: 'Read speed, altitude, echo and transponder replies on a sweeping scope, and classify each contact.',
    teaches: 'How radar and IFF work',
    how: {
      kind: 'Puzzle', minutes: 4,
      goal: 'Correctly identify all 8 contacts on the radar scope.',
      steps: [
        'Pick a contact: click its blip on the scope or its button (C01, C02…) below it.',
        'Read its data card: speed, altitude, echo strength, whether it is manoeuvring and its IFF (transponder) reply.',
        'Classify it as Airliner, Fighter, Drone or Birds. You get one answer per contact.',
        'Repeat until all 8 are classified, then read why each answer was right or wrong.',
      ],
      controls: [
        { keys: 'Click / Tab + Enter', does: 'Select a contact' },
        { keys: 'Click a class', does: 'Classify the selected contact' },
      ],
      scoring: '1 point per correct identification, out of 8.',
      tip: 'Airliners answer with a civil transponder code and fly high and straight; birds are slow, low and intermittent.',
    },
  },
  {
    id: 'silhouette2', n: '02', title: 'Identify the Silhouette 2.0',
    brief: 'Real aircraft silhouettes bank and turn against skies from dawn to night. Three levels, timer and streaks.',
    teaches: 'Aircraft recognition',
    how: {
      kind: 'Quiz', minutes: 3,
      goal: 'Name 8 aircraft from their silhouettes before the timer runs out each time.',
      steps: [
        'Choose a level: Easy (4 choices, 20 s), Standard (6 choices, 12 s) or Hard (6 choices, 7 s, sometimes mirrored).',
        'Watch the silhouette move across the sky.',
        'Click the aircraft you think it is before the bar empties.',
        'After each answer you see the real photo and name, then the next round starts.',
      ],
      controls: [
        { keys: 'Click', does: 'Choose an answer' },
      ],
      scoring: '100 points per correct answer, up to +50 for speed, multiplied by your streak (+25% per answer in a row).',
      tip: 'Look at wing shape first (delta, swept, straight), then the number of tails and engines.',
    },
  },
  {
    id: 'physics', n: '03', title: 'Projectile Lab',
    brief: 'Gravity, air resistance and wind: land a ball in the zone across five levels — including one on the Moon.',
    teaches: 'Projectile physics',
    how: {
      kind: 'Puzzle', minutes: 3,
      goal: 'Land the ball inside the red target zone on all 5 levels.',
      steps: [
        'Read the level: it tells you what changes (no air, drag, tailwind, headwind, the Moon).',
        'Move the slider to set the launch angle or speed.',
        'Press Launch and watch the flight path. A faint ghost line shows the path without air.',
        'Hit the zone to finish the level and read the one-line physics lesson.',
      ],
      controls: [
        { keys: 'Drag slider / ← →', does: 'Change angle or speed' },
        { keys: 'Launch', does: 'Fire the ball' },
      ],
      scoring: '1 point for each level where the ball lands in the zone, out of 5.',
      tip: 'Without air, 45° goes furthest; with drag, aim a little lower.',
    },
  },
  {
    id: 'deck', n: '04', title: 'Carrier Deck Control',
    brief: 'Sequence a catapult launch, keep the landing area clear and time the hook to catch the wire.',
    teaches: 'Launch and recovery at sea',
    how: {
      kind: 'Action', minutes: 4,
      goal: 'Run 4 launch-and-recovery cycles, catching the 3-wire each time.',
      steps: [
        'Launch: tap the five catapult steps in the correct order (taxi, deflector, launch bar, full power, fire).',
        'Before recovery, make sure no aircraft is parked in the landing area. Clear it if it is.',
        'Recovery: an aircraft approaches. Drop the hook so it catches the 3rd of the 4 arresting wires.',
      ],
      controls: [
        { keys: 'Click', does: 'Choose the next launch step / clear the deck' },
        { keys: 'Space or Drop hook', does: 'Drop the tail hook' },
      ],
      scoring: 'Per cycle: launch 2 points with no mistakes (1 with one mistake), recovery 2 points for the 3-wire (1 for any other wire). 16 points in total.',
    },
  },
  {
    id: 'order', n: '05', title: 'Order the Timeline',
    brief: 'Drag five events from different eras into chronological order.',
    teaches: 'Military history',
    how: {
      kind: 'Quiz', minutes: 3,
      goal: 'Put 5 historical events in the right order, 3 times.',
      steps: [
        'Drag the events so the earliest is at the top and the latest at the bottom, or use the ↑ ↓ buttons.',
        'Press Check to see the correct order and dates.',
        'Continue to the next round.',
      ],
      controls: [
        { keys: 'Drag', does: 'Move an event' },
        { keys: '↑ ↓ buttons', does: 'Move an event one place' },
      ],
      scoring: '1 point for every event in its correct position (15 in total).',
    },
  },
  {
    id: 'place', n: '06', title: 'Place it in Time',
    brief: 'Drop aircraft, ships and vehicles into the period they first flew, sailed or entered service.',
    teaches: 'Technology through time',
    how: {
      kind: 'Quiz', minutes: 3,
      goal: 'Put each machine into the period it entered service, over 2 rounds.',
      steps: [
        'Drag a card onto a period, or click the card and then click a period.',
        'When every card is placed, press Check.',
        'Wrong cards show where they really belong.',
      ],
      controls: [
        { keys: 'Drag', does: 'Place a card' },
        { keys: 'Click card → click period', does: 'Place without dragging' },
      ],
      scoring: '1 point for each card in the right period.',
    },
  },
  {
    id: 'britain', n: '07', title: 'Battle of Britain: the radar chain',
    brief: 'Four decisions from summer 1940, each followed by the historical record — and the debates.',
    teaches: 'The Dowding system',
    how: {
      kind: 'Decision', minutes: 5,
      goal: 'Make the same 4 decisions the RAF faced in 1940 and compare them with history.',
      steps: [
        'Read the situation and the radar map.',
        'Choose one of the options.',
        'See what was actually decided, why, and how historians still debate it.',
      ],
      controls: [{ keys: 'Click', does: 'Choose an option' }],
      scoring: '1 point for each decision that matches what was historically decided, out of 4. Every outcome comes with the debate around it.',
    },
  },
  {
    id: 'airlift', n: '08', title: 'Berlin Airlift',
    brief: 'Real time: route transports down the three air corridors to Tempelhof, Gatow and Tegel. One chance to land — keep the city fed and heated for five days.',
    teaches: 'Logistics and air traffic, 1948–49',
    how: {
      kind: 'Action', minutes: 6,
      goal: 'Keep West Berlin’s food and coal stocks from running out for 5 days.',
      steps: [
        'Transports arrive along the air corridors. Select one.',
        'Send it to an airfield: Tempelhof, Gatow or (from day 3) Tegel.',
        'Each landing blocks that runway for a few seconds, so spread aircraft between fields. A plane that cannot land flies home with its cargo.',
        'Watch the food (amber) and coal (grey) bars; they drain all the time.',
      ],
      controls: [
        { keys: '1 · 2 · 3', does: 'Send the next aircraft to Tempelhof · Gatow · Tegel' },
        { keys: 'Click plane → click field', does: 'Route a specific aircraft' },
        { keys: 'Tab / Q / Space', does: 'Select the next aircraft' },
        { keys: 'P / Esc', does: 'Pause' },
      ],
      scoring: '1 point for each of the 5 days on which food and coal never ran out.',
    },
  },
  {
    id: 'refuel', n: '09', title: 'Aerial Refuelling',
    brief: 'Fly the probe into a tanker’s basket at walking-pace closure, then hold position until full — in calm air, chop, at night and on a deadline.',
    teaches: 'Probe-and-drogue refuelling',
    how: {
      kind: 'Action', minutes: 5,
      goal: 'Plug your probe into the tanker’s basket and stay connected until the tank is full, in 4 sorties.',
      steps: [
        'Line up the probe behind the basket with the arrow keys.',
        'Close slowly: aim for 1–4.5 knots of closure as you meet the basket. Too fast and the basket breaks away.',
        'Once connected, ease off and hold position until the fuel gauge is full.',
      ],
      controls: [
        { keys: '← ↑ → ↓', does: 'Move up, down, left, right' },
        { keys: 'W or Shift', does: 'Add power (close on the basket)' },
        { keys: 'S', does: 'Drop back' },
        { keys: 'P', does: 'Pause' },
      ],
      scoring: '1 point for each of the 4 sorties where you fill the tank.',
      tip: 'Small, early corrections. The basket moves more in turbulence.',
    },
  },
  {
    id: 'landing', n: '10', title: 'Carrier Landing',
    brief: 'Call the ball from ¾ mile and fly the glide slope with power. Catch the 3-wire through crosswind, a heaving deck and night. Graded like an LSO would.',
    teaches: 'The meatball and the LSO',
    how: {
      kind: 'Action', minutes: 5,
      goal: 'Fly down the glide slope and catch the 3-wire on each approach.',
      steps: [
        'Keep the “meatball” (the orange light) level with the green datum lights: that means you are on the glide slope.',
        'Use power, not the nose, to go up or down: more power flattens the approach, less steepens it.',
        'Keep lined up with the centre line using left and right.',
        'Each pass is graded like a real Landing Signal Officer would.',
      ],
      controls: [
        { keys: '↑ or W', does: 'More power (shallower)' },
        { keys: '↓ or S', does: 'Less power (steeper)' },
        { keys: '← →', does: 'Line up' },
        { keys: 'P', does: 'Pause' },
      ],
      scoring: 'Each pass is graded: OK 4 points, Fair 3, Bolter (hook missed the wires) 2.5, No Grade 2, Wave-off 1.',
    },
  },
  {
    id: 'sonar', n: '11', title: 'Sonar Watch',
    brief: 'Read a scrolling bearing–time waterfall and each contact’s frequency lines; classify ships, whales, rain and a quiet submarine before they fade.',
    teaches: 'How passive sonar works',
    how: {
      kind: 'Puzzle', minutes: 5,
      goal: 'Correctly classify the 8 contacts that appear before each one fades away.',
      steps: [
        'Contacts appear as traces on the scrolling waterfall. Click one (or press Tab) to select it.',
        'Read its frequency lines on the right, and press L to listen if game sound is on.',
        'Classify it: Merchant ship, Trawler, Whale, Quiet submarine or Rain.',
      ],
      controls: [
        { keys: 'Click trace / Tab', does: 'Select a contact' },
        { keys: '1 · 2 · 3 · 4 · 5', does: 'Merchant · Trawler · Whale · Submarine · Rain' },
        { keys: 'L', does: 'Listen to the selected contact' },
        { keys: 'P', does: 'Pause' },
      ],
      scoring: '1 point per correct classification; missed contacts score nothing.',
      tip: 'A quiet submarine shows very few, very faint lines. That absence is the clue.',
    },
  },
  {
    id: 'sar', n: '12', title: 'Search and Rescue',
    brief: 'Fly a helicopter over open sea, search around a drifting datum, and hold a steady hover while the winch lifts each survivor — by day, in fog and at night.',
    teaches: 'Search patterns and the hover',
    how: {
      kind: 'Action', minutes: 6,
      goal: 'Find every survivor and winch them up before fuel runs out: day, fog and night.',
      steps: [
        'Fly towards the red cross (the datum: their last known position). The arrow shows the current drifting them away.',
        'Search in an expanding pattern around the datum until you spot a survivor.',
        'Hover over them inside the ring and slow right down. The winch only works in a steady hover.',
      ],
      controls: [
        { keys: '← ↑ → ↓ or WASD', does: 'Fly the helicopter' },
        { keys: 'P', does: 'Pause' },
      ],
      scoring: '1 point per survivor winched aboard (10 across the 3 missions).',
      tip: 'Survivors drift with the current, so search down-current of the datum.',
    },
  },
  {
    id: 'cipher', n: '13', title: 'Code Room',
    brief: 'Four timed rooms: Caesar’s shift, frequency analysis, the Vigenère cipher and placing an Enigma crib.',
    teaches: 'Two thousand years of codebreaking',
    how: {
      kind: 'Puzzle', minutes: 8,
      goal: 'Break the code in each of 4 rooms before its timer runs out.',
      steps: [
        'Caesar: find the shift that turns the message into English.',
        'Frequency analysis: click a cipher letter and type the plain letter you think it is. The letter counts help.',
        'Vigenère: find the keyword; each column of letters is a simple shift.',
        'Enigma: slide the guessed word (crib) to a position where no letter matches the one beneath it.',
      ],
      controls: [
        { keys: 'Click / ← →', does: 'Choose a letter or position' },
        { keys: 'Type A–Z', does: 'Enter a letter' },
        { keys: 'Backspace / Delete', does: 'Clear a letter' },
        { keys: 'Enter', does: 'Submit' },
      ],
      scoring: '1 point per room broken in time; the time you took is shown.',
    },
  },
];

export const gameByN = (n: string) => GAMES.find((g) => g.n === n);
