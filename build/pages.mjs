// Writes the words into index.html (German) and makes en/index.html (English) from it:
// title, descriptions, and the plain text that search engines, AI services and browsers
// without JavaScript read. It is what js/i18n.js, js/cv.js and js/tools.js say, so change
// it there, or the projects in index.html, and then run: npm run pages
import fs from 'node:fs';
import { STRINGS } from '../js/i18n.js';
import { CV, SCHOOL, SKILLS, LANGUAGES, said, span } from '../js/cv.js';
import { TOOLS } from '../js/tools.js';

const ROOT = new URL('../', import.meta.url), HOME = 'https://jweissenbaeck.github.io/', file = new URL('index.html', ROOT);
const HEADS = { de: { projects: 'Projekte', skills: 'Kenntnisse', tools: 'Programme', school: 'Schule', tongues: 'Sprachen' }, en: { projects: 'Projects', skills: 'Skills', tools: 'Tools', school: 'School', tongues: 'Languages' } };
const safe = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

function page(html, lang) {
  const t = (k) => STRINGS[lang][k], L = HEADS[lang], own = lang === 'en' ? `${HOME}en/` : HOME;
  const put = (from, to) => { if (!from.test(html)) throw new Error(`not found: ${from}`); html = html.replace(from, (all, a = '', b = '') => a + to + b); };
  const meta = (name, text) => put(new RegExp(`(<meta (?:name|property)="${name}" content=")[^"]*(")`), safe(text));
  put(/(<html lang=")[^"]*(")/, lang);
  put(/(<title>)[^<]*(<\/title>)/, safe(t('page.title')));
  meta('description', t('page.text')); meta('og:title', t('page.name')); meta('og:description', t('page.short')); meta('og:url', own);
  meta('og:locale', lang === 'en' ? 'en_GB' : 'de_AT'); meta('og:locale:alternate', lang === 'en' ? 'de_AT' : 'en_GB'); meta('og:image:alt', t('page.image'));
  put(/(<link rel="canonical" href=")[^"]*(")/, own);
  put(/("jobTitle": "UI\/UX Designer",\s*"description": ")[^"]*(")/, t('page.who'));
  put(/("@type": "ProfilePage",\s*"@id": ")[^"]*(")/, `${own}#page`);
  put(new RegExp(`(${own}#page",\\s*"url": ")[^"]*(")`), own);
  put(/("inLanguage": ")[^"]*(",\s*"name": "[^"]*",\s*"isPartOf")/, lang);
  put(/(<a class="skip"[^>]*>)[^<]*(<\/a>)/, t('skip'));
  // the projects: kind and description of the picture
  html = html.replace(/alt="[^"]*"( [^>]*><h3>)([^<]*)(<\/h3><p><span data-kind=")([^"]*)(">)[^<]*/g, (_, a, title, b, kind, c) => `alt="${title}, ${t(`cat.${kind}`)} ${t('work.by')}"${a}${title}${b}${kind}${c}${t(`cat.${kind}`)}`);
  const block = (name, lines) => put(new RegExp(`(<!-- ${name} -->\\n)[\\s\\S]*?( *<!-- /${name} -->)`), `${lines.map((l) => `  ${l}`).join('\n')}\n`);
  const list = (all) => `<ul>${all.map((s) => `<li>${s}</li>`).join('')}</ul>`;
  block('who', ['<h1>Jacob Weissenbäck</h1>', `<p>${t('hero.what')}, ${t('hero.where')}</p>`, `<p>${t('me.text').replace(/\{\w+\|([^}]+)\}/g, '$1')}</p>`, `<h2 id="work">${L.projects}</h2>`]);
  block('cv', [
    `<h2 id="cv">${t('cv.title')}</h2>`,
    ...CV.flatMap((c) => [`<h3>${said(c.at, lang)}</h3>`, ...c.steps.flatMap((s) => [`<p>${[s.role, said(s.sub, lang), c.note ? said(c.note, lang) : span(s, lang, t)].filter(Boolean).join(', ')}</p>`, ...(s.text ? [list(said(s.text, lang))] : [])])]),
    `<h3>${L.school}</h3>`, `<p>${SCHOOL.at}, ${SCHOOL.role}, ${span(SCHOOL, lang, t)}</p>`,
    `<h3>${L.skills}</h3>`, list(SKILLS[lang]),
    `<h3>${L.tools}</h3>`, list(TOOLS.flatMap(({ list: l }) => l.map(([n]) => n))),
    `<h3>${L.tongues}</h3>`, list(LANGUAGES.map((l) => l.map((w) => said(w, lang)).join(': '))),
    `<p><a href="/cv/CV-Jacob-Weissenbaeck-${lang}.pdf">${t('cv.save')}</a></p>`,
  ]);
  put(/(<h2 class="foot-title">)[^<]*(<\/h2>)/, t('hello.title'));
  const q = lang === 'en' ? '?en' : '', other = lang === 'en' ? '<a href="/" lang="de" hreflang="de">Deutsch</a>' : '<a href="/en/" lang="en" hreflang="en">English</a>';
  put(/(<p class="foot-legal">).*?(<\/p>)/, `<a href="/legal.html${q}#imprint">${t('imprint')}</a> <a href="/legal.html${q}#privacy">${t('privacy')}</a> ${other}`);
  return html;
}
const now = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'), de = page(now, 'de');
fs.writeFileSync(file, de);
fs.mkdirSync(new URL('en/', ROOT), { recursive: true });
fs.writeFileSync(new URL('en/index.html', ROOT), page(de, 'en').replace('<html ', '<!-- made from ../index.html by build/pages.mjs: change that one -->\n<html '));
