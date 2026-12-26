// My curriculum vitae, in one place: the page of the large version (js/desk.js, #cv) and
// the sheet for the PDF (cv/print.html) are both written from it. A part that is empty is
// left out. Words are { en, de }, or one text for both.
//   from, to   'year' or 'year-month'; without "to" it goes on until today
//   text       what I did there, a list for each language (may be left out)
export const CV = {
  work: [
    { from: '2026-03', role: 'Junior UI / UX Designer', at: 'Websline', where: 'Salzburg',
      text: { en: ['High-fidelity prototyping', 'Building and developing a scalable design system', 'Bridge between design and development', 'AI integration in workflows'],
        de: ['High-Fidelity Prototyping', 'Aufbau und Entwicklung eines skalierbaren Design Systems', 'Brücke zwischen Design und Development', 'KI-Integration in Workflows'] } },
    { from: '2025-09', to: '2026-02', role: 'UI / UX Design Trainee', at: 'Websline', where: 'Salzburg' },
    { from: '2023-08', to: '2023-08', role: { en: 'IT Internship', de: 'IT-Praktikum' }, at: { en: 'Austrian Red Cross', de: 'Österreichisches Rotes Kreuz' }, where: 'Salzburg',
      text: { en: ['Digital design', 'Maintaining the database of vehicles and equipment'], de: ['Digital Design', 'Pflege der Fahrzeug- und Geräte-Datenbank'] } },
    { from: '2019-08', to: '2019-08', role: { en: 'IT Internship', de: 'IT-Praktikum' }, at: { en: 'Austrian Red Cross', de: 'Österreichisches Rotes Kreuz' }, where: 'Salzburg',
      text: { en: ['Digital design', 'Data synchronisation and data entry in the staff database'], de: ['Digital Design', 'Datensynchronisation und Datenerfassung in der Mitarbeiterdatenbank'] } },
  ],
  school: [],
  langs: [],
  tools: ['Figma', 'Illustrator', 'Photoshop', 'Lightroom Classic', 'DaVinci Resolve Studio', 'HTML', 'CSS', 'JavaScript', 'Python', 'Git', 'Claude'],
  loves: [{ en: 'Photography', de: 'Fotografie' }, { en: 'Videography', de: 'Videografie' }, { en: 'Piano', de: 'Klavier' }, { en: 'Guitar', de: 'Gitarre' }, { en: 'Classical music', de: 'Klassische Musik' }, { en: 'Painting', de: 'Malen' }, { en: 'History', de: 'Geschichte' }, { en: 'Chess', de: 'Schach' }, { en: 'Tennis', de: 'Tennis' }, 'Gym'],
};
export const said = (v, lang) => (typeof v === 'string' ? v : v?.[lang] ?? v?.en ?? '');
// "Sep 2025 – today"; a single month only once
export function span({ from, to }, lang, today) {
  const day = (s) => { const [y, m] = s.split('-'); return m ? new Intl.DateTimeFormat(lang === 'de' ? 'de-AT' : 'en-GB', { month: 'short', year: 'numeric' }).format(new Date(+y, m - 1, 1)) : y; };
  return from === to ? day(from) : `${day(from)} – ${to ? day(to) : today}`;
}
