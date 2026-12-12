# Jinyu Zhou

An illustrated personal portfolio for Jinyu Zhou, a PhD student at Texas A&M University. Three illustrated landscapes lead into selected projects. The [browser games](https://jz0204.github.io/#games) section links to four playable games and their MIT-licensed source code.

| Landscape | Project | Detail link |
| --- | --- | --- |
| Li River | [Shanhe Atlas](https://github.com/jz0204/Civilization-style-CN) | [#project/shanhe](https://jz0204.github.io/#project/shanhe) |
| College Station | [Aggieland Campus Simulator](https://github.com/jz0204/am_simulator) | [#project/campus](https://jz0204.github.io/#project/campus) |
| San Francisco Bay | [Jev STAC Explorer](https://github.com/jz0204/jev-stac-explorer) | [#project/jev](https://jz0204.github.io/#project/jev) |

## Run locally

Open `index.html` in a modern browser, or run this command from the repository root.

```sh
python3 -m http.server 3000 --bind 127.0.0.1
```

The site uses plain HTML, CSS, and JavaScript. Fonts, art, project screenshots, and the PDF are local. Demos, source repositories, and profiles require a connection.

Visitors can swipe the landscape, use the round buttons, or press the left and right arrow keys while focused on the landscape controls. Each caption and stamp opens the matching project. The map pin opens the campus simulator details. With JavaScript disabled the stamps and pin link straight to the demos.

Day and night settings are saved in the visitor’s browser when local storage is available. The waveform button starts an original, locally synthesized melody. Sound stops when the document is hidden. Reduced motion preferences disable the transitions.

## Editing and publishing

- Update the biography, short titles, summaries, and demo links in `index.html`. A stamp’s `data-open` value identifies its entry in `places` in `portfolio.js`. Stamp order controls scene order.
- In `assets/scenes/`, each landscape has a daytime and moonlit version at two widths. Keep the 12∶5 aspect ratio and use matching camera positions. Each `sky` pair in `portfolio.js` is the fractional position of the sun or moon measured from the top left.
- After content changes, save a new A4 PDF with background graphics enabled and browser headers and footers turned off. Check the seven project links and the four game repositories. Replace `assets/Jinyu-Zhou-Portfolio.pdf` to update the footer download. The print layout uses the daylight river scene on a single sheet.
- For GitHub Pages, select the branch containing these files and the root directory in **Settings → Pages**. Keep `.nojekyll` at the root. The canonical URL, social preview, and structured profile in `index.html` assume `https://jz0204.github.io/`.

## Credits

- The [CIDI-Spatial directory](https://www.cidigis.com/people) supplies the academic background. Project screenshots are from [Jinyu’s GitHub gallery](https://github.com/jz0204/jz0204/tree/HEAD/assets/projects).
- The Xi’an Bell Tower illustration comes from Shanhe Atlas. The campus map was rendered from [Jinyu’s Texas A&M map data](https://github.com/jz0204/cagis-map-design).
- The six landscapes and the campus and satellite stamp art are AI-generated illustrations. Each project detail shows a screenshot of the working project. The game covers come from the NYC Subway Simulator and Pinefall trailers, the Echo Below cover and the Bellworn title screen.
- Newsreader, DM Sans, and IBM Plex Mono are local subsets from [Fontsource](https://fontsource.org/). Their SIL Open Font Licenses are included in `assets/fonts/`.
