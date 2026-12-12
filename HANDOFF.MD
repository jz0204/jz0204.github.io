# Publishing the portfolio

Keep game links in the static games section. The landscape controller reads every .project element as a scene and expects a corresponding entry in portfolio.js.

Print the page in daylight at A4 size with background graphics and no browser headers. Check that the footer stays on page one. Chrome can embed full-resolution WebP images losslessly and produce a 9 MB PDF. Compress the images before publishing, then use pdfinfo -url to check all seven demos and the four source links.

The two Vercel game domains returned proxy certificates on the test network. Use the verified GitHub Pages URLs for the gallery and the PDF. Local preview can use port 3000 as described in README.md.
