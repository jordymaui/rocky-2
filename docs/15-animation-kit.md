# Rocky 2.0 artwork and motion tools

## The Maui mark

[Compare the ink portrait and the raised arm](https://rocky-2.vercel.app/portrait.html#ink) or [see the enclosure](https://rocky-2.vercel.app/#shell). The front plate gives the palm room to breathe at phone size. The portrait viewer can also show it on the raised arm. The detail button keeps the placement and artwork selected while changing the crop.

The stills use the same [Maui palm](../site/assets/palm-maui-blue.svg) as the header. [Portrait styles](../site/portrait.css) anchor the vector to the square art box. A shared [pattern of cracks](../site/assets/veins.svg) runs through the palm and into the surrounding rock. The PNG originals are intact. Stone remains available unmarked.

## Motion lab

[Walk](https://rocky-2.vercel.app/animation-kit.html#walk), [Wave](https://rocky-2.vercel.app/animation-kit.html#wave) and [Goodbye](https://rocky-2.vercel.app/animation-kit.html#goodbye) each have 24 drawings and play in place. In Goodbye, Rocky braces one arm and runs two gold fingertips along its ridges. Three feet stay planted as his wrist turns, his fingertips slide back up and both arms lower. The normal loop lasts two seconds. Old Rocky Ball links now open Goodbye.

The [original test rig](https://rocky-2.vercel.app/animation-kit.html#robot) retains these four separate clips.

| Clip | What to inspect |
| --- | --- |
| Idle | A blink, small weight shift and delayed antenna movement |
| Wave | Elbow lift, wrist follow-through and recovery |
| Walk | Alternating planted feet, knee bend and opposing arm swing |
| Ball | A rolling shell and an upright passenger on a level platform |

Drag the timeline, select one of the 24 thumbnails or use the arrow buttons. On a phone, swipe the thumbnail strip to see more drawings. With focus on the page, Space toggles playback and the left and right arrows step through frames. Reduced motion starts paused. The checkerboard isolates transparency.

**Onion skin** pauses the clip to compare neighbouring poses. Blue marks the previous drawing and orange marks the next. Playback hides both overlays. With Loop on, the first and last drawings are neighbours. With Loop off, each end shows only the drawing beside it.

**Hold** sets the duration of the selected drawing from 1× to 8×. For example, pick Wave, select drawing 06 and set Hold to 3×. At 12 fps that hand position lasts 250 ms. The other 23 drawings each last about 83 ms. The full wave now lasts about 2.17 seconds. The strip marks each extended drawing with its multiplier. Speed changes the rate of the whole clip. Reset timing clears the holds on the selected clip. Changing clips preserves holds until the page reloads.

For the test robot’s sideways Walk or Ball, choose **Travel** to watch one full cycle over a fixed ground line. The preview scales to show the whole route, then resets to the starting position for each replay. Turn Travel off to inspect the larger subject in place.

Every ZIP includes a signed `travelX` distance in the JSON file. It describes horizontal motion in pixels for one cycle at the exported frame size. Pose the sprite at its initial position plus `travelX * frameNumber / count`, using a zero-based frame number that keeps increasing across loops. Advance only when the next drawing appears. During a hold, both the drawing and position stay fixed. Index the drawing with `frameNumber % count`. For the test robot at 384 pixels, a walk cycle covers about 104 pixels and a full turn of the outer tread covers about 1,015 pixels. Mirror reverses the sign. Idle and Wave have zero displacement. Preview zoom does not change the export.

### Export formats

The default is 384 pixels per side at 12 fps for a two-second loop. The other sizes are 128 and 256 pixels.

| Format | Artwork | JSON |
| --- | --- | --- |
| Sprite sheet | One transparent PNG with six columns and four rows, read across each row | `image` names the sheet. Each drawing has an `x`, `y`, `w` and `h` rectangle. |
| PNG sequence | 24 separate transparent PNGs, numbered 01 to 24 | Each entry in `frames` names its own `image` file and gives its width and height. |

Both formats store each drawing once. Play each entry for its `durationMs` before advancing. The top-level `durationMs` is the sum over the clip. The `fps` field gives the base rate. Respect `loop` when the last drawing finishes. Mirror is already applied to the pixels and `flip` records the choice. The preview shadow, ground marks, onion skin and grid stay out of the files. **Save current frame as PNG** exports just the selected drawing.

## Reproduction and checks

The checked-in sheets are ready for the static build. To adjust the test model, edit [kit-rig.mjs](../scripts/kit-rig.mjs) and run `node scripts/bake-kit.cjs` before `npm run build`. Pass a clip name to rebuild one sheet. The baker uses an orthographic camera, the vendored Three.js renderer and Playwright Chromium. It checks the edges of every cell and rejects clipping. Playwright is a separate development tool. Set `PLAYWRIGHT_MODULE` or `BROWSER_EXECUTABLE` to use an existing installation.

Serve the contents of `dist` over HTTP and set `SITE_URL` to that origin. Run `node scripts/verify-animation-kit.cjs` for mobile and desktop playback, hold durations, transparency and ZIP checks. It decodes each drawing in both formats and compares the pixels. Run `node scripts/verify-overview.cjs` for the artwork, placement controls and site checks. The hosted player requires no 3D renderer, service credentials or upload endpoint.
