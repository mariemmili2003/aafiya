import { type FormEvent, useEffect, useRef, useState } from 'react';
import {
  Activity, ArrowLeft, ArrowRight, BookOpen,
  BriefcaseMedical, Check, ClipboardList, HeartHandshake,
  MapPin, Menu, Search, ShieldCheck, Stethoscope, UserRound,
  UsersRound, X,
} from 'lucide-react';

type Language = 'ar' | 'fr';
type ModalKind = 'download' | 'login' | 'professional' | 'contact' | 'privacy' | 'terms' | 'social' | null;

const copy = {
  ar: {
    langLabel: 'Français', nav: ['الخدمات', 'كيفاش تخدم', 'علاش Afiya', 'للمهنيين'],
    login: 'دخول', heroKicker: 'الرعاية الصحية، أقرب لعايلتك',
    heroTitle: 'تلقى الرعاية اللي تستحقّها عايلتك، بكل طمأنينة.',
    heroIntro: 'Afiya تعاونك تكتشف خدمات الصحة والعناية في تونس — بطريقة واضحة، قريبة، وعلى قدّ احتياجات عايلتك.',
    serviceLabel: 'شنوّة الخدمة اللي تلوج عليها؟', servicePlaceholder: 'مثال: تمريض، علاج طبيعي…',
    locationLabel: 'وين؟', locationPlaceholder: 'اختار الولاية', searchButton: 'لوّج',
    searchHint: 'اختار خدمة وولاية باش تعرف أكثر على الخيارات المتوفّرة في Afiya.',
    trust: ['خدمات متنوّعة', 'تجربة واضحة للعائلات', 'من تونس ولتونس', 'التحقّق من المهنيين قيد التطوير'],
    categoryKicker: 'خدمات على قدّ الحاجة', categoryTitle: 'الرعاية موش كيف كيف. تلقى اللي يناسبكم.',
    categoryIntro: 'من المتابعة الصحية للعناية اليومية، اكتشف المجالات اللي تجمعها Afiya في بلاصة وحدة.',
    catNames: ['خدمات صحية', 'شبه طبية', 'علاج طبيعي', 'إعادة التأهيل', 'رعاية ومرافقة', 'مساعدة شخصية'],
    catDescriptions: ['اكتشف الأطباء والاختصاصيين في الصحة.', 'مرافقة تمريضية وخدمات شبه طبية.', 'علاج طبيعي وتمارين بالتنسيق مع المختص.', 'مرافقة في مسار إعادة التأهيل واسترجاع القدرات.', 'مساندة إنسانية في اليومي وللعايلة.', 'مساعدة شخصية في الأنشطة اليومية والعناية في الدار.'],
    resultsTitle: 'المجالات اللي تطابق بحثك', noMatches: 'ما لقيناش مجال مطابق. جرّب كلمات أخرى.',
    noListings: 'قائمة المهنيين في الولاية هاذي مازالت موش متوفّرة على Afiya. ما نعرضوش أسماء ولا مواعيد غير مؤكّدة.',
    categorySelected: 'اخترت: ', reset: 'امسح الاختيار',
    howKicker: 'بكل وضوح', howTitle: 'خطوات بسيطة، من أوّل بحث لأول تواصل.',
    howIntro: 'نحبّو نوصلولك للمعلومة بطريقة مفهومة، من غير وعود زايدة.',
    steps: [
      ['حدّد شنوّة تحتاج', 'اختار نوع الخدمة والولاية اللي تناسبك. تنجّم تبدأ حتى كانك مازلت تستكشف.'],
      ['اكتشف المجالات', 'تعرّف على أنواع العناية المتوفّرة والمعلومات اللي تهمّك قبل ما تاخو قرار.'],
      ['تواصل وقت تكون جاهز', 'كي تتوفّر معلومات التواصل على المنصّة، تنجّم تتصل مباشرة بالمهني أو بمقدّم الخدمة.'],
    ],
    whyKicker: 'Afiya، على طريقتنا', whyTitle: 'خاطر العناية تبدأ بالثقة وباللي يفهمك.',
    why: [
      ['قريبة من واقعنا', 'منصّة تونسية، تتعامل مع احتياجات العائلات والمناطق في تونس.'],
      ['المعلومة قبل كل شيء', 'نوضّحلك شنوّة معروف وشنوّة مازال قيد التطوير، بلا وعود ولا نتائج مضمونة.'],
      ['العناية أوسع من العيادة', 'نجمعو مجالات الصحة، التأهيل، الرعاية والمساعدة الشخصية.'],
    ],
    verification: 'التحقّق من مقدّمي الخدمات مازال قيد التطوير. للمهنيين المرخّص لهم، نعملو على التثبّت من المؤهّلات والتراخيص. ولمقدّمي المساعدة الشخصية، التثبّت يكون من الهوية والمعلومات المرجعية المناسبة — موش نفس التحقّق المهني.',
    gift: 'هدية مجانية من Afiya ❤️', organizerTitle: 'دفتر صحة العايلة',
    organizerSubtitle: 'كل ما يهمّ صحة وعناية عايلتك، منظّم في بلاصة وحدة.',
    organizerDescription: 'مواعيد الأطباء، الأدوية، التحاليل، وأرقام المهنيين الصحيين... الكل تنجّم تنظّمو وتلقاه وقت تحتاجو.',
    organizerButton: 'حمّل دفترِك المجاني',
    organizerHelper: 'مجاني · ساهل للاستعمال · تنجّم تطبعو ولا تستعملو ديجيتال',
    notebook: 'دفتر صحة العايلة', notebookTabs: ['مواعيد', 'أدوية', 'تحاليل'], row1: 'الموعد الجاي', row2: 'ملاحظات صحية', row3: 'أرقام مهمّة', mockLabel: 'نموذج توضيحي',
    proKicker: 'للمهنيين ومقدّمي الخدمات', proTitle: 'تقدّم خدمات في الصحة ولا العناية؟', proText: 'Afiya تخدم على فضاء يجمع المهنيين ومقدّمي الخدمات بالعائلات. سجّل اهتمامك باش توصلك معلومات وقت يكون الانضمام متاح.',
    proButton: 'عبّر على اهتمامك', finalKicker: 'نبدأو من احتياجكم', finalTitle: 'كل عايلة عندها حكايتها.', finalText: 'اكتشف مجالات العناية، وخلّي بحثك يبدأ من الحاجة اللي تهمّكم اليوم.',
    browseButton: 'اكتشف الخدمات', finalProButton: 'للمهنيين', footerTag: 'الرعاية الصحية والعناية، أقرب للعايلة التونسية.',
    footerRights: 'Afiya. جميع الحقوق محفوظة.', footerNote: 'منصّة في طور التطوير.',
    downloadTitle: 'دفتر صحة العايلة', downloadText: 'الـPDF قاعد يتحضّر وماهوش متوفّر للتحميل توّة. ما عملنا حتى تحميل وهمي — ارجع للصفحة قريب باش تلقاه وقت يكون حاضر.',
    close: 'سكّر', understood: 'واضح', loginTitle: 'الدخول لـAfiya', loginText: 'تسجيل الدخول موش متاح توّة. المنصّة في طور التطوير، وما نطلبوش معلومات حسابك في المرحلة هاذي.',
    professionalTitle: 'خلّينا على تواصل', professionalText: 'الانضمام للمهنيين مازال موش مفتوح. ما فماش فورم ولا طريقة تسجيل في الوقت الحالي.',
    sendInterest: 'واضح', contactTitle: 'التواصل مع Afiya', contactText: 'معلومات التواصل الرسمية مازالت موش منشورة. ما تبعثش معلومات صحية ولا شخصية عبر قنوات غير مؤكّدة.',
    privacyTitle: 'الخصوصية', privacyText: 'الصفحة هاذي ما فيهاش فورم ولا تجمع معلومات شخصية. سياسة الخصوصية التفصيلية باش تكون متاحة قبل ما نطلبو أي معلومات.',
    termsTitle: 'شروط الاستخدام', termsText: 'Afiya مازالت في طور التطوير. شروط استعمال الخدمات باش تكون متاحة قبل فتح التسجيل أو الحجز.',
    socialTitle: 'صفحاتنا الرسمية', socialText: 'صفحات Afiya الرسمية على شبكات التواصل باش نضيفوها وقت تكون جاهزة. ما فماش حسابات مؤكّدة توّة.',
    searchAria: 'بحث عن خدمة صحية أو مساعدة', locationAria: 'اختيار الولاية', mobileMenu: 'حلّ القائمة', closeMenu: 'سكّر القائمة', footerServices: 'الخدمات', footerPro: 'للمهنيين', footerAbout: 'على Afiya', footerContact: 'اتصل بينا', footerPrivacy: 'الخصوصية', footerTerms: 'شروط الاستخدام', footerSocial: 'شبكات التواصل',
    artNote: ['العناية تبدأ', 'بخطوة واضحة.'], artLabel: 'معاكم، خطوة بخطوة', homeAria: 'Afiya — الصفحة الرئيسية', governorateLabel: 'الولاية: ',
    titleMeta: 'Afiya — الرعاية اللي تناسب عايلتك', descriptionMeta: 'اكتشف خدمات الصحة، شبه الطبية، إعادة التأهيل، الرعاية والمساعدة الشخصية في تونس مع Afiya.',
  },
  fr: {
    langLabel: 'العربية', nav: ['Services', 'Comment ça marche', 'Pourquoi Afiya', 'Professionnels'],
    login: 'Connexion', heroKicker: 'Les soins, plus proches de votre famille',
    heroTitle: 'Trouvez les soins dont votre famille a besoin, en toute confiance.',
    heroIntro: 'Afiya vous aide à découvrir des services de santé et d’accompagnement en Tunisie — avec clarté, proximité et selon les besoins de votre famille.',
    serviceLabel: 'Quel service recherchez-vous ?', servicePlaceholder: 'Ex. soins infirmiers, kiné…',
    locationLabel: 'Où ?', locationPlaceholder: 'Choisir un gouvernorat', searchButton: 'Rechercher',
    searchHint: 'Choisissez un service et un gouvernorat pour découvrir les options présentées sur Afiya.',
    trust: ['Des services variés', 'Une expérience claire pour les familles', 'De Tunisie, pour la Tunisie', 'Vérification des prestataires en préparation'],
    categoryKicker: 'Des services selon vos besoins', categoryTitle: 'Chaque parcours est différent. Trouvons le bon point de départ.',
    categoryIntro: 'Du suivi de santé à l’accompagnement au quotidien, découvrez les domaines réunis par Afiya.',
    catNames: ['Soins de santé', 'Paramédical', 'Kinésithérapie', 'Rééducation', 'Accompagnement', 'Aide personnelle'],
    catDescriptions: ['Découvrez les médecins et spécialistes de santé.', 'Soins infirmiers et services paramédicaux.', 'Kinésithérapie et exercices en lien avec un professionnel.', 'Un accompagnement dans le parcours de rééducation.', 'Un soutien humain au quotidien, pour vous et vos proches.', 'Une aide adaptée aux activités de tous les jours et aux soins à domicile.'],
    resultsTitle: 'Domaines correspondant à votre recherche', noMatches: 'Aucun domaine ne correspond. Essayez d’autres mots.',
    noListings: 'Les professionnels de ce gouvernorat ne sont pas encore répertoriés sur Afiya. Nous n’affichons aucun nom ni rendez-vous non confirmé.',
    categorySelected: 'Sélection : ', reset: 'Effacer la sélection',
    howKicker: 'En toute clarté', howTitle: 'Quelques étapes, de la recherche au premier contact.',
    howIntro: 'Nous voulons rendre l’information facile à comprendre, sans promesses excessives.',
    steps: [
      ['Précisez votre besoin', 'Choisissez un type de service et un gouvernorat. Vous pouvez commencer même si vous explorez encore.'],
      ['Découvrez les domaines', 'Parcourez les types de soins proposés et les informations utiles avant de prendre une décision.'],
      ['Contactez au bon moment', 'Lorsque les coordonnées seront disponibles sur la plateforme, vous pourrez contacter directement le professionnel ou le prestataire.'],
    ],
    whyKicker: 'Afiya, à notre façon', whyTitle: 'Parce que prendre soin commence par la confiance et l’écoute.',
    why: [
      ['Ancrée dans notre quotidien', 'Une plateforme tunisienne, attentive aux besoins des familles et des régions de Tunisie.'],
      ['La clarté avant tout', 'Nous distinguons ce qui est disponible de ce qui est en préparation, sans promesses ni résultats garantis.'],
      ['Le soin ne s’arrête pas au cabinet', 'Nous réunissons santé, rééducation, accompagnement et aide personnelle.'],
    ],
    verification: 'La vérification des prestataires est en préparation. Pour les professionnels réglementés, nous travaillons à contrôler les qualifications et autorisations. Pour l’aide personnelle, les contrôles porteront sur l’identité et des références adaptées — il ne s’agit pas d’une validation de qualification médicale.',
    gift: 'Un cadeau gratuit d’Afiya ❤️', organizerTitle: 'Le carnet santé de la famille',
    organizerSubtitle: 'Tout ce qui compte pour la santé et le bien-être de votre famille, organisé au même endroit.',
    organizerDescription: 'Rendez-vous médicaux, médicaments, analyses et coordonnées des professionnels de santé… organisez vos informations et retrouvez-les quand vous en avez besoin.',
    organizerButton: 'Recevoir votre carnet gratuit',
    organizerHelper: 'Gratuit · Facile à utiliser · À imprimer ou à utiliser en version numérique',
    notebook: 'Carnet santé de la famille', notebookTabs: ['Rendez-vous', 'Médicaments', 'Analyses'], row1: 'Prochain rendez-vous', row2: 'Notes de santé', row3: 'Contacts utiles', mockLabel: 'Aperçu illustratif',
    proKicker: 'Professionnels et prestataires', proTitle: 'Vous proposez des soins ou des services d’accompagnement ?', proText: 'Afiya prépare un espace pour rapprocher professionnels, prestataires et familles. Manifestez votre intérêt pour recevoir les informations lorsque les inscriptions seront ouvertes.',
    proButton: 'Manifester mon intérêt', finalKicker: 'Commençons par votre besoin', finalTitle: 'Chaque famille a son histoire.', finalText: 'Explorez les domaines de soins et commencez votre recherche par ce qui compte pour vous aujourd’hui.',
    browseButton: 'Découvrir les services', finalProButton: 'Espace professionnels', footerTag: 'Les soins et l’accompagnement, plus proches des familles tunisiennes.',
    footerRights: 'Afiya. Tous droits réservés.', footerNote: 'Plateforme en développement.',
    downloadTitle: 'Le carnet santé de la famille', downloadText: 'Le PDF est en préparation et n’est pas encore disponible au téléchargement. Aucun faux téléchargement n’a été lancé — revenez bientôt pour le retrouver lorsqu’il sera prêt.',
    close: 'Fermer', understood: 'Compris', loginTitle: 'Connexion à Afiya', loginText: 'La connexion n’est pas encore disponible. La plateforme est en développement et ne vous demande aucune information de compte à ce stade.',
    professionalTitle: 'Restons en contact', professionalText: 'Les inscriptions des professionnels ne sont pas encore ouvertes. Aucun formulaire ni moyen d’inscription n’est disponible pour le moment.',
    sendInterest: 'Compris', contactTitle: 'Contacter Afiya', contactText: 'Les coordonnées officielles ne sont pas encore publiées. N’envoyez pas d’informations de santé ou personnelles par un canal non confirmé.',
    privacyTitle: 'Confidentialité', privacyText: 'Cette page ne contient pas de formulaire et ne recueille pas de données personnelles. Une politique de confidentialité détaillée sera disponible avant toute collecte d’informations.',
    termsTitle: 'Conditions d’utilisation', termsText: 'Afiya est en cours de développement. Les conditions d’utilisation seront publiées avant l’ouverture des inscriptions ou des réservations.',
    socialTitle: 'Nos pages officielles', socialText: 'Les pages officielles d’Afiya sur les réseaux sociaux seront ajoutées lorsqu’elles seront prêtes. Aucun compte n’est confirmé pour le moment.',
    searchAria: 'Rechercher un service de santé ou d’aide', locationAria: 'Choisir un gouvernorat', mobileMenu: 'Ouvrir le menu', closeMenu: 'Fermer le menu', footerServices: 'Services', footerPro: 'Professionnels', footerAbout: 'À propos', footerContact: 'Contact', footerPrivacy: 'Confidentialité', footerTerms: 'Conditions', footerSocial: 'Réseaux sociaux',
    artNote: ['Le soin commence', 'par un pas clair.'], artLabel: 'À vos côtés, pas à pas', homeAria: 'Afiya — accueil', governorateLabel: 'Gouvernorat : ',
    titleMeta: 'Afiya — Des soins adaptés à votre famille', descriptionMeta: 'Découvrez des services de santé, paramédicaux, de rééducation, d’accompagnement et d’aide personnelle en Tunisie avec Afiya.',
  },
} as const;

const governors = [
  ['Tunis', 'تونس'], ['Ariana', 'أريانة'], ['Ben Arous', 'بن عروس'], ['Manouba', 'منوبة'],
  ['Nabeul', 'نابل'], ['Zaghouan', 'زغوان'], ['Bizerte', 'بنزرت'], ['Béja', 'باجة'],
  ['Jendouba', 'جندوبة'], ['Le Kef', 'الكاف'], ['Siliana', 'سليانة'], ['Sousse', 'سوسة'],
  ['Monastir', 'المنستير'], ['Mahdia', 'المهدية'], ['Sfax', 'صفاقس'], ['Kairouan', 'القيروان'],
  ['Kasserine', 'القصرين'], ['Sidi Bouzid', 'سيدي بوزيد'], ['Gabès', 'قابس'], ['Médenine', 'مدنين'],
  ['Tataouine', 'تطاوين'], ['Gafsa', 'قفصة'], ['Tozeur', 'توزر'], ['Kébili', 'قبلي'],
];

const categoryIcons = [Stethoscope, HeartHandshake, Activity, ClipboardList, UsersRound, UserRound];
const whyIcons = [MapPin, BookOpen, HeartHandshake];

function Brand() {
  return <span className="brand-mark" aria-hidden="true"><HeartHandshake /></span>;
}

function App() {
  const [language, setLanguage] = useState<Language>('ar');
  const [menuOpen, setMenuOpen] = useState(false);
  const [serviceQuery, setServiceQuery] = useState('');
  const [governorate, setGovernorate] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [activeCategory, setActiveCategory] = useState<number | null>(null);
  const [modal, setModal] = useState<ModalKind>(null);
  const modalCloseRef = useRef<HTMLButtonElement>(null);
  const t = copy[language];
  const rtl = language === 'ar';

  useEffect(() => {
    document.documentElement.lang = language === 'ar' ? 'aeb' : 'fr';
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    document.title = t.titleMeta;
    let description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!description) {
      description = document.createElement('meta');
      description.name = 'description';
      document.head.appendChild(description);
    }
    description.content = t.descriptionMeta;
    const ogTitle = document.querySelector<HTMLMetaElement>('meta[property="og:title"]') || document.createElement('meta');
    ogTitle.setAttribute('property', 'og:title');
    ogTitle.content = t.titleMeta;
    if (!ogTitle.parentElement) document.head.appendChild(ogTitle);
    const ogDescription = document.querySelector<HTMLMetaElement>('meta[property="og:description"]') || document.createElement('meta');
    ogDescription.setAttribute('property', 'og:description');
    ogDescription.content = t.descriptionMeta;
    if (!ogDescription.parentElement) document.head.appendChild(ogDescription);
  }, [language, rtl, t.descriptionMeta, t.titleMeta]);

  useEffect(() => {
    if (!modal) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    modalCloseRef.current?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setModal(null);
      if (event.key === 'Tab') {
        const dialog = document.querySelector<HTMLElement>('[role="dialog"]');
        const focusable = dialog?.querySelectorAll<HTMLElement>('button,a[href]');
        if (!focusable?.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = previousOverflow;
      opener?.focus();
    };
  }, [modal]);

  const toggleLanguage = () => {
    const next: Language = language === 'ar' ? 'fr' : 'ar';
    // Keep the search box in sync with the newly selected language.
    const matchedIndex = activeCategory ?? copy[language].catNames.findIndex(name => name === serviceQuery.trim());
    if (matchedIndex >= 0) setServiceQuery(copy[next].catNames[matchedIndex]);
    setLanguage(next);
    setMenuOpen(false);
  };
  const navLinks = [
    ['#services', t.nav[0]], ['#how-it-works', t.nav[1]], ['#why-afiya', t.nav[2]], ['#professionals', t.nav[3]],
  ];
  const serviceMatches = t.catNames.map((name, index) => ({ name, index }))
    .filter(({ name, index }) => {
      const value = serviceQuery.trim().toLocaleLowerCase();
      return !value || name.toLocaleLowerCase().includes(value) || t.catDescriptions[index].toLocaleLowerCase().includes(value);
    })
    .filter(({ index }) => activeCategory === null || index === activeCategory);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    const query = serviceQuery.trim().toLocaleLowerCase();
    const found = query ? t.catNames.findIndex(name => name.toLocaleLowerCase().includes(query)) : -1;
    setActiveCategory(found >= 0 ? found : null);
    document.getElementById('services')?.scrollIntoView({ behavior: 'smooth' });
  }

  function selectCategory(index: number) {
    setActiveCategory(current => current === index ? null : index);
    setServiceQuery(t.catNames[index]);
    setSubmitted(true);
    document.getElementById('hero-search')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  const closeModal = () => setModal(null);
  const modalTitle = modal === 'download' ? t.downloadTitle
    : modal === 'professional' ? t.professionalTitle
    : modal === 'contact' ? t.contactTitle
    : modal === 'privacy' ? t.privacyTitle
    : modal === 'terms' ? t.termsTitle
    : modal === 'social' ? t.socialTitle
    : t.loginTitle;
  const modalText = modal === 'download' ? t.downloadText
    : modal === 'professional' ? t.professionalText
    : modal === 'contact' ? t.contactText
    : modal === 'privacy' ? t.privacyText
    : modal === 'terms' ? t.termsText
    : modal === 'social' ? t.socialText
    : t.loginText;

  return (
    <div className={`site-shell${rtl ? ' arabic' : ''}`} dir={rtl ? 'rtl' : 'ltr'}>
      <header className="topbar">
        <div className="container nav-row">
          <a className="brand" href="#home" aria-label={t.homeAria} data-testid="link-home"><Brand /><span>Afiya</span></a>
          <nav className={`nav-links${menuOpen ? ' is-open' : ''}`} aria-label={rtl ? 'التنقّل الرئيسي' : 'Navigation principale'}>
            {navLinks.map(([href, label]) => <a key={href} href={href} onClick={() => setMenuOpen(false)} data-testid={`link-nav-${href.slice(1)}`}>{label}</a>)}
          </nav>
          <div className="nav-actions">
            <button type="button" className="lang-button" onClick={toggleLanguage} aria-label={rtl ? 'Changer la langue en français' : 'تغيير اللغة إلى العربية'} data-testid="button-language">{t.langLabel}</button>
            <button type="button" className="login-link" onClick={() => setModal('login')} data-testid="button-login">{t.login}</button>
            <button type="button" className="mobile-menu" aria-label={menuOpen ? t.closeMenu : t.mobileMenu} aria-expanded={menuOpen} onClick={() => setMenuOpen(open => !open)} data-testid="button-mobile-menu">{menuOpen ? <X /> : <Menu />}</button>
          </div>
        </div>
      </header>

      <main>
        <section id="home" className="hero">
          <div className="container hero-grid">
            <div className="hero-copy">
              <div className="section-kicker reveal">{t.heroKicker}</div>
              <h1 className="display-title reveal reveal-delay">{t.heroTitle}</h1>
              <p className="hero-intro reveal reveal-delay-2">{t.heroIntro}</p>
              <form id="hero-search" className="search-panel reveal reveal-delay-2" onSubmit={submitSearch} role="search">
                <label className="search-field">
                  <Search aria-hidden="true" />
                  <span className="sr-only">{t.serviceLabel}</span>
                  <input type="search" value={serviceQuery} onChange={event => { setServiceQuery(event.target.value); if (submitted) setSubmitted(false); }} placeholder={t.servicePlaceholder} aria-label={t.searchAria} data-testid="input-service-search" />
                </label>
                <label className="search-field">
                  <MapPin aria-hidden="true" />
                  <span className="sr-only">{t.locationLabel}</span>
                  <select value={governorate} onChange={event => { setGovernorate(event.target.value); if (submitted) setSubmitted(false); }} aria-label={t.locationAria} data-testid="select-governorate">
                    <option value="">{t.locationPlaceholder}</option>
                    {governors.map(([fr, ar]) => <option key={fr} value={fr}>{rtl ? ar : fr}</option>)}
                  </select>
                </label>
                <button className="btn btn-primary" type="submit" data-testid="button-search"><Search aria-hidden="true" />{t.searchButton}</button>
                {submitted && <div className="search-results" role="status" aria-live="polite" data-testid="status-search-results">
                  <strong>{governorate ? `${t.governorateLabel}${governors.find(([fr]) => fr === governorate)?.[rtl ? 1 : 0] ?? governorate}` : t.resultsTitle}</strong>
                  {governorate ? <span>{t.noListings}</span> : serviceMatches.length ? <div className="result-pills">{serviceMatches.map(({ name, index }) => <button type="button" key={name} onClick={() => { setActiveCategory(index); document.getElementById(`category-${index}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }}>{name}</button>)}</div> : <span>{t.noMatches}</span>}
                </div>}
              </form>
              <p className="hero-footnote">{t.searchHint}</p>
            </div>
            <div className="hero-art" aria-label={rtl ? 'رسم توضيحي لعائلة في محيط هادئ' : 'Illustration d’une famille dans un cadre apaisant'} role="img">
              <div className="care-illustration" aria-hidden="true">
                <div className="sun-disc" /><div className="arch-line" />
                <div className="art-ground" /><div className="art-leaf leaf-one" /><div className="art-leaf leaf-two" /><div className="art-leaf leaf-three" />
                <div className="art-person"><div className="person-hair" /><div className="person-head" /><div className="person-body" /><div className="person-arm" /></div>
                <div className="art-note">{t.artNote[0]}<br />{t.artNote[1]}</div>
                <div className="art-label">{t.artLabel}</div>
              </div>
            </div>
          </div>
        </section>

        <div className="trust-strip" aria-label={rtl ? 'مبادئ Afiya' : 'Les engagements Afiya'}>
          <div className="container trust-inner">
            {t.trust.map((item, index) => <span key={item} data-testid={`text-trust-${index}`}><Check aria-hidden="true" />{item}</span>)}
          </div>
        </div>

        <section id="services" className="section services-section">
          <div className="container">
            <div className="section-heading">
              <span className="section-kicker">{t.categoryKicker}</span>
              <h2 className="display-title">{t.categoryTitle}</h2>
              <p>{t.categoryIntro}</p>
            </div>
            <div className="category-grid">
              {t.catNames.map((name, index) => {
                const Icon = categoryIcons[index];
                const isActive = activeCategory === index;
                return <button type="button" key={name} id={`category-${index}`} className={`category-card${isActive ? ' active' : ''}`} aria-pressed={isActive} onClick={() => selectCategory(index)} data-testid={`button-category-${index}`}>
                  <span className="category-icon"><Icon aria-hidden="true" /></span>
                  <h3>{name}</h3><p>{t.catDescriptions[index]}</p>
                </button>;
              })}
            </div>
            <div className="category-feedback" aria-live="polite" data-testid="status-category">
              {activeCategory !== null ? <>{t.categorySelected}{t.catNames[activeCategory]} <button type="button" className="lang-button" onClick={() => { setActiveCategory(null); setServiceQuery(''); setSubmitted(false); }} data-testid="button-clear-category">{t.reset}</button></> : null}
              {submitted && !governorate && serviceMatches.length === 0 ? t.noMatches : ''}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="section steps-section">
          <div className="container steps-layout">
            <div className="steps-heading">
              <span className="section-kicker">{t.howKicker}</span>
              <h2 className="display-title">{t.howTitle}</h2>
              <p>{t.howIntro}</p>
            </div>
            <div className="step-list">
              {t.steps.map(([title, description], index) => <article className="step-item" key={title}>
                <span className="step-number">0{index + 1}</span>
                <div><h3>{title}</h3><p>{description}</p></div>
              </article>)}
            </div>
          </div>
        </section>

        <section id="why-afiya" className="section why-section">
          <div className="container why-inner">
            <span className="section-kicker">{t.whyKicker}</span>
            <h2 className="display-title">{t.whyTitle}</h2>
            <div className="why-grid">
              {t.why.map(([title, description], index) => {
                const Icon = whyIcons[index];
                return <article className="why-item" key={title}><Icon aria-hidden="true" /><h3>{title}</h3><p>{description}</p></article>;
              })}
            </div>
            <aside className="verification-note"><ShieldCheck aria-hidden="true" /> {t.verification}</aside>
          </div>
        </section>

        <section className="organizer-section" id="family-organizer">
          <div className="container organizer-layout">
            <div className="organizer-copy">
              <span className="gift-label">{t.gift}</span>
              <h2 className="display-title">{t.organizerTitle}</h2>
              <p className="organizer-subtitle">{t.organizerSubtitle}</p>
              <p>{t.organizerDescription}</p>
              <button className="btn btn-primary" type="button" onClick={() => setModal('download')} data-testid="button-download-organizer"><ClipboardList aria-hidden="true" />{t.organizerButton}</button>
              <p className="helper-line">{t.organizerHelper}</p>
            </div>
            <div className="organizer-mockup" aria-label={t.mockLabel}>
              <div className="notebook" dir={rtl ? 'rtl' : 'ltr'}>
                <span className="notebook-sticker">{t.mockLabel}</span>
                <div className="notebook-header"><span className="notebook-title">{t.notebook}</span><span className="notebook-mark">Afiya</span></div>
                <div className="notebook-tabs">{t.notebookTabs.map(tab => <span key={tab}>{tab}</span>)}</div>
                <div className="notebook-row"><b>{t.row1}</b><span /></div>
                <div className="notebook-row"><b>{t.row2}</b><span className="short" /></div>
                <div className="notebook-row"><b>{t.row3}</b><span /></div>
              </div>
            </div>
          </div>
        </section>

        <section id="professionals" className="pro-section">
          <div className="container pro-layout">
            <div className="pro-copy">
              <span className="section-kicker">{t.proKicker}</span>
              <h2 className="display-title">{t.proTitle}</h2>
              <p>{t.proText}</p>
            </div>
            <button type="button" className="btn btn-quiet pro-cta" onClick={() => setModal('professional')} data-testid="button-professional-interest">{t.proButton}{rtl ? <ArrowLeft /> : <ArrowRight />}</button>
          </div>
        </section>

        <section className="final-cta">
          <div className="container final-inner">
            <div><span className="section-kicker">{t.finalKicker}</span><h2 className="display-title">{t.finalTitle}</h2><p>{t.finalText}</p></div>
            <div className="final-actions">
              <a href="#services" className="btn btn-primary" data-testid="link-browse-services">{t.browseButton}{rtl ? <ArrowLeft /> : <ArrowRight />}</a>
              <a href="#professionals" className="btn btn-quiet" data-testid="link-final-professionals">{t.finalProButton}</a>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="container">
          <div className="footer-top">
            <div><a className="brand" href="#home" data-testid="link-footer-home"><Brand /><span>Afiya</span></a><p className="footer-tagline">{t.footerTag}</p></div>
            <nav className="footer-links" aria-label={rtl ? 'روابط إضافية' : 'Liens complémentaires'}>
              <a href="#services" data-testid="link-footer-services">{t.footerServices}</a>
              <a href="#how-it-works" data-testid="link-footer-how">{t.nav[1]}</a>
              <a href="#family-organizer" data-testid="link-footer-organizer">{t.organizerTitle}</a>
              <a href="#professionals" data-testid="link-footer-pro">{t.footerPro}</a>
              <a href="#why-afiya" data-testid="link-footer-about">{t.footerAbout}</a>
              <button type="button" className="footer-action" onClick={() => setModal('contact')} data-testid="button-footer-contact">{t.footerContact}</button>
              <button type="button" className="footer-action" onClick={() => setModal('privacy')} data-testid="button-footer-privacy">{t.footerPrivacy}</button>
              <button type="button" className="footer-action" onClick={() => setModal('terms')} data-testid="button-footer-terms">{t.footerTerms}</button>
              <button type="button" className="footer-action" onClick={() => setModal('social')} data-testid="button-footer-social">{t.footerSocial}</button>
              <button type="button" className="lang-button" onClick={toggleLanguage} data-testid="button-footer-language">{t.langLabel}</button>
            </nav>
          </div>
          <div className="footer-bottom"><span>{t.footerRights}</span><span>{t.footerNote}</span></div>
        </div>
      </footer>

      {modal && <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) closeModal(); }}>
        <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" aria-describedby="modal-description" data-testid="dialog-info">
          <button ref={modalCloseRef} className="modal-close" type="button" aria-label={t.close} onClick={closeModal} data-testid="button-close-dialog"><X aria-hidden="true" /></button>
          <span className="modal-icon">{modal === 'download' ? <ClipboardList /> : modal === 'professional' ? <BriefcaseMedical /> : modal === 'contact' || modal === 'social' ? <HeartHandshake /> : modal === 'privacy' || modal === 'terms' ? <ShieldCheck /> : <UserRound />}</span>
          <h2 id="modal-title">{modalTitle}</h2>
          <p id="modal-description">{modalText}</p>
          <div className="modal-actions">
            <button type="button" className="btn btn-primary" onClick={closeModal} data-testid="button-modal-understood">{modal === 'professional' ? t.sendInterest : t.understood}</button>
          </div>
        </section>
      </div>}
    </div>
  );
}

export default App;
