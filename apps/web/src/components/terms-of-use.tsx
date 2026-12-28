import { LegalPage, type LegalCopy } from './legal-page';
import type { Language } from '../lib/catalog';

// DRAFT — must be reviewed by a lawyer before launch.
// Only promise what Afiya does today; say "not yet" for the rest.
const copy: Record<Language, LegalCopy> = {
  ar: {
    kicker: 'الشروط',
    title: 'شروط الاستخدام',
    draft: 'مشروع شروط — لازم يتراجع قانونياً قبل ما يتنشر رسمياً.',
    updated: 'آخر تحديث: ديسمبر 2026 (مشروع)',
    intro: 'الصفحة هذي تشرح شنوّة تنجّم تستنّى من Afiya، وشنوّة نستنّاو منك كي تستعملها. كي تعمل حساب، إنتي موافق على الشروط هذي.',
    back: 'رجوع للصفحة الرئيسية',
    sections: [
      { title: 'شنوّة Afiya', body: [
        'Afiya منصّة تونسية مازالت في طور التطوير. هدفها تعاون العايلات باش يلقاو مهنيين في الصحة، شبه الطبي، إعادة التأهيل، المرافقة والمساعدة في الدار.',
        'توّا تنجّم تعمل حساب، تستعمل أدوات المريض (جدول الدواء، قائمة الموعد، النصائح) وتطبع دفتر صحة العايلة. البحث على المهنيين قاعد يتحلّ شوية بشوية: يورّي كان المهنيين اللي ثبّتنا من وثائقهم وقبلو يتنشرو، وينجّم يكون مسكّر في بعض الأوقات. وتنجّم تبعث للمهني طلب باش يكلّمك: هو حرّ يقبل ولا يرفض. الطلب ما هوش موعد مؤكّد.',
      ] },
      { title: 'شنوّة Afiya ما هيش', body: [
        'Afiya ما هيش خدمة طبية: ما تعطيش تشخيص، ولا دواء، ولا رأي طبي. النصائح والأدوات اللي في الموقع للتنظيم والإعلام كان، وما تعوّضش الطبيب ولا الصيدلي.',
        'ما توقّفش علاج وما تبدّلوش على خاطر حاجة قريتها هوني، قبل ما تحكي مع مهني صحّة.',
      ] },
      { title: 'في حالة استعجالية', body: [
        'Afiya ما هيش خدمة استعجالية. كلّم طول:',
        <ul key="emergency">
          <li>الإسعاف (SAMU): <bdi dir="ltr">190</bdi></li>
          <li>الحماية المدنية: <bdi dir="ltr">198</bdi></li>
          <li>الشرطة: <bdi dir="ltr">197</bdi></li>
        </ul>,
      ] },
      { title: 'حسابك', body: [
        'الحساب مجاني للناس الكل، والمرضى والعايلات ما يخلّصو شي.',
        'نطلبو منك تعطي معلومات صحيحة، تستعمل إيميل متاعك، وما تعطي كلمة السر لحتى حدّ.',
        'تختار مرّة وحدة إذا إنتي مريض / عايلة ولا مهني. تنجّم تفسخ حسابك وقتلي تحبّ من «فضائي».',
      ] },
      { title: 'المهنيين والتثبّت منهم', body: [
        'حتى بروفايل مهني ما يتنشر قبل ما نتثبّتو من الوثائق: الشهادة والترخيص للمهنيين المرخّص لهم، والهوية والمراجع للمساعدة في الدار.',
        'المهني مسؤول على صحّة المعلومات والوثائق اللي يعطيها، وعلى احترام القانون وقواعد المهنة متاعو. الوثائق المزوّرة تنجّم توصل لغلق الحساب.',
        'النشر اختياري: المهني يوافق عليه من «فضائي» وينجّم ينحّيه وقتلي يحبّ. كان بروفايل فيه مشكل، أي واحد عندو حساب ينجّم يبلّغ عليه، وننجّمو ننحّيوه من البحث ونقولو للمهني علاش.',
        'ظهور البروفايل في البحث ينجّم يكون باشتراك بالشهر ولا بالعام. السوم يظهر في «فضائي» قبل الخلاص. ما فمّاش تجديد أوتوماتيكي: كي يوفى الاشتراك، البروفايل يتنحّى من البحث والحساب يقعد. الاشتراك ما يبدّل شي في التثبّت ولا في ترتيب النتائج.',
        'التثبّت معناه إلّي شفنا الوثائق. ما هوش ضمان على جودة الخدمة. المهني يخدم باسمو، وهو المسؤول على الرعاية اللي يقدّمها.',
      ] },
      { title: 'كيفاش تتصرّف على Afiya', body: [
        'ممنوع:',
        <ul key="conduct">
          <li>تنتحل شخصية حدّ آخر ولا صفة مهنية ما هيش متاعك؛</li>
          <li>تنشر معلومات غالطة، ولا كلام فيه سبّان، تمييز ولا تهديد؛</li>
          <li>تستعمل معلومات الناس لحاجة أخرى، كيما الإشهار. المهني يستعمل نومرو المريض باش يجاوبو على طلبو كان؛</li>
          <li>تحاول تدخل لحسابات غيرك ولا تعطّل الموقع.</li>
        </ul>,
        'كان حدّ ما يحترمش القواعد هذي، ننجّمو نوقّفو ولا نفسخو الحساب متاعو.',
      ] },
      { title: 'حدود مسؤوليتنا', body: [
        'نعملو جهدنا باش الموقع يخدم والمعلومات تكون صحيحة، أما Afiya مازالت في طور التطوير: ينجّم يصير فيها غلط ولا انقطاع.',
        'الشروط هذي ما تنقّص حتى حقّ يعطيهولك القانون.',
      ] },
      { title: 'معطياتك الشخصية', body: [
        'شنوّة نجمعو، علاش ووين يتحفظ: الكل مشروح في الصفحة هذي.',
        <p key="privacy"><a href="/confidentialite">سياسة الخصوصية</a></p>,
      ] },
      { title: 'التغييرات والقانون', body: [
        'كان بدّلنا الشروط هذي، نحدّثو التاريخ اللي لوطة ونبيّنو شنوّة تبدّل. كان التغيير مهمّ، باش نطلبو موافقتك من جديد.',
        'الشروط هذي تخضع للقانون التونسي.',
      ] },
      { title: 'التواصل', body: [
        'وسيلة التواصل الرسمية باش تتنشر قريب في الصفحة هذي.',
      ] },
    ],
  },
  fr: {
    kicker: 'Conditions',
    title: 'Conditions d’utilisation',
    draft: 'Projet de conditions — à valider juridiquement avant la mise en ligne.',
    updated: 'Dernière mise à jour : décembre 2026 (projet)',
    intro: 'Cette page explique ce que vous pouvez attendre d’Afiya, et ce que nous attendons de vous. En créant un compte, vous acceptez ces conditions.',
    back: 'Retour à l’accueil',
    sections: [
      { title: 'Ce qu’est Afiya', body: [
        'Afiya est une plateforme tunisienne en développement. Son but est d’aider les familles à trouver des professionnels de santé, du paramédical, de la rééducation, de l’accompagnement et de l’aide à domicile.',
        'Aujourd’hui, vous pouvez créer un compte, utiliser les outils patient (planning des médicaments, liste de rendez-vous, conseils) et imprimer le carnet santé de la famille. La recherche de professionnels s’ouvre progressivement : elle montre seulement ceux dont nous avons vérifié les documents et qui ont accepté d’être publiés, et peut être fermée par moments. Vous pouvez aussi envoyer une demande à un professionnel pour qu’il vous appelle : il est libre de l’accepter ou de la refuser. Une demande n’est pas un rendez-vous confirmé.',
      ] },
      { title: 'Ce qu’Afiya n’est pas', body: [
        'Afiya n’est pas un service médical : elle ne donne ni diagnostic, ni traitement, ni avis médical. Les conseils et les outils du site servent à s’informer et à s’organiser. Ils ne remplacent pas un médecin ou un pharmacien.',
        'N’arrêtez pas et ne modifiez pas un traitement à cause d’une information lue ici, sans en parler à un professionnel de santé.',
      ] },
      { title: 'En cas d’urgence', body: [
        'Afiya n’est pas un service d’urgence. Appelez directement :',
        <ul key="emergency">
          <li>le SAMU : 190</li>
          <li>la Protection civile : 198</li>
          <li>la Police : 197</li>
        </ul>,
      ] },
      { title: 'Votre compte', body: [
        'Le compte est gratuit pour tous, et les patients et les familles ne paient rien.',
        'Nous vous demandons de donner des informations exactes, d’utiliser une adresse e-mail qui vous appartient et de ne communiquer votre mot de passe à personne.',
        'Le choix entre patient / famille et professionnel se fait une seule fois. Vous pouvez supprimer votre compte à tout moment depuis « Mon espace ».',
      ] },
      { title: 'Les professionnels et leur vérification', body: [
        'Aucun profil professionnel n’est publié avant la vérification de ses documents : diplôme et autorisation d’exercer pour les professions réglementées, identité et références pour l’aide à domicile.',
        'Le professionnel est responsable de l’exactitude des informations et des documents qu’il fournit, et du respect de la loi et des règles de sa profession. De faux documents peuvent entraîner la fermeture du compte.',
        'La publication est facultative : le professionnel l’accepte dans « Mon espace » et peut la retirer à tout moment. Toute personne qui a un compte peut signaler un profil. Nous pouvons alors le retirer de la recherche, en indiquant le motif au professionnel.',
        'Apparaître dans la recherche peut nécessiter un abonnement d’un mois ou d’un an. Son prix est affiché dans « Mon espace » avant le paiement. Il ne se renouvelle pas automatiquement : à la fin, le profil quitte la recherche et le compte reste ouvert. L’abonnement ne change rien à la vérification ni à l’ordre des résultats.',
        'La vérification signifie que nous avons examiné les documents. Elle ne garantit pas la qualité du service. Le professionnel exerce en son nom et reste responsable des soins qu’il propose.',
      ] },
      { title: 'Les règles de conduite', body: [
        'Il est interdit :',
        <ul key="conduct">
          <li>de se faire passer pour quelqu’un d’autre, ou de se donner un titre professionnel que l’on n’a pas ;</li>
          <li>de publier des informations fausses ou des propos injurieux, discriminatoires ou menaçants ;</li>
          <li>d’utiliser les informations des autres à d’autres fins, comme la publicité. Un professionnel utilise le numéro d’un patient uniquement pour répondre à sa demande ;</li>
          <li>d’essayer d’accéder au compte d’une autre personne ou de perturber le site.</li>
        </ul>,
        'En cas de non-respect de ces règles, nous pouvons suspendre ou supprimer le compte concerné.',
      ] },
      { title: 'Les limites de notre responsabilité', body: [
        'Nous faisons de notre mieux pour que le site fonctionne et que ses informations soient exactes. Afiya est toutefois en développement : des erreurs ou des interruptions sont possibles.',
        'Ces conditions ne réduisent aucun des droits que la loi vous accorde.',
      ] },
      { title: 'Vos données personnelles', body: [
        'Ce que nous recueillons, pourquoi et où : tout est expliqué dans la page suivante.',
        <p key="privacy"><a href="/confidentialite">Politique de confidentialité</a></p>,
      ] },
      { title: 'Modifications et droit applicable', body: [
        'Si ces conditions changent, nous mettrons à jour la date ci-dessous et indiquerons ce qui a changé. En cas de changement important, nous vous redemanderons votre accord.',
        'Ces conditions sont soumises au droit tunisien.',
      ] },
      { title: 'Contact', body: [
        'Un moyen de contact officiel sera publié sur cette page.',
      ] },
    ],
  },
};

export function TermsOfUse({ language, onNavigateHome }: { language: Language; onNavigateHome: () => void }) {
  return <LegalPage language={language} copy={copy[language]} onNavigateHome={onNavigateHome} testId="terms" />;
}
