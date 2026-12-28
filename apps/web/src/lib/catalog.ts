export type Language = 'ar' | 'fr';

/** The six service areas, in the order used everywhere (cards, search, sign-up). */
export const services: Record<Language, readonly string[]> = {
  ar: ['خدمات صحية', 'شبه طبية', 'علاج طبيعي', 'إعادة التأهيل', 'رعاية ومرافقة', 'مساعدة شخصية'],
  fr: ['Soins de santé', 'Paramédical', 'Kinésithérapie', 'Rééducation', 'Accompagnement', 'Aide personnelle'],
};

/** Index of "Rééducation" in `services`: picking it shows the list below. */
export const REEDUCATION = 3;

export const reeducationTypes: readonly { id: string; fr: string; ar: string }[] = [
  { id: 'fonctionnelle', fr: 'Rééducation fonctionnelle', ar: 'إعادة التأهيل الوظيفي' },
  { id: 'orthophonie', fr: 'Orthophonie', ar: 'تقويم النطق' },
  { id: 'ergotherapie', fr: 'Ergothérapie', ar: 'العلاج الوظيفي (إرغوثيرابي)' },
  { id: 'psychomotricite', fr: 'Psychomotricité', ar: 'العلاج النفسي الحركي' },
  { id: 'orthoptie', fr: 'Orthoptie', ar: 'تقويم البصر' },
  { id: 'neurologique', fr: 'Rééducation neurologique (après AVC)', ar: 'إعادة التأهيل العصبي (بعد جلطة)' },
  { id: 'respiratoire', fr: 'Rééducation respiratoire', ar: 'إعادة التأهيل التنفّسي' },
  { id: 'cardiaque', fr: 'Rééducation cardiaque', ar: 'إعادة التأهيل القلبي' },
  { id: 'perineale', fr: 'Rééducation périnéale', ar: 'إعادة تأهيل عضلات الحوض' },
  { id: 'post-operatoire', fr: 'Rééducation post-opératoire', ar: 'إعادة التأهيل بعد العملية' },
  { id: 'pediatrique', fr: 'Rééducation pédiatrique', ar: 'إعادة تأهيل الأطفال' },
];

export const governorates: readonly { id: string; fr: string; ar: string }[] = [
  ['Tunis', 'تونس'], ['Ariana', 'أريانة'], ['Ben Arous', 'بن عروس'], ['Manouba', 'منوبة'],
  ['Nabeul', 'نابل'], ['Zaghouan', 'زغوان'], ['Bizerte', 'بنزرت'], ['Béja', 'باجة'],
  ['Jendouba', 'جندوبة'], ['Le Kef', 'الكاف'], ['Siliana', 'سليانة'], ['Sousse', 'سوسة'],
  ['Monastir', 'المنستير'], ['Mahdia', 'المهدية'], ['Sfax', 'صفاقس'], ['Kairouan', 'القيروان'],
  ['Kasserine', 'القصرين'], ['Sidi Bouzid', 'سيدي بوزيد'], ['Gabès', 'قابس'], ['Médenine', 'مدنين'],
  ['Tataouine', 'تطاوين'], ['Gafsa', 'قفصة'], ['Tozeur', 'توزر'], ['Kébili', 'قبلي'],
].map(([fr, ar]) => ({ id: fr, fr, ar }));

export type AccountType = 'patient' | 'professional';

export const spokenLanguages: readonly { id: string; fr: string; ar: string }[] = [
  { id: 'ar', fr: 'Arabe', ar: 'العربية' },
  { id: 'fr', fr: 'Français', ar: 'الفرنسية' },
  { id: 'en', fr: 'Anglais', ar: 'الإنجليزية' },
  { id: 'it', fr: 'Italien', ar: 'الإيطالية' },
  { id: 'de', fr: 'Allemand', ar: 'الألمانية' },
  { id: 'es', fr: 'Espagnol', ar: 'الإسبانية' },
  { id: 'tsl', fr: 'Langue des signes tunisienne', ar: 'لغة الإشارة التونسية' },
];

export type DocumentKind = 'diploma' | 'licence' | 'identity' | 'references';

/** Documents to upload before verification, by index in `services` (issue #14). */
const regulated: readonly DocumentKind[] = ['diploma', 'licence'];
const homeHelp: readonly DocumentKind[] = ['identity', 'references'];
export const requiredDocuments: readonly (readonly DocumentKind[])[] = [regulated, regulated, regulated, regulated, homeHelp, homeHelp];

export const documentNames: Record<Language, Record<DocumentKind, string>> = {
  ar: { diploma: 'الشهادة', licence: 'الترخيص ولا التسجيل في العمادة', identity: 'بطاقة التعريف', references: 'المراجع' },
  fr: { diploma: 'Diplôme', licence: 'Autorisation d’exercer ou inscription à l’Ordre', identity: 'Pièce d’identité', references: 'Références' },
};

/** "diploma-2" → "Diplôme 2" */
export function documentLabel(name: string, language: Language) {
  const [kind, number] = name.split('-');
  return `${documentNames[language][kind as DocumentKind]} ${number}`;
}

export type ReportReason = 'wrong_info' | 'impersonation' | 'behaviour' | 'other';

/** Why someone reports a professional's profile. Same ids as REASONS in functions/src/reports.ts. */
export const reportReasons: Record<Language, Record<ReportReason, string>> = {
  ar: { wrong_info: 'المعلومات غالطة', impersonation: 'موش هو المهني اللي يقول عليه', behaviour: 'تصرّف موش لائق ولا خطير', other: 'مشكل آخر' },
  fr: { wrong_info: 'Les informations sont fausses', impersonation: 'Cette personne n’est pas le professionnel indiqué', behaviour: 'Comportement déplacé ou dangereux', other: 'Autre problème' },
};
