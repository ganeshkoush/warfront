import type { Article } from '@/lib/types';
import { SRC, wp } from './sources';

/**
 * WARFRONT explainers. These are educational essays compiled from the cited public sources.
 * They are not news reports and contain no live or non-public information.
 */
export const ARTICLES: Article[] = [
  {
    slug: 'reading-military-expenditure-data',
    title: 'Reading the Numbers: What Military Spending Data Can — and Cannot — Tell You',
    dek: 'World military expenditure reached roughly $2.86 trillion in 2025. Here is how that figure is built, and why it should be read with care.',
    category: 'Global defence',
    author: 'WARFRONT Editorial',
    date: '2026-11-20',
    readMinutes: 7,
    image: 'qe',
    imageAlt: 'HMS Queen Elizabeth and HMS Prince of Wales at sea together',
    body: [
      {
        paragraphs: [
          'Every spring the Stockholm International Peace Research Institute (SIPRI) publishes estimates of military expenditure for most of the world’s states. Those figures are re-published by the World Bank in its World Development Indicators, which is where WARFRONT’s global map draws its numbers. According to that dataset, world military expenditure in 2025 was about $2.86 trillion, or roughly 2.5 per cent of world GDP.',
          'Those headline numbers are useful. They are also easy to misread.',
        ],
      },
      {
        heading: 'What is counted',
        paragraphs: [
          'SIPRI’s definition is deliberately broad: it includes spending on armed forces and peacekeeping forces, defence ministries and other government agencies engaged in defence projects, paramilitary forces judged to be trained and equipped for military operations, and military space activities. It includes personnel costs, pensions, operations, procurement, research and development, and military aid.',
          'Because this definition differs from many national budget definitions, a country’s official defence budget and its SIPRI figure can legitimately differ.',
        ],
      },
      {
        heading: 'Why some figures are estimates',
        paragraphs: [
          'For some states, notably China, Russia and Saudi Arabia, SIPRI publishes estimates because official data are incomplete, aggregated or unavailable. Those estimates are built from budget documents, expert analysis and other open sources. WARFRONT marks such figures clearly.',
        ],
      },
      {
        heading: 'Exchange rates matter',
        paragraphs: [
          'Converting national currencies into US dollars at market exchange rates makes figures comparable, but it can understate what a budget buys in countries where salaries and domestic equipment are cheaper. Analysts sometimes use purchasing-power-parity adjustments to illustrate this — with their own uncertainties.',
        ],
      },
      {
        heading: 'Spending is not strength',
        paragraphs: [
          'Expenditure measures input, not capability. Two states with similar budgets may differ greatly in equipment age, training, readiness, alliances and geography. Share of GDP, meanwhile, says more about economic burden than about military power.',
        ],
        list: [
          'Use absolute spending to compare scale.',
          'Use share of GDP to compare burden.',
          'Use trends over several years rather than a single year.',
          'Check the year of each figure — datasets are updated annually, not in real time.',
        ],
      },
    ],
    sources: [SRC.sipri, SRC.wbSpend, SRC.wbGdp],
  },
  {
    slug: 'stealth-explained',
    title: 'Stealth, Explained: How Low-Observable Aircraft Hide in Plain Sight',
    dek: 'Stealth is not invisibility. It is the careful management of every signature an aircraft emits or reflects.',
    category: 'Military technology',
    author: 'WARFRONT Editorial',
    date: '2026-11-12',
    readMinutes: 6,
    image: 'f117',
    imageAlt: 'F-117 Nighthawk viewed from the front',
    body: [
      {
        paragraphs: [
          'When the US Air Force revealed the F-117 in 1988, its angular shape looked unlike any aircraft before it. The faceted surfaces were a direct product of the mathematics available to its designers in the 1970s: they could reliably calculate how radar energy reflected from flat panels, but not from complex curves.',
        ],
      },
      {
        heading: 'Shaping',
        paragraphs: [
          'Most of a stealth aircraft’s reduced radar cross-section comes from its shape. Surfaces and edges are aligned so that incoming radar energy is reflected away from the transmitter in a few narrow directions rather than straight back. Later designs such as the B-2 and F-22 used curved surfaces once computing power allowed it.',
        ],
      },
      {
        heading: 'Materials and details',
        paragraphs: [
          'Radar-absorbent materials and coatings reduce reflections further. Weapons are carried internally; engine inlets are shaped to hide the fan face; panel joints are serrated. A single protruding antenna or open bay door can undo much of the effect.',
        ],
      },
      {
        heading: 'More than radar',
        paragraphs: [
          'Aircraft also produce infrared heat, sound, visual contrast and their own radio emissions. Low-observable design addresses all of these — which is why modern stealth aircraft rely heavily on passive sensors and careful management of their own transmissions.',
          'Stealth reduces the distance at which an aircraft can be detected and tracked. It does not make detection impossible, and designers and air-defence engineers have been in a continuous contest since the concept appeared.',
        ],
      },
    ],
    sources: [wp('Stealth technology'), wp('Lockheed F-117 Nighthawk'), wp('Radar cross section')],
  },
  {
    slug: 'year-the-tank-arrived',
    title: '1916: The Year the Tank Arrived',
    dek: 'Slow, unreliable and terrifying, the Mark I changed land warfare for a century.',
    category: 'Military history',
    author: 'WARFRONT Editorial',
    date: '2026-10-28',
    readMinutes: 5,
    image: 'marki',
    imageAlt: 'British Mark I tank at the Somme, 25 September 1916',
    body: [
      {
        paragraphs: [
          'On 15 September 1916, during the Battle of the Somme, British tanks went into action for the first time at Flers–Courcelette. Of the tanks available that morning, many broke down or became stuck before reaching the German lines. Those that did advance caused shock — and showed that the trench deadlock was not necessarily permanent.',
        ],
      },
      {
        heading: 'Designed for one problem',
        paragraphs: [
          'The Mark I was built to cross trenches, crush barbed wire and survive machine-gun fire. Its rhomboid shape carried the tracks around the entire hull, giving a long contact length for crossing gaps. "Male" versions carried naval six-pounder guns in side sponsons; "female" versions carried machine guns.',
          'Conditions inside were brutal: heat, engine fumes and noise made communication between the crew of eight almost impossible.',
        ],
      },
      {
        heading: 'From novelty to doctrine',
        paragraphs: [
          'At Cambrai in November 1917, tanks were used in large numbers with surprise and coordinated artillery, achieving a breakthrough that, although not fully exploited, demonstrated what massed armour could do. The ideas developed in the interwar years — combining tanks, infantry, artillery and aircraft — would dominate the next war.',
        ],
      },
    ],
    sources: [wp('Mark I tank'), wp('Battle of Flers–Courcelette'), wp('Battle of Cambrai (1917)')],
  },
  {
    slug: 'from-sputnik-to-gps',
    title: 'From Sputnik to GPS: How Space Became Military Infrastructure',
    dek: 'A beeping sphere in 1957 began a chain of events that now puts a military-designed navigation signal in nearly every phone.',
    category: 'Aerospace',
    author: 'WARFRONT Editorial',
    date: '2026-10-15',
    readMinutes: 6,
    image: 'gps',
    imageAlt: 'Illustration of a GPS Block IIIA satellite',
    body: [
      {
        paragraphs: [
          'On 4 October 1957 the Soviet Union launched Sputnik 1. Its radio signal could be heard by amateurs around the world. Within months the United States had created both NASA and the Advanced Research Projects Agency (ARPA).',
        ],
      },
      {
        heading: 'Listening to a satellite',
        paragraphs: [
          'Researchers at Johns Hopkins University’s Applied Physics Laboratory noticed they could determine Sputnik’s orbit from the Doppler shift of its signal. Reversing the idea — finding your own position from a satellite with a known orbit — led to Transit, a US Navy satellite navigation system that became operational in the 1960s.',
        ],
      },
      {
        heading: 'The Global Positioning System',
        paragraphs: [
          'The first GPS satellite was launched in 1978. Each satellite broadcasts precise time and its own position; a receiver comparing signals from several satellites can calculate where it is. GPS was used extensively in the 1991 Gulf War and declared fully operational in 1995.',
          'In May 2000 the United States switched off Selective Availability, the deliberate degradation of civilian accuracy. GPS has since become critical civilian infrastructure — for transport, telecommunications and the timing of financial transactions — alongside other systems such as Galileo, GLONASS and BeiDou.',
        ],
      },
    ],
    sources: [wp('Sputnik 1'), wp('Transit (satellite)'), SRC.gps, wp('Global Positioning System')],
  },
  {
    slug: 'why-dreadnought-changed-everything',
    title: 'Why the Dreadnought Made Every Battleship Obsolete',
    dek: 'In 1906 a single British warship reset a global arms race — and gave its name to a whole class of ships.',
    category: 'Naval technology',
    author: 'WARFRONT Editorial',
    date: '2026-09-30',
    readMinutes: 5,
    image: 'dreadnought',
    imageAlt: 'HMS Dreadnought, 1906',
    body: [
      {
        paragraphs: [
          'Before 1906, battleships typically carried a mix of large and medium-calibre guns. HMS Dreadnought, launched in February 1906 and commissioned that December, carried ten 12-inch guns as her main battery — an "all-big-gun" ship.',
        ],
      },
      {
        heading: 'Two innovations at once',
        paragraphs: [
          'Uniform heavy guns made it easier to aim by observing shell splashes at long range, because all the splashes looked the same. Dreadnought was also the first battleship powered by steam turbines, giving her a top speed of around 21 knots — faster than the battleships she was meant to fight.',
        ],
      },
      {
        heading: 'An arms race reset',
        paragraphs: [
          'Because Dreadnought outclassed every existing battleship, including Britain’s own, navies effectively started counting again from zero. Germany and other powers built their own "dreadnoughts", intensifying a naval rivalry that formed part of the background to the First World War.',
        ],
      },
    ],
    sources: [wp('HMS Dreadnought (1906)'), wp('Dreadnought'), wp('Anglo-German naval arms race')],
  },
  {
    slug: 'radar-invention-that-changed-the-war',
    title: 'Radar: The Invention That Changed the Second World War',
    dek: 'A field experiment in 1935 led to a national air-defence network — and to a small device that reshaped Allied technology.',
    category: 'Military technology',
    author: 'WARFRONT Editorial',
    date: '2026-09-12',
    readMinutes: 6,
    image: 'chainhome',
    imageAlt: 'Chain Home radar masts at Poling, Sussex, 1945',
    body: [
      {
        paragraphs: [
          'On 26 February 1935, near Daventry in England, scientists showed that a bomber flying through the beam of a BBC shortwave transmitter produced a detectable echo. Within a few years Britain had built Chain Home, a line of radar stations along its coast.',
        ],
      },
      {
        heading: 'A system, not just a sensor',
        paragraphs: [
          'Radar on its own produced streams of raw readings. Its value in 1940 came from the system built around it: filter rooms that combined reports, operations rooms that plotted raids, and controllers who directed fighters by radio. Historians often call this the Dowding system, after the head of RAF Fighter Command.',
        ],
      },
      {
        heading: 'The cavity magnetron',
        paragraphs: [
          'In February 1940, John Randall and Harry Boot at the University of Birmingham demonstrated the cavity magnetron, which generated powerful microwaves from a compact device. It made small, high-resolution radars possible, including sets for aircraft and ships.',
          'In September 1940 the Tizard Mission carried a magnetron to the United States, where it helped launch a large radar research programme at MIT’s Radiation Laboratory.',
        ],
      },
    ],
    sources: [wp('Chain Home'), wp('Dowding system'), wp('Cavity magnetron'), wp('Tizard Mission')],
  },
  {
    slug: 'ai-in-defence-principles-and-limits',
    title: 'Artificial Intelligence in Defence: Principles, Promise and Limits',
    dek: 'Most military AI is unglamorous — maintenance, logistics, imagery triage. The debates around it are anything but.',
    category: 'Future defence',
    author: 'WARFRONT Editorial',
    date: '2026-08-26',
    readMinutes: 7,
    image: 'ew',
    imageAlt: 'US Space Force operators at workstations during a training exercise',
    body: [
      {
        paragraphs: [
          'Artificial intelligence in defence is often discussed in terms of autonomous weapons. In practice, many of the most widespread applications are administrative and analytical: predicting when aircraft parts will fail, optimising supply chains, transcribing and translating, and helping analysts sift large volumes of imagery.',
        ],
      },
      {
        heading: 'Published principles',
        paragraphs: [
          'In February 2020 the US Department of Defense adopted five ethical principles for AI — responsible, equitable, traceable, reliable and governable. NATO adopted an AI strategy in October 2021 built around principles of responsible use, including lawfulness, accountability, explainability, reliability, governability and bias mitigation.',
        ],
      },
      {
        heading: 'Interpretation: the open questions',
        paragraphs: [
          'The following is analysis rather than settled fact. Key open questions include how to test systems that learn from data, how to keep meaningful human judgement in fast decisions, how to assign responsibility when systems fail, and whether international law needs new instruments. States have discussed lethal autonomous weapons under the UN Convention on Certain Conventional Weapons since 2014 without reaching a binding agreement.',
        ],
      },
    ],
    sources: [wp('Military applications of artificial intelligence'), wp('Lethal autonomous weapon'), wp('Convention on Certain Conventional Weapons')],
  },
  {
    slug: 'missile-defence-at-a-glance',
    title: 'Missile Defence at a Glance',
    dek: 'A high-level, educational primer on how layered air and missile defence is described — and why it is so hard.',
    category: 'Defence industry',
    author: 'WARFRONT Editorial',
    date: '2026-08-08',
    readMinutes: 5,
    image: 'patriot',
    imageAlt: 'A Patriot missile battery with service members standing by',
    body: [
      {
        paragraphs: [
          'Missile defence is usually explained in terms of the phases of a ballistic missile’s flight: the boost phase, while its engines burn; the midcourse phase, often outside the atmosphere; and the terminal phase, as it descends. Each phase offers different opportunities and difficulties for interception.',
        ],
      },
      {
        heading: 'Layers',
        paragraphs: [
          'Because no single system covers every threat, defences are described as layered: long-range systems, medium-range systems such as Patriot and ship-based Aegis, and short-range systems such as Iron Dome, which was designed against rockets and artillery shells.',
        ],
      },
      {
        heading: 'An industrial challenge',
        paragraphs: [
          'Interceptors are complex, and production capacity is limited. Recent conflicts have drawn attention to the cost and production rate of interceptors relative to the threats they face — a defence-industrial question as much as a technical one.',
          'No missile-defence system is regarded as a perfect shield; even the most capable can be saturated or circumvented.',
        ],
      },
    ],
    sources: [wp('Missile defense'), wp('MIM-104 Patriot'), wp('Aegis Ballistic Missile Defense System'), wp('Iron Dome')],
  },
];

export const ARTICLE_CATEGORIES = [
  'Military technology',
  'Defence industry',
  'Global defence',
  'Military history',
  'Aerospace',
  'Naval technology',
  'Future defence',
];

export const articleBySlug = (s: string) => ARTICLES.find((a) => a.slug === s);
