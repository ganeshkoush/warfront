import type { DomainInfo } from '@/lib/types';
import { wp } from './sources';

export const DOMAINS: DomainInfo[] = [
  {
    id: 'air',
    index: '01',
    title: 'Air Power',
    kicker: 'From canvas biplanes to sensor-fused stealth',
    intro:
      'Aircraft went to war barely a decade after the Wright brothers first flew. Within half a century, air power had become the instrument that shaped every other domain — scouting for armies, hunting submarines, carrying supplies across oceans. Today the contest is less about speed than about seeing first: sensors, signatures and networks.',
    image: 'f22',
    context: [
      'Military aviation began with reconnaissance. In the First World War aircraft first spotted for artillery, then fought each other for the right to observe.',
      'Jet engines, radar and the swept wing transformed fighters in the 1940s and 50s. By the 1970s, electronics and missiles mattered as much as airframes.',
      'From the 1980s, low observability ("stealth") and later sensor fusion and uncrewed aircraft redefined what a front-line aircraft is for.',
    ],
    facts: [
      'The first combat use of aircraft is generally dated to the Italo-Turkish War of 1911–12.',
      'The Royal Air Force, formed on 1 April 1918, was the world’s first air force independent of army and navy.',
      'Helicopters entered large-scale military use during the Korean War, chiefly for casualty evacuation.',
    ],
    categories: ['Fighter', 'Attack', 'Bomber', 'Transport', 'Surveillance', 'Reconnaissance', 'Helicopter', 'Unmanned', 'Trainer / light combat', 'Search & rescue'],
    sources: [wp('Military aviation'), wp('Royal Air Force'), wp('Italo-Turkish War')],
  },
  {
    id: 'naval',
    index: '02',
    title: 'Naval Power',
    kicker: 'The oldest strategic space on Earth',
    intro:
      'Most of the world’s trade still moves by sea, and navies exist to protect, contest or deny that movement. In little more than a century the capital ship changed from the big-gun battleship to the aircraft carrier, while the submarine — once a fragile curiosity — became the most survivable platform of all.',
    image: 'carrier-night',
    context: [
      'HMS Dreadnought (1906) made earlier battleships obsolete and set off a naval arms race before the First World War.',
      'The Second World War in the Pacific, at battles such as Coral Sea and Midway (1942), confirmed the aircraft carrier as the dominant naval platform.',
      'Nuclear propulsion — USS Nautilus in 1955, USS Enterprise in 1961 — gave submarines and carriers effectively unlimited range.',
    ],
    facts: [
      'At the Battle of the Coral Sea (May 1942) the opposing fleets never sighted each other: it was fought entirely by aircraft.',
      'A nuclear-powered submarine’s endurance is limited mainly by food supplies and crew, not fuel.',
    ],
    categories: ['Aircraft carrier', 'Destroyer', 'Frigate', 'Submarine', 'Amphibious', 'Helicopter carrier', 'Historic'],
    sources: [wp('Navy'), wp('Battle of the Coral Sea'), wp('Battle of Midway')],
  },
  {
    id: 'land',
    index: '03',
    title: 'Land Systems',
    kicker: 'Protection, firepower, mobility — and fuel',
    intro:
      'Every armoured vehicle is a compromise between three things: protection, firepower and mobility. The tank was invented in 1916 to break the deadlock of the trenches; a century later, engineers still balance the same triangle — while logistics, the trucks and bridges behind the front, decide how far any of it can go.',
    image: 'abrams',
    context: [
      'The first tanks went into action at Flers–Courcelette on 15 September 1916. The first massed tank attack followed at Cambrai in November 1917.',
      'The Second World War established the tank as the core of mobile warfare, supported by mechanised infantry and engineers.',
      'Cold War designs introduced composite armour, stabilised guns and infantry fighting vehicles; recent conflicts have renewed focus on protection against drones and mines.',
    ],
    facts: [
      'The word "tank" began as a cover name: workers were told the hulls were water tanks for Mesopotamia.',
      'Engineering vehicles — bridge-layers, breachers and recovery vehicles — are often in shortest supply when armies advance.',
    ],
    categories: ['Main battle tank', 'Infantry fighting vehicle', 'Armoured personnel carrier', 'Artillery', 'Logistics', 'Engineering', 'Historic'],
    sources: [wp('Tank'), wp('Battle of Cambrai (1917)'), wp('Military logistics')],
  },
  {
    id: 'systems',
    index: '04',
    title: 'Defence Technology',
    kicker: 'The invisible battlefield of signals and data',
    intro:
      'Some of the most consequential military technologies cannot be photographed easily: radio waves, timing signals, code. Radar decided the air war over Britain; satellite navigation now underpins civilian life. This chapter explains the concepts — at a high, educational level — behind sensing, communicating and defending.',
    image: 'spy1',
    context: [
      'Radar, developed in parallel by several nations in the 1930s, was one of the decisive technologies of the Second World War.',
      'Sputnik (1957) opened space to military use; reconnaissance, communications and navigation satellites followed within a few years.',
      'Since 2010, cyberspace has been treated by many governments and by NATO as a domain of operations alongside land, sea, air and space.',
    ],
    facts: [
      'GPS satellites each carry atomic clocks; positioning accuracy depends on timing measured in billionths of a second.',
      'The internet’s packet-switching foundations came from ARPANET, a US defence research project begun in 1969.',
    ],
    categories: ['Radar', 'Satellites', 'Electronic warfare', 'Communications', 'Cyber defence', 'Artificial intelligence', 'Missile defence'],
    sources: [wp('History of radar'), wp('Military satellite'), wp('Cyberwarfare')],
  },
];

export const domainById = (id: string) => DOMAINS.find((d) => d.id === id);
