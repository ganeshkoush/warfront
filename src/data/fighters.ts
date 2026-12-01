import type { Source } from '@/lib/types';
import { wp } from './sources';

/**
 * Flagship dossiers for three light/medium delta-wing fighters: HAL Tejas, Dassault Rafale and
 * Saab JAS 39 Gripen. Every date and figure is taken from the cited Wikipedia articles (which in turn
 * cite the manufacturers, ADA/DRDO, Jane's and the operating air forces), read on 1 December 2026.
 * Operator lists are country-level only — no units, bases or deployments.
 */

export const DOSSIER_READ = '1 Dec 2026';

export interface Dossier {
  status: string;
  timeline: { date: string; text: string }[];
  variants: { name: string; note: string }[];
  operators: { iso3: string; note?: string }[];
  operatorsNote: string;
  gallery: { image: string; caption: string }[];
  sources: Source[];
}

export const DOSSIERS: Record<string, Dossier> = {
  'hal-tejas': {
    status: 'In service · 84 built incl. 17 prototypes (Wikipedia, 2026)',
    timeline: [
      { date: '1983', text: 'India sets up the Light Combat Aircraft programme to replace the Indian Air Force’s ageing fighter fleet.' },
      { date: '4 Jan 2001', text: 'First flight of technology demonstrator TD-1.' },
      { date: '2003', text: 'The aircraft is named Tejas — Sanskrit for “radiance”.' },
      { date: 'Dec 2013', text: 'Initial Operational Clearance.' },
      { date: '17 Jan 2015', text: 'First series aircraft handed to the Indian Air Force.' },
      { date: '2016', text: 'First Tejas squadron becomes operational.' },
      { date: 'Jan 2020', text: 'Naval prototype NP-2 makes its first arrested landing and ski-jump take-off from the carrier INS Vikramaditya.' },
      { date: '20 May 2022', text: 'Tejas Mk 1A prototype completes its first flight.' },
      { date: '28 Mar 2024', text: 'First production Mk 1A (LA 5033) flies.' },
    ],
    variants: [
      { name: 'Mk 1', note: 'Initial production fighter, built to IOC and FOC standards.' },
      { name: 'Mk 1 trainer', note: 'Two-seat conversion trainer.' },
      { name: 'Mk 1A', note: 'Improved Mk 1 with more than 40 changes, including an AESA radar and a self-protection jammer; 141 on order.' },
      { name: 'Naval prototypes', note: 'Test aircraft that proved ski-jump take-offs and arrested landings, first ashore and in 2020 on a carrier.' },
      { name: 'Mk 2 (in development)', note: 'Larger medium-weight development with canards and the GE F414 engine; first flight was expected in late 2025 or early 2026.' },
    ],
    operators: [{ iso3: 'IND', note: 'Indian Air Force' }],
    operatorsNote: 'Only India operates the Tejas. Several export bids are listed by Wikipedia as potential or failed.',
    gallery: [
      { image: 'tejas-mk1a', caption: 'Tejas Mk 1A in flight at Aero India 2025.' },
      { image: 'tejas-trainer', caption: 'Two-seat Tejas trainer at the 62nd Republic Day parade, New Delhi.' },
    ],
    sources: [wp('HAL Tejas')],
  },
  'dassault-rafale': {
    status: 'In service · 316 built (Wikipedia, 2026)',
    timeline: [
      { date: 'Jul 1985', text: 'France leaves the multinational fighter talks that later produce the Eurofighter Typhoon, to keep its fighter industry independent.' },
      { date: '4 Jul 1986', text: 'The Rafale A technology demonstrator flies.' },
      { date: '19 May 1991', text: 'First flight of the Rafale C prototype.' },
      { date: '18 May 2001', text: 'Navy squadron Flottille 12F becomes the first Rafale unit.' },
      { date: 'Jun 2004', text: 'The carrier-capable Rafale M is declared operational with the French Navy.' },
      { date: '16 Feb 2015', text: 'Egypt becomes the first export customer, ordering 24.' },
      { date: '23 Sep 2016', text: 'India signs for 36 Rafales; the first five are delivered in July 2020.' },
      { date: '28 Apr 2025', text: 'India signs for 26 Rafale M for the Indian Navy (22 single-seat, 4 two-seat).' },
    ],
    variants: [
      { name: 'Rafale C', note: 'Single-seat land-based fighter.' },
      { name: 'Rafale B', note: 'Two-seat land-based version, fully combat capable.' },
      { name: 'Rafale M', note: 'Single-seat carrier version: strengthened undercarriage, arrester hook, catapult attachment; 10,600 kg empty against the C’s 9,850 kg.' },
      { name: 'Standards F1 → F4', note: 'Capability standards added in stages: F3R (validated 2018) added the Meteor missile; F4 work began in 2019.' },
    ],
    operators: [
      { iso3: 'FRA', note: 'Air and Space Force, Navy' },
      { iso3: 'EGY' },
      { iso3: 'QAT' },
      { iso3: 'IND', note: 'Air Force; Navy on order' },
      { iso3: 'GRC' },
      { iso3: 'HRV', note: 'Ex-French aircraft' },
      { iso3: 'ARE', note: 'On order' },
      { iso3: 'IDN' },
      { iso3: 'SRB', note: 'On order' },
    ],
    operatorsNote: 'Countries listed under “Current operators” by Wikipedia; some have aircraft still on order or in delivery.',
    gallery: [
      { image: 'rafale-takeoff', caption: 'Indian Air Force Rafale RB005 on a training flight from Bordeaux-Mérignac before delivery.' },
      { image: 'rafale-landing', caption: 'An Indian Air Force Rafale landing.' },
    ],
    sources: [wp('Dassault Rafale')],
  },
  'saab-jas-39-gripen': {
    status: 'In service · about 300 built (Wikipedia, 2023)',
    timeline: [
      { date: '1979', text: 'Sweden begins studies for one aircraft able to fight (Jakt), attack (Attack) and reconnoitre (Spaning) — hence “JAS”.' },
      { date: '1980', text: 'Industrigruppen JAS is formed by Saab, Ericsson, Volvo Flygmotor and others.' },
      { date: '9 Dec 1988', text: 'First prototype, 39-1, makes a 51-minute maiden flight.' },
      { date: '9 Jun 1996', text: 'Enters service with the Swedish Air Force.' },
      { date: '2003', text: 'Upgraded C/D models begin entering service.' },
      { date: '27 May 2008', text: 'The Gripen Demo, forerunner of the E/F, flies for the first time.' },
      { date: '1 Apr 2022', text: 'Brazil receives its first two series-produced F-39E Gripens.' },
    ],
    variants: [
      { name: 'JAS 39A / B', note: 'Original single-seat fighter and two-seat trainer.' },
      { name: 'JAS 39C / D', note: 'NATO-compatible version that can be refuelled in flight; first delivered 6 Sep 2002 and the most widely exported.' },
      { name: 'JAS 39E / F', note: 'Larger redesign with a GE F414 engine, more internal fuel and an AESA radar; Brazil designates it F-39.' },
    ],
    operators: [
      { iso3: 'SWE' },
      { iso3: 'BRA', note: 'F-39E/F' },
      { iso3: 'CZE', note: 'Leased' },
      { iso3: 'HUN', note: 'Lease-and-buy' },
      { iso3: 'ZAF' },
      { iso3: 'THA' },
      { iso3: 'GBR', note: 'Empire Test Pilots’ School, training only' },
    ],
    operatorsNote: 'Countries listed under “Operators” by Wikipedia. Future operators named there are not shown.',
    gallery: [
      { image: 'gripen-takeoff', caption: 'Czech Air Force JAS 39 Gripen taking off.' },
      { image: 'gripen-canard', caption: 'The close-coupled canard foreplanes ahead of the delta wing.' },
    ],
    sources: [wp('Saab JAS 39 Gripen')],
  },
};

Object.assign(DOSSIERS, {
  'sukhoi-su-30mki': {
    status: 'In service · 272 built (as of March 2020)',
    timeline: [
      { date: '1995', text: 'Sukhoi begins designing the Su-30MKI, derived from the Su-27 and drawing on the Su-37 demonstrator and Su-30 programme.' },
      { date: '30 Nov 1996', text: 'India signs a US$1.462 billion deal for 50 Russian-built aircraft in five batches.' },
      { date: '1 Jul 1997', text: 'First flight of the Su-30MK.' },
      { date: 'Oct 2000', text: 'A memorandum of understanding is signed for licence production by HAL in India.' },
      { date: '27 Sep 2002', text: 'Introduced into Indian Air Force service.' },
      { date: '2024', text: 'The “Super Sukhoi” upgrade programme for the fleet is announced.' },
    ],
    variants: [
      { name: 'Su-30K (Su-30MKI-I)', note: 'The first 18 delivered aircraft; later returned to Russia and replaced by full Su-30MKIs.' },
      { name: 'Su-30MKI', note: 'Canard foreplanes, thrust-vectoring AL-31FP engines and mixed Russian, Indian, Israeli and French avionics.' },
      { name: 'Su-30MKM / MKA', note: 'Related export versions developed from the Su-30MKI.' },
    ],
    operators: [{ iso3: 'IND', note: 'Indian Air Force' }],
    operatorsNote: 'The Su-30MKI itself is flown by India; related versions have been exported.',
    gallery: [],
    sources: [wp('Sukhoi Su-30MKI')],
  },
  'f-16-fighting-falcon': {
    status: 'In service · 4,604 built',
    timeline: [
      { date: 'May 1971', text: 'A US Air Force prototype study group backs a Lightweight Fighter (LWF) — one of two of its proposals to be funded.' },
      { date: '20 Jan 1974', text: 'The YF-16 makes an unplanned first flight during a high-speed taxi test.' },
      { date: '2 Feb 1974', text: 'Official first flight.' },
      { date: '17 Aug 1978', text: 'Enters US Air Force service.' },
      { date: '1993–1995', text: 'General Dynamics sells its aircraft business to Lockheed, which merges into Lockheed Martin.' },
      { date: '2019', text: 'Production restarts at Greenville, South Carolina, with the Block 70/72 “Viper”.' },
    ],
    variants: [
      { name: 'F-16A / B', note: 'The original single-seat and two-seat production versions.' },
      { name: 'F-16C / D', note: 'Upgraded single- and two-seat versions, built in successive production “blocks” (such as Block 50/52).' },
      { name: 'F-16E / F (Block 60)', note: 'Developed from the Block 50/52 with an AESA radar.' },
      { name: 'Block 70 / 72 “Viper”', note: 'The current production standard.' },
    ],
    operators: [{ iso3: 'USA', note: 'US Air Force — primary user' }],
    operatorsNote: 'Wikipedia counts 25 other users besides the US Air Force; see its list of F-16 operators for each country.',
    gallery: [],
    sources: [wp('General Dynamics F-16 Fighting Falcon'), wp('List of General Dynamics F-16 Fighting Falcon operators')],
  },
  'chengdu-j-10': {
    status: 'In service · 600+ built (as of 2024)',
    timeline: [
      { date: '23 Mar 1998', text: 'First flight.' },
      { date: '2004', text: 'Enters service with the People’s Liberation Army Air Force.' },
      { date: 'Mar 2020', text: 'State media show a J-10C with the Chinese WS-10B engine; such aircraft were in service by November 2021.' },
      { date: 'Dec 2021', text: 'Pakistan announces the purchase of 25 J-10CEs, with an option for 11 more.' },
    ],
    variants: [
      { name: 'J-10A', note: 'Initial production version, powered by the Russian AL-31FN.' },
      { name: 'J-10S', note: 'Tandem-seat trainer version of the J-10A.' },
      { name: 'J-10B', note: 'Redesigned air intake and new radar development (passive and active arrays).' },
      { name: 'J-10C / J-10CE', note: 'Current version with an AESA radar; J-10CE is the export model.' },
    ],
    operators: [{ iso3: 'CHN' }, { iso3: 'PAK', note: 'J-10CE' }, { iso3: 'UZB' }],
    operatorsNote: 'Operators listed by Wikipedia. Fleet sizes are external estimates and are not shown.',
    gallery: [],
    sources: [wp('Chengdu J-10')],
  },
  'jf-17-thunder': {
    status: 'In service · more than 200 built',
    timeline: [
      { date: 'Jun 1999', text: 'Pakistan and China sign the contract to jointly develop and produce the FC-1 / Super 7, which becomes the JF-17.' },
      { date: '25 Aug 2003', text: 'First flight.' },
      { date: '12 Mar 2007', text: 'Enters Pakistan Air Force service.' },
      { date: 'Jul 2015', text: 'Myanmar orders 16 Block 2 aircraft.' },
      { date: '2017–2018', text: 'The two-seat JF-17B is developed and enters serial production in Pakistan.' },
    ],
    variants: [
      { name: 'Block 1 / Block 2', note: 'Initial versions; Block 2 (production from Dec 2013) added composites, air-to-air refuelling, an improved radar and a data link.' },
      { name: 'JF-17B', note: 'Two-seat version for conversion and lead-in fighter training.' },
      { name: 'Block 3', note: 'Current version, with the RD-93MA engine (replacing the RD-93).' },
    ],
    operators: [{ iso3: 'PAK', note: 'Primary user' }, { iso3: 'MMR' }, { iso3: 'NGA' }, { iso3: 'AZE' }],
    operatorsNote: 'Operators listed by Wikipedia. About 58% of each airframe is built in Pakistan and 42% in China.',
    gallery: [],
    sources: [wp('CAC/PAC JF-17 Thunder')],
  },
} satisfies Record<string, Dossier>);

export const dossierFor = (slug: string): Dossier | undefined => DOSSIERS[slug];

/** One row of the three-way comparison. `null` = no reliable published figure. */
export interface TrioJet {
  slug: string;
  short: string;
  variant: string;
  length: number;
  span: number;
  mtow: number;
  thrust: number;
  mach: number;
}

/**
 * Published figures from each article's specifications section. Variants differ: the comparison
 * uses the Tejas Mk 1A, the Rafale C and the Gripen C, and says so on screen.
 */
export const TRIO: TrioJet[] = [
  { slug: 'hal-tejas', short: 'Tejas', variant: 'Mk 1A', length: 13.2, span: 8.2, mtow: 13500, thrust: 85, mach: 1.8 },
  { slug: 'dassault-rafale', short: 'Rafale', variant: 'C', length: 15.27, span: 10.9, mtow: 24500, thrust: 150, mach: 1.8 },
  { slug: 'saab-jas-39-gripen', short: 'Gripen', variant: 'C', length: 14.9, span: 8.4, mtow: 14000, thrust: 80.5, mach: 2 },
];

export const TRIO_SLUGS = new Set(TRIO.map((t) => t.slug));
