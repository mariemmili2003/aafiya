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
