export type Domain = 'air' | 'naval' | 'land' | 'systems';

export interface Source {
  label: string;
  url: string;
}

export interface Spec {
  label: string;
  value: string;
  /** true when the figure is an estimate or not officially published */
  estimate?: boolean;
}

export interface TechEntry {
  slug: string;
  name: string;
  domain: Domain;
  category: string;
  country: string;
  manufacturer?: string;
  /** Year used for sorting / evolution timelines */
  year: number;
  /** e.g. "First flight 15 Dec 2006" */
  milestone: string;
  image: string;
  summary: string;
  significance: string;
  specs: Spec[];
  facts?: string[];
  sources: Source[];
}

export interface DomainInfo {
  id: Domain;
  index: string;
  title: string;
  kicker: string;
  intro: string;
  image: string;
  context: string[];
  facts: string[];
  categories: string[];
  sources: Source[];
}

export interface HistoryEvent {
  date: string;
  title: string;
  text: string;
}

export interface Era {
  id: string;
  index: string;
  name: string;
  span: string;
  image: string;
  imageAlt: string;
  summary: string;
  events: HistoryEvent[];
  /** Clearly labelled interpretation, distinct from the factual events */
  interpretation: string;
  sources: Source[];
}

export interface ArticleSection {
  heading?: string;
  paragraphs: string[];
  list?: string[];
}

export interface Article {
  slug: string;
  title: string;
  dek: string;
  category: string;
  author: string;
  date: string;
  readMinutes: number;
  image: string;
  imageAlt: string;
  body: ArticleSection[];
  sources: Source[];
}

export interface CountryProfile {
  iso3: string;
  overview: string;
  air: string;
  naval: string;
  inventory: string[];
  history: string;
  /** Optional: land forces overview */
  land?: string;
  /** Optional: publicly known defence industry organisations */
  industry?: string[];
  sources: Source[];
}

export interface Figure {
  value: number;
  year: number;
}

export interface CountryData {
  iso3: string;
  name: string;
  region: string;
  income: string;
  spendUsd: Figure | null;
  spendGdp: Figure | null;
  personnel: Figure | null;
  trend: [number, number][];
}

export interface ImageAsset {
  src: string;
  srcSmall: string;
  w: number;
  h: number;
  credit: string;
  license: string;
  page: string;
  /** Self-hosted WebP variants in /public/plates (written by scripts/self-host-images.mjs) */
  local: { base: string; widths: number[]; w: number; h: number };
}
