import type { Article } from '@/lib/types';
import { SRC, wp } from './sources';

/**
 * WARFRONT explainers. These are educational essays compiled from the cited public sources.
 * They are not news reports and contain no live or non-public information.
 */
export const ARTICLES: Article[] = [
  {
    slug: 'breaking-enigma',
    title: 'Breaking Enigma: How Codebreakers Changed the Second World War',
    dek: 'Polish mathematicians, British engineers and one of the first electronic computers turned an “unbreakable” cipher into a stream of intelligence.',
    category: 'Military history',
    author: 'WARFRONT Editorial',
    date: '2026-12-02',
    readMinutes: 7,
    image: 'enigma',
    imageAlt: 'An Enigma cipher machine on display at the Museum of Science and Technology in Milan',
    body: [
      {
        paragraphs: [
          'Enigma was a family of electro-mechanical rotor cipher machines, first patented by the German engineer Arthur Scherbius at the end of the First World War and later adopted by the German armed forces. Each key press sent current through a set of rotating wheels and a plugboard, so the same letter was enciphered differently every time. The number of possible settings was astronomically large, and German planners regarded the system as secure.',
        ],
      },
      {
        heading: 'The Polish breakthrough',
        paragraphs: [
          'The first decisive break came not in Britain but in Poland. From late 1932, mathematicians at the Polish Cipher Bureau — Marian Rejewski, Jerzy Różycki and Henryk Zygalski — used group theory, documents obtained by French intelligence and painstaking analysis to reconstruct the wiring of the military Enigma and read messages for several years.',
          'In July 1939, weeks before Germany invaded Poland, the Poles shared their methods and replica machines with British and French intelligence at a meeting near Warsaw. It was one of the most consequential handovers of the war.',
        ],
      },
      {
        heading: 'Bletchley Park',
        paragraphs: [
          'Britain’s Government Code and Cypher School gathered at Bletchley Park, a country house north of London. Alan Turing and Gordon Welchman designed the “bombe”, an electro-mechanical device that tested possible Enigma settings far faster than people could, building on an earlier Polish machine. By the end of the war thousands of people, most of them women, worked there in strict secrecy.',
          'Naval Enigma proved hardest. Material captured from German vessels, including the submarine U-110 in May 1941, helped codebreakers follow U-boat traffic during the Battle of the Atlantic, though German changes to their machines repeatedly shut them out for months at a time.',
        ],
      },
      {
        heading: 'Colossus and the Lorenz cipher',
        paragraphs: [
          'The German high command used a different, more complex teleprinter cipher, the Lorenz machine, known at Bletchley as “Tunny”. To attack it, the Post Office engineer Tommy Flowers built Colossus, which began work in early 1944. It is widely regarded as one of the first programmable electronic digital computers.',
        ],
      },
      {
        heading: 'How much did it matter?',
        paragraphs: [
          'The following is interpretation rather than settled fact. Intelligence from Enigma and Lorenz traffic, codenamed Ultra, informed decisions in the Atlantic, North Africa and before the Normandy landings. The official historian of British wartime intelligence, Harry Hinsley, suggested it shortened the war by perhaps two years; other historians consider any single figure impossible to prove. The work remained secret until the 1970s.',
        ],
      },
    ],
    sources: [wp('Enigma machine'), wp('Cryptanalysis of the Enigma'), wp('Bletchley Park'), wp('Bombe'), wp('Colossus computer'), wp('Ultra (cryptography)')],
  },
  {
    slug: 'history-of-the-submarine',
    title: 'Beneath the Surface: A Short History of the Submarine',
    dek: 'From a hand-cranked wooden shell in 1776 to boats that stay submerged for months, the submarine became the most hidden platform at sea.',
    category: 'Naval technology',
    author: 'WARFRONT Editorial',
    date: '2026-12-01',
    readMinutes: 7,
    image: 'nautilus',
    imageAlt: 'USS Nautilus, the first nuclear-powered submarine, under way on the surface',
    body: [
      {
        paragraphs: [
          'The idea of a vessel that could travel under water is centuries old, but the first one used in war was the Turtle, a one-man, hand-powered wooden craft built by David Bushnell during the American Revolutionary War. Its 1776 attempt on a British warship in New York harbour failed — as did most early submarine efforts.',
        ],
      },
      {
        heading: 'The first successes',
        paragraphs: [
          'In 1864, during the American Civil War, the Confederate submarine H. L. Hunley sank the Union sloop USS Housatonic — the first submarine to sink a warship. Hunley herself was lost with her crew on the same night.',
          'Practical submarines arrived around 1900, combining an internal combustion engine for the surface with electric batteries for running submerged. The US Navy bought John Holland’s design in 1900, and other navies soon followed.',
        ],
      },
      {
        heading: 'Two world wars',
        paragraphs: [
          'In the First World War, German U-boats showed that submarines could threaten an island nation’s supply lines; the sinking of the liner Lusitania in 1915 also helped turn American opinion against Germany. In the Second World War the Battle of the Atlantic became a long contest between U-boats and Allied convoys, escorts, aircraft, radar and codebreakers. In the Pacific, US submarines devastated Japanese merchant shipping.',
          'These boats were really submersibles: they spent most of their time on the surface and dived to attack or escape. The snorkel, a breathing tube that let diesel engines run just below the surface, was an important step toward true underwater operation.',
        ],
      },
      {
        heading: 'Nuclear power',
        paragraphs: [
          'USS Nautilus, commissioned in 1954, was the first nuclear-powered submarine. Because her power plant needed no air, she could stay submerged for weeks, and in 1958 she became the first vessel to reach the North Pole under the ice. A year later USS George Washington became the first submarine to carry ballistic missiles, beginning the era of sea-based nuclear deterrence that continues today.',
        ],
      },
      {
        heading: 'Quiet boats',
        paragraphs: [
          'Since the Cold War, the defining quality of a submarine has been how quiet it is. Shaping, sound-absorbing hull coatings and careful machinery design all reduce the noise that sonar can detect. Many non-nuclear navies now use air-independent propulsion — such as Stirling engines in Sweden’s Gotland class or fuel cells in Germany’s Type 212 — so diesel-electric boats can stay submerged far longer than their predecessors.',
        ],
      },
    ],
    sources: [wp('Submarine'), wp('Turtle (submersible)'), wp('H. L. Hunley'), wp('USS Nautilus (SSN-571)'), wp('Air-independent propulsion'), wp('Battle of the Atlantic')],
  },
  {
    slug: 'rise-of-military-drones',
    title: 'From Target Practice to the Front Line: The Rise of Military Drones',
    dek: 'Uncrewed aircraft began as gunnery targets. A century later they range from airliner-sized surveillance jets to hobby quadcopters.',
    category: 'Aerospace',
    author: 'WARFRONT Editorial',
    date: '2026-11-30',
    readMinutes: 6,
    image: 'mq9',
    imageAlt: 'An MQ-9 Reaper uncrewed aircraft in flight',
    body: [
      {
        paragraphs: [
          'Militaries experimented with pilotless aircraft during the First World War, but the first ones built in quantity were targets. In the 1930s Britain flew the radio-controlled de Havilland Queen Bee for anti-aircraft gunnery practice — a name often cited as the origin of the word “drone”.',
        ],
      },
      {
        heading: 'Eyes over the battlefield',
        paragraphs: [
          'During the Vietnam War, the United States flew thousands of reconnaissance missions with jet-powered Ryan “Lightning Bug” drones, launched from aircraft and recovered by parachute. In 1982 Israel used small, inexpensive drones to locate air-defence sites over Lebanon, a campaign that convinced many armed forces of their value.',
        ],
      },
      {
        heading: 'Long endurance and satellites',
        paragraphs: [
          'Satellite links changed what drones could do. The General Atomics Predator, which first flew in 1994, could be controlled from the other side of the world and stay airborne for many hours. Its larger successor, the MQ-9 Reaper, and high-altitude surveillance aircraft such as the RQ-4 Global Hawk followed. From 2001 armed drones became a regular part of US operations, raising legal and ethical debates that continue today.',
        ],
      },
      {
        heading: 'Cheaper and everywhere',
        paragraphs: [
          'In the 2010s, medium-altitude drones such as Türkiye’s Bayraktar TB2 spread to many more countries at lower cost, and featured prominently in conflicts including the 2020 Nagorno-Karabakh war and the war in Ukraine. At the same time, small commercial quadcopters were adapted for observation and attack, and both sides in Ukraine have used them in very large numbers.',
        ],
      },
      {
        heading: 'What remains uncertain',
        paragraphs: [
          'The following is analysis rather than settled fact. Drones have made the battlefield far more visible, but they have also driven rapid growth in jamming, electronic warfare and counter-drone systems, and their effectiveness swings as each side adapts. How much autonomy they should be given, and who is responsible for their decisions, are open questions discussed in our explainer on AI in defence.',
        ],
      },
    ],
    sources: [wp('Unmanned combat aerial vehicle'), wp('History of unmanned aerial vehicles'), wp('de Havilland Tiger Moth'), wp('General Atomics MQ-1 Predator'), wp('General Atomics MQ-9 Reaper'), wp('Baykar Bayraktar TB2')],
  },
  {
    slug: 'century-of-aircraft-carriers',
    title: 'Floating Airfields: A Century of the Aircraft Carrier',
    dek: 'A pilot landed on a wooden platform in 1911. Within thirty years carriers had replaced the battleship as the centre of naval power.',
    category: 'Naval technology',
    author: 'WARFRONT Editorial',
    date: '2026-11-28',
    readMinutes: 7,
    image: 'nimitz',
    imageAlt: 'The aircraft carrier USS Nimitz at anchor off Victoria, Canada',
    body: [
      {
        paragraphs: [
          'In November 1910 the American pilot Eugene Ely flew a Curtiss biplane off a wooden ramp built over the bow of the cruiser USS Birmingham. Two months later he landed on a platform on USS Pennsylvania, stopped by ropes weighted with sandbags — the ancestor of today’s arrester wires.',
        ],
      },
      {
        heading: 'The first carriers',
        paragraphs: [
          'Britain’s HMS Argus, completed in 1918, was the first ship with a full-length flat deck from which aircraft could both take off and land. Japan’s Hōshō, commissioned in 1922, was the first carrier designed as such from the keel up. Through the 1920s and 1930s navies treated carriers mostly as scouts for the battle fleet.',
        ],
      },
      {
        heading: 'The Second World War',
        paragraphs: [
          'That changed quickly. British carrier aircraft crippled the Italian fleet at Taranto in November 1940, and Japanese carrier aircraft struck Pearl Harbor in December 1941. At the Battle of the Coral Sea in May 1942 the opposing fleets never sighted each other: the fighting was done entirely by aircraft. A month later, at Midway, the United States sank four Japanese carriers, a turning point in the Pacific war.',
        ],
      },
      {
        heading: 'Jets and the angled deck',
        paragraphs: [
          'Jet aircraft were heavier and faster, and three British inventions of the early 1950s made them workable at sea: the angled flight deck, which let a pilot who missed the wires simply fly off and go around; the steam catapult; and the mirror landing aid. USS Enterprise, commissioned in 1961, was the first nuclear-powered carrier, and the ten Nimitz-class ships that followed defined the large carrier for half a century.',
        ],
      },
      {
        heading: 'Carriers today',
        paragraphs: [
          'Only a handful of navies operate carriers. The US Navy’s Gerald R. Ford class introduced electromagnetic catapults; Britain’s two Queen Elizabeth-class ships operate short take-off, vertical-landing F-35B jets; India commissioned its first domestically built carrier, INS Vikrant, in 2022; and China has moved from a rebuilt Soviet hull, Liaoning, to Fujian, its first carrier with catapults.',
          'The following is analysis rather than settled fact. Carriers are enormously capable but also expensive, and the spread of long-range sensors and anti-ship weapons has revived an old debate about how close to a coast they can safely operate.',
        ],
      },
    ],
    sources: [wp('Aircraft carrier'), wp('Eugene Burton Ely'), wp('HMS Argus (I49)'), wp('Battle of Midway'), wp('Flight deck'), wp('Gerald R. Ford-class aircraft carrier')],
  },
  {
    slug: 'logistics-wins-wars',
    title: 'Logistics: The Unglamorous Art That Wins Wars',
    dek: 'Fuel, food, ammunition and spare parts rarely make headlines, but campaigns have repeatedly been decided by whether they arrived.',
    category: 'Global defence',
    author: 'WARFRONT Editorial',
    date: '2026-11-26',
    readMinutes: 6,
    image: 'c17',
    imageAlt: 'A C-17 Globemaster III military transport aircraft in flight',
    body: [
      {
        paragraphs: [
          'Military logistics is the planning and carrying out of the movement and supply of forces: moving people and equipment, keeping them fed, fuelled and armed, repairing what breaks and treating the wounded. It is rarely the dramatic part of military history, but it often explains the outcome.',
        ],
      },
      {
        heading: 'Armies that outran their supplies',
        paragraphs: [
          'Napoleon’s invasion of Russia in 1812 began with one of the largest armies Europe had seen. Long distances, poor roads, disease and the failure to feed men and horses destroyed most of it before and during the retreat from Moscow — a lesson in how quickly an army can be consumed by its own needs.',
        ],
      },
      {
        heading: 'Railways, ports and airlifts',
        paragraphs: [
          'In the nineteenth century railways transformed how fast armies could be gathered and supplied, as Prussia demonstrated in its wars of 1866 and 1870–71. In 1944 the Allied landings in Normandy depended on artificial “Mulberry” harbours towed across the Channel and, later, on the Red Ball Express, a round-the-clock truck convoy system that carried supplies toward the advancing front.',
          'Between June 1948 and September 1949, the Berlin Airlift supplied the western sectors of a blockaded city of more than two million people entirely by air — food, coal and medicine flown in by American, British and other aircraft.',
        ],
      },
      {
        heading: 'Modern logistics',
        paragraphs: [
          'Before the 1991 Gulf War the United States and its partners moved hundreds of thousands of troops and their equipment to the Gulf over several months, most of the heavy equipment by sea. Large transport aircraft such as the C-17, stocks prepositioned near likely crisis areas, and standard shipping containers have all since changed how quickly forces can be deployed.',
        ],
      },
      {
        heading: 'Why it is back in the news',
        paragraphs: [
          'The following is analysis rather than settled fact. The war in Ukraine renewed attention on how quickly industry can produce artillery shells, spare parts and air-defence interceptors, and on how many weeks of intensive fighting existing stocks can sustain. For many governments, logistics and industrial capacity have again become strategic questions rather than technical ones.',
        ],
      },
    ],
    sources: [wp('Military logistics'), wp('French invasion of Russia'), wp('Mulberry harbours'), wp('Red Ball Express'), wp('Berlin Blockade'), wp('Boeing C-17 Globemaster III')],
  },
  {
    slug: 'arms-control-in-brief',
    title: 'Arms Control in Brief: How Treaties Try to Limit Weapons',
    dek: 'From the 1925 ban on poison gas to the end of New START in 2026, a short guide to what arms-control treaties do — and where they fall short.',
    category: 'Global defence',
    author: 'WARFRONT Editorial',
    date: '2026-11-24',
    readMinutes: 7,
    image: 'minuteman',
    imageAlt: 'An unarmed Minuteman III missile launched during a US Air Force test',
    body: [
      {
        paragraphs: [
          'Arms-control agreements are treaties in which states accept limits on weapons: what they may build, test, deploy or transfer. Some ban entire categories of weapons; others cap numbers or set up inspections so each side can check the other. WARFRONT’s treaties page sets out the main agreements with their dates and status.',
        ],
      },
      {
        heading: 'Banning whole categories',
        paragraphs: [
          'The 1925 Geneva Protocol banned the use of chemical and biological weapons in war after the horrors of gas in the First World War. Later agreements went further: the Biological Weapons Convention (signed 1972) outlawed developing and stockpiling biological weapons, and the Chemical Weapons Convention (in force since 1997) set up an international organisation, the OPCW, to verify the destruction of declared stockpiles.',
          'Conventional weapons have been covered too. The Ottawa Treaty of 1997 bans anti-personnel landmines, and the Convention on Cluster Munitions of 2008 bans cluster bombs — though several major military powers have joined neither.',
        ],
      },
      {
        heading: 'Nuclear weapons',
        paragraphs: [
          'The Partial Test Ban Treaty of 1963 ended nuclear tests in the atmosphere, in space and under water. The Non-Proliferation Treaty, in force since 1970 and joined by almost every state, is built on a bargain: states without nuclear weapons agree not to acquire them, and the recognised nuclear-weapon states commit to pursue disarmament.',
          'Bilateral US–Soviet and later US–Russian treaties limited the largest arsenals. The 1987 INF Treaty eliminated a whole class of ground-launched missiles; the START treaties capped deployed strategic warheads and launchers and allowed on-site inspections. The last of these, New START, expired on 5 February 2026, after Russia had suspended its participation in 2023.',
        ],
      },
      {
        heading: 'Verification and its limits',
        paragraphs: [
          'Treaties work best when compliance can be checked — through inspections, data exchanges and national means such as satellites. They are weakened when states withdraw, as the United States did from the ABM Treaty in 2002 and the INF Treaty in 2019, or when key states stay outside them. The Comprehensive Nuclear-Test-Ban Treaty, opened for signature in 1996, has still not entered into force because several states whose ratification is required have not ratified it.',
          'The following is analysis rather than settled fact. Supporters argue arms control reduces risk and cost and builds trust; critics argue it can lock in disadvantages or be evaded. Many analysts consider the framework built during the Cold War weaker today than at any time since the 1960s.',
        ],
      },
    ],
    sources: [wp('Arms control'), wp('Geneva Protocol'), wp('Chemical Weapons Convention'), wp('Treaty on the Non-Proliferation of Nuclear Weapons'), wp('New START'), wp('Comprehensive Nuclear-Test-Ban Treaty')],
  },
  {
    slug: 'cyber-defence-basics',
    title: 'Cyber Defence: Protecting Networks in a Connected Military',
    dek: 'Modern forces run on networks. A short, non-technical look at how cyberspace became a military domain and how it is defended.',
    category: 'Future defence',
    author: 'WARFRONT Editorial',
    date: '2026-11-22',
    readMinutes: 6,
    image: 'arpanet',
    imageAlt: 'A logical map of the ARPANET computer network from March 1977',
    body: [
      {
        paragraphs: [
          'The internet grew out of ARPANET, a research network funded by the US Department of Defense that sent its first messages in 1969. Its designers prioritised connecting computers reliably, not keeping attackers out — a choice whose consequences are still felt today.',
        ],
      },
      {
        heading: 'Early warnings',
        paragraphs: [
          'In 1988 the Morris worm, a self-copying program, spread across thousands of computers connected to the early internet and slowed many of them to a halt. It led to the creation of the first computer emergency response team. In 2007, waves of traffic designed to overwhelm websites disrupted Estonian government services, banks and media for weeks; NATO’s cyber-defence centre of excellence was set up in Tallinn the following year.',
        ],
      },
      {
        heading: 'Code with physical effects',
        paragraphs: [
          'Stuxnet, discovered in 2010, was malicious software built to damage industrial machinery at an Iranian nuclear facility by tampering with its control systems — widely described as the first known cyber weapon to cause physical destruction. In 2015 and 2016 attacks cut electricity to parts of Ukraine, and in 2017 the NotPetya malware, which spread from Ukrainian accounting software, caused billions of dollars of damage to companies worldwide.',
        ],
      },
      {
        heading: 'A recognised domain',
        paragraphs: [
          'Many states have created dedicated military cyber organisations, such as US Cyber Command, established in 2009–10. In 2016 NATO recognised cyberspace as an operational domain alongside land, sea and air. Lawyers have debated how existing international law applies to cyber operations, notably in the Tallinn Manual, a study by international experts first published in 2013.',
        ],
      },
      {
        heading: 'How defence works, in outline',
        paragraphs: [
          'Most cyber defence is unglamorous: keeping software updated, controlling who can access which systems, separating sensitive networks from everyday ones, watching for unusual activity, and practising recovery. Defenders increasingly assume that some intrusions will succeed and design systems so that one breach does not compromise everything.',
          'The following is analysis rather than settled fact. Attributing cyber attacks to a particular state is slow and contested, and the line between espionage, crime and military action is often blurred — which makes deterrence and rules of behaviour in cyberspace harder to establish than in other domains.',
        ],
      },
    ],
    sources: [wp('ARPANET'), wp('Morris worm'), wp('2007 cyberattacks on Estonia'), wp('Stuxnet'), wp('2017 Ukraine ransomware attacks'), wp('United States Cyber Command'), wp('Tallinn Manual')],
  },
  {
    slug: 'satellite-navigation-beyond-gps',
    title: 'Beyond GPS: The World’s Satellite Navigation Systems',
    dek: 'GPS is no longer alone. Russia, Europe, China, India and Japan run their own navigation satellites — partly for independence, partly for resilience.',
    category: 'Aerospace',
    author: 'WARFRONT Editorial',
    date: '2026-11-21',
    readMinutes: 5,
    image: 'galileo',
    imageAlt: 'A model of a Galileo navigation satellite',
    body: [
      {
        paragraphs: [
          'Satellite navigation systems all work the same basic way: satellites broadcast precise time signals and their own positions, and a receiver works out where it is by comparing signals from several of them. The US Global Positioning System came first, but relying on one country’s military-run system made other governments uneasy — especially as civilian and military life came to depend on it.',
        ],
      },
      {
        heading: 'GLONASS',
        paragraphs: [
          'The Soviet Union began launching GLONASS satellites in 1982. The system reached a full constellation in the mid-1990s, declined with the economic crisis that followed the Soviet collapse, and was restored to full global coverage by Russia in 2011.',
        ],
      },
      {
        heading: 'Galileo and BeiDou',
        paragraphs: [
          'Galileo, built by the European Union and the European Space Agency, is the only global system run under civilian control. It began offering initial services in 2016. China’s BeiDou started as a regional system in the 2000s and completed its global third generation in 2020.',
        ],
      },
      {
        heading: 'Regional systems',
        paragraphs: [
          'Some countries chose regional coverage instead. India’s NavIC (originally IRNSS) covers India and the surrounding region, and Japan’s Quasi-Zenith Satellite System improves accuracy over Japan, where tall buildings and mountains often block satellites low in the sky.',
        ],
      },
      {
        heading: 'Jamming and resilience',
        paragraphs: [
          'Satellite signals are very weak by the time they reach the ground, which makes them easy to drown out with jamming or to imitate with false signals, known as spoofing. Interference has been widely reported around conflict zones in recent years, affecting civilian aircraft and ships. Using several systems at once, which most modern phones and receivers already do, makes navigation more accurate and harder to disrupt — one reason so many systems now exist.',
        ],
      },
    ],
    sources: [wp('Satellite navigation'), wp('GLONASS'), wp('Galileo (satellite navigation system)'), wp('BeiDou'), wp('NavIC'), wp('Quasi-Zenith Satellite System')],
  },
  {
    slug: 'gulf-war-precision-revolution',
    title: '1991: The Gulf War and the Precision Revolution',
    dek: 'Six weeks of air operations and a hundred hours of ground fighting convinced many observers that a new kind of warfare had arrived.',
    category: 'Military history',
    author: 'WARFRONT Editorial',
    date: '2026-11-18',
    readMinutes: 6,
    image: 'desertstorm',
    imageAlt: 'US Air Force F-16A, F-15C and F-15E fighters flying over burning Kuwaiti oil wells during Operation Desert Storm',
    body: [
      {
        paragraphs: [
          'On 2 August 1990 Iraq invaded and annexed Kuwait. Over the following months a coalition of around 35 countries, acting under UN Security Council resolutions, assembled forces in Saudi Arabia and the Gulf in an operation known as Desert Shield.',
        ],
      },
      {
        heading: 'The air campaign',
        paragraphs: [
          'Operation Desert Storm began on 17 January 1991 with an air campaign against air defences, command centres, communications and supply lines. F-117 stealth aircraft attacked heavily defended targets in Baghdad at night, while television audiences around the world watched events unfold live, much of it on CNN.',
          'Laser- and television-guided bombs produced memorable footage, but they were a small fraction — under a tenth — of the munitions dropped. Most were still unguided.',
        ],
      },
      {
        heading: 'One hundred hours',
        paragraphs: [
          'The ground campaign began on 24 February. While coalition forces pushed into Kuwait, a large armoured force swung west through the desert to strike Iraqi forces from the flank. GPS receivers, then new and in short supply, helped units navigate across featureless terrain. A ceasefire took effect on 28 February, about a hundred hours after the ground offensive began.',
        ],
      },
      {
        heading: 'What it changed',
        paragraphs: [
          'The war accelerated investment in precision guidance, satellite navigation and communications, stealth, and the networks that connect sensors to weapons. Within a decade precision-guided weapons made up most of the munitions used in US air campaigns.',
          'The following is interpretation rather than settled fact. Many observers called 1991 a “revolution in military affairs”. Others caution that the coalition’s advantages — months to prepare, open desert terrain, overwhelming air superiority and an opponent largely unable to respond — were unusual, and that later wars proved far less one-sided. The effectiveness of Patriot missile defences against Iraqi Scud missiles, widely praised at the time, was also later disputed.',
        ],
      },
    ],
    sources: [wp('Gulf War'), wp('Gulf War air campaign'), wp('Precision-guided munition'), wp('Revolution in military affairs'), wp('Lockheed F-117 Nighthawk')],
  },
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
