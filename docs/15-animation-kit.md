# Rocky 2.0 artwork and motion tools

## The Maui mark

[Compare the ink portrait and the raised arm](https://rocky-2.vercel.app/portrait.html#ink) or [see the enclosure](https://rocky-2.vercel.app/#shell). The front plate gives the palm room to breathe at phone size. The portrait viewer can also show it on the raised arm. The detail button keeps the placement and artwork selected while changing the crop.

The stills use the same [Maui palm](../site/assets/palm-maui-blue.svg) as the header. [Portrait styles](../site/portrait.css) anchor the vector to the square art box. A shared [pattern of cracks](../site/assets/veins.svg) runs through the palm and into the surrounding rock. The PNG originals are intact. Stone remains available unmarked.

## Motion lab

[Open the kit](https://rocky-2.vercel.app/animation-kit.html). The animated subject is a separate orange camera robot designed for testing. The illustrated Rocky portraits are still images. The lab plays pre-rendered frames with a 2D canvas and works independently of the Mac mini.

| Clip | What to inspect |
| --- | --- |
| Idle | A blink, small weight shift and delayed antenna movement |
| Wave | Elbow lift, wrist follow-through and recovery |
| Walk | Alternating planted feet, knee bend and opposing arm swing |
| Ball | A rolling shell and an upright passenger on a level platform |

Drag the timeline, select a thumbnail or use the arrow buttons. With focus on the page, Space toggles playback and the left and right arrows step through frames. Reduced motion starts paused. The checkerboard isolates transparency.

For Walk and Ball, choose **Travel** to watch one full cycle over a fixed ground line. The preview scales to show the whole route, then resets to the starting position for each replay. Turn Travel off to inspect the larger subject in place.

Every ZIP includes a signed `travelX` distance in the JSON file. It describes horizontal motion in pixels for one cycle at the exported frame size. Pose the sprite at its initial position plus `travelX * frameNumber / count`, using a frame number that keeps increasing across loops. Index the sheet with `frameNumber % count`. At 384 pixels a walk cycle covers about 104 pixels and a full turn of the outer tread covers about 1,015 pixels. Mirror reverses the sign. Idle and Wave have zero displacement. Preview zoom does not change the export.

The ZIP contains one transparent PNG sheet and one JSON descriptor for the selected clip. The 24 cells occupy six columns and four rows, read left to right and then down. The default is 384 pixels per side at 12 fps for a two-second loop. The other sizes are 128 and 256 pixels. The JSON gives the frame rectangles in pixels and each duration in milliseconds. Speed and loop settings are reflected in the descriptor. Mirror is already applied to the pixels. The flip field records the choice. The preview shadow, ground marks and grid stay out of the files.

## Reproduction and checks

The checked-in sheets are ready for the static build. To adjust the test model, edit [kit-rig.mjs](../scripts/kit-rig.mjs) and run `node scripts/bake-kit.cjs` before `npm run build`. Pass a clip name to rebuild one sheet. The baker uses an orthographic camera, the vendored Three.js renderer and Playwright Chromium. It checks the edges of every cell and rejects clipping. Playwright is a separate development tool. Set `PLAYWRIGHT_MODULE` or `BROWSER_EXECUTABLE` to use an existing installation.

Serve the contents of `dist` over HTTP and set `SITE_URL` to that origin. Run `node scripts/verify-animation-kit.cjs` for the mobile and desktop player and ZIP checks. Run `node scripts/verify-overview.cjs` for the artwork, placement controls and site checks. The hosted player requires no 3D renderer, service credentials or upload endpoint.
