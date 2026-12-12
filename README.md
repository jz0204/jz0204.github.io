# Jinyu Zhou

[Arcade](https://jz0204.github.io/?view=arcade) · [Earth](https://jz0204.github.io/?view=earth) · [One-page portfolio](https://jz0204.github.io/assets/Jinyu-Zhou-Portfolio.pdf)

Both views feature the same seven projects. Each has its own URL. The [home page](https://jz0204.github.io/) opens in Arcade.

- **Arcade** starts with four open-source browser games. Use the handheld’s direction pad or the arrows below it to switch previews. The screen and A open the game. B opens its details. Drag the casing to tilt the device.
- **Earth** starts with the maps and simulations. Drag the globe to turn it. Select a location to open the associated project. The arrows below the globe visit College Station, New York, San Francisco Bay and Xi’an.

With the 3D view focused, use the arrow keys to change games or turn the globe. Space toggles playback, Enter opens the featured project, and Home resets the view. On Earth, + and − change the zoom. Escape closes an open project.

| Project | Live demo | Source |
| --- | --- | --- |
| [NYC Subway Simulator](https://jz0204.github.io/#project/subway) | [Play](https://jz0204.github.io/NY-metro/) | [NY-metro](https://github.com/jz0204/NY-metro) |
| [Bellworn](https://jz0204.github.io/#project/bellworn) | [Play](https://jz0204.github.io/Roguelike-game/) | [Roguelike-game](https://github.com/jz0204/Roguelike-game) |
| [Echo Below · 沉潮](https://jz0204.github.io/#project/echo) | [Play in Chinese](https://jz0204.github.io/fps-game/) | [fps-game](https://github.com/jz0204/fps-game) |
| [Pinefall · 余烬 · 松溪镇](https://jz0204.github.io/#project/pinefall) | [Play in Chinese](https://jz0204.github.io/zombie-world/) | [zombie-world](https://github.com/jz0204/zombie-world) |
| [Shanhe Atlas](https://jz0204.github.io/?view=earth#project/shanhe) | [Open](https://jz0204.github.io/Civilization-style-CN/) | [Civilization-style-CN](https://github.com/jz0204/Civilization-style-CN) |
| [Aggieland Campus Simulator](https://jz0204.github.io/?view=earth#project/campus) | [Open](https://jz0204.github.io/am_simulator/) | [am_simulator](https://github.com/jz0204/am_simulator) |
| [Jev STAC Explorer](https://jz0204.github.io/?view=earth#project/jev) | [Open](https://jz0204.github.io/jev-stac-explorer/) | [jev-stac-explorer](https://github.com/jz0204/jev-stac-explorer) |

## Local preview

Serve the repository root and open [localhost](http://127.0.0.1:3000/).

```sh
python3 -m http.server 3000 --bind 127.0.0.1
```

The site uses HTML, CSS, JavaScript and WebGL 2. It has no build step or third-party runtime requests. GitHub Pages publishes the root of `main` with `.nojekyll`.

- `index.html` contains the biography, gallery, demo URLs and source links. `portfolio.js` reads the links from the gallery, handles project dialogs and switches previews.
- `viewer.js` contains the shared WebGL setup. `handheld.js` builds the console mesh and controls. `globe.js` maps the night lights, clouds and project locations to a sphere.
- `styles.css` covers both screen layouts and `print.css` produces the A4 version. See [HANDOFF.MD](HANDOFF.MD) for export and verification notes.

Static images stand in for the 3D views without WebGL. Without JavaScript the gallery links go straight to the demos. Previews start paused if reduced motion or data saving is requested. The sound control plays a synthesized melody only when selected.

## Sources and credits

- Academic background comes from the [CIDI-Spatial directory](https://www.cidigis.com/people). Images and video come from the projects above and [Jinyu’s project gallery](https://github.com/jz0204/jz0204/tree/main/assets/projects). The four game codebases use the MIT license. Each repository lists its asset credits.
- The globe combines [NASA Earth Observatory’s Black Marble 2016](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/) with the [Blue Marble 2002 surface and cloud composite](https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/) by Reto Stöckli and Robert Simmon, [via Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Land_ocean_ice_cloud_hires.jpg). Lighting and atmospheric effects are rendered locally. The imagery is historical.
- The handheld and the two stills are rendered from this repository's geometry and shaders. [DM Sans](https://fontsource.org/fonts/dm-sans) is bundled under the [SIL Open Font License](assets/fonts/dm-sans-LICENSE.txt).
