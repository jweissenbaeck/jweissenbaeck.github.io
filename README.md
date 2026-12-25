# Jacob Weissenbäck — Portfolio

**Live:** https://jweissenbaeck.github.io/

The portfolio of Jacob Weissenbäck, UI/UX designer from Salzburg. It is one continuous journey downwards:

- **Hero:** It starts behind a lancet window high in a concrete tower.
- **Sky:** It flies out over the clouds and dives into them.
- **Selected Work:** It sinks along a round tower whose windows hold the selected projects.
- **Project rooms:** Clicking a window flies through it into a stone room inside the tower, where the pictures of that project hang in gilt frames along the wall.
- **About:** Further down it passes through the earth into a cave that holds the "What I do" section.
- **Contact:** The way down ends in the dark, at the contact details.

## Built with

- Plain HTML, CSS and JavaScript (ES modules). There is no framework and no build step.
- [three.js](https://threejs.org/) r170 for every 3D scene: hero, sky, tower, cave and project rooms.
- The sky is a ray-marched volumetric cloud shader.
- [GSAP](https://gsap.com/) with ScrollTrigger for scroll-driven animation, and [Lenis](https://lenis.darkroom.engineering/) for smooth scrolling.
- Web Audio API: all sound is synthesised in the browser. There are no audio files.
- `prefers-reduced-motion`, keyboard navigation and touch input are supported throughout.

## On a phone

A phone gets a version of its own, made from the same words and projects in `index.html`. It has no 3D and loads none of its libraries. It is black and white; the one colour is the small round with the number of projects:

- **Hero:** name, the fortress of Salzburg and its old town lie one behind the other. Scrolling, the name sets behind the fortress.
- **About me:** a portrait that comes up from behind the text, and a few sentences read word by word (`me.text` in `js/i18n.js`; `{kind|words}` marks words, the kinds are the `.m-*` rules in `phone.css`).
- **Selected Work:** a row of cards, swiped or moved with two arrows. The number on the button to all projects takes the hue of each cover.
- **What I do and love:** names round a drum, as in the project index of the large version. The page turns it from the first to the last, and each name has its picture (`loves` in `js/phone.js`, pictures in `img/loves`).
- **Light and dark:** as the phone is set, until chosen in the menu. There is no sound on a phone.
- **Contact:** one button, the profiles, and the small print round a hill.
- **All projects:** a page of its own (`/#projects`), two columns, filtered by discipline.
- **The dock:** the glass bar at the lower edge is the navigation. It opens into the menu (language, dark mode, profiles), and over a project it holds the way out.

The script in the head of `index.html` decides which version a visitor gets (a touch screen whose shorter side is at most 600 px). Tablets get the large version.

## Structure

```
index.html        the page; the project list lives in .work-list
legal.html        imprint and privacy notice
404.html          shown by GitHub Pages for any address that does not exist
style.css         all styles
js/main.js        scroll, loader, sound gate, menu, project index, project rooms
js/phone.js       the version for phones, with phone.css
js/paint.js       the paint thrown at the words in the footer
js/kit.js         shared pieces: renderer, loaders, helpers, dust
js/hero.js        the window at the top of the tower
js/sky.js         clouds and the words in them
js/works.js       the tower and its windows
js/gallery.js     the stone room behind a window
js/cave.js        the cave
js/sound.js       the synthesised sound, room by room
lib/              three.js, GSAP, Lenis (vendored)
models/, tex/     3D models and PBR textures
```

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

So with every change to `style.css`, `phone.css` or `js/`, raise the version everywhere it appears:

- `index.html`: the stylesheet link, the import map, and the files named in the script in the head (`main.js`, `phone.js`, `phone.css`)
- `legal.html` and `404.html`: the stylesheet link

A search and replace of the old version does it.

## Adding a project

Each project is one entry in the `.work-list` in `index.html`:

- `data-selected` puts the project on the tower.
- The `img` is its cover. It is the picture in the window and the first painting in its room.
- The twelve projects on the tower are templates for now ("Project 01" to "Project 12"). Their pictures in `img/examples` are only examples. Delete that folder once every project has its own pictures.
- More pictures for the room go into `data-pictures`, separated by spaces, up to six. They are also shown under the text when the project is opened from "All projects".
- The text shown when the project is opened from "All projects" goes into `data-text`, with the German version in `data-text-de`. Separate paragraphs with an empty line. Without a text, a short "will follow soon" line is shown.
- The `href` becomes a "View project" link under the text. With `href="#"` there is no link.

```html
<li><a class="win" href="https://…" data-selected data-pictures="img/lumina-2.jpg img/lumina-3.jpg"
  data-text="Lumina is …

The second paragraph …" data-text-de="Lumina ist …">
  <img src="img/lumina.jpg" alt="Lumina, project cover"><h3>Lumina</h3><p><span>UI / UX Design</span><span>2026</span></p>
</a></li>
```

## Credits and licenses

| What | Source | License |
|---|---|---|
| Textures and 3D models (concrete, stone, rock, wood, boulders) | [Poly Haven](https://polyhaven.com/) | CC0 |
| Example pictures of the template projects (`img/examples`): views cut from the panoramas Lilienstein, Venice Sunset, Spiaggia di Mondello, Kiara 1 Dawn, Shanghai Bund, Rooftop Night, Wide Street 01, Hansaplatz; the app mockups drawn for this site from them | [Poly Haven](https://polyhaven.com/hdris) | CC0 |
| Salzburg in the phone version (`img/town-*.webp`), cut out and coloured from a photograph of 12 March 2025 | [Heidegger, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Salzburg_-_Festung_Hohensalzburg_a_Katedr%C3%A1la_svat%C3%A9ho_Ruperta_a_Virgila.jpg) | CC0 |
| Chess in the phone version (`img/loves/chess.webp`), in greys | [The People's Internet, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Gold-Silver_Chess_Set.jpg) | CC0 |
| Dumbbells in the phone version (`img/loves/gym.webp`), in greys | [Singlespeedfahrer, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Kurzhanteln_2_x_15_kg_1v2.jpg) | CC0 |
| The other pictures in `img/loves`: drawn for this site, or made from `img/examples` | | |
| Portrait (`img/portrait-shade.webp`) | Jacob Weissenbäck | All rights reserved |
| IBM Plex Mono | IBM | SIL Open Font License 1.1 (`fonts/OFL.txt`) |
| Archivo (phone version) | The Archivo Project Authors | SIL Open Font License 1.1 (`fonts/OFL-Archivo.txt`) |
| three.js, Lenis | | MIT |
| GSAP, ScrollTrigger | GreenSock / Webflow | [Standard "No Charge" license](https://gsap.com/standard-license) |

Design, code and content © Jacob Weissenbäck. All rights reserved.
