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

export function countryNamePl(iso3: string | null | undefined): string {
  if (!iso3) return 'Poza granicą';
  return COUNTRY_NAMES_PL[iso3.toUpperCase()] ?? iso3;
}

export function formatInt(v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return 'brak';
  return Math.round(v).toLocaleString('pl-PL');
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
