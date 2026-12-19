import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { AlertTriangle, ArrowDown, ArrowUp, Info, Moon, Pill, Plus, Printer, Sun, Sunrise, Sunset, Trash2 } from 'lucide-react';
import { printElement } from '../lib/print';
import './medicine-schedule.css';

type Language = 'ar' | 'fr';
type Moment = 'morning' | 'noon' | 'evening' | 'bedtime';
type Food = '' | 'before' | 'with' | 'after';

const moments: readonly Moment[] = ['morning', 'noon', 'evening', 'bedtime'];
const momentIcons = { morning: Sunrise, noon: Sun, evening: Sunset, bedtime: Moon } as const;

// Nothing here is medical advice: the tool only lays out what the user types.
const copy = {
  ar: {
    kicker: 'أداة صغيرة',
    title: 'جدول الدواء',
    intro: 'زيد الدواء، اختار وقتاش يتاخذ، ومبعد اطبع جدول واضح للجمعة الكاملة. ما يتسجّل حتى شي.',
    disclaimer: 'الأداة هذي ما تعطيش نصيحة طبية. اتّبع ديما الوصفة متاع الطبيب، وكان عندك شك اسأل الصيدلي.',
    person: 'الجدول لشكون؟',
    personHint: 'اختياري',
    personPlaceholder: 'مثلاً: أمّي',
    addTitle: 'زيد دواء',
    name: 'اسم الدواء',
    namePlaceholder: 'مثلاً: Doliprane',
    dose: 'الكمية',
    dosePlaceholder: 'مثلاً: حبّة، 5 مل',
    momentsLabel: 'وقتاش يتاخذ؟',
    moments: { morning: 'الصباح', noon: 'القايلة', evening: 'العشية', bedtime: 'قبل الرقاد' },
    food: 'الماكلة',
    foodOptions: { '': 'موش مهم', before: 'قبل الماكلة', with: 'مع الماكلة', after: 'بعد الماكلة' },
    note: 'ملاحظة',
    notePlaceholder: 'مثلاً: مع كاس ماء كبير',
    add: 'زيد للجدول',
    errName: 'اكتب اسم الدواء.',
    errMoment: 'اختار وقت واحد على الأقل.',
    listTitle: 'الدواء اللي زدتو',
    empty: 'مازلت ما زدت حتى دواء. ابدا بالفورم اللي الفوق.',
    remove: (n: string) => `نحّي ${n}`,
    up: (n: string) => `طلّع ${n} لفوق`,
    down: (n: string) => `هبّط ${n} للوطى`,
    previewTitle: 'الجدول متاع الجمعة',
    print: 'اطبع / سجّل PDF',
    days: ['الإثنين', 'الثلاثاء', 'الإربعاء', 'الخميس', 'الجمعة', 'السبت', 'الأحد'],
    colMoment: 'الوقت',
    colMedicine: 'الدواء',
    sheetFor: 'لـ:',
    weekOf: 'جمعة نهار:',
    sheetHint: 'حطّ علامة في المربّع كل ما تاخذ الدواء.',
    footer: 'اتّبع ديما الوصفة متاع الطبيب ولا الصيدلي.',
  },
  fr: {
    kicker: 'Petit outil',
    title: 'Planning des médicaments',
    intro: 'Ajoutez les médicaments, choisissez les moments de prise, puis imprimez un planning clair pour la semaine. Rien n’est enregistré.',
    disclaimer: 'Cet outil ne donne pas de conseil médical. Suivez toujours l’ordonnance de votre médecin et, en cas de doute, demandez à votre pharmacien.',
    person: 'Pour qui ?',
    personHint: 'facultatif',
    personPlaceholder: 'Ex. : Maman',
    addTitle: 'Ajouter un médicament',
    name: 'Nom du médicament',
    namePlaceholder: 'Ex. : Doliprane',
    dose: 'Dose',
    dosePlaceholder: 'Ex. : 1 comprimé, 5 ml',
    momentsLabel: 'À quels moments ?',
    moments: { morning: 'Matin', noon: 'Midi', evening: 'Soir', bedtime: 'Coucher' },
    food: 'Repas',
    foodOptions: { '': 'Peu importe', before: 'Avant le repas', with: 'Pendant le repas', after: 'Après le repas' },
    note: 'Note',
    notePlaceholder: 'Ex. : avec un grand verre d’eau',
    add: 'Ajouter au planning',
    errName: 'Indiquez le nom du médicament.',
    errMoment: 'Choisissez au moins un moment.',
    listTitle: 'Médicaments ajoutés',
    empty: 'Aucun médicament pour l’instant. Commencez avec le formulaire ci-dessus.',
    remove: (n: string) => `Retirer ${n}`,
    up: (n: string) => `Monter ${n}`,
    down: (n: string) => `Descendre ${n}`,
    previewTitle: 'Planning de la semaine',
    print: 'Imprimer / PDF',
    days: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'],
    colMoment: 'Moment',
    colMedicine: 'Médicament',
    sheetFor: 'Pour :',
    weekOf: 'Semaine du :',
    sheetHint: 'Cochez la case à chaque prise.',
    footer: 'Suivez toujours l’ordonnance de votre médecin ou pharmacien.',
  },
};

type Text = (typeof copy)[Language];

type Medicine = { id: number; name: string; dose: string; moments: Moment[]; food: Food; note: string };

function details(med: Medicine, t: Text) {
  return [med.dose, med.food ? t.foodOptions[med.food] : '', med.note].filter(Boolean).join(' · ');
}

/** Rows grouped by moment of the day, each with the medicines taken then. */
function byMoment(meds: Medicine[]) {
  return moments
    .map(moment => ({ moment, meds: meds.filter(med => med.moments.includes(moment)) }))
    .filter(group => group.meds.length > 0);
}

function WeekGrid({ meds, t }: { meds: Medicine[]; t: Text }) {
  return (
    <table className="medicine-grid">
      <thead>
        <tr>
          <th scope="col">{t.colMoment}</th>
          <th scope="col">{t.colMedicine}</th>
          {t.days.map(day => <th scope="col" key={day}>{day}</th>)}
        </tr>
      </thead>
      {byMoment(meds).map(({ moment, meds: group }) => {
        const Icon = momentIcons[moment];
        return (
          <tbody key={moment}>
            {group.map((med, index) => (
              <tr key={med.id}>
                {index === 0 && (
                  <th scope="rowgroup" rowSpan={group.length} className="medicine-grid-moment">
                    <Icon aria-hidden="true" />{t.moments[moment]}
                  </th>
                )}
                <th scope="row" className="medicine-grid-name">
                  <strong>{med.name}</strong>
                  {details(med, t) && <small>{details(med, t)}</small>}
                </th>
                {t.days.map(day => <td key={day}><span className="medicine-tick" aria-hidden="true" /></td>)}
              </tr>
            ))}
          </tbody>
        );
      })}
    </table>
  );
}

export function MedicineSchedule({ language }: { language: Language }) {
  const t = copy[language];
  const uid = useId();
  const [person, setPerson] = useState('');
  const [meds, setMeds] = useState<Medicine[]>([]);
  const [name, setName] = useState('');
  const [dose, setDose] = useState('');
  const [chosen, setChosen] = useState<Moment[]>([]);
  const [food, setFood] = useState<Food>('');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<{ name?: boolean; moment?: boolean }>({});
  const [landscape, setLandscape] = useState(false);
  const nextId = useRef(1);
  const nameRef = useRef<HTMLInputElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  // The landscape @page rule only exists while this sheet is being printed.
  useEffect(() => {
    if (!landscape) return;
    const done = () => setLandscape(false);
    window.addEventListener('afterprint', done);
    const timer = setTimeout(done, 1500);
    return () => { window.removeEventListener('afterprint', done); clearTimeout(timer); };
  }, [landscape]);

  const toggleMoment = (moment: Moment) => {
    setChosen(current => current.includes(moment) ? current.filter(m => m !== moment) : [...current, moment]);
    setErrors(current => ({ ...current, moment: false }));
  };

  const add = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    const next = { name: !trimmed, moment: chosen.length === 0 };
    setErrors(next);
    if (next.name || next.moment) {
      if (next.name) nameRef.current?.focus();
      return;
    }
    const ordered = moments.filter(m => chosen.includes(m));
    setMeds(current => [...current, { id: nextId.current++, name: trimmed, dose: dose.trim(), moments: ordered, food, note: note.trim() }]);
    setName(''); setDose(''); setChosen([]); setFood(''); setNote('');
    nameRef.current?.focus();
  };

  const remove = (id: number) => setMeds(current => current.filter(med => med.id !== id));
  const move = (index: number, delta: number) => setMeds(current => {
    const target = index + delta;
    if (target < 0 || target >= current.length) return current;
    const copyList = [...current];
    [copyList[index], copyList[target]] = [copyList[target], copyList[index]];
    return copyList;
  });

  const print = () => {
    flushSync(() => setLandscape(true));
    printElement(sheetRef.current);
  };

  const errorText = [errors.name ? t.errName : '', errors.moment ? t.errMoment : ''].filter(Boolean).join(' ');
  const errorId = `${uid}-error`;

  return (
    <div className="medicine-tool" id="medicine-schedule">
      {landscape && <style>{'@media print { @page { size: A4 landscape; } }'}</style>}
      <div className="medicine-intro">
        <span className="medicine-icon" aria-hidden="true"><Pill /></span>
        <span className="section-kicker">{t.kicker}</span>
        <h3 className="display-title">{t.title}</h3>
        <p>{t.intro}</p>
        <p className="medicine-disclaimer" data-testid="text-medicine-disclaimer">
          <Info aria-hidden="true" />{t.disclaimer}
        </p>
      </div>

      <div className="medicine-panel">
        <div className="medicine-field">
          <label htmlFor={`${uid}-person`}>{t.person} <span className="medicine-optional">({t.personHint})</span></label>
          <input id={`${uid}-person`} type="text" value={person} onChange={e => setPerson(e.target.value)} placeholder={t.personPlaceholder} autoComplete="off" data-testid="input-medicine-person" />
        </div>

        <form className="medicine-form" onSubmit={add} noValidate aria-labelledby={`${uid}-add-title`}>
          <h4 id={`${uid}-add-title`}>{t.addTitle}</h4>
          <div className="medicine-row">
            <div className="medicine-field">
              <label htmlFor={`${uid}-name`}>{t.name} <span aria-hidden="true">*</span></label>
              <input
                id={`${uid}-name`} ref={nameRef} type="text" value={name} required autoComplete="off"
                onChange={e => { setName(e.target.value); setErrors(c => ({ ...c, name: false })); }}
                placeholder={t.namePlaceholder} aria-invalid={errors.name || undefined}
                aria-describedby={errors.name ? errorId : undefined} data-testid="input-medicine-name"
              />
            </div>
            <div className="medicine-field">
              <label htmlFor={`${uid}-dose`}>{t.dose}</label>
              <input id={`${uid}-dose`} type="text" value={dose} onChange={e => setDose(e.target.value)} placeholder={t.dosePlaceholder} autoComplete="off" data-testid="input-medicine-dose" />
            </div>
          </div>

          <fieldset className="medicine-moments" aria-describedby={errors.moment ? errorId : undefined}>
            <legend>{t.momentsLabel} <span aria-hidden="true">*</span></legend>
            <div className="medicine-chips">
              {moments.map(moment => {
                const Icon = momentIcons[moment];
                const on = chosen.includes(moment);
                return (
                  <button type="button" key={moment} aria-pressed={on} className={on ? 'on' : ''} onClick={() => toggleMoment(moment)} data-testid={`button-moment-${moment}`}>
                    <Icon aria-hidden="true" />{t.moments[moment]}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="medicine-row">
            <div className="medicine-field">
              <label htmlFor={`${uid}-food`}>{t.food}</label>
              <select id={`${uid}-food`} value={food} onChange={e => setFood(e.target.value as Food)} data-testid="select-medicine-food">
                {(Object.keys(t.foodOptions) as Food[]).map(key => <option key={key} value={key}>{t.foodOptions[key]}</option>)}
              </select>
            </div>
            <div className="medicine-field">
              <label htmlFor={`${uid}-note`}>{t.note}</label>
              <input id={`${uid}-note`} type="text" value={note} onChange={e => setNote(e.target.value)} placeholder={t.notePlaceholder} autoComplete="off" data-testid="input-medicine-note" />
            </div>
          </div>

          <div id={errorId} className="medicine-error" role="alert">
            {errorText && <><AlertTriangle aria-hidden="true" />{errorText}</>}
          </div>

          <button type="submit" className="btn btn-primary" data-testid="button-medicine-add"><Plus aria-hidden="true" />{t.add}</button>
        </form>

        <div className="medicine-list-block">
          <h4>{t.listTitle}</h4>
          {meds.length === 0 ? (
            <p className="medicine-empty" data-testid="text-medicine-empty">{t.empty}</p>
          ) : (
            <ul className="medicine-list">
              {meds.map((med, index) => (
                <li key={med.id} data-testid={`item-medicine-${med.id}`}>
                  <div className="medicine-list-text">
                    <strong>{med.name}</strong>
                    <span>{med.moments.map(m => t.moments[m]).join(' · ')}{details(med, t) && ` — ${details(med, t)}`}</span>
                  </div>
                  <div className="medicine-list-actions">
                    <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label={t.up(med.name)}><ArrowUp aria-hidden="true" /></button>
                    <button type="button" onClick={() => move(index, 1)} disabled={index === meds.length - 1} aria-label={t.down(med.name)}><ArrowDown aria-hidden="true" /></button>
                    <button type="button" className="danger" onClick={() => remove(med.id)} aria-label={t.remove(med.name)} data-testid={`button-medicine-remove-${med.id}`}><Trash2 aria-hidden="true" /></button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {meds.length > 0 && (
          <div className="medicine-preview">
            <div className="medicine-preview-head">
              <h4>{t.previewTitle}</h4>
              <button type="button" className="btn btn-quiet" onClick={print} data-testid="button-medicine-print"><Printer aria-hidden="true" />{t.print}</button>
            </div>
            {/* Full grid on wider screens; a per-moment list on phones. */}
            <div className="medicine-preview-grid"><WeekGrid meds={meds} t={t} /></div>
            <ul className="medicine-preview-moments">
              {byMoment(meds).map(({ moment, meds: group }) => {
                const Icon = momentIcons[moment];
                return (
                  <li key={moment}>
                    <span className="medicine-preview-moment"><Icon aria-hidden="true" />{t.moments[moment]}</span>
                    <ul>
                      {group.map(med => <li key={med.id}><strong>{med.name}</strong>{details(med, t) && <small>{details(med, t)}</small>}</li>)}
                    </ul>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      {/* Printed sheet: hidden on screen, shown only by printElement(). */}
      <div className="medicine-sheet print-only" ref={sheetRef} aria-hidden="true">
        <div className="medicine-sheet-head">
          <h2>{t.title}</h2>
          <div className="medicine-sheet-lines">
            <span>{t.sheetFor} <b>{person.trim()}</b>{!person.trim() && <i className="medicine-sheet-blank" />}</span>
            <span>{t.weekOf} <i className="medicine-sheet-blank" /></span>
          </div>
        </div>
        <p className="medicine-sheet-hint">{t.sheetHint}</p>
        <WeekGrid meds={meds} t={t} />
        <p className="medicine-sheet-footer"><span>{t.footer}</span><strong>Afiya</strong></p>
      </div>
    </div>
  );
}
