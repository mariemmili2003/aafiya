import { useId, useRef, useState } from 'react';
import { ClipboardCheck, Printer, RotateCcw } from 'lucide-react';
import { printElement } from '../lib/print';
import './appointment-checklist.css';

type Language = 'ar' | 'fr';

// Ticks live only in React state: nothing is saved or sent.
// `specific` follows the catNames order: health, paramedical, physio,
// rehabilitation, daily support, personal help at home.
const copy = {
  ar: {
    kicker: 'باش ما تنسى حتى شي',
    title: 'قبل أوّل موعد',
    intro: 'اختار الخدمة، وهاي قائمة باش تحضّر روحك. علّم على اللي حضّرتو، ولا اطبعها. ما يتسجّل حتى شي.',
    chooseLabel: 'الموعد متاع شنوّة؟',
    commonTitle: 'لكل موعد',
    specificTitle: (name: string) => `خاص بـ ${name}`,
    progress: (done: number, total: number) => `حضّرت ${done} من ${total}`,
    print: 'اطبع القائمة',
    reset: 'فسّخ العلامات',
    sheetTitle: 'قبل أوّل موعد',
    sheetFor: 'الخدمة:',
    notes: 'ملاحظات',
    sheetNote: 'Afiya — قائمة للتذكير برك. اسأل المهني كان يلزم حاجة أخرى.',
    common: [
      'بطاقة التعريف (CIN)',
      'بطاقة الكنام (CNAM) ولا بطاقة التأمين',
      'قائمة الدواء اللي تاخذو توّا',
      'آخر التحاليل والوصفات',
      'رسالة التوجيه من الطبيب، كان عندك',
      'كرّاس فيه الأسئلة اللي تحبّ تسألها',
    ],
    specific: [
      [
        'كرّاس فيه الأعراض: وقتاش بدات وقدّاش تصير',
        'الحساسية اللي عندك لدواء ولا ماكلة',
        'ملفّك الطبي القديم كان عندك',
        'الوزن والضغط كان تقيسهم في الدار',
      ],
      [
        'الوصفة متاع العناية (إبر، ضمادات، سيروم…)',
        'الدواء والمستلزمات اللي طلبهم الطبيب',
        'بلاصة نظيفة ومضوّية في الدار للعناية',
        'رقم الطبيب اللي كتب الوصفة',
      ],
      [
        'حوايج مريحة وصبّاط رياضة',
        'تقارير الراديو، الإيكو ولا السكانير',
        'الوصفة متاع الكيني وعدد الحصص',
        'فوطة صغيرة وقرعة ماء',
      ],
      [
        'تقرير الخروج من السبيطار',
        'تقرير العملية ولا الصور الطبية',
        'قائمة الحاجات اللي ولّات صعيبة (المشي، الأكل، الكلام…)',
        'العكّاز، الكرسي ولا أي معدّات تستعمل فيها',
      ],
      [
        'النهار متاعو كيفاش يتعدّى: الماكلة، النوم، الخرجات',
        'الحاجات اللي يحبّها واللي تقلقو',
        'المواعيد الطبية الجاية',
        'رقم حدّ من العايلة نكلّموه وقت يلزم',
      ],
      [
        'الروتين اليومي: النوض، الغسيل، الماكلة، النوم',
        'قدّاش يتحرّك وحدو وشنوّة يلزمو باش يتحرّك',
        'كيفاش باش نتّفقو على مفاتيح الدار',
        'رقم حدّ من العايلة نكلّموه وقت يلزم',
      ],
    ],
  },
  fr: {
    kicker: 'Pour ne rien oublier',
    title: 'Avant votre premier rendez-vous',
    intro: 'Choisissez le service et préparez-vous avec cette liste. Cochez ce qui est prêt ou imprimez-la. Rien n’est enregistré.',
    chooseLabel: 'Le rendez-vous concerne :',
    commonTitle: 'Pour tout rendez-vous',
    specificTitle: (name: string) => `Spécifique : ${name}`,
    progress: (done: number, total: number) => `${done} sur ${total} prêts`,
    print: 'Imprimer la liste',
    reset: 'Tout décocher',
    sheetTitle: 'Avant votre premier rendez-vous',
    sheetFor: 'Service :',
    notes: 'Notes',
    sheetNote: 'Afiya — simple aide-mémoire. Demandez au professionnel s’il faut autre chose.',
    common: [
      'Carte d’identité nationale (CIN)',
      'Carte CNAM ou carte d’assurance',
      'Liste des médicaments actuels',
      'Analyses et ordonnances récentes',
      'Lettre d’orientation du médecin, s’il y en a une',
      'Un carnet avec vos questions à poser',
    ],
    specific: [
      [
        'Un carnet de symptômes : depuis quand, à quelle fréquence',
        'Vos allergies (médicaments, aliments)',
        'Votre ancien dossier médical si vous l’avez',
        'Poids et tension si vous les mesurez à la maison',
      ],
      [
        'L’ordonnance pour les soins (injections, pansements, perfusion…)',
        'Les médicaments et fournitures prescrits',
        'Un coin propre et bien éclairé à la maison pour les soins',
        'Le contact du médecin prescripteur',
      ],
      [
        'Des vêtements confortables et des baskets',
        'Les comptes rendus d’imagerie (radio, échographie, scanner)',
        'L’ordonnance de kinésithérapie et le nombre de séances',
        'Une petite serviette et une bouteille d’eau',
      ],
      [
        'Le compte rendu de sortie d’hôpital',
        'Le compte rendu opératoire ou l’imagerie',
        'La liste de ce qui est devenu difficile (marcher, manger, parler…)',
        'Canne, fauteuil ou autre matériel utilisé',
      ],
      [
        'Le déroulé de ses journées : repas, sommeil, sorties',
        'Ce qu’il ou elle aime, et ce qui l’inquiète',
        'Les prochains rendez-vous médicaux',
        'Le contact d’un proche à appeler si besoin',
      ],
      [
        'La routine quotidienne : lever, toilette, repas, coucher',
        'Le degré d’autonomie et les besoins pour se déplacer',
        'L’organisation pour les clés de la maison',
        'Le contact d’un proche à appeler si besoin',
      ],
    ],
  },
};

type Props = { language: Language; catNames: readonly string[] };

export function AppointmentChecklist({ language, catNames }: Props) {
  const t = copy[language];
  const uid = useId();
  const [service, setService] = useState(0);
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set());
  const sheetRef = useRef<HTMLDivElement>(null);

  const specific = t.specific[service] ?? [];
  const groups = [
    { key: 'common', title: t.commonTitle, items: t.common },
    { key: `s${service}`, title: t.specificTitle(catNames[service] ?? ''), items: specific },
  ];
  const total = t.common.length + specific.length;
  const done = groups.reduce((sum, g) => sum + g.items.filter((_, i) => checked.has(`${g.key}-${i}`)).length, 0);

  const toggle = (id: string) => setChecked(current => {
    const next = new Set(current);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  return (
    <div className="checklist-tool" data-testid="checklist-tool">
      <div className="checklist-tool-intro">
        <span className="checklist-tool-icon" aria-hidden="true"><ClipboardCheck /></span>
        <span className="section-kicker">{t.kicker}</span>
        <h3 className="display-title">{t.title}</h3>
        <p>{t.intro}</p>
      </div>

      <div className="checklist-tool-panel">
        <fieldset className="checklist-services">
          <legend>{t.chooseLabel}</legend>
          <div className="checklist-service-options">
            {catNames.slice(0, 6).map((name, index) => (
              <button
                type="button"
                key={name}
                className={index === service ? 'on' : ''}
                aria-pressed={index === service}
                onClick={() => setService(index)}
                data-testid={`button-checklist-service-${index}`}
              >{name}</button>
            ))}
          </div>
        </fieldset>

        <div className="checklist-progress" aria-live="polite">
          <span>{t.progress(done, total)}</span>
          <span className="checklist-bar" aria-hidden="true"><i style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></span>
        </div>

        {groups.map(group => (
          <div className="checklist-group" key={group.key}>
            <h4>{group.title}</h4>
            <ul>
              {group.items.map((item, i) => {
                const id = `${group.key}-${i}`;
                const inputId = `${uid}-${id}`;
                return (
                  <li key={id}>
                    <input type="checkbox" id={inputId} checked={checked.has(id)} onChange={() => toggle(id)} />
                    <label htmlFor={inputId}>{item}</label>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}

        <div className="checklist-actions">
          <button type="button" className="btn btn-primary" onClick={() => printElement(sheetRef.current)} data-testid="button-print-checklist">
            <Printer aria-hidden="true" />{t.print}
          </button>
          {done > 0 && (
            <button type="button" className="btn btn-quiet" onClick={() => setChecked(new Set())} data-testid="button-checklist-reset">
              <RotateCcw aria-hidden="true" />{t.reset}
            </button>
          )}
        </div>
      </div>

      {/* Paper version: hidden on screen, printed by printElement(). */}
      <div className="print-only cl-sheet" ref={sheetRef}>
        <header className="cl-sheet-head">
          <span>Afiya</span>
          <h4>{t.sheetTitle}</h4>
          <p>{t.sheetFor} <b>{catNames[service]}</b></p>
        </header>
        {groups.map(group => (
          <div className="cl-sheet-group" key={group.key}>
            <h5>{group.title}</h5>
            <ul>
              {group.items.map((item, i) => (
                <li key={item}><span className={`cl-box${checked.has(`${group.key}-${i}`) ? ' on' : ''}`} />{item}</li>
              ))}
            </ul>
          </div>
        ))}
        <div className="cl-sheet-notes"><span>{t.notes}</span><i /><i /><i /></div>
        <p className="cl-sheet-foot">{t.sheetNote}</p>
      </div>
    </div>
  );
}
