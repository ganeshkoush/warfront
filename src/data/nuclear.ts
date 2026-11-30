/**
 * Estimated nuclear warhead inventories — Federation of American Scientists (FAS),
 * "Status of World Nuclear Forces, 2026" (estimates as of the beginning of 2026).
 *
 * Transcribed by hand from https://fas.org/initiative/status-world-nuclear-forces/ (accessed
 * 30 Nov 2026). FAS publishes no machine-readable file, so the figures live here with the source
 * and date beside them. Numbers are facts reported by FAS and are cited, not reused text. Every
 * figure is an ESTIMATE: national stockpiles are closely held secrets, and FAS states that several
 * countries' figures are highly uncertain. To update: re-read the page and edit this file.
 */
export interface NuclearRow {
  iso3: string;
  name: string;
  deployedStrategic: number;
  /** null where FAS shows "n.a." */
  deployedNonstrategic: number | null;
  reserve: number;
  stockpile: number;
  totalInventory: number;
  /** FAS footnote, summarised */
  note?: string;
  /** FAS describes the estimate as highly uncertain */
  highlyUncertain?: boolean;
}

export const NUCLEAR_SOURCE = {
  title: 'Status of World Nuclear Forces, 2026',
  publisher: 'Federation of American Scientists',
  authors: 'Hans M. Kristensen, Matt Korda, Eliana Johns and Mackenzie Knight-Boyle',
  url: 'https://fas.org/initiative/status-world-nuclear-forces/',
  asOf: 'beginning of 2026',
  /** the page's byline date — it conflicts with the 2026 labels, which the page does not explain */
  bylineDate: '26 Mar 2025',
  accessed: '2026-11-30',
  licence: 'Figures cited as facts with attribution (FAS text and charts are not reproduced)',
  caveat: 'National stockpiles are closely held secrets; all figures are FAS estimates, and FAS notes they may change as estimates are updated.',
};

export const NUCLEAR: NuclearRow[] = [
  { iso3: 'RUS', name: 'Russia', deployedStrategic: 1796, deployedNonstrategic: 0, reserve: 2604, stockpile: 4400, totalInventory: 5420, note: 'Total includes about 1,020 retired warheads awaiting dismantlement; nonstrategic warheads are reported to be in central storage.' },
  { iso3: 'USA', name: 'United States', deployedStrategic: 1670, deployedNonstrategic: 100, reserve: 1930, stockpile: 3700, totalInventory: 5042, note: 'Total includes about 1,342 retired warheads awaiting dismantlement; about 100 bombs are deployed in Europe.' },
  { iso3: 'FRA', name: 'France', deployedStrategic: 280, deployedNonstrategic: null, reserve: 10, stockpile: 290, totalInventory: 370, note: 'France announced in early 2026 that it will no longer disclose figures.' },
  { iso3: 'CHN', name: 'China', deployedStrategic: 34, deployedNonstrategic: null, reserve: 586, stockpile: 620, totalInventory: 620, note: 'FAS describes the stockpile as increasing.' },
  { iso3: 'GBR', name: 'United Kingdom', deployedStrategic: 120, deployedNonstrategic: null, reserve: 105, stockpile: 225, totalInventory: 225, note: 'Stockpile ceiling announced in 2021: no more than 260 warheads.' },
  { iso3: 'ISR', name: 'Israel', deployedStrategic: 0, deployedNonstrategic: null, reserve: 90, stockpile: 90, totalInventory: 90, note: 'FAS estimates enough plutonium for 100–200 warheads, but a stockpile of about 90.' },
  { iso3: 'PAK', name: 'Pakistan', deployedStrategic: 0, deployedNonstrategic: null, reserve: 170, stockpile: 170, totalInventory: 170, highlyUncertain: true, note: 'None are thought to be mated with missiles.' },
  { iso3: 'IND', name: 'India', deployedStrategic: 0, deployedNonstrategic: null, reserve: 178, stockpile: 190, totalInventory: 190, highlyUncertain: true, note: 'Nearly all warheads are believed to be in central storage.' },
  { iso3: 'PRK', name: 'North Korea', deployedStrategic: 0, deployedNonstrategic: null, reserve: 60, stockpile: 60, totalInventory: 60, note: 'FAS says the number is almost certainly increasing.' },
];

/** World totals as published — the page gives two different totals, so both are kept. */
export const NUCLEAR_WORLD = {
  table: { deployedStrategic: 3912, deployedNonstrategic: 100, reserve: 5733, stockpile: 9745, totalInventory: 12187 },
  textTotal: 12321,
  peak: { year: 1986, total: 70300 },
  note: 'The FAS table totals about 12,187 warheads, while the text of the same page gives about 12,321 for the beginning of 2026; FAS notes that numbers may not add up because of rounding and uncertainty.',
};

export const nuclearFor = (iso3: string) => NUCLEAR.find((n) => n.iso3 === iso3) ?? null;
