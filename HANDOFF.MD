# Publishing the portfolio

## Island

- The poster is visible until WebGL has drawn its first frame. To re-render the WebP stills, draw the model on a transparent 1440 × 1152 canvas with `await islandRenderer(canvas, buildIsland())`. Call the returned renderer with `islandCamera(.132, .512)`, frame `[16.6, 13.28, 1.92]`, night value 0 or 1, elapsed time 0, and the final argument `true` to build the reflection. Save the result immediately after drawing. Keep the matching camera and frame in `portfolio.js`.
- Waiting for link status after each shader blocked the first view. Link the programs together and let the browser show the poster during compilation. The static reflection only needs a refresh after camera, size, or lighting changes. Check that a paused, offscreen, or obscured island stops drawing.
- The railway follows an ellipse. Equal changes in angle bunch the cars together on the bends. Use distance along the track for spacing. Check the lamp clearance on each side and inspect the campus staircase from the side after changing the terrain.
- The viewer needs a reserved space in the phone layout when it expands. Removing its in-flow height moves the page underneath it. Test the compass, zoom, a landmark, and Escape on both a short laptop screen and a narrow phone.

## Links and exports

The project cards supply the demo URLs for the dialogs. Use the same key on the card, any landmark, and its entry in `places`. Leave Play and Source as normal anchors. The two Vercel game domains returned proxy certificates on the test network, so the gallery and PDF use the verified GitHub Pages addresses.

Print the page in daylight at A4 size with background graphics and no browser headers. Check that the footer stays on page one. Chrome can embed the full WebP images losslessly and produce a 12 MB PDF. Compress the images before publishing, then use `pdfinfo -url` to check all seven demos and the four game repositories. The PDF must contain live URLs even when printed from a local preview.
