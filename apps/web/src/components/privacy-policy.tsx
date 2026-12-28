import { LegalPage, type LegalCopy } from './legal-page';
import type { Language } from '../lib/catalog';

// DRAFT — must be reviewed by a lawyer before launch.
// Only describe what the code actually does: the fields written by functions/src/api.ts,
// and what Firebase says it handles (https://firebase.google.com/support/privacy).
const copy: Record<Language, LegalCopy> = {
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
        'المعلومات اللي تعطيهالنا كي تعمل حساب:',
        <ul key="given">
          <li>نوع الحساب: مريض / عايلة ولا مهني صحّة؛</li>
          <li>الاسم واللقب والإيميل؛</li>
          <li>الولاية (اختيارية للمرضى والعايلات)؛</li>
          <li>للمهنيين: الاختصاص، ونوع إعادة التأهيل كان يلزم؛</li>
          <li>للمهنيين زادة: التقديم، اللغات، المنطقة ولا العنوان، ونومرو تليفون ولا واتساب للعموم (اختياري)؛</li>
          <li>للمهنيين زادة: وثائق التثبّت. الشهادة والترخيص (ولا التسجيل في العمادة) للصحة، شبه الطبي، العلاج الطبيعي وإعادة التأهيل؛ والهوية والمراجع للمرافقة والمساعدة الشخصية؛</li>
          <li>كلمة السر، كان عملت الحساب بالإيميل (Firebase Authentication يحفظها مشفّرة، وحتى حدّ في Afiya ما يشوفها).</li>
        </ul>,
        'كان تدخل بـ Google، يعطينا Google الاسم والإيميل وتصويرة الحساب متاعك. كلمة السر متاع Google ما توصلناش. التصويرة تقعد في خدمة الدخول، وما نستعملوهاش.',
        'المعلومات اللي تتسجّل وحدها:',
        <ul key="automatic">
          <li>تاريخ إنشاء الحساب، آخر تبديل في معلوماتك وآخر دخول؛</li>
          <li>إذا الإيميل متاعك مثبّت ولا لا؛</li>
          <li>للمهنيين: حالة التثبّت من البروفايل، تاريخ الطلب والقرار، شكون من المسؤولين قرّر، والسبب كان الطلب ترفض؛</li>
          <li>للمهنيين زادة: إذا وافقت على النشر ووقتاش، وإذا فريق Afiya نحّى البروفايل متاعك وعلاش؛</li>
          <li>لفريق Afiya: صفة المسؤول؛</li>
          <li>معلومات تقنية يسجّلها Google باش يخدّم الموقع ويحميه، كيما عنوان IP ونوع المتصفّح.</li>
        </ul>,
        'للمهنيين، كان تخلّص اشتراك: نسجّلو المبلغ، المدّة، التاريخ، النتيجة والمرجع متاع الخلاص. الخلاص يتعمل عند Flouci، شركة خلاص تونسية: هي اللي تاخذ معلومات الكارطة ولا الحساب متاعك، وإحنا ما نشوفوهمش. ما نبعثولها لا اسمك ولا اختصاصك.',
        'كان تبلّغ على بروفايل، نسجّلو شكون بلّغ، على أنا بروفايل، المشكل، التفاصيل اللي كتبتهم والتاريخ. يشوفهم فريق Afiya كان، والمهني ما نقولولوش شكون بلّغ.',
        'كان تبعث طلب لمهني، نسجّلو شكون بعثو ولشكون، اسمك، ولايتك، نومرو التليفون، الرسالة كان كتبتها، الجواب والتواريخ. ما تكتبش تفاصيل على صحّتك في الرسالة.',
        'باش نحميو Afiya من الاستعمال المفرط، نعدّو الطلبات والتبليغات لكل حساب ولكل عنوان IP. عنوان IP نحفظوه في شكل كود.',
        'الدفتر، جدول الدواء وقائمة الموعد يخدمو كامل في المتصفّح متاعك: ما يتبعث منهم حتى شي لينا.',
        'المتصفّح متاعك يحفظ زادة اللغة اللي اخترتها ومعلومات الدخول. وكان التسجيل ما كملش، يحفظ معلومات الحساب حتى يتسجّلو. ما نستعملوش كوكيز للتتبّع ولا للإشهار.',
      ] },
      { title: 'علاش نجمعوها', body: [
        'باش نخدمو حسابك، نتأكّدو من الإيميل متاعك ونتثبّتو من المهنيين.',
        'باش العايلات يلقاو المهنيين اللي وافقو على النشر، وباش نعالجو التبليغات.',
        'باش نوصّلو طلبك للمهني اللي اخترتو، وكي الخدمة هذي تتحلّ، نعلموكم بالإيميل كي يوصل طلب ولا جواب. الإيميل ما فيه لا أسماء ولا رسالة.',
        'قريب: نعلموك كي يتوفّرو مهنيين في ولايتك. الخدمة هذي مازالت ما تخدمش.',
        'ما نبيعو حتى معلومة، وما نعطيوهاش لحتى طرف آخر باش يبعثلك إشهار.',
      ] },
      { title: 'الأساس القانوني', body: [
        'موافقتك: تعطيها كي تعلّم على الخانة قبل ما تعمل الحساب، وتنجّم تسحبها وقتلي تحبّ بفسخ حسابك من «فضائي».',
      ] },
      { title: 'شنوّة يتنشر للعموم', body: [
        'المرضى والعايلات: حتى شي. كان المهني اللي تبعثلو طلب يشوف اسمك، ولايتك، نومروك والرسالة متاعك.',
        'المهنيين: كان إذا وافقو على النشر من «فضائي»، ومن بعد ما نتثبّتو من الوثائق. وقتها أي واحد، حتى بلاش حساب، ينجّم يشوف الاسم، الاختصاص، الولاية، التقديم، اللغات، المنطقة ولا العنوان، ونومرو التليفون والواتساب كان تحطّو. الإيميل والوثائق ما يتنشروش.',
        'المهني ينجّم ينحّي الموافقة وقتلي يحبّ، والبروفايل يتنحّى من Afiya في وقتها. وطلبنا من محرّكات البحث، كيما Google، باش ما يظهّروش الصفحات هذي.',
      ] },
      { title: 'وين تتحفظ', body: [
        'المعلومات متاع حسابك (النوع، الاسم، الإيميل، الولاية، البروفايل المهني، حالة التثبّت والتواريخ)، الطلبات، التبليغات ووثائق التثبّت تتحفظ عند Google Cloud في الاتحاد الأوروبي.',
        'الدخول للحساب (الإيميل، كلمة السر المشفّرة، الاسم، تصويرة Google، تواريخ الدخول وعنوان IP) تتكلّف بيه خدمة Firebase Authentication متاع Google، واللي تخدم كان من الولايات المتحدة.',
        'الخطوط متاع الموقع تجي من Google Fonts: كي تحلّ الموقع، المتصفّح متاعك يبعث عنوان IP متاعك لـ Google.',
      ] },
      { title: 'قدّاش من وقت', body: [
        'طول ما حسابك موجود. كي تفسخو من «فضائي»، البروفايل، المنشور زادة، والملفات والقرارات عليه والطلبات والتبليغات (اللي بعثتهم واللي جاوك) والحساب يتفسخو في وقتها.',
        'الخلاصات نخلّيوهم للحسابات حتى بعد ما تفسخ الحساب، أما من غير حتى رابط بيك عندنا.',
        'تنجّم تفسخ طلب بعثتو وقتلي تحبّ من «فضائي»، ويتنحّى عند المهني زادة. كي المهني يرفض الطلب، النومرو والرسالة يتفسخو في وقتها. الإيميلات اللي نبعثوها تتفسخ من عندنا بعد 30 يوم تقريبا، والعدّادات متاع الحماية بعد يومين تقريبا.',
        'وثائق التثبّت تتفسخ كي ناخذو القرار، بالقبول ولا بالرفض. Google تنجّم تخلّي نسخة تترجّع حتى لـ 7 أيام. من بعد نخلّيو كان القرار وسببو، التاريخ، شكون قرّر ونوع الوثائق اللي شفناهم.',
        'النسخ الاحتياطية متاع خدمة الدخول عند Google تنجّم تقعد حتى لـ 180 يوم. وعناوين IP يخلّيهم Google مدّة محدودة: من جمعات لأشهر، حسب الخدمة.',
      ] },
      { title: 'حقوقك', body: [
        'عندك الحق تطّلع على المعطيات متاعك، تصلّحها، تفسخها، وتسحب موافقتك.',
        'الحقوق هذي يضمنها القانون الأساسي عدد 63 لسنة 2004 المؤرّخ في 27 جويلية 2004 المتعلّق بحماية المعطيات الشخصية. وتنجّم زادة تتّصل بالهيئة الوطنية لحماية المعطيات الشخصية (INPDP).',
      ] },
      { title: 'كيفاش تستعمل حقوقك', body: [
        'من «فضائي» تنجّم تشوف معلوماتك، تبدّل الاسم والولاية، تنحّي بروفايلك المهني من البحث، تفسخ الطلبات اللي بعثتهم، وتفسخ حسابك.',
        'للباقي، كيما تبديل الإيميل ولا الاختصاص، وسيلة التواصل الرسمية باش تتنشر قريب في الصفحة هذي.',
      ] },
      { title: 'الحماية', body: [
        'المعطيات تتبعث مشفّرة (HTTPS). ما عدا البروفايلات المهنية المنشورة، كل واحد ما يشوف كان الحساب متاعو والطلبات اللي بعثهم ولا جاوه، وكان المسؤولين المرخّص لهم يطّلعو على الحسابات، التبليغات ووثائق التثبّت.',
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
        'Ce que vous nous donnez en créant votre compte :',
        <ul key="given">
          <li>le type de compte : patient / famille, ou professionnel de santé ;</li>
          <li>vos nom, prénom et e-mail ;</li>
          <li>votre gouvernorat (facultatif pour les patients et les familles) ;</li>
          <li>pour les professionnels : la spécialité et, s’il y a lieu, le type de rééducation ;</li>
          <li>pour les professionnels aussi : la présentation, les langues parlées, la zone ou l’adresse, et un numéro de téléphone ou WhatsApp public (facultatif) ;</li>
          <li>pour les professionnels enfin, les documents de vérification : diplôme et autorisation d’exercer (ou inscription à l’Ordre) pour la santé, le paramédical, la kinésithérapie et la rééducation ; pièce d’identité et références pour l’accompagnement et l’aide personnelle ;</li>
          <li>votre mot de passe, si vous vous inscrivez par e-mail (conservé chiffré par Firebase Authentication : personne chez Afiya ne peut le lire).</li>
        </ul>,
        'Si vous utilisez la connexion Google, Google nous transmet votre nom, votre e-mail et la photo de votre compte. Nous ne recevons pas votre mot de passe Google. La photo reste dans le service de connexion et nous ne l’utilisons pas.',
        'Ce qui est enregistré automatiquement :',
        <ul key="automatic">
          <li>les dates de création du compte, de dernière modification et de dernière connexion ;</li>
          <li>si votre adresse e-mail est confirmée ou non ;</li>
          <li>pour les professionnels : l’état de vérification du profil, les dates de la demande et de la décision, l’administrateur qui a décidé et le motif en cas de refus ;</li>
          <li>pour les professionnels aussi : votre accord pour la publication et sa date, et, si l’équipe d’Afiya retire votre profil, le motif ;</li>
          <li>pour l’équipe Afiya : le rôle d’administrateur ;</li>
          <li>des données techniques enregistrées par Google pour faire fonctionner et protéger le site, comme l’adresse IP et le type de navigateur.</li>
        </ul>,
        'Pour les professionnels, si vous payez un abonnement : nous enregistrons le montant, la durée, la date, le résultat et la référence du paiement. Le paiement se fait chez Flouci, une société tunisienne de paiement : c’est elle qui reçoit les informations de votre carte ou de votre compte, et nous ne les voyons pas. Nous ne lui transmettons ni votre nom ni votre spécialité.',
        'Si vous signalez un profil, nous enregistrons qui le signale, le profil concerné, le problème, les détails que vous écrivez et la date. Seule l’équipe d’Afiya y a accès, et nous ne disons pas au professionnel qui l’a signalé.',
        'Si vous envoyez une demande à un professionnel, nous enregistrons qui l’envoie et à qui, votre nom, votre gouvernorat, votre numéro de téléphone, votre message s’il y en a un, la réponse et les dates. N’écrivez pas de détails de santé dans le message.',
        'Pour protéger Afiya des abus, nous comptons les demandes et les signalements par compte et par adresse IP. L’adresse IP est enregistrée sous forme codée.',
        'Le carnet, le planning des médicaments et la liste de rendez-vous fonctionnent entièrement dans votre navigateur : rien ne nous est transmis.',
        'Votre navigateur garde aussi la langue choisie et votre session de connexion. Si une inscription n’a pas abouti, il garde les informations du compte jusqu’à leur enregistrement. Nous n’utilisons aucun cookie de suivi ou publicitaire.',
      ] },
      { title: 'Pourquoi', body: [
        'Pour faire fonctionner votre compte, confirmer votre adresse e-mail et vérifier les professionnels.',
        'Pour que les familles trouvent les professionnels qui ont accepté d’être publiés, et pour traiter les signalements.',
        'Pour transmettre votre demande au professionnel que vous avez choisi, et, une fois ce service activé, vous prévenir tous les deux par e-mail quand une demande ou une réponse arrive. L’e-mail ne contient ni nom ni message.',
        'Bientôt : vous prévenir quand des professionnels arrivent dans votre gouvernorat. Ce service ne fonctionne pas encore.',
        'Nous ne vendons aucune donnée et ne la confions à aucun tiers à des fins de prospection.',
      ] },
      { title: 'Base légale', body: [
        'Votre consentement, donné en cochant la case à la création du compte. Vous pouvez le retirer à tout moment en supprimant votre compte depuis « Mon espace ».',
      ] },
      { title: 'Ce qui est public', body: [
        'Pour les patients et les familles : rien. Seul le professionnel à qui vous envoyez une demande voit votre nom, votre gouvernorat, votre numéro et votre message.',
        'Pour les professionnels : seulement s’ils acceptent la publication dans « Mon espace », et une fois leurs documents vérifiés. Tout le monde, même sans compte, peut alors voir leur nom, leur spécialité, leur gouvernorat, leur présentation, leurs langues, leur zone ou adresse, et leurs numéros de téléphone et WhatsApp s’ils les ont indiqués. L’e-mail et les documents ne sont jamais publiés.',
        'Le professionnel peut retirer son accord à tout moment : son profil disparaît aussitôt d’Afiya. Nous demandons aux moteurs de recherche, comme Google, de ne pas afficher ces pages.',
      ] },
      { title: 'Où sont-elles conservées', body: [
        'Les informations de votre compte (type, nom, e-mail, gouvernorat, profil professionnel, état de vérification et dates), les demandes, les signalements et les documents de vérification sont hébergés par Google Cloud dans l’Union européenne.',
        'La connexion au compte (e-mail, mot de passe chiffré, nom, photo Google, dates de connexion et adresse IP) est gérée par Firebase Authentication, un service de Google qui fonctionne uniquement depuis les États-Unis.',
        'Les polices du site viennent de Google Fonts : quand vous ouvrez le site, votre navigateur transmet votre adresse IP à Google.',
      ] },
      { title: 'Combien de temps', body: [
        'Tant que votre compte existe. Quand vous le supprimez depuis « Mon espace », votre profil, y compris sa version publique, vos fichiers, les décisions qui le concernent, les demandes et les signalements (envoyés ou reçus) et votre compte sont effacés immédiatement.',
        'Nous gardons les paiements pour notre comptabilité même après la suppression du compte, mais sans lien avec vous chez nous.',
        'Vous pouvez supprimer une demande envoyée à tout moment depuis « Mon espace » : elle disparaît aussi chez le professionnel. Quand un professionnel refuse une demande, le numéro et le message sont effacés aussitôt. Nous effaçons les e-mails envoyés après 30 jours environ, et les compteurs de protection après 2 jours environ.',
        'Les documents de vérification sont supprimés dès la décision, qu’elle soit positive ou non. Google peut en garder une copie récupérable pendant 7 jours. Ensuite, nous gardons seulement la décision et son motif, sa date, l’administrateur qui l’a prise et le type de documents examinés.',
        'Les copies de sauvegarde du service de connexion de Google peuvent subsister jusqu’à 180 jours. Google garde les adresses IP pour une durée limitée, de quelques semaines à quelques mois selon le service.',
      ] },
      { title: 'Vos droits', body: [
        'Vous disposez d’un droit d’accès, de rectification et de suppression de vos données, ainsi que du droit de retirer votre consentement.',
        'Ces droits sont prévus par la loi organique n° 2004-63 du 27 juillet 2004 portant sur la protection des données à caractère personnel. Vous pouvez aussi saisir l’Instance nationale de protection des données personnelles (INPDP).',
      ] },
      { title: 'Comment les exercer', body: [
        'Depuis « Mon espace », vous pouvez consulter vos informations, modifier votre nom et votre gouvernorat, retirer votre profil professionnel de la recherche, supprimer les demandes envoyées, et supprimer votre compte.',
        'Pour le reste, comme changer d’e-mail ou de spécialité, un moyen de contact officiel sera publié sur cette page.',
      ] },
      { title: 'Sécurité', body: [
        'Les données sont transmises de façon chiffrée (HTTPS). À part les profils professionnels publiés, chaque personne ne voit que son propre compte et les demandes qu’elle a envoyées ou reçues ; seules les personnes habilitées de l’équipe peuvent consulter les comptes, les signalements et les documents de vérification.',
      ] },
      { title: 'Modifications de cette politique', body: [
        'Si cette politique change, nous mettrons à jour la date ci-dessous et indiquerons ce qui a changé. En cas de changement important, nous vous redemanderons votre accord.',
      ] },
    ],
  },
};

export function PrivacyPolicy({ language, onNavigateHome }: { language: Language; onNavigateHome: () => void }) {
  return <LegalPage language={language} copy={copy[language]} onNavigateHome={onNavigateHome} testId="privacy" />;
}
