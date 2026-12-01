import { wp } from './sources';
import type { Source } from '@/lib/types';

/**
 * Major arms-control treaties: dates, party counts and status as given in each treaty's Wikipedia
 * infobox and lead (read 1 Dec 2026). Party counts change as states join; the year read is shown.
 */
export type TreatyGroup = 'Nuclear testing' | 'Non-proliferation' | 'US–Soviet / Russian' | 'Other weapons';

export interface Treaty {
  slug: string;
  name: string;
  short: string;
  group: TreatyGroup;
  signed: string; // display date
  signedYear: number;
  inForce: string | null;
  /** year it ended (withdrawal / expiry); null = still in force or never in force */
  endYear: number | null;
  status: 'In force' | 'Not in force' | 'Ended';
  statusNote: string;
  parties: string;
  what: string;
  source: Source;
}

export const TREATIES_READ = '1 Dec 2026';

export const TREATIES: Treaty[] = [
  { slug: 'ptbt', name: 'Partial Test Ban Treaty', short: 'PTBT', group: 'Nuclear testing', signed: '5 Aug 1963', signedYear: 1963, inForce: '10 Oct 1963', endYear: null, status: 'In force', statusNote: 'In force', parties: '126 parties, plus 10 signed but not ratified', what: 'Bans nuclear test explosions in the atmosphere, in outer space and under water — leaving only underground tests.', source: wp('Partial Nuclear Test Ban Treaty') },
  { slug: 'ost', name: 'Outer Space Treaty', short: 'OST', group: 'Other weapons', signed: '27 Jan 1967', signedYear: 1967, inForce: '10 Oct 1967', endYear: null, status: 'In force', statusNote: 'In force', parties: '118 parties', what: 'Forbids placing nuclear weapons or other weapons of mass destruction in orbit or on celestial bodies, and claims of sovereignty over them.', source: wp('Outer Space Treaty') },
  { slug: 'npt', name: 'Non-Proliferation Treaty', short: 'NPT', group: 'Non-proliferation', signed: '1 Jul 1968', signedYear: 1968, inForce: '5 Mar 1970', endYear: null, status: 'In force', statusNote: 'In force · non-parties: India, Israel, Pakistan, South Sudan · North Korea announced its withdrawal in 2003', parties: '191 parties (UN count)', what: 'States without nuclear weapons undertake not to acquire them; the five recognised nuclear-weapon states undertake to pursue disarmament; all may use nuclear energy peacefully under safeguards.', source: wp('Treaty on the Non-Proliferation of Nuclear Weapons') },
  { slug: 'bwc', name: 'Biological Weapons Convention', short: 'BWC', group: 'Other weapons', signed: '10 Apr 1972', signedYear: 1972, inForce: '26 Mar 1975', endYear: null, status: 'In force', statusNote: 'In force', parties: '189 parties', what: 'Bans the development, production and stockpiling of biological and toxin weapons — the first treaty to outlaw a whole category of weapons.', source: wp('Biological Weapons Convention') },
  { slug: 'abm', name: 'Anti-Ballistic Missile Treaty', short: 'ABM', group: 'US–Soviet / Russian', signed: '26 May 1972', signedYear: 1972, inForce: '1972', endYear: 2002, status: 'Ended', statusNote: 'Ended June 2002 after US withdrawal (notice given 13 Dec 2001)', parties: 'United States and Soviet Union (later Russia)', what: 'Limited each side’s missile-defence systems, on the reasoning that vulnerability on both sides kept deterrence stable.', source: wp('Anti-Ballistic Missile Treaty') },
  { slug: 'inf', name: 'Intermediate-Range Nuclear Forces Treaty', short: 'INF', group: 'US–Soviet / Russian', signed: '8 Dec 1987', signedYear: 1987, inForce: '1 Jun 1988', endYear: 2019, status: 'Ended', statusNote: 'US withdrew 2 Aug 2019; Russia said on 4 Aug 2025 it would no longer abide by it', parties: 'United States and Soviet Union (later Russia)', what: 'Eliminated an entire class of ground-launched missiles with ranges of 500–5,500 km, verified by on-site inspections.', source: wp('Intermediate-Range Nuclear Forces Treaty') },
  { slug: 'start1', name: 'START I', short: 'START I', group: 'US–Soviet / Russian', signed: '31 Jul 1991', signedYear: 1991, inForce: '5 Dec 1994', endYear: 2009, status: 'Ended', statusNote: 'Expired 5 Dec 2009', parties: 'United States and Soviet Union (succeeded by Russia, Belarus, Kazakhstan, Ukraine)', what: 'The first treaty to cut, not just cap, strategic nuclear arsenals, with extensive verification.', source: wp('START I') },
  { slug: 'cwc', name: 'Chemical Weapons Convention', short: 'CWC', group: 'Other weapons', signed: '13 Jan 1993', signedYear: 1993, inForce: '29 Apr 1997', endYear: null, status: 'In force', statusNote: 'In force · UN members not party: Egypt, Israel, North Korea, South Sudan', parties: '193 parties', what: 'Bans chemical weapons and requires declared stockpiles to be destroyed under international inspection.', source: wp('Chemical Weapons Convention') },
  { slug: 'ctbt', name: 'Comprehensive Nuclear-Test-Ban Treaty', short: 'CTBT', group: 'Nuclear testing', signed: '24 Sep 1996', signedYear: 1996, inForce: null, endYear: null, status: 'Not in force', statusNote: 'Not in force: of the 44 “Annex 2” states needed, China, Egypt, Iran, Israel, Russia and the United States have signed but not ratified; India, Pakistan and North Korea have not signed', parties: '188 signatories', what: 'Would ban all nuclear test explosions anywhere. Its monitoring network already operates.', source: wp('Comprehensive Nuclear-Test-Ban Treaty') },
  { slug: 'ottawa', name: 'Ottawa Treaty (mine ban)', short: 'Ottawa', group: 'Other weapons', signed: '3 Dec 1997', signedYear: 1997, inForce: '1 Mar 1999', endYear: null, status: 'In force', statusNote: 'In force', parties: '162 parties', what: 'Bans anti-personnel landmines and requires stockpile destruction and mine clearance.', source: wp('Ottawa Treaty') },
  { slug: 'ccm', name: 'Convention on Cluster Munitions', short: 'CCM', group: 'Other weapons', signed: '3 Dec 2008', signedYear: 2008, inForce: '1 Aug 2010', endYear: null, status: 'In force', statusNote: 'In force', parties: '112 parties', what: 'Bans the use, production and transfer of cluster munitions and requires help for affected communities.', source: wp('Convention on Cluster Munitions') },
  { slug: 'newstart', name: 'New START', short: 'New START', group: 'US–Soviet / Russian', signed: '8 Apr 2010', signedYear: 2010, inForce: '5 Feb 2011', endYear: 2026, status: 'Ended', statusNote: 'Russia suspended participation 21 Feb 2023; the treaty expired 5 Feb 2026', parties: 'United States and Russia', what: 'Capped deployed strategic warheads and launchers on each side, with data exchanges and inspections.', source: wp('New START') },
  { slug: 'att', name: 'Arms Trade Treaty', short: 'ATT', group: 'Other weapons', signed: '3 Jun 2013', signedYear: 2013, inForce: '24 Dec 2014', endYear: null, status: 'In force', statusNote: 'In force', parties: '116 parties, 130 signatories', what: 'Sets common standards for international transfers of conventional arms, to keep them from fuelling atrocities.', source: wp('Arms Trade Treaty') },
  { slug: 'tpnw', name: 'Treaty on the Prohibition of Nuclear Weapons', short: 'TPNW', group: 'Non-proliferation', signed: '20 Sep 2017', signedYear: 2017, inForce: '22 Jan 2021', endYear: null, status: 'In force', statusNote: 'In force · no nuclear-armed state has joined', parties: '75 parties, 96 signatories', what: 'Bans nuclear weapons outright for its parties: developing, testing, possessing, using or threatening to use them.', source: wp('Treaty on the Prohibition of Nuclear Weapons') },
];

/** NPT and CTBT status of the nine nuclear-armed states (FAS list), from the same articles. */
export const NUCLEAR_STATES_TREATIES: { iso3: string; npt: string; ctbt: string }[] = [
  { iso3: 'USA', npt: 'Party (nuclear-weapon state)', ctbt: 'Signed, not ratified' },
  { iso3: 'RUS', npt: 'Party (nuclear-weapon state)', ctbt: 'Signed, not ratified' },
  { iso3: 'GBR', npt: 'Party (nuclear-weapon state)', ctbt: 'Ratified' },
  { iso3: 'FRA', npt: 'Party (nuclear-weapon state)', ctbt: 'Ratified' },
  { iso3: 'CHN', npt: 'Party (nuclear-weapon state)', ctbt: 'Signed, not ratified' },
  { iso3: 'IND', npt: 'Never joined', ctbt: 'Not signed' },
  { iso3: 'PAK', npt: 'Never joined', ctbt: 'Not signed' },
  { iso3: 'ISR', npt: 'Never joined', ctbt: 'Signed, not ratified' },
  { iso3: 'PRK', npt: 'Announced withdrawal (2003); status disputed', ctbt: 'Not signed' },
];

export const TREATY_GROUP_COLOR: Record<TreatyGroup, string> = {
  'Nuclear testing': '#3987e5',
  'Non-proliferation': '#d95926',
  'US–Soviet / Russian': '#199e70',
  'Other weapons': '#c98500',
};
