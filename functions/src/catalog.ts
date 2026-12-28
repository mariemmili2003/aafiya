/**
 * Governorate ids accepted by the API. Same ids as `governorates` in
 * apps/web/src/lib/catalog.ts (a test checks that the two lists match).
 */
export const governorateIds: readonly string[] = [
  'Tunis', 'Ariana', 'Ben Arous', 'Manouba', 'Nabeul', 'Zaghouan', 'Bizerte', 'Béja',
  'Jendouba', 'Le Kef', 'Siliana', 'Sousse', 'Monastir', 'Mahdia', 'Sfax', 'Kairouan',
  'Kasserine', 'Sidi Bouzid', 'Gabès', 'Médenine', 'Tataouine', 'Gafsa', 'Tozeur', 'Kébili',
];

export const isGovernorate = (value: unknown): value is string =>
  typeof value === 'string' && governorateIds.includes(value);

/** Languages a professional can say they speak. Same ids as `spokenLanguages` in the web catalog. */
export const spokenLanguageIds: readonly string[] = ['ar', 'fr', 'en', 'it', 'de', 'es', 'tsl'];

/**
 * Documents each service must upload before verification, by index in `services`
 * (issue #14). Same as `requiredDocuments` in the web catalog.
 * No criminal records: Tunisian law 2004-63 (art. 13) forbids processing them.
 */
const REGULATED = ['diploma', 'licence'];
const HOME_HELP = ['identity', 'references'];
export const requiredDocuments: readonly (readonly string[])[] = [
  REGULATED, // Soins de santé
  REGULATED, // Paramédical
  REGULATED, // Kinésithérapie
  REGULATED, // Rééducation, every type
  HOME_HELP, // Accompagnement
  HOME_HELP, // Aide personnelle
];

/** Index of "Rééducation": the only service with types. Same as in the web catalog. */
export const REEDUCATION = 3;

/** Types of rééducation families can filter by. Same ids as `reeducationTypes` in the web catalog. */
export const reeducationTypeIds: readonly string[] = [
  'fonctionnelle', 'orthophonie', 'ergotherapie', 'psychomotricite', 'orthoptie', 'neurologique',
  'respiratoire', 'cardiaque', 'perineale', 'post-operatoire', 'pediatrique',
];
