# Jacob Weissenbäck — Portfolio

**Live:** https://jweissenbaeck.github.io/

The portfolio of Jacob Weissenbäck, UI/UX designer from Salzburg. Black and white, one typeface, colour only in the pictures of the projects, and water as the thread through all of it:

- **Hero:** the name in two lines, and liquid glass that bends its letters and can be pulled about.
- **About me:** scrolled on, the two lines of the name part, and the glass flows between them and turns into the portrait. Beside it one sentence comes up line by line, with my tools under it, in groups.
- **A closer look:** a row of cards as on a phone, title and kind under each, pulled with the mouse or moved with two arrows, which bring the next project to the middle. The page scrolls past it.
- **What I do and love:** names round a drum that the page turns, each with its picture.
- **Contact:** one word, one button, the profiles, and a calm sea with the small print.
- **CV:** a page of its own (`/#cv`). The steps at each company are joined by a line, with how long each lasted; under them my studies. Only the dot of the newest step is filled. On the left, under the PDF button, stands my life in four chapters (`LIFE` in `js/cv.js`): the year each began, large, and the two things that happened in it. It stays there while the page scrolls. With the mouse on a step, its chapter stays, its year in it is marked, and the others step back. A click opens what I did there, on a sheet of glass.
- **All projects:** five columns (`/#projects`), scrolled or pulled up and down and filtered by discipline. It pours out of the button that opened it.
- **Light and dark:** as the device is set, until chosen in the dock; the change eats its way across the page like fire through paper.

## Built with

- Plain HTML, CSS and JavaScript (ES modules). There is no framework and no build step.
- Two small WebGL 2 shaders: the glass (`js/drop.js`) and the drop at the pointer (`js/lens.js`). Without WebGL the page works the same.
- [Lenis](https://lenis.darkroom.engineering/) for smooth scrolling on large screens; the View Transitions API for the change of theme.
- `prefers-reduced-motion`, keyboard navigation and touch input are supported throughout.

## On a phone

Windows narrower than 768 px, and phones in either direction, get a version of their own, made from the same words and projects in `index.html`, with the same feeling as the large one but built for the hand:

- **Hero:** the name, and liquid glass that bends its letters (`js/drop.js`, one WebGL 2 shader). It is pulled about by the finger and stays where it is put; scrolled on, it turns into the portrait.
- **About me:** the portrait, and a few sentences that come in line by line (`me.text` in `js/i18n.js`; `{kind|words}` marks the words that count).
- **A closer look:** a row of cards, swiped or moved with two arrows.
- **What I do and love:** names round a drum. The page turns it from the first to the last, and each name has its picture (`loves` in `js/phone.js`, pictures in `img/loves`).
- **Light and dark:** as the phone is set, until chosen in the menu. There is no sound on a phone.
- **Contact:** one button, the profiles, and the small print in the calm sea the page ends in (`js/water.js`).
- **All projects:** a page of its own (`/#projects`), two columns, filtered by discipline.
- **CV:** another page (`/#cv`), from the same `js/cv.js` as the large one. A tap on a step opens what I did there, on a sheet of glass; the PDF is one tap away.
- **The dock:** the glass bar at the lower edge is the navigation. It opens into the menu (language, dark mode, profiles), and over a project it holds the way out.

The script in the head of `index.html` decides which version a visitor gets (a touch screen whose shorter side is at most 600 px). Tablets get the large version.

## Structure

```
index.html        what the page is made of; the project list lives in .work-list
en/index.html     the English address, written by `npm run pages`, never by hand
build/pages.mjs   writes it, and the words in the plain text of index.html
legal.html        imprint and privacy notice
404.html          shown by GitHub Pages for any address that does not exist
style.css         what both versions share, and the imprint
js/desk.js        the version for large screens, with desk.css
js/lens.js        the drop at the pointer, which bends the pictures it lies on
js/drop.js        the liquid glass, and the outline of the name
js/water.js       the sea at the end
js/cv.js          the curriculum vitae: companies and the steps there
js/tools.js       the tools in "About me", with their signs
favicon.ico, img/icon.svg, img/apple-touch-icon.png   the icon: JW in Archivo
cv/               its PDFs, and the sheet they are printed from
js/burn.js        the change between light and dark
js/phone.js       the version for phones, with phone.css
js/i18n.js        the words, in English and German
lib/              Lenis (vendored)
```

## Languages and addresses

German is at `/`, English at `/en/`. Switching the language on the page only changes the words and the address, nothing is loaded again (`keepAddress` in `js/i18n.js`). A language once chosen is kept.

Search engines, and readers without JavaScript, get the plain text in the HTML: who I am, the CV, the skills. The scripts take it away and build the page from the same words, so visitors do not see it. It is written from `js/i18n.js`, `js/cv.js` and `js/tools.js` by

```
npm run pages
```

Run it after every change to `index.html`, the words, the CV or the tools. Because the address changes, every path in `index.html` and the scripts starts with `/`.

## Run locally

The page uses ES modules, so serve it over HTTP instead of opening the file directly:

```
npx serve .
# or
python -m http.server
```

To lint: `npm install`, then `npm run lint`.

## Publishing a change

The CSS and the scripts in `js/` are loaded with a version, `?v=…`. Browsers keep those files for a while. Without a new version, a phone can mix the new page with old scripts.

So with every change to `style.css`, `desk.css`, `phone.css` or `js/`, raise the version everywhere it appears:

- `index.html`: the stylesheet link, the import map, and the files named in the script in the head (two places)
- `legal.html` and `404.html`: the stylesheet link

A search and replace of the old version does it. Then run `npm run pages`, which carries it over to `en/index.html`.

## Changing the CV

Everything in it is in `js/cv.js`; what I did at Websline all in all, the degree in short, school, skills and languages are only in the PDFs, whose tools are those of `js/tools.js`. The page `/#cv` follows by itself. The two PDFs have to be made anew: with the local server running, open `cv/print.html` (English) and `cv/print.html?de` (German) in Chrome and print each as a PDF (two pages A4, a light and a dark one; no margins, no headers, with backgrounds) over `cv/CV-Jacob-Weissenbaeck-en.pdf` and `-de.pdf`.

## Adding a project

Each project is one entry in the `.work-list` in `index.html`:

- `data-selected` puts the project into "A closer look" on the first page. The list is in the order of time, the newest first.
- `data-ongoing` is for a project that still goes on: "2025 – now" is shown instead of "2025". The year may also be left empty.
- The `img` is its cover, upright (4:5). Its `alt` says what it is and by whom, for search engines. When a project is opened, its pictures are described by title, kind and my name by themselves (`altOf` in `js/i18n.js`).
- The first picture in `data-pictures` fills the whole screen in the large version, so it should be a landscape one, at least 1600 px wide.
- The projects still have template pictures (`img/template`, plain grey) and lorem ipsum. Delete that folder once every project has its own pictures.
- More pictures go into `data-pictures`, separated by spaces, up to six. They are shown under the text when the project is opened.
- The text shown when the project is opened goes into `data-text`, with the German version in `data-text-de`. Separate paragraphs with an empty line. Without a text, a short "will follow soon" line is shown.
- The `href` becomes a "View project" link under the text. With `href="#"` there is no link.

```html
<li><a class="win" href="https://…" data-selected data-pictures="/img/lumina-2.jpg /img/lumina-3.jpg"
  data-text="Lumina is …

The second paragraph …" data-text-de="Lumina ist …">
  <img src="/img/lumina.jpg" alt="Lumina, UI / UX design by Jacob Weissenbäck"><h3>Lumina</h3><p><span>UI / UX Design</span><span>2026</span></p>
</a></li>
```

## Credits and licenses

| What | Source | License |
|---|---|---|
| Template pictures of the projects (`img/template`): drawn for this site | | |
| Chess (`img/loves/chess.webp`), in greys | [The People's Internet, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Gold-Silver_Chess_Set.jpg) | CC0 |
| Dumbbells (`img/loves/gym.webp`), in greys | [Singlespeedfahrer, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Kurzhanteln_2_x_15_kg_1v2.jpg) | CC0 |
| The other pictures in `img/loves`: drawn for this site, some from views of the panoramas Lilienstein, Venice Sunset, Spiaggia di Mondello, Kiara 1 Dawn, Shanghai Bund, Rooftop Night, Wide Street 01, Hansaplatz | [Poly Haven](https://polyhaven.com/hdris) | CC0 |
| Portrait (`img/jacob.webp`, and the head without the wall, `img/jacob-front.webp`) | Taken by a friend | All rights reserved |
| IBM Plex Mono (only in `tools/`) | IBM | SIL Open Font License 1.1 (`fonts/OFL.txt`) |
| Signs of the tools (`js/tools.js`) | [SVG Logos](https://github.com/gilbarbara/logos), [Simple Icons](https://simpleicons.org) (Creative Cloud, DaVinci Resolve; coloured by me); HTML5 logo by W3C, Git logo by Jason Long; JavaScript logo by Christopher Williams | CC0 1.0; HTML5 and Git: CC BY 3.0; JavaScript: MIT; the marks belong to their owners |
| Archivo | The Archivo Project Authors | SIL Open Font License 1.1 (`fonts/OFL-Archivo.txt`) |
| Lenis | | MIT (`lib/LICENSES.txt`) |

Design, code and content © Jacob Weissenbäck. All rights reserved.
