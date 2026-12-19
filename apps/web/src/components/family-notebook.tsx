import { useRef } from 'react';
import { BookHeart, Check, Printer } from 'lucide-react';
import { printElement } from '../lib/print';
import './family-notebook.css';

type Language = 'ar' | 'fr';

const PEOPLE = 4;
const APPOINTMENT_ROWS = 12;
const MEDICINE_ROWS = 10;
const TEST_ROWS = 10;

// A blank paper notebook: nothing is typed, stored or sent from this page.
const copy = {
  ar: {
    kicker: 'هدية مجانية من Afiya',
    title: 'دفتر صحة العايلة',
    intro: 'دفتر تطبعو وتعمّرو بيدك: المواعيد، الدواء، التحاليل والأرقام المهمّة في بلاصة وحدة. يتطبع توّا من المتصفّح متاعك، وما يتسجّل حتى شي.',
    insideLabel: 'شنوّة فيه؟',
    inside: [
      'صفحة الغلاف باسم العايلة',
      'الأشخاص اللي نتابعو صحتهم (4 أشخاص)',
      'جدول المواعيد',
      'جدول الدواء',
      'التحاليل والفحوصات',
      'الأرقام المهمّة وأرقام الاستعجالي',
    ],
    print: 'اطبع ولا سجّلو PDF',
    printHint: 'في نافذة الطباعة، اختار «Enregistrer en PDF» كان تحبّ تحفظو في التليفون ولا الكمبيوتر.',
    // Sheet
    brand: 'Afiya',
    coverTitle: 'دفتر صحة العايلة',
    coverSub: 'باش تبقى صحة العايلة الكل مرتّبة في بلاصة وحدة',
    familyName: 'عايلة',
    startedOn: 'بدينا الدفتر نهار',
    coverNote: 'الدفتر هذا متاعكم وحدكم: خبّيوه في بلاصة معروفة وهزّوه معاكم للمواعيد.',
    peopleTitle: 'الأشخاص اللي نتابعو صحتهم',
    person: (n: number) => `الشخص ${n}`,
    personFields: ['الاسم واللقب', 'تاريخ الولادة', 'زمرة الدم', 'الحساسية', 'الأمراض المزمنة', 'رقم الكنام (CNAM)'],
    appointmentsTitle: 'المواعيد',
    appointmentCols: ['التاريخ', 'الطبيب ولا المهني', 'علاش', 'ملاحظات'],
    medicinesTitle: 'الدواء',
    medicineCols: ['الدواء', 'الدوز', 'وقتاش ناخذوه', 'من / حتى', 'شكون كتبو'],
    testsTitle: 'التحاليل والفحوصات',
    testCols: ['التاريخ', 'النوع', 'النتيجة / ملاحظات'],
    contactsTitle: 'الأرقام المهمّة',
    contactCols: ['شكون', 'الاسم', 'التليفون'],
    contacts: ['طبيب العايلة', 'الفرمسيان', 'الفرملي (ممرّض)', 'الكيني (علاج طبيعي)', 'حدّ من العايلة'],
    emergencyTitle: 'في حالة استعجالية',
    emergency: [
      ['الإسعاف (SAMU)', '190'],
      ['الحماية المدنية', '198'],
      ['الشرطة', '197'],
    ],
    footer: 'Afiya — دفتر للتعمير باليد. ما يعوّضش رأي الطبيب.',
  },
  fr: {
    kicker: 'Un cadeau gratuit d’Afiya',
    title: 'Le carnet santé de la famille',
    intro: 'Un carnet à imprimer et à remplir à la main : rendez-vous, médicaments, analyses et contacts utiles au même endroit. Il s’imprime depuis votre navigateur, rien n’est enregistré.',
    insideLabel: 'Ce qu’il contient',
    inside: [
      'Une couverture au nom de la famille',
      'Les personnes suivies (4 fiches)',
      'Le tableau des rendez-vous',
      'Le tableau des médicaments',
      'Les analyses et examens',
      'Les contacts utiles et numéros d’urgence',
    ],
    print: 'Imprimer / enregistrer en PDF',
    printHint: 'Dans la fenêtre d’impression, choisissez « Enregistrer en PDF » pour le garder sur votre téléphone ou ordinateur.',
    brand: 'Afiya',
    coverTitle: 'Le carnet santé de la famille',
    coverSub: 'Pour garder la santé de toute la famille au même endroit',
    familyName: 'Famille',
    startedOn: 'Carnet commencé le',
    coverNote: 'Ce carnet n’appartient qu’à vous : rangez-le dans un endroit connu de tous et emportez-le à chaque rendez-vous.',
    peopleTitle: 'Personnes suivies',
    person: (n: number) => `Personne ${n}`,
    personFields: ['Nom et prénom', 'Date de naissance', 'Groupe sanguin', 'Allergies', 'Maladies chroniques', 'Numéro CNAM'],
    appointmentsTitle: 'Rendez-vous',
    appointmentCols: ['Date', 'Professionnel', 'Motif', 'Notes'],
    medicinesTitle: 'Médicaments',
    medicineCols: ['Médicament', 'Dose', 'Moments de prise', 'Début / fin', 'Prescrit par'],
    testsTitle: 'Analyses et examens',
    testCols: ['Date', 'Type', 'Résultat / notes'],
    contactsTitle: 'Contacts utiles',
    contactCols: ['Qui', 'Nom', 'Téléphone'],
    contacts: ['Médecin de famille', 'Pharmacie', 'Infirmier·ère', 'Kinésithérapeute', 'Un proche à prévenir'],
    emergencyTitle: 'En cas d’urgence',
    emergency: [
      ['SAMU', '190'],
      ['Protection civile', '198'],
      ['Police', '197'],
    ],
    footer: 'Afiya — carnet à remplir à la main. Il ne remplace pas l’avis d’un médecin.',
  },
};

type Props = { language: Language };

type Copy = (typeof copy)[Language];

function SectionHeader({ t, title }: { t: Copy; title: string }) {
  return (
    <header className="nb-section-head">
      <span className="nb-brand">{t.brand} · {t.coverTitle}</span>
      <h4>{title}</h4>
    </header>
  );
}

function BlankTable({ columns, rows, widths }: { columns: readonly string[]; rows: number; widths?: readonly string[] }) {
  return (
    <table className="nb-table">
      <colgroup>{columns.map((col, i) => <col key={col} style={widths ? { width: widths[i] } : undefined} />)}</colgroup>
      <thead><tr>{columns.map(col => <th key={col} scope="col">{col}</th>)}</tr></thead>
      <tbody>
        {Array.from({ length: rows }, (_, r) => (
          <tr key={r}>{columns.map(col => <td key={col} />)}</tr>
        ))}
      </tbody>
    </table>
  );
}

export function FamilyNotebook({ language, panelOnly = false }: Props & { panelOnly?: boolean }) {
  const t = copy[language];
  const sheetRef = useRef<HTMLDivElement>(null);

  return (
    <div className={`notebook-tool${panelOnly ? ' notebook-tool-panel-only' : ''}`} data-testid="notebook-tool">
      <div className="notebook-tool-card">
        {!panelOnly && <div className="notebook-tool-intro">
          <span className="notebook-tool-icon" aria-hidden="true"><BookHeart /></span>
          <span className="section-kicker">{t.kicker}</span>
          <h3 className="display-title">{t.title}</h3>
          <p>{t.intro}</p>
        </div>}
        <div className="notebook-tool-panel">
          <h4 className="notebook-tool-label">{t.insideLabel}</h4>
          <ul className="notebook-tool-list">
            {t.inside.map(item => <li key={item}><Check aria-hidden="true" />{item}</li>)}
          </ul>
          <button type="button" className="btn btn-primary" onClick={() => printElement(sheetRef.current)} data-testid="button-print-notebook">
            <Printer aria-hidden="true" />{t.print}
          </button>
          <p className="notebook-tool-hint">{t.printHint}</p>
        </div>
      </div>

      {/* The full notebook: hidden on screen, printed by printElement(). */}
      <div className="print-only nb-sheet" ref={sheetRef}>
        <section className="nb-page nb-cover">
          <span className="nb-cover-brand">{t.brand}</span>
          <h4 className="nb-cover-title">{t.coverTitle}</h4>
          <p className="nb-cover-sub">{t.coverSub}</p>
          <div className="nb-line-field nb-family"><span>{t.familyName}</span><i /></div>
          <div className="nb-line-field"><span>{t.startedOn}</span><i /></div>
          <p className="nb-cover-note">{t.coverNote}</p>
        </section>

        <section className="nb-page">
          <SectionHeader t={t} title={t.peopleTitle} />
          <div className="nb-people">
            {Array.from({ length: PEOPLE }, (_, p) => (
              <div className="nb-person" key={p}>
                <strong>{t.person(p + 1)}</strong>
                {t.personFields.map(field => (
                  <div className="nb-line-field" key={field}><span>{field}</span><i /></div>
                ))}
              </div>
            ))}
          </div>
        </section>

        <section className="nb-page">
          <SectionHeader t={t} title={t.appointmentsTitle} />
          <BlankTable columns={t.appointmentCols} rows={APPOINTMENT_ROWS} widths={['16%', '26%', '24%', '34%']} />
        </section>

        <section className="nb-page">
          <SectionHeader t={t} title={t.medicinesTitle} />
          <BlankTable columns={t.medicineCols} rows={MEDICINE_ROWS} widths={['26%', '13%', '20%', '19%', '22%']} />
        </section>

        <section className="nb-page">
          <SectionHeader t={t} title={t.testsTitle} />
          <BlankTable columns={t.testCols} rows={TEST_ROWS} widths={['16%', '30%', '54%']} />
        </section>

        <section className="nb-page">
          <SectionHeader t={t} title={t.contactsTitle} />
          <table className="nb-table nb-contacts">
            <colgroup><col style={{ width: '30%' }} /><col style={{ width: '40%' }} /><col style={{ width: '30%' }} /></colgroup>
            <thead><tr>{t.contactCols.map(col => <th key={col} scope="col">{col}</th>)}</tr></thead>
            <tbody>
              {t.contacts.map(who => <tr key={who}><th scope="row">{who}</th><td /><td /></tr>)}
            </tbody>
          </table>
          <div className="nb-emergency">
            <strong>{t.emergencyTitle}</strong>
            <ul>
              {t.emergency.map(([name, number]) => <li key={number}><span>{name}</span><b dir="ltr">{number}</b></li>)}
            </ul>
          </div>
          <p className="nb-footer">{t.footer}</p>
        </section>
      </div>
    </div>
  );
}
