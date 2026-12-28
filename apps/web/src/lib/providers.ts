import { type Language, governorates, reeducationTypes, services } from './catalog';

/** A professional in the search results. */
export type ProviderSummary = {
  id: string; displayName: string; specialty: number; subSpecialty: string | null;
  governorate: string; bio: string; languages: string[]; area: string;
};

/** The public profile page also shows the numbers the professional chose to publish. */
export type Provider = ProviderSummary & { phone: string | null; whatsapp: string | null };

/** `enabled` is false while an admin keeps the search off. */
export type SearchPage = { enabled: boolean; providers: ProviderSummary[]; cursor: string | null };

/** "Rééducation — Orthophonie" */
export function specialtyLabel({ specialty, subSpecialty }: Pick<ProviderSummary, 'specialty' | 'subSpecialty'>, language: Language) {
  const type = reeducationTypes.find(({ id }) => id === subSpecialty)?.[language];
  return services[language][specialty] + (type ? ` — ${type}` : '');
}

export const governorateLabel = (id: string, language: Language) => governorates.find(g => g.id === id)?.[language] ?? id;
