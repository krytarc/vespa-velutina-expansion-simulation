import type { Lang } from '../i18n/translations';

export const COUNTRY_NAMES_PL: Record<string, string> = {
  ALA: 'Wyspy Alandzkie',
  ALB: 'Albania',
  AND: 'Andora',
  ARM: 'Armenia',
  AUT: 'Austria',
  AZE: 'Azerbejdżan',
  BEL: 'Belgia',
  BGR: 'Bułgaria',
  BIH: 'Bośnia i Hercegowina',
  BLR: 'Białoruś',
  CHE: 'Szwajcaria',
  CYP: 'Cypr',
  CZE: 'Czechy',
  DEU: 'Niemcy',
  DNK: 'Dania',
  ESP: 'Hiszpania',
  EST: 'Estonia',
  FIN: 'Finlandia',
  FRA: 'Francja',
  FRO: 'Wyspy Owcze',
  GBR: 'Wielka Brytania',
  GEO: 'Gruzja',
  GGY: 'Guernsey',
  GIB: 'Gibraltar',
  GRC: 'Grecja',
  HRV: 'Chorwacja',
  HUN: 'Węgry',
  IMN: 'Wyspa Man',
  IRL: 'Irlandia',
  ISL: 'Islandia',
  ITA: 'Włochy',
  JEY: 'Jersey',
  KAZ: 'Kazachstan',
  KOS: 'Kosowo',
  LIE: 'Liechtenstein',
  LTU: 'Litwa',
  LUX: 'Luksemburg',
  LVA: 'Łotwa',
  MCO: 'Monako',
  MDA: 'Mołdawia',
  MKD: 'Macedonia Płn.',
  MLT: 'Malta',
  MNE: 'Czarnogóra',
  NLD: 'Holandia',
  NOR: 'Norwegia',
  POL: 'Polska',
  PRT: 'Portugalia',
  ROU: 'Rumunia',
  RUS: 'Rosja',
  SJM: 'Svalbard',
  SMR: 'San Marino',
  SRB: 'Serbia',
  SVK: 'Słowacja',
  SVN: 'Słowenia',
  SWE: 'Szwecja',
  TUR: 'Turcja',
  UKR: 'Ukraina',
  XKX: 'Kosowo',
};

export const COUNTRY_NAMES_EN: Record<string, string> = {
  ALA: 'Åland Islands',
  ALB: 'Albania',
  AND: 'Andorra',
  ARM: 'Armenia',
  AUT: 'Austria',
  AZE: 'Azerbaijan',
  BEL: 'Belgium',
  BGR: 'Bulgaria',
  BIH: 'Bosnia and Herzegovina',
  BLR: 'Belarus',
  CHE: 'Switzerland',
  CYP: 'Cyprus',
  CZE: 'Czechia',
  DEU: 'Germany',
  DNK: 'Denmark',
  ESP: 'Spain',
  EST: 'Estonia',
  FIN: 'Finland',
  FRA: 'France',
  FRO: 'Faroe Islands',
  GBR: 'United Kingdom',
  GEO: 'Georgia',
  GGY: 'Guernsey',
  GIB: 'Gibraltar',
  GRC: 'Greece',
  HRV: 'Croatia',
  HUN: 'Hungary',
  IMN: 'Isle of Man',
  IRL: 'Ireland',
  ISL: 'Iceland',
  ITA: 'Italy',
  JEY: 'Jersey',
  KAZ: 'Kazakhstan',
  KOS: 'Kosovo',
  LIE: 'Liechtenstein',
  LTU: 'Lithuania',
  LUX: 'Luxembourg',
  LVA: 'Latvia',
  MCO: 'Monaco',
  MDA: 'Moldova',
  MKD: 'North Macedonia',
  MLT: 'Malta',
  MNE: 'Montenegro',
  NLD: 'Netherlands',
  NOR: 'Norway',
  POL: 'Poland',
  PRT: 'Portugal',
  ROU: 'Romania',
  RUS: 'Russia',
  SJM: 'Svalbard',
  SMR: 'San Marino',
  SRB: 'Serbia',
  SVK: 'Slovakia',
  SVN: 'Slovenia',
  SWE: 'Sweden',
  TUR: 'Türkiye',
  UKR: 'Ukraine',
  XKX: 'Kosovo',
};

export function countryName(iso3: string | null | undefined, lang: Lang = 'en'): string {
  if (!iso3) return lang === 'pl' ? 'Poza granicą' : 'Outside border';
  const map = lang === 'pl' ? COUNTRY_NAMES_PL : COUNTRY_NAMES_EN;
  return map[iso3.toUpperCase()] ?? iso3;
}

export function countryNamePl(iso3: string | null | undefined): string {
  return countryName(iso3, 'pl');
}

export function formatInt(v: number | null | undefined, lang: Lang = 'en'): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return lang === 'pl' ? 'brak' : 'N/A';
  return Math.round(v).toLocaleString(lang === 'pl' ? 'pl-PL' : 'en-US');
}

export function formatCompact(v: number): string {
  if (Math.abs(v) >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (Math.abs(v) >= 1_000) return `${(v / 1_000).toFixed(1)}k`;
  if (Number.isInteger(v)) return String(v);
  return v.toFixed(1);
}

export function slugifyFilename(input: string): string {
  return (
    input
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '') || 'vespa_export'
  );
}
