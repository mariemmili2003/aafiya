import type { MouseEvent, ReactNode } from 'react';
import { ArrowLeft, ArrowRight, FileText, TriangleAlert } from 'lucide-react';

import './privacy-policy.css';

type Language = 'ar' | 'fr';
type Section = { title: string; body: ReactNode[] };

// DRAFT — must be reviewed by a lawyer before the waitlist goes live.
// Only describe what the code actually does (see functions/src/api.ts, POST /api/waitlist).
const copy: Record<Language, { kicker: string; title: string; draft: string; updated: string; intro: string; back: string; sections: Section[] }> = {
  ar: {
    kicker: 'الخصوصية',
    title: 'سياسة الخصوصية',
    draft: 'مشروع سياسة — لازم يتراجع قانونياً قبل ما يتنشر رسمياً.',
    updated: 'آخر تحديث: ديسمبر 2026 (مشروع)',
    intro: 'الصفحة هذي تشرح شنوّة المعطيات اللي تجمعها Afiya، علاش، وكيفاش تنجّم تتحكّم فيها. حكينا بالواضح وبلاش تعقيد.',
    back: 'رجوع للصفحة الرئيسية',
    sections: [
      { title: 'شكون إحنا', body: [
        'Afiya منصّة مازالت في طور التطوير في تونس، تعاون العايلات باش يلقاو خدمات الصحة والرعاية.',
        'التواصل: المعلومات الرسمية باش تتنشر قريب.',
      ] },
      { title: 'شنوّة نجمعو', body: [
        'نجمعو كان المعلومات اللي تكتبها بيدك كي تعمل حساب:',
        <ul key="list">
          <li>نوع الحساب: مريض / عايلة ولا مهني صحّة؛</li>
          <li>الاسم واللقب والإيميل؛</li>
          <li>كلمة السر (Firebase Authentication يحفظها مشفّرة، وحتى حدّ في Afiya ما يشوفها)؛</li>
          <li>للمهنيين: الاختصاص والولاية؛</li>
          <li>تاريخ إنشاء الحساب.</li>
        </ul>,
        'الدفتر، جدول الدواء وقائمة الموعد يخدمو كامل في المتصفّح متاعك: ما يتبعث منهم حتى شي لينا.',
        'ما نستعملوش كوكيز للتتبّع ولا للإشهار.',
      ] },
      { title: 'علاش نجمعوها', body: [
        'باش نخدمو حسابك، نتثبّتو من المهنيين، ونعلموك كي يتوفّرو مهنيين في ولايتك. ما نبيعو حتى معلومة، وما نعطيوهاش لحتى طرف آخر باش يبعثلك إشهار.',
      ] },
      { title: 'الأساس القانوني', body: [
        'موافقتك: تعطيها كي تعلّم على الخانة قبل ما تعمل الحساب، وتنجّم تسحبها وقتلي تحبّ بفسخ حسابك.',
      ] },
      { title: 'وين تتحفظ', body: [
        'المعطيات تتحفظ في Google Firebase (Cloud Firestore)، على سرفورات Google Cloud.',
      ] },
      { title: 'قدّاش من وقت', body: [
        'طول ما حسابك موجود. كي تطلب الفسخ، نفسخو المعطيات متاعك.',
      ] },
      { title: 'حقوقك', body: [
        'عندك الحق تطّلع على المعطيات متاعك، تصلّحها، تفسخها، وتسحب موافقتك.',
        'الحقوق هذي يضمنها القانون الأساسي عدد 63 لسنة 2004 المؤرّخ في 27 جويلية 2004 المتعلّق بحماية المعطيات الشخصية. وتنجّم زادة تتّصل بالهيئة الوطنية لحماية المعطيات الشخصية (INPDP).',
      ] },
      { title: 'كيفاش تستعمل حقوقك', body: [
        'وسيلة التواصل الرسمية باش تتنشر قريب في الصفحة هذي.',
      ] },
      { title: 'الحماية', body: [
        'المعطيات تتبعث مشفّرة (HTTPS). كل واحد ما يشوف كان الحساب متاعو، وكان المسؤولين المرخّص لهم يطّلعو على الحسابات.',
      ] },
      { title: 'التغييرات في السياسة هذي', body: [
        'كان بدّلنا السياسة هذي، باش نحدّثو التاريخ اللي لوطة ونبيّنو شنوّة تبدّل. كان التغيير مهمّ، باش نطلبو موافقتك من جديد.',
      ] },
    ],
  },
  fr: {
    kicker: 'Confidentialité',
    title: 'Politique de confidentialité',
    draft: 'Projet de politique — à valider juridiquement avant la mise en ligne.',
    updated: 'Dernière mise à jour : décembre 2026 (projet)',
    intro: 'Cette page explique quelles données Afiya recueille, pourquoi, et comment vous gardez la main dessus — simplement et sans jargon.',
    back: 'Retour à l’accueil',
    sections: [
      { title: 'Qui sommes-nous', body: [
        'Afiya est une plateforme en développement en Tunisie, qui aide les familles à trouver des services de santé et de soins.',
        'Contact : coordonnées officielles à venir.',
      ] },
      { title: 'Ce que nous recueillons', body: [
        'Uniquement ce que vous saisissez en créant votre compte :',
        <ul key="list">
          <li>le type de compte : patient / famille, ou professionnel de santé ;</li>
          <li>vos nom, prénom et e-mail ;</li>
          <li>votre mot de passe (conservé chiffré par Firebase Authentication : personne chez Afiya ne peut le lire) ;</li>
          <li>pour les professionnels : spécialité et gouvernorat ;</li>
          <li>la date de création du compte.</li>
        </ul>,
        'Le carnet, le planning des médicaments et la liste de rendez-vous fonctionnent entièrement dans votre navigateur : rien ne nous est transmis.',
        'Nous n’utilisons aucun cookie de suivi ou publicitaire.',
      ] },
      { title: 'Pourquoi', body: [
        'Pour faire fonctionner votre compte, vérifier les professionnels et vous prévenir quand des professionnels arrivent dans votre gouvernorat. Nous ne vendons aucune donnée et ne la confions à aucun tiers à des fins de prospection.',
      ] },
      { title: 'Base légale', body: [
        'Votre consentement, donné en cochant la case à la création du compte. Vous pouvez le retirer à tout moment en supprimant votre compte.',
      ] },
      { title: 'Où sont-elles conservées', body: [
        'Dans Google Firebase (Cloud Firestore), sur des serveurs de Google Cloud.',
      ] },
      { title: 'Combien de temps', body: [
        'Tant que votre compte existe. Lorsque vous demandez sa suppression, vos données sont effacées.',
      ] },
      { title: 'Vos droits', body: [
        'Vous disposez d’un droit d’accès, de rectification et de suppression de vos données, ainsi que du droit de retirer votre consentement.',
        'Ces droits sont prévus par la loi organique n° 2004-63 du 27 juillet 2004 portant sur la protection des données à caractère personnel. Vous pouvez aussi saisir l’Instance nationale de protection des données personnelles (INPDP).',
      ] },
      { title: 'Comment les exercer', body: [
        'Un moyen de contact officiel sera publié sur cette page.',
      ] },
      { title: 'Sécurité', body: [
        'Les données sont transmises de façon chiffrée (HTTPS). Chaque personne ne voit que son propre compte ; seules les personnes habilitées de l’équipe peuvent consulter les comptes.',
      ] },
      { title: 'Modifications de cette politique', body: [
        'Si cette politique change, nous mettrons à jour la date ci-dessous et indiquerons ce qui a changé. En cas de changement important, nous vous redemanderons votre accord.',
      ] },
    ],
  },
};

type Props = { language: Language; onNavigateHome: () => void };

export function PrivacyPolicy({ language, onNavigateHome }: Props) {
  const t = copy[language];
  const Back = language === 'ar' ? ArrowRight : ArrowLeft;
  const goHome = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    onNavigateHome();
  };

  return (
    <div className="privacy-page" data-testid="page-privacy">
      <div className="container privacy-container">
        <a href="/" className="privacy-back" onClick={goHome} data-testid="link-privacy-home"><Back aria-hidden="true" />{t.back}</a>
        <p className="privacy-draft" role="note"><TriangleAlert aria-hidden="true" /><strong>{t.draft}</strong></p>
        <header className="privacy-header">
          <span className="privacy-icon" aria-hidden="true"><FileText /></span>
          <span className="section-kicker">{t.kicker}</span>
          <h1 className="display-title">{t.title}</h1>
          <p className="privacy-intro">{t.intro}</p>
        </header>
        <div className="privacy-sections">
          {t.sections.map((section, index) => (
            <section key={section.title} className="privacy-section" aria-labelledby={`privacy-s${index}`}>
              <h2 id={`privacy-s${index}`}><span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>{section.title}</h2>
              {section.body.map((part, partIndex) => typeof part === 'string' ? <p key={partIndex}>{part}</p> : part)}
            </section>
          ))}
        </div>
        <p className="privacy-updated">{t.updated}</p>
        <a href="/" className="btn btn-quiet" onClick={goHome} data-testid="link-privacy-home-bottom"><Back aria-hidden="true" />{t.back}</a>
      </div>
    </div>
  );
}
