import { Plus } from 'lucide-react';

type Language = 'ar' | 'fr';

// Answers only restate what the rest of the page already commits to.
const copy = {
  ar: {
    kicker: 'أسئلة متكرّرة',
    title: 'عندك سؤال؟ هاو الأجوبة.',
    items: [
      ['شنوّة Afiya؟', 'منصّة تونسية تعاونك تلقى مهنيين في الصحة، إعادة التأهيل والمرافقة قريب منك. مازالت في طور التطوير.'],
      ['Afiya بفلوس؟', 'الحساب مجاني للناس الكل، والمرضى والعايلات ما يخلّصو شي. ظهور المهنيين في البحث ينجّم يكون باشتراك: السوم يظهر في «فضائي» قبل ما يخلّصو.'],
      ['المهنيين متحقّق منهم؟', 'حتى بروفايل ما يتنشر قبل ما نتثبّتو من الوثائق: الشهادة والترخيص للمهنيين المرخّص لهم، والهوية والمراجع للمساعدة في الدار.'],
      ['نجّم نحجز موعد؟', 'مازال لا، أما تنجّم تبعث طلب للمهني من البروفايل متاعو: كان يقبل، يكلّمك هو. وكي ينشر نومرو، تنجّم تتّصل بيه مباشرة. والإعلام كي يتوفّرو مهنيين في ولايتك جاي قريب.'],
      ['شنوّة تعملو بمعطياتي؟', 'نستعملو المعلومات متاع حسابك كان باش نخدمو الخدمة، وما نبيعوهاش. تنجّم تفسخ حسابك وقتلي تحبّ من «فضائي». التفاصيل في سياسة الخصوصية.'],
      ['وفي حالة استعجالية؟', 'Afiya موش خدمة استعجالية. كلّم الإسعاف (SAMU) على 190، الحماية المدنية على 198 ولا الشرطة على 197.'],
    ],
  },
  fr: {
    kicker: 'Questions fréquentes',
    title: 'Une question ? Voici nos réponses.',
    items: [
      ['Qu’est-ce qu’Afiya ?', 'Une plateforme tunisienne pour trouver des professionnels de santé, de rééducation et d’accompagnement près de chez vous. Elle est en cours de développement.'],
      ['Afiya est-elle payante ?', 'Le compte est gratuit pour tous, et les patients et les familles ne paient rien. Pour les professionnels, apparaître dans la recherche peut nécessiter un abonnement : son prix est affiché dans « Mon espace » avant tout paiement.'],
      ['Les professionnels sont-ils vérifiés ?', 'Aucun profil n’est publié avant vérification : diplôme et autorisation d’exercer pour les professions réglementées, identité et références pour l’aide à domicile.'],
      ['Puis-je prendre rendez-vous ?', 'Pas encore, mais vous pouvez envoyer une demande à un professionnel depuis son profil : s’il accepte, il vous appelle. Quand il publie son numéro, vous pouvez aussi le contacter directement. Les alertes par gouvernorat arrivent bientôt.'],
      ['Que faites-vous de mes données ?', 'Les informations de votre compte servent uniquement à faire fonctionner le service et ne sont jamais vendues. Vous pouvez supprimer votre compte à tout moment depuis « Mon espace ». Détails dans la politique de confidentialité.'],
      ['Et en cas d’urgence ?', 'Afiya n’est pas un service d’urgence. Appelez le SAMU au 190, la Protection civile au 198 ou la Police au 197.'],
    ],
  },
};

export function Faq({ language }: { language: Language }) {
  const t = copy[language];
  return (
    <section id="faq" className="section faq-section">
      <div className="container faq-layout">
        <div className="faq-heading">
          <span className="section-kicker">{t.kicker}</span>
          <h2 className="display-title">{t.title}</h2>
        </div>
        <div className="faq-list">
          {t.items.map(([question, answer], index) => (
            <details key={question} className="faq-item" data-testid={`faq-item-${index}`}>
              <summary><span>{question}</span><Plus aria-hidden="true" /></summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
