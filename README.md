# Jinyu Zhou

[Open the portfolio](https://jz0204.github.io/) · [Download the one-page PDF](https://jz0204.github.io/assets/Jinyu-Zhou-Portfolio.pdf)

A miniature railway connects Xi’an Bell Tower, the Academic Building at Texas A&M, and a waterfront station. Drag the island to rotate it, or focus it and use the arrow keys. The compass and Home key reset the view. In the enlarged view, use + and − to zoom and drag vertically to move the camera when zoomed in. Escape closes the current view.

| Project | Portfolio link | Source |
| --- | --- | --- |
| Shanhe Atlas | [Bell tower](https://jz0204.github.io/#project/shanhe) | [Civilization-style-CN](https://github.com/jz0204/Civilization-style-CN) |
| Aggieland Campus Simulator | [Copper dome](https://jz0204.github.io/#project/campus) | [am_simulator](https://github.com/jz0204/am_simulator) |
| Jev STAC Explorer | [Satellite](https://jz0204.github.io/#project/jev) | [jev-stac-explorer](https://github.com/jz0204/jev-stac-explorer) |
| NYC Subway Simulator | [Station](https://jz0204.github.io/#project/subway) | [NY-metro](https://github.com/jz0204/NY-metro) |
| Bellworn | [Bellworn](https://jz0204.github.io/#project/bellworn) | [Roguelike-game](https://github.com/jz0204/Roguelike-game) |
| Echo Below | [沉潮](https://jz0204.github.io/#project/echo) | [fps-game](https://github.com/jz0204/fps-game) |
| Pinefall | [余烬 · 松溪镇](https://jz0204.github.io/#project/pinefall) | [zombie-world](https://github.com/jz0204/zombie-world) |

## Run locally

Open `index.html` in a modern browser or serve the repository root.

```sh
python3 -m http.server 3000 --bind 127.0.0.1
```

The site uses plain HTML, CSS, JavaScript, and WebGL 2. Fonts, art, screenshots, and the PDF are local. The map postcards and four game covers link directly to the demos when JavaScript is off. A still image replaces the 3D scene on devices without WebGL 2. The game code is MIT licensed. See each repository for individual asset credits.

The day or night setting is stored locally. The waveform button starts a synthesized melody that changes with the selected postcard. Sound stops when the tab is hidden. With reduced motion enabled, the island starts paused and still responds to manual navigation.

## Editing and publishing

- Edit the biography, summaries, and demo links in `index.html`. Each `data-open` key matches a project in `portfolio.js`, which also handles navigation, audio, and the island controls.
- `island.js` builds the terrain, architecture, and moving models. `viewer.js` handles projection, shadows, lighting, water, and reflections. Keep the poster and rendered scene aligned using the settings in [HANDOFF.MD](HANDOFF.MD).
- Print a daylight A4 copy after content changes. Check the seven demos and four game repositories in the PDF before replacing `assets/Jinyu-Zhou-Portfolio.pdf`. The social preview is `assets/portfolio.jpg` at 1200 × 630.
- GitHub Pages publishes the root of `main` with `.nojekyll`. Keep the canonical link, structured profile, PDF footer, and social metadata pointed at `https://jz0204.github.io/`.

## Credits

- The [CIDI-Spatial directory](https://www.cidigis.com/people) supplies the academic background. Project screenshots come from [Jinyu’s GitHub gallery](https://github.com/jz0204/jz0204/tree/HEAD/assets/projects) and the projects linked above.
- The Xi’an Bell Tower stamp comes from Shanhe Atlas. The campus map was rendered from [Jinyu’s Texas A&M map data](https://github.com/jz0204/cagis-map-design). The six postcard landscapes and the campus and satellite stamp art are AI-generated illustrations.
- The game covers and detail images use the games’ artwork, trailers, and gameplay captures. The island and both still views are rendered from the geometry in this repository.
- Newsreader, DM Sans, and IBM Plex Mono are local subsets from [Fontsource](https://fontsource.org/). Their SIL Open Font Licenses are in `assets/fonts/`.
