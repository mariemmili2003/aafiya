import { type FormEvent, type MouseEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowRight, BookOpen, BriefcaseMedical, Footprints, HandHeart, HeartHandshake,
  HeartPulse, HousePlus, MapPin, Menu, PersonStanding, Search, ShieldCheck, Stethoscope, UserRound, X,
} from 'lucide-react';

import { AccountPage } from './components/account-page';
import { AdminPage } from './components/admin-page';
import { AuthDialog, type AuthMode } from './components/auth-dialog';
import { EmergencyBar } from './components/emergency-bar';
import { FamilyNotebook } from './components/family-notebook';
import { Faq } from './components/faq';
import { ProviderPage } from './components/provider-page';
import { ProviderResults } from './components/provider-results';
import { PrivacyPolicy } from './components/privacy-policy';
import { TermsOfUse } from './components/terms-of-use';
import { apiFetch } from './lib/api';
import { useAuth } from './lib/auth';
import { type AccountType, type Language, REEDUCATION, governorates, reeducationTypes, services } from './lib/catalog';
import type { ProviderSummary, SearchPage } from './lib/providers';

type InfoKind = 'contact' | 'deleted' | null;

const copy = {
  ar: {
    langLabel: 'Français', nav: ['شنوّة Afiya', 'الخدمات', 'الدفتر المجاني', 'للمهنيين'],
    login: 'دخول', register: 'اعمل حساب', mySpace: 'فضائي',
    heroKicker: 'الرعاية الصحية، أقرب لعايلتك',
    heroTitle: 'تلقى الرعاية اللي تستحقّها عايلتك، بكل طمأنينة.',
    heroIntro: 'Afiya تجمع خدمات الصحة، إعادة التأهيل والمرافقة في تونس، باش تلقى المهني المناسب قريب منك.',
    servicePlaceholder: 'شنوّة الخدمة؟', reeducationPlaceholder: 'نوع إعادة التأهيل', locationPlaceholder: 'الولاية',
    searchButton: 'لوّج', serviceAria: 'نوع الخدمة', reeducationAria: 'نوع إعادة التأهيل', locationAria: 'الولاية',
    chooseService: 'اختار خدمة باش نبداو.',
    notListed: (what: string, where: string) => `المهنيين في «${what}»${where ? ` في ${where}` : ''} مازالوا موش مسجّلين على Afiya. ما نعرضو حتى اسم موش متثبّت منو.`,
    searching: 'قاعدين نلوّجو…', searchError: 'البحث ما خدمش. ثبّت الكونكسيون وعاود.',
    found: 'هاو المهنيين اللي لقيناهم، اللوطة.',
    notifyMe: 'اعمل حساب ونعلموك أوّل ما يتوفّرو',
    heroPro: 'إنتي مهني صحّة؟ سجّل بروفايلك',
    aboutKicker: 'شنوّة Afiya؟', aboutTitle: 'منصّة تونسية تقرّبك من الرعاية اللي تحتاجها.',
    aboutText: 'برشا عايلات ما يعرفوش وين يلقاو ممرّض، مختصّ في إعادة التأهيل ولا مرافِق للدار. Afiya تجمعهم في بلاصة وحدة، بمعلومات واضحة ومهنيين متثبّت منهم.',
    about: [
      ['قريبة منك', 'لوّج حسب الخدمة والولاية، في الـ24 ولاية.'],
      ['مهنيين متثبّت منهم', 'حتى بروفايل ما يتنشر قبل ما نتثبّتو من الوثائق.'],
      ['أكثر من العيادة', 'صحة، شبه طبي، إعادة تأهيل، مرافقة ومساعدة في الدار.'],
    ],
    categoryKicker: 'الخدمات', categoryTitle: 'ستّة مجالات، باش تلقى اللي يناسبك.',
    catDescriptions: ['أطباء واختصاصيين في الصحة.', 'تمريض وخدمات شبه طبية في الدار.', 'علاج طبيعي وتمارين مع مختصّ.', '', 'مساندة إنسانية في اليومي وللعايلة.', 'مساعدة في الأنشطة اليومية والعناية في الدار.'],
    howKicker: 'كيفاش تخدم', howTitle: 'ثلاثة خطوات وبرّه.',
    steps: [
      ['اعمل حسابك المجاني', 'كمريض ولا عايلة، ولا كمهني صحّة.'],
      ['قول شنوّة تحتاج', 'اختار الخدمة والولاية.'],
      ['تواصل مع المهني', 'أوّل ما يتسجّلو المهنيين في ولايتك، ابعثلهم طلب من البروفايل متاعهم.'],
    ],
    gift: 'هدية مجانية', organizerTitle: 'دفتر صحة العايلة',
    organizerSubtitle: 'مواعيد، أدوية، تحاليل وأرقام مهمّة: الكل في دفتر واحد.',
    organizerDescription: 'دفتر من 6 صفحات تطبعو وتعمّرو بيدك. ما يلزمكش حساب.',
    proKicker: 'للمهنيين', proTitle: 'تقدّم خدمات في الصحة ولا المرافقة؟',
    proText: 'سجّل بروفايلك مجانا. بعد ما نتثبّتو من الوثائق متاعك، العايلات في ولايتك ينجّمو يلقاوك.',
    proButton: 'اعمل حسابك المهني',
    finalTitle: 'ابدا اليوم، بالمجان.', finalText: 'اعمل حسابك وكون أوّل من يعرف كي يتوفّرو المهنيين في ولايتك.',
    finalPatient: 'اعمل حسابي', finalPro: 'أنا مهني',
    footerTag: 'الرعاية الصحية والعناية، أقرب للعايلة التونسية.', footerRights: 'Afiya. جميع الحقوق محفوظة.', footerNote: 'منصّة في طور التطوير.',
    footerContact: 'اتصل بينا', footerPrivacy: 'الخصوصية', footerTerms: 'شروط الاستخدام', footerFaq: 'أسئلة متكرّرة',
    contactTitle: 'التواصل مع Afiya', contactText: 'معلومات التواصل الرسمية مازالت موش منشورة. ما تبعثش معلومات صحية ولا شخصية عبر قنوات غير مؤكّدة.',
    deletedTitle: 'حسابك تفسخ', deletedText: 'فسخنا حسابك والمعلومات متاعك. تنجّم تعمل حساب جديد وقتلي تحبّ.',
    close: 'سكّر', understood: 'واضح', mobileMenu: 'حلّ القائمة', closeMenu: 'سكّر القائمة', homeAria: 'Afiya — الصفحة الرئيسية',
    artLabel: 'معاكم، خطوة بخطوة',
    titleMeta: 'Afiya — الرعاية اللي تناسب عايلتك', descriptionMeta: 'لوّج على خدمات الصحة، شبه الطبية، إعادة التأهيل والمرافقة في تونس مع Afiya.',
  },
  fr: {
    langLabel: 'العربية', nav: ['Afiya', 'Services', 'Carnet gratuit', 'Professionnels'],
    login: 'Connexion', register: 'S’inscrire', mySpace: 'Mon espace',
    heroKicker: 'Les soins, plus proches de votre famille',
    heroTitle: 'Trouvez les soins dont votre famille a besoin, en toute confiance.',
    heroIntro: 'Afiya réunit santé, rééducation et accompagnement en Tunisie, pour trouver le bon professionnel près de chez vous.',
    servicePlaceholder: 'Quel service ?', reeducationPlaceholder: 'Type de rééducation', locationPlaceholder: 'Gouvernorat',
    searchButton: 'Rechercher', serviceAria: 'Type de service', reeducationAria: 'Type de rééducation', locationAria: 'Gouvernorat',
    chooseService: 'Choisissez un service pour commencer.',
    notListed: (what: string, where: string) => `Les professionnels en « ${what} »${where ? ` à ${where}` : ''} ne sont pas encore répertoriés sur Afiya. Nous n’affichons aucun profil non vérifié.`,
    searching: 'Recherche en cours…', searchError: 'La recherche n’a pas abouti. Vérifiez votre connexion et réessayez.',
    found: 'Les professionnels trouvés sont affichés plus bas.',
    notifyMe: 'Créer un compte pour être prévenu·e',
    heroPro: 'Vous êtes professionnel de santé ? Créez votre profil',
    aboutKicker: 'Qu’est-ce qu’Afiya ?', aboutTitle: 'Une plateforme tunisienne qui vous rapproche des bons soins.',
    aboutText: 'Trouver une infirmière, un orthophoniste ou une aide à domicile reste difficile pour beaucoup de familles. Afiya les réunit au même endroit, avec des informations claires et des professionnels vérifiés.',
    about: [
      ['Près de chez vous', 'Recherchez par service et par gouvernorat, partout en Tunisie.'],
      ['Des profils vérifiés', 'Aucun profil n’est publié avant la vérification de ses documents.'],
      ['Au-delà du cabinet', 'Santé, paramédical, rééducation, accompagnement et aide à domicile.'],
    ],
    categoryKicker: 'Services', categoryTitle: 'Six domaines, pour trouver ce qui vous convient.',
    catDescriptions: ['Médecins et spécialistes de santé.', 'Soins infirmiers et paramédicaux à domicile.', 'Kinésithérapie et exercices avec un professionnel.', '', 'Un soutien humain au quotidien, pour vous et vos proches.', 'Une aide pour les gestes du quotidien et les soins à domicile.'],
    howKicker: 'Comment ça marche', howTitle: 'Trois étapes, c’est tout.',
    steps: [
      ['Créez votre compte gratuit', 'En tant que patient ou famille, ou en tant que professionnel de santé.'],
      ['Précisez votre besoin', 'Choisissez le service et le gouvernorat.'],
      ['Contactez le professionnel', 'Dès que des professionnels sont répertoriés dans votre gouvernorat, envoyez-leur une demande depuis leur profil.'],
    ],
    gift: 'Cadeau gratuit', organizerTitle: 'Le carnet santé de la famille',
    organizerSubtitle: 'Rendez-vous, médicaments, analyses et numéros utiles : tout dans un seul carnet.',
    organizerDescription: 'Un carnet de 6 pages à imprimer et à remplir à la main. Aucun compte nécessaire.',
    proKicker: 'Professionnels', proTitle: 'Vous proposez des soins ou un accompagnement ?',
    proText: 'Créez votre profil gratuitement. Une fois vos documents vérifiés, les familles de votre gouvernorat pourront vous trouver.',
    proButton: 'Créer mon compte professionnel',
    finalTitle: 'Commencez aujourd’hui, gratuitement.', finalText: 'Créez votre compte et soyez parmi les premiers prévenus quand des professionnels arrivent dans votre gouvernorat.',
    finalPatient: 'Créer mon compte', finalPro: 'Je suis professionnel',
    footerTag: 'Les soins et l’accompagnement, plus proches des familles tunisiennes.', footerRights: 'Afiya. Tous droits réservés.', footerNote: 'Plateforme en développement.',
    footerContact: 'Contact', footerPrivacy: 'Confidentialité', footerTerms: 'Conditions', footerFaq: 'FAQ',
    contactTitle: 'Contacter Afiya', contactText: 'Les coordonnées officielles ne sont pas encore publiées. N’envoyez pas d’informations de santé ou personnelles par un canal non confirmé.',
    deletedTitle: 'Votre compte est supprimé', deletedText: 'Votre compte et vos informations ont été supprimés. Vous pouvez créer un nouveau compte quand vous le souhaitez.',
    close: 'Fermer', understood: 'Compris', mobileMenu: 'Ouvrir le menu', closeMenu: 'Fermer le menu', homeAria: 'Afiya — accueil',
    artLabel: 'À vos côtés, pas à pas',
    titleMeta: 'Afiya — Des soins adaptés à votre famille', descriptionMeta: 'Trouvez des services de santé, paramédicaux, de rééducation et d’accompagnement en Tunisie avec Afiya.',
  },
} as const;

const categoryIcons = [Stethoscope, HeartPulse, PersonStanding, Footprints, HandHeart, HousePlus];
const aboutIcons = [MapPin, ShieldCheck, HeartHandshake];

function Brand() {
  return <span className="brand-mark" aria-hidden="true"><HeartHandshake /></span>;
}

// The language comes from ?lang=fr|ar first (shareable links), then the
// visitor's last choice on this device, then Arabic.
function readStored(key: string) {
  try { return window.localStorage.getItem(key); } catch { return null; }
}
function writeStored(key: string, value: string) {
  try { window.localStorage.setItem(key, value); } catch { /* private mode: nothing to remember */ }
}
function initialLanguage(): Language {
  const fromUrl = new URLSearchParams(window.location.search).get('lang');
  if (fromUrl === 'ar' || fromUrl === 'fr') return fromUrl;
  return readStored('afiya-lang') === 'fr' ? 'fr' : 'ar';
}

// Minimal client-side routing. Firebase Hosting already rewrites every path to index.html.
type Route = 'home' | 'privacy' | 'terms' | 'account' | 'admin' | 'provider';
const PROVIDER_PATH = /^\/pro\/([^/]+)\/*$/;
function parseRoute(pathname: string): Route {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/confidentialite') return 'privacy';
  if (path === '/conditions') return 'terms';
  if (path === '/espace') return 'account';
  if (path === '/admin') return 'admin';
  if (PROVIDER_PATH.test(path)) return 'provider';
  return 'home';
}

type SearchState = {
  status: 'idle' | 'loading' | 'done' | 'error'; providers: ProviderSummary[];
  cursor: string | null; more: 'idle' | 'loading' | 'error';
};
const NO_SEARCH: SearchState = { status: 'idle', providers: [], cursor: null, more: 'idle' };

function App() {
  const { user } = useAuth();
  const [language, setLanguage] = useState<Language>(initialLanguage);
  const [pathname, setPathname] = useState(window.location.pathname);
  const route = parseRoute(pathname);
  const isHome = route === 'home';
  const providerId = PROVIDER_PATH.exec(pathname)?.[1] ?? '';
  const [menuOpen, setMenuOpen] = useState(false);
  const [service, setService] = useState('');
  const [reeducation, setReeducation] = useState('');
  const [governorate, setGovernorate] = useState('');
  const [search, setSearch] = useState<SearchState>(NO_SEARCH);
  const searchRun = useRef(0);
  const [authState, setAuthState] = useState<{ mode: AuthMode; type: AccountType } | null>(null);
  const [info, setInfo] = useState<InfoKind>(null);
  const infoCloseRef = useRef<HTMLButtonElement>(null);
  const t = copy[language];
  const rtl = language === 'ar';
  const serviceNames = services[language];

  useEffect(() => {
    document.documentElement.lang = rtl ? 'aeb' : 'fr';
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    if (route !== 'provider') document.title = t.titleMeta; // that page sets its own
    const setMeta = (selector: string, attr: 'name' | 'property', key: string, value: string) => {
      let el = document.querySelector<HTMLMetaElement>(selector);
      if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); }
      el.content = value;
    };
    setMeta('meta[name="description"]', 'name', 'description', t.descriptionMeta);
    setMeta('meta[property="og:title"]', 'property', 'og:title', t.titleMeta);
    setMeta('meta[property="og:description"]', 'property', 'og:description', t.descriptionMeta);
  }, [route, rtl, t.descriptionMeta, t.titleMeta]);

  useEffect(() => {
    writeStored('afiya-lang', language);
    const url = new URL(window.location.href);
    if (url.searchParams.has('lang')) {
      url.searchParams.set('lang', language);
      window.history.replaceState(window.history.state, '', url);
    }
  }, [language]);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // After a route change, land on the requested #section or the top of the page.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    requestAnimationFrame(() => {
      const target = id ? document.getElementById(id) : null;
      if (target) target.scrollIntoView();
      else window.scrollTo(0, 0);
    });
  }, [pathname]);

  const navigate = useCallback((to: string) => {
    const url = new URL(to, window.location.origin);
    setMenuOpen(false);
    if (url.pathname === window.location.pathname && url.hash) {
      document.getElementById(url.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
      window.history.replaceState(window.history.state, '', url);
      return;
    }
    window.history.pushState({}, '', url);
    setPathname(url.pathname);
  }, []);

  // Section links scroll on the home page; from another page they go home first.
  const sectionLink = (hash: string) => ({
    href: isHome ? hash : `/${hash}`,
    onClick: (event: MouseEvent<HTMLAnchorElement>) => {
      setMenuOpen(false);
      if (isHome) return;
      event.preventDefault();
      navigate(`/${hash}`);
    },
  });
  const pageLink = (path: string) => ({
    href: path,
    onClick: (event: MouseEvent<HTMLAnchorElement>) => { event.preventDefault(); navigate(path); },
  });

  const openAuth = (mode: AuthMode, type: AccountType = 'patient') => { setMenuOpen(false); setAuthState({ mode, type }); };
  const closeAuth = useCallback(() => setAuthState(null), []);
  // Bumped after sign-in or profile completion so the account page reloads the profile.
  const [accountKey, setAccountKey] = useState(0);

  // Small info dialogs (contact, account deleted).
  useEffect(() => {
    if (!info) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    infoCloseRef.current?.focus();
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setInfo(null); };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      opener?.focus();
    };
  }, [info]);

  const toggleLanguage = () => { setLanguage(rtl ? 'fr' : 'ar'); setMenuOpen(false); };

  // Any change to the form hides the results, which no longer match it.
  function resetSearch() {
    searchRun.current++;
    setSearch(NO_SEARCH);
  }

  const fetchProviders = (cursor?: string) => apiFetch<SearchPage>(`/providers?${new URLSearchParams({
    service, ...(reeducation && { reeducation }), ...(governorate && { governorate }), ...(cursor && { cursor }),
  })}`);

  async function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!service) { setSearch({ ...NO_SEARCH, status: 'done' }); return; }
    const run = ++searchRun.current;
    setSearch({ ...NO_SEARCH, status: 'loading' });
    try {
      // While the search is turned off, the answer is an empty list: the "not listed yet" message shows.
      const page = await fetchProviders();
      if (run !== searchRun.current) return;
      setSearch({ ...NO_SEARCH, status: 'done', providers: page.providers, cursor: page.cursor });
      if (page.providers.length) requestAnimationFrame(() => {
        document.getElementById('resultats')?.scrollIntoView({ behavior: 'smooth' });
        document.getElementById('resultats-title')?.focus({ preventScroll: true });
      });
    } catch {
      if (run === searchRun.current) setSearch({ ...NO_SEARCH, status: 'error' });
    }
  }

  async function loadMore() {
    if (!search.cursor) return;
    const run = searchRun.current;
    setSearch(current => ({ ...current, more: 'loading' }));
    try {
      const page = await fetchProviders(search.cursor);
      if (run === searchRun.current) setSearch(current => ({ ...current, more: 'idle', providers: [...current.providers, ...page.providers], cursor: page.cursor }));
    } catch {
      if (run === searchRun.current) setSearch(current => ({ ...current, more: 'error' }));
    }
  }

  // Coming back from a profile, with either back button, lands on the results again.
  const providerLink = (path: string) => ({
    href: path,
    onClick: (event: MouseEvent<HTMLAnchorElement>) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return; // new tab
      event.preventDefault();
      window.history.replaceState(window.history.state, '', '#resultats');
      navigate(path);
    },
  });

  // Clicking a service card fills the hero search with it.
  function pickService(index: number) {
    setService(String(index));
    setReeducation('');
    resetSearch();
    document.getElementById('hero-search')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  const serviceIndex = service === '' ? null : Number(service);
  const isReeducation = serviceIndex === REEDUCATION;
  const searchedWhat = serviceIndex === null ? ''
    : isReeducation && reeducation ? reeducationTypes.find(r => r.id === reeducation)?.[language] ?? serviceNames[serviceIndex]
    : serviceNames[serviceIndex];
  const searchedWhere = governorates.find(g => g.id === governorate)?.[language] ?? '';
  const reeducationSummary = `${reeducationTypes.slice(1, 5).map(r => r[language]).join(rtl ? '، ' : ', ')}…`;

  const navLinks = [['#about', t.nav[0]], ['#services', t.nav[1]], ['#carnet', t.nav[2]], ['#professionals', t.nav[3]]];
  const arrow = rtl ? <ArrowLeft aria-hidden="true" /> : <ArrowRight aria-hidden="true" />;

  return (
    <div className={`site-shell${rtl ? ' arabic' : ''}`} dir={rtl ? 'rtl' : 'ltr'}>
      <EmergencyBar language={language} />
      <header className="topbar">
        <div className="container nav-row">
          <a className="brand" {...sectionLink('#home')} aria-label={t.homeAria} data-testid="link-home"><Brand /><span>Afiya</span></a>
          <nav className={`nav-links${menuOpen ? ' is-open' : ''}`} aria-label={rtl ? 'التنقّل الرئيسي' : 'Navigation principale'}>
            {navLinks.map(([href, label]) => <a key={href} {...sectionLink(href)} data-testid={`link-nav-${href.slice(1)}`}>{label}</a>)}
          </nav>
          <div className="nav-actions">
            <button type="button" className="lang-button" onClick={toggleLanguage} aria-label={rtl ? 'Changer la langue en français' : 'تغيير اللغة إلى العربية'} data-testid="button-language">{t.langLabel}</button>
            {user ? (
              <a className="btn btn-primary nav-register" {...pageLink('/espace')} data-testid="link-my-space"><UserRound aria-hidden="true" />{t.mySpace}</a>
            ) : (<>
              <button type="button" className="login-link" onClick={() => openAuth('login')} data-testid="button-login">{t.login}</button>
              <button type="button" className="btn btn-primary nav-register" onClick={() => openAuth('register')} data-testid="button-register">{t.register}</button>
            </>)}
            <button type="button" className="mobile-menu" aria-label={menuOpen ? t.closeMenu : t.mobileMenu} aria-expanded={menuOpen} onClick={() => setMenuOpen(open => !open)} data-testid="button-mobile-menu">{menuOpen ? <X /> : <Menu />}</button>
          </div>
        </div>
      </header>

      {isHome && <main>
        <section id="home" className="hero">
          <div className="container hero-grid">
            <div className="hero-copy">
              <div className="section-kicker reveal">{t.heroKicker}</div>
              <h1 className="display-title reveal reveal-delay">{t.heroTitle}</h1>
              <p className="hero-intro reveal reveal-delay-2">{t.heroIntro}</p>
              <form id="hero-search" className={`search-panel reveal reveal-delay-2${isReeducation ? ' has-sub' : ''}`} onSubmit={submitSearch} role="search">
                <label className="search-field">
                  <Search aria-hidden="true" />
                  <select value={service} onChange={event => { setService(event.target.value); setReeducation(''); resetSearch(); }} aria-label={t.serviceAria} data-testid="select-service">
                    <option value="">{t.servicePlaceholder}</option>
                    {serviceNames.map((name, index) => <option key={name} value={index}>{name}</option>)}
                  </select>
                </label>
                {isReeducation && (
                  <label className="search-field search-sub">
                    <Footprints aria-hidden="true" />
                    <select value={reeducation} onChange={event => { setReeducation(event.target.value); resetSearch(); }} aria-label={t.reeducationAria} data-testid="select-reeducation">
                      <option value="">{t.reeducationPlaceholder}</option>
                      {reeducationTypes.map(type => <option key={type.id} value={type.id}>{type[language]}</option>)}
                    </select>
                  </label>
                )}
                <label className="search-field">
                  <MapPin aria-hidden="true" />
                  <select value={governorate} onChange={event => { setGovernorate(event.target.value); resetSearch(); }} aria-label={t.locationAria} data-testid="select-governorate">
                    <option value="">{t.locationPlaceholder}</option>
                    {governorates.map(g => <option key={g.id} value={g.id}>{g[language]}</option>)}
                  </select>
                </label>
                <button className="btn btn-primary" type="submit" disabled={search.status === 'loading'} data-testid="button-search"><Search aria-hidden="true" />{t.searchButton}</button>
                {search.status !== 'idle' && <div className={search.providers.length ? 'sr-only' : 'search-results'} role="status" aria-live="polite" data-testid="status-search-results">
                  {serviceIndex === null ? <span>{t.chooseService}</span>
                    : search.status === 'loading' ? <span>{t.searching}</span>
                    : search.status === 'error' ? <span>{t.searchError}</span>
                    : search.providers.length ? <span>{t.found}</span> : <>
                    <span>{t.notListed(searchedWhat, searchedWhere)}</span>
                    {user
                      ? <a className="btn btn-primary search-cta" {...pageLink('/espace')}>{t.mySpace}{arrow}</a>
                      : <button type="button" className="btn btn-primary search-cta" onClick={() => openAuth('register')} data-testid="button-search-register">{t.notifyMe}{arrow}</button>}
                  </>}
                </div>}
              </form>
              <button type="button" className="hero-pro-link" onClick={() => openAuth('register', 'professional')} data-testid="button-hero-pro"><BriefcaseMedical aria-hidden="true" />{t.heroPro}{arrow}</button>
            </div>
            <div className="hero-art">
              <div className="hero-sun" aria-hidden="true" />
              <figure className="hero-photo">
                <img
                  src="/images/hero-care-team.jpg"
                  srcSet="/images/hero-care-team-700.jpg 700w, /images/hero-care-team.jpg 1024w"
                  sizes="(max-width: 720px) 100vw, 520px"
                  width={1024}
                  height={1024}
                  alt={rtl ? 'عايلة تونسية في دارها مع طبيبة، ممرّض، مختصّة في العلاج الطبيعي ومرافِقة' : 'Une famille tunisienne chez elle, entourée d’une médecin, d’un infirmier, d’une kinésithérapeute et d’une aide à domicile'}
                  fetchPriority="high"
                  decoding="async"
                />
                <figcaption className="art-label">{t.artLabel}</figcaption>
              </figure>
            </div>
          </div>
          {!!search.providers.length && <ProviderResults
            language={language}
            what={searchedWhat}
            where={searchedWhere}
            providers={search.providers}
            hasMore={!!search.cursor}
            loadingMore={search.more === 'loading'}
            moreFailed={search.more === 'error'}
            onMore={loadMore}
            linkTo={providerLink}
          />}
        </section>

        <section id="about" className="section why-section">
          <div className="container why-inner">
            <span className="section-kicker">{t.aboutKicker}</span>
            <h2 className="display-title">{t.aboutTitle}</h2>
            <p className="about-text">{t.aboutText}</p>
            <div className="why-grid">
              {t.about.map(([title, description], index) => {
                const Icon = aboutIcons[index];
                return <article className="why-item" key={title}><Icon aria-hidden="true" /><h3>{title}</h3><p>{description}</p></article>;
              })}
            </div>
          </div>
        </section>

        <section id="services" className="section services-section">
          <div className="container">
            <div className="section-heading">
              <span className="section-kicker">{t.categoryKicker}</span>
              <h2 className="display-title">{t.categoryTitle}</h2>
            </div>
            <div className="category-grid">
              {serviceNames.map((name, index) => {
                const Icon = categoryIcons[index];
                const isActive = serviceIndex === index;
                return <button type="button" key={name} id={`category-${index}`} className={`category-card${isActive ? ' active' : ''}`} aria-pressed={isActive} onClick={() => pickService(index)} data-testid={`button-category-${index}`}>
                  <span className="category-icon"><Icon aria-hidden="true" /></span>
                  <h3>{name}</h3><p>{index === REEDUCATION ? reeducationSummary : t.catDescriptions[index]}</p>
                </button>;
              })}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="section steps-section">
          <div className="container steps-layout">
            <div className="steps-heading">
              <span className="section-kicker">{t.howKicker}</span>
              <h2 className="display-title">{t.howTitle}</h2>
              {!user && <button type="button" className="btn btn-primary" onClick={() => openAuth('register')} data-testid="button-steps-register">{t.finalPatient}{arrow}</button>}
            </div>
            <div className="step-list">
              {t.steps.map(([title, description], index) => <article className="step-item" key={title}>
                <span className="step-number">0{index + 1}</span>
                <div><h3>{title}</h3><p>{description}</p></div>
              </article>)}
            </div>
          </div>
        </section>

        <section className="organizer-section" id="carnet">
          <div className="container organizer-layout">
            <div className="organizer-copy">
              <span className="gift-label"><BookOpen aria-hidden="true" />{t.gift}</span>
              <h2 className="display-title">{t.organizerTitle}</h2>
              <p className="organizer-subtitle">{t.organizerSubtitle}</p>
              <p>{t.organizerDescription}</p>
            </div>
            <div id="notebook-tool"><FamilyNotebook language={language} panelOnly /></div>
          </div>
        </section>

        <section id="professionals" className="pro-section">
          <div className="container pro-layout">
            <img
              className="pro-photo"
              src="/images/pro-team.jpg"
              srcSet="/images/pro-team-600.jpg 479w, /images/pro-team.jpg 895w"
              sizes="(max-width: 720px) 100vw, 340px"
              width={895}
              height={1120}
              alt={rtl ? 'فريق تونسي: طبيبة، ممرّض، مختصّة في العلاج الطبيعي ومرافِقة' : 'Une équipe tunisienne : une médecin, un infirmier, une kinésithérapeute et une aide à domicile'}
              loading="lazy"
              decoding="async"
            />
            <div className="pro-copy">
              <span className="section-kicker">{t.proKicker}</span>
              <h2 className="display-title">{t.proTitle}</h2>
              <p>{t.proText}</p>
              {user
                ? <a className="btn btn-primary pro-cta" {...pageLink('/espace')}>{t.mySpace}{arrow}</a>
                : <button type="button" className="btn btn-primary pro-cta" onClick={() => openAuth('register', 'professional')} data-testid="button-pro-register">{t.proButton}{arrow}</button>}
            </div>
          </div>
        </section>

        <Faq language={language} />

        <section className="final-cta">
          <div className="container final-inner">
            <img
              className="final-photo"
              src="/images/family-promenade.jpg"
              srcSet="/images/family-promenade-800.jpg 800w, /images/family-promenade.jpg 1152w"
              sizes="(max-width: 720px) 100vw, 480px"
              width={1152}
              height={864}
              alt={rtl ? 'ثلاثة أجيال من عايلة تونسية يتمشّاو على كورنيش البحر' : 'Trois générations d’une famille tunisienne se promènent au bord de la mer'}
              loading="lazy"
              decoding="async"
            />
            <div className="final-copy">
              <h2 className="display-title">{t.finalTitle}</h2>
              <p>{t.finalText}</p>
              <div className="final-actions">
                {user
                  ? <a className="btn btn-primary" {...pageLink('/espace')}>{t.mySpace}{arrow}</a>
                  : <>
                    <button type="button" className="btn btn-primary" onClick={() => openAuth('register')} data-testid="button-final-register">{t.finalPatient}{arrow}</button>
                    <button type="button" className="btn btn-quiet" onClick={() => openAuth('register', 'professional')} data-testid="button-final-pro">{t.finalPro}</button>
                  </>}
              </div>
            </div>
          </div>
        </section>
      </main>}

      {!isHome && <main className="subpage">
        {route === 'privacy' && <PrivacyPolicy language={language} onNavigateHome={() => navigate('/')} />}
        {route === 'terms' && <TermsOfUse language={language} onNavigateHome={() => navigate('/')} />}
        {route === 'account' && <AccountPage key={accountKey} language={language} onLogin={() => openAuth('login')} onSignedOut={() => navigate('/')} onDeleted={() => { navigate('/'); setInfo('deleted'); }} onCompleteProfile={() => openAuth('complete')} onOpenAdmin={() => navigate('/admin')} onSearch={() => navigate('/#hero-search')} />}
        {route === 'provider' && <ProviderPage key={pathname} language={language} id={providerId} onBack={() => navigate(search.providers.length ? '/#resultats' : '/')} onOpenSpace={() => navigate('/espace')} onLogin={() => openAuth('login')} />}
        {route === 'admin' && <AdminPage key={accountKey} language={language} onLogin={() => openAuth('login')} onBack={() => navigate('/espace')} />}
      </main>}

      <footer className="footer">
        <div className="container">
          <div className="footer-top">
            <div><a className="brand" {...sectionLink('#home')} data-testid="link-footer-home"><Brand /><span>Afiya</span></a><p className="footer-tagline">{t.footerTag}</p></div>
            <nav className="footer-links" aria-label={rtl ? 'روابط إضافية' : 'Liens complémentaires'}>
              <a {...sectionLink('#about')}>{t.nav[0] === 'Afiya' ? 'À propos' : t.nav[0]}</a>
              <a {...sectionLink('#services')}>{t.nav[1]}</a>
              <a {...sectionLink('#carnet')}>{t.nav[2]}</a>
              <a {...sectionLink('#professionals')}>{t.nav[3]}</a>
              <a {...sectionLink('#faq')}>{t.footerFaq}</a>
              <button type="button" className="footer-action" onClick={() => setInfo('contact')} data-testid="button-footer-contact">{t.footerContact}</button>
              <a {...pageLink('/confidentialite')} data-testid="link-footer-privacy">{t.footerPrivacy}</a>
              <a {...pageLink('/conditions')} data-testid="link-footer-terms">{t.footerTerms}</a>
              <button type="button" className="lang-button" onClick={toggleLanguage} data-testid="button-footer-language">{t.langLabel}</button>
            </nav>
          </div>
          <div className="footer-bottom"><span>{t.footerRights}</span><span>{t.footerNote}</span></div>
        </div>
      </footer>

      {authState && <AuthDialog
        language={language}
        mode={authState.mode}
        initialType={authState.type}
        onModeChange={mode => setAuthState(state => state && { ...state, mode })}
        onClose={closeAuth}
        onSuccess={() => { setAuthState(null); setAccountKey(k => k + 1); if (route !== 'provider') navigate('/espace'); }}
      />}

      {info && <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setInfo(null); }}>
        <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" aria-describedby="modal-description" data-testid="dialog-info">
          <button ref={infoCloseRef} className="modal-close" type="button" aria-label={t.close} onClick={() => setInfo(null)} data-testid="button-close-dialog"><X aria-hidden="true" /></button>
          <span className="modal-icon">{info === 'contact' ? <HeartHandshake /> : <ShieldCheck />}</span>
          <h2 id="modal-title">{info === 'contact' ? t.contactTitle : t.deletedTitle}</h2>
          <p id="modal-description">{info === 'contact' ? t.contactText : t.deletedText}</p>
          <div className="modal-actions">
            <button type="button" className="btn btn-primary" onClick={() => setInfo(null)} data-testid="button-modal-understood">{t.understood}</button>
          </div>
        </section>
      </div>}
    </div>
  );
}

export default App;
