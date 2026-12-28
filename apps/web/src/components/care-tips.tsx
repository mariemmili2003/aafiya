import { useId, useState } from 'react';
import { BedDouble, Brain, ChevronDown, HeartHandshake, Info, Phone, Pill, PersonStanding, ShieldAlert } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import './care-tips.css';

type Language = 'ar' | 'fr';

type Tip = { title: string; summary: string; points: string[]; warn: string[] };

// General, conservative safety advice only: no dosages, diagnoses or treatments.
const icons: LucideIcon[] = [PersonStanding, BedDouble, Pill, Brain, ShieldAlert, HeartHandshake];

const copy: Record<Language, {
  kicker: string;
  title: string;
  intro: string;
  disclaimer: string;
  open: string;
  close: string;
  whenTitle: string;
  emergency: string;
  tips: Tip[];
}> = {
  ar: {
    kicker: 'نصائح للعايلة',
    title: 'نصائح عملية للّي يعتنيو بحدّ عزيز في الدار',
    intro: 'حاجات بسيطة تنجّم تعملها كل نهار باش الشخص اللي تعتني بيه يكون مرتاح وفي أمان — وإنت زادة.',
    disclaimer: 'النصائح هذي عامّة وما تعوّضش رأي مهني الصحّة.',
    open: 'شوف النصائح',
    close: 'سكّر',
    whenTitle: 'وقتاش تطلب رأي مهني',
    emergency: 'في حالة استعجالية: كلّم الإسعاف (SAMU) على',
    tips: [
      {
        title: 'كيفاش تقوّم وتحرّك شخص بلا خطر',
        summary: 'حركات صحيحة باش تحمي الشخص وتحمي ظهرك.',
        points: [
          'فسّرلو كل حركة قبل ما تعملها، وخلّيه يعاون روحو قدّ ما ينجّم.',
          'اطوي ركايبك، خلّي ظهرك مستقيم والشخص قريب منك. عمرك ما تجبدو من يدّيه ولا من رقبتو.',
          'نحّي من الطريق الزرابي والخيوط والحوايج، ولبّسو صبّاط مسكّر ما يزلقش.',
          'قعّدو شويّة على طرف الفرش قبل ما يوقف، باش ما يدوخش.',
          'كان يستعمل عكّاز ولا مشّاية، خلّيها ديما قريبة منو.',
          'كان ثقيل ولا ما يصلبش على ساقيه، استعين بشخص ثاني.',
        ],
        warn: [
          'كان ولّى ما ينجّمش يوقف ولا يمشي وهو قبل كان ينجّم: احكي مع الطبيب ولا الفرملي.',
          'كان طاح وعندو وجيعة قويّة ولا ما ينجّمش يتحرّك: ما تقوّموش بالسيف وكلّم 190.',
        ],
      },
      {
        title: 'كيفاش توقى من الجروح متاع الفرش (escarres)',
        summary: 'الشخص اللي يقعد برشا راقد ولا قاعد يلزمو انتباه خاصّ لجلدو.',
        points: [
          'بدّلو الرقدة بانتظام، كيما يقلّك الفرملي، وما تخلّيهوش برشا وقت على نفس الجنب.',
          'شوف جلدو كل نهار، خاصّة الكعبين، القعدة، أسفل الظهر، المرافق والجناب.',
          'خلّي الجلد نظيف ومنشّف، وبدّل الملاحف ولا الحفّاظات المبلولة بالزربة.',
          'خلّي الملحفة مشدودة بلا تكميش ولا فتات، واستعمل مخدّات بين الركايب وتحت الساقين.',
          'ما تحكّش ولا تدلّكش بلاصة حمراء.',
          'شجّعو يشرب ويأكل مليح، حسب ما يسمحلو الطبيب.',
        ],
        warn: [
          'حمورية ما تمشيش بعد ما تبدّلو الرقدة، ولا فقّاعة ولا جرح يتحلّ: كلّم الفرملي ولا الطبيب.',
          'جرح ريحتو خايبة ولا معاه سخانة: شوف الطبيب في نفس النهار.',
        ],
      },
      {
        title: 'كيفاش تنظّم الدواء في الدار',
        summary: 'شويّة تنظيم يتجنّبك النسيان والغلطات.',
        points: [
          'اعمل قائمة فيها اسم كل دواء، علاش، وقتاش يتاخذ وشكون الطبيب اللي كتبو. هزّها معاك في كل زيارة.',
          'استعمل علبة دواء متاع جمعة (pilulier) وعبّيها مرّة في الجمعة.',
          'ما تبدّلش، ما تحبسش وما تزيدش في الدواء من غير ما تسأل الطبيب ولا الصيدلي.',
          'خبّي الدواء في بلاصة شايحة، بعيد على السخانة وبعيد على يدّين الصغار.',
          'ثبّت في تاريخ الصلوحية، ورجّع الدواء القديم للصيدلية.',
          'اسأل الصيدلي قبل ما تزيد أي دواء بلا وصفة ولا عشبة.',
        ],
        warn: [
          'كان ظهرت حاجة غريبة بعد دواء جديد (نعاس قوي، تخلويض، حبوب في الجلد): احكي مع الطبيب ولا الصيدلي.',
          'كان خذا دواء زايد بالغلط، ولا انتفخ وجهو ولا ولّى يتنفّس بالسيف: كلّم 190.',
        ],
      },
      {
        title: 'كيفاش ترافق حدّ بعد جلطة (AVC) في الدار',
        summary: 'الصبر والتشجيع يعاونو برشا في الاسترجاع.',
        points: [
          'اتّبع البرنامج اللي عطاتو الفرقة الطبية (كينيه، أورطوفونيست…) واعمل معاه التمارين اللي نصحوك بيها.',
          'خلّيه يعمل وحدو اللي ينجّم عليه، حتى كان يبطى.',
          'احكي معاه بشويّة وبجمل قصيرة، وخلّيلو الوقت باش يجاوب.',
          'حطّ الحوايج اللي يستعملهم من الجنب اللي يشوف ويحرّك بيه خير، ورتّب الدار باش ما يطيحش.',
          'في الماكلة، قعّدو مليح وعطيه لقمات صغار. كان يكحّ ولا يشرق كي ياكل، قول للطبيب.',
          'الحزن والقلق يصيرو برشا بعد الجلطة: احكي عليهم مع الطبيب.',
        ],
        warn: [
          'علامات جلطة جديدة بالمفاجأة (وجه طايح، يد ولا ساق ضعيفة، كلام مخلوط): كلّم 190 فورًا وسجّل الوقت.',
          'كان يشرق ديما في الماكلة ولا جاتو سخانة: احكي مع الطبيب.',
        ],
      },
      {
        title: 'كيفاش توقى من الطيحات في الدار',
        summary: 'تبديلات صغار في الدار تنقّص برشا من الخطر.',
        points: [
          'ضوّ مليح في الدار، وضوّ صغير في الليل بين البيت والتواليت.',
          'نحّي الزرابي اللي تزلق، الخيوط والحوايج من الطريق.',
          'ركّب مسّاكات (barres d’appui) وحطّ زربية ما تزلقش في بيت البانو والتواليت.',
          'خلّي الحوايج اللي يستعملهم كل نهار في متناول يدّو، بلا ما يطلع على كرسي ولا سلّوم.',
          'صبّاط مسكّر ومشدود مليح، موش شلاكة تزلق.',
          'ثبّت في النظر بانتظام، واسأل الطبيب كان فمّا دواء يدوّخ.',
        ],
        warn: [
          'كان يطيح برشا ولا يدوخ ديما: احكي مع الطبيب.',
          'بعد طيحة، كان ضرب راسو، غاب على الوعي ولا ما ينجّمش يتحرّك: ما تقوّموش وكلّم 190.',
        ],
      },
      {
        title: 'كيفاش تعتني بروحك إنت اللي تعتني',
        summary: 'باش تنجّم تعاون، لازمك تكون لاباس إنت زادة.',
        points: [
          'اقبل المعاونة: قسّم المهام مع العايلة، حتى ولو كان ساعات برك في الجمعة.',
          'خلّي وقت للرقاد، للماكلة وباش تخرج شويّة.',
          'احكي على اللي تحسّ بيه مع شخص تثق فيه.',
          'ما تنساش المتابعة الطبية متاعك إنت.',
          'عادي تحسّ روحك تعبان ولا مغلوب. هذا موش فشل.',
          'اكتب المعلومات المهمّة (الدواء، المواعيد، النوامر) في كرّاس واحد باش تخفّف على راسك.',
        ],
        warn: [
          'تعب كبير، ما تجيكش النومة، ولا حزن يدوم أكثر من جمعتين: احكي مع طبيبك.',
          'كان جاوك أفكار سوداء ولا خطر على روحك: احكي مع طبيب توّا، وفي حالة استعجالية كلّم 190.',
        ],
      },
    ],
  },
  fr: {
    kicker: 'Conseils pour les aidants',
    title: 'Des gestes simples pour aider un proche à la maison',
    intro: 'Quelques repères pratiques pour que la personne que vous accompagnez soit en sécurité et à l’aise — et vous aussi.',
    disclaimer: 'Ces conseils sont généraux et ne remplacent pas l’avis d’un professionnel de santé.',
    open: 'Voir les conseils',
    close: 'Fermer',
    whenTitle: 'Quand demander l’avis d’un professionnel',
    emergency: 'En cas d’urgence : appelez le SAMU au',
    tips: [
      {
        title: 'Lever et déplacer une personne en sécurité',
        summary: 'Les bons gestes pour protéger votre proche et votre dos.',
        points: [
          'Expliquez chaque geste avant de le faire et laissez la personne participer autant qu’elle le peut.',
          'Pliez les genoux, gardez le dos droit et la personne près de vous. Ne la tirez jamais par les bras ou le cou.',
          'Dégagez le passage (tapis, fils, objets) et faites-lui porter des chaussures fermées et antidérapantes.',
          'Faites-la asseoir quelques instants au bord du lit avant de se lever, pour éviter les vertiges.',
          'Si elle utilise une canne ou un déambulateur, gardez-le toujours à portée de main.',
          'Si la personne est lourde ou ne tient pas debout, faites-vous aider par une deuxième personne.',
        ],
        warn: [
          'Elle ne peut plus se lever ou marcher alors qu’elle le pouvait : parlez-en au médecin ou à l’infirmier.',
          'Après une chute avec douleur forte ou impossibilité de bouger : ne la relevez pas de force et appelez le 190.',
        ],
      },
      {
        title: 'Prévenir les escarres',
        summary: 'Une personne qui reste longtemps couchée ou assise a besoin d’une attention particulière pour sa peau.',
        points: [
          'Changez régulièrement sa position, selon les conseils de l’infirmier, sans la laisser longtemps sur le même côté.',
          'Regardez sa peau chaque jour, surtout les talons, les fesses, le bas du dos, les coudes et les hanches.',
          'Gardez la peau propre et sèche, et changez vite les draps ou protections mouillés.',
          'Gardez les draps bien tendus, sans plis ni miettes, et utilisez des coussins entre les genoux et sous les mollets.',
          'Ne frottez pas et ne massez pas une zone rouge.',
          'Encouragez-la à boire et à bien manger, selon ce que le médecin autorise.',
        ],
        warn: [
          'Une rougeur qui ne disparaît pas après un changement de position, une cloque ou une plaie : contactez l’infirmier ou le médecin.',
          'Une plaie qui sent mauvais ou s’accompagne de fièvre : consultez le médecin le jour même.',
        ],
      },
      {
        title: 'Organiser les médicaments à la maison',
        summary: 'Un peu d’organisation évite les oublis et les erreurs.',
        points: [
          'Tenez une liste à jour : nom de chaque médicament, à quoi il sert, quand le prendre et qui l’a prescrit. Emportez-la à chaque consultation.',
          'Utilisez un pilulier semainier, rempli une fois par semaine.',
          'Ne modifiez, n’arrêtez et ne doublez jamais une prise sans demander au médecin ou au pharmacien.',
          'Rangez les médicaments dans un endroit sec, à l’abri de la chaleur et hors de portée des enfants.',
          'Vérifiez les dates de péremption et rapportez les anciens médicaments à la pharmacie.',
          'Demandez au pharmacien avant d’ajouter un médicament sans ordonnance ou une plante.',
        ],
        warn: [
          'Un effet inhabituel après un nouveau médicament (somnolence forte, confusion, boutons) : parlez-en au médecin ou au pharmacien.',
          'Une prise en trop par erreur, un visage qui gonfle ou une difficulté à respirer : appelez le 190.',
        ],
      },
      {
        title: 'Accompagner un proche après un AVC',
        summary: 'Patience et encouragements comptent beaucoup dans la récupération.',
        points: [
          'Suivez le programme donné par l’équipe soignante (kinésithérapeute, orthophoniste…) et faites avec lui les exercices conseillés.',
          'Laissez-le faire seul ce qu’il peut, même si c’est plus lent.',
          'Parlez lentement, avec des phrases courtes, et laissez-lui le temps de répondre.',
          'Placez ses affaires du côté où il voit et bouge le mieux, et aménagez la maison pour éviter les chutes.',
          'Aux repas, installez-le bien assis et proposez de petites bouchées. S’il tousse ou s’étouffe en mangeant, signalez-le au médecin.',
          'Tristesse et irritabilité sont fréquentes après un AVC : parlez-en au médecin.',
        ],
        warn: [
          'Signes soudains d’un nouvel AVC (visage qui tombe, bras ou jambe faible, parole confuse) : appelez immédiatement le 190 et notez l’heure.',
          'Des fausses routes répétées ou de la fièvre : contactez le médecin.',
        ],
      },
      {
        title: 'Prévenir les chutes à la maison',
        summary: 'De petits aménagements réduisent beaucoup le risque.',
        points: [
          'Éclairez bien la maison et laissez une veilleuse la nuit entre la chambre et les toilettes.',
          'Retirez les tapis glissants, les fils et les objets qui encombrent le passage.',
          'Installez des barres d’appui et un tapis antidérapant dans la salle de bain et les toilettes.',
          'Gardez les objets du quotidien à portée de main, sans avoir à monter sur une chaise ou un escabeau.',
          'Préférez des chaussures fermées et bien tenues aux pantoufles qui glissent.',
          'Faites contrôler la vue régulièrement et demandez au médecin si un médicament peut donner des vertiges.',
        ],
        warn: [
          'Des chutes répétées ou des vertiges fréquents : parlez-en au médecin.',
          'Après une chute avec choc à la tête, perte de connaissance ou impossibilité de bouger : ne la relevez pas et appelez le 190.',
        ],
      },
      {
        title: 'Prendre soin de soi quand on est aidant',
        summary: 'Pour pouvoir aider, vous aussi devez aller bien.',
        points: [
          'Acceptez de l’aide : partagez les tâches avec la famille, même quelques heures par semaine.',
          'Gardez du temps pour dormir, manger et sortir un peu.',
          'Parlez de ce que vous ressentez à une personne de confiance.',
          'N’oubliez pas votre propre suivi médical.',
          'Se sentir fatigué ou dépassé est normal. Ce n’est pas un échec.',
          'Notez les informations importantes (médicaments, rendez-vous, numéros) dans un seul carnet pour vous alléger l’esprit.',
        ],
        warn: [
          'Un épuisement, des troubles du sommeil ou une tristesse qui dure plus de deux semaines : parlez-en à votre médecin.',
          'Des idées noires ou l’envie de vous faire du mal : parlez-en tout de suite à un médecin, et en urgence appelez le 190.',
        ],
      },
    ],
  },
};

export function CareTips({ language }: { language: Language }) {
  const t = copy[language];
  const baseId = useId();
  const [open, setOpen] = useState<number[]>([]);
  const toggle = (index: number) =>
    setOpen((current) => (current.includes(index) ? current.filter((i) => i !== index) : [...current, index]));

  return (
    <section id="conseils" className="section tips-tool" aria-labelledby={`${baseId}-title`}>
      <div className="container">
        <div className="section-heading">
          <span className="section-kicker">{t.kicker}</span>
          <h2 id={`${baseId}-title`} className="display-title">{t.title}</h2>
          <p>{t.intro}</p>
        </div>
        <p className="tips-disclaimer"><Info aria-hidden="true" /><span>{t.disclaimer}</span></p>
        <div className="tips-grid">
          {t.tips.map((tip, index) => {
            const Icon = icons[index];
            const isOpen = open.includes(index);
            const panelId = `${baseId}-panel-${index}`;
            return (
              <article key={index} className={`tips-card${isOpen ? ' is-open' : ''}`} data-testid={`tip-card-${index}`}>
                <div className="tips-card-head">
                  <span className="tips-icon"><Icon aria-hidden="true" /></span>
                  <h3>{tip.title}</h3>
                  <p>{tip.summary}</p>
                </div>
                <button
                  type="button"
                  className="tips-toggle"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggle(index)}
                >
                  <span>{isOpen ? t.close : t.open}</span>
                  <ChevronDown aria-hidden="true" />
                </button>
                <div id={panelId} className="tips-panel" hidden={!isOpen}>
                  <ul className="tips-points">
                    {tip.points.map((point) => <li key={point}>{point}</li>)}
                  </ul>
                  <div className="tips-warn">
                    <h4>{t.whenTitle}</h4>
                    <ul>
                      {tip.warn.map((line) => <li key={line}>{line}</li>)}
                    </ul>
                    <p className="tips-emergency">
                      <Phone aria-hidden="true" />
                      <span>{t.emergency} <a href="tel:190" dir="ltr">190</a></span>
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
