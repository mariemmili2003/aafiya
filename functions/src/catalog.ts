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
