# Publishing the portfolio

## Switching views

The root defaults to Arcade. Keep `?view=arcade` and `?view=earth` shareable with any `#project/<key>` fragment. The Play or Open and Source anchors in each article supply the dialog URLs. Keep the existing demo links on the anchors themselves for visitors without JavaScript. The two Vercel game domains returned proxy certificates on the test network, so the gallery and PDF use GitHub Pages addresses.

## 3D and playback

- Reading only the first IntersectionObserver entry left a visible preview stuck on its poster. A quick resize reported both exit and re-entry together. Use the last entry, then check the tab, dialog and pause state. Check that background tabs and offscreen scenes stop drawing, and that manually paused scenes stay paused when they reappear.
- The 552-unit screen plane extends past the canvas when tilted. Clip the transformed plane inside the chassis. A background extending beyond the text column also caused sideways scrolling at 390 px. Check both views at 320, 390, 768 and 1280 px, including the longest project name.
- Each game has a silent H.264 clip and matching WebP first frame in `assets/previews`. Keep the video on its own projected HTML plane. Uploading movie frames to WebGL would redraw the whole device during playback. With reduced motion, selecting another project should change the poster without fetching the clip.
- Render each still on a transparent 1320 × 1320 square after the first successful draw. For Arcade use `rotation(consolePose.pitch, consolePose.yaw, consolePose.roll)`, no pressed button, and the subway poster on the projected screen. For Earth use `globeView(globeHome)` and `globeRadius` without the HTML pins. A screenshot taken before texture decoding or shader compilation finishes can be entirely transparent. Inspect the exported WebPs before replacing them.
- Earth’s locations and texture coordinates use the same longitude and latitude convention. Check the United States and Xi’an after changing projection code. Selecting Xi’an from North America should cross the Pacific. San Francisco Bay is the example query in the global image explorer.

## PDF and share image

Print the root view in A4 with backgrounds and no browser header or footer. A virtual-time export with looping video stalled. Exporting with reduced motion and WebGL disabled worked. Chrome embeds the original images losslessly, producing a 9 MB file. Downsampling color images to 195 dpi with JPEG compression produced a single page under 400 KB. Check page count and the two view URLs, seven demos and seven source links with `pdfinfo -url`. Local preview addresses must never appear in the PDF. Check the two Play in Chinese links for wrapping.

The social image at `assets/portfolio.jpg` is a 1200 × 630 composition of the two stills, the JZ mark and the name in DM Sans. Keep the canonical URL, social metadata and printed footer pointed at `https://jz0204.github.io/`.
