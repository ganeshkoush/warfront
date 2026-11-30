import type { Source } from '@/lib/types';

export const wp = (title: string): Source => ({
  label: `Wikipedia — ${title}`,
  url: `https://en.wikipedia.org/wiki/${encodeURI(title.replace(/ /g, '_'))}`,
});

export const SRC = {
  sipri: { label: 'SIPRI Military Expenditure Database', url: 'https://www.sipri.org/databases/milex' },
  wbSpend: { label: 'World Bank WDI — Military expenditure (current US$), MS.MIL.XPND.CD', url: 'https://data.worldbank.org/indicator/MS.MIL.XPND.CD' },
  wbGdp: { label: 'World Bank WDI — Military expenditure (% of GDP), MS.MIL.XPND.GD.ZS', url: 'https://data.worldbank.org/indicator/MS.MIL.XPND.GD.ZS' },
  wbPers: { label: 'World Bank WDI — Armed forces personnel, total, MS.MIL.TOTL.P1', url: 'https://data.worldbank.org/indicator/MS.MIL.TOTL.P1' },
  iiss: { label: 'IISS — The Military Balance', url: 'https://www.iiss.org/publications/the-military-balance/' },
  usafFacts: { label: 'U.S. Air Force — Fact Sheets', url: 'https://www.af.mil/About-Us/Fact-Sheets/' },
  navyFacts: { label: 'U.S. Navy — Fact Files', url: 'https://www.navy.mil/Resources/Fact-Files/' },
  gps: { label: 'GPS.gov — Space Segment', url: 'https://www.gps.gov/systems/gps/space/' },
  commons: { label: 'Wikimedia Commons', url: 'https://commons.wikimedia.org/' },
} satisfies Record<string, Source>;
