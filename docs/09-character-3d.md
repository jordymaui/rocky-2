# Rocky character · genuine 3D prototype

## Delivery

`site/character3d.js` implements a solid, procedural, five-limb stone character. The approved `rocky-character-v2.png` silhouette informed the tall irregular central monolith, five chunky radial limbs, articulated stone segments and two-pronged expressive hands. The 3D character has no face, eyes, robot panels or image billboard. Cobalt `#1646C8` is the stone base; Night `#0A1026` supplies fractures/shading, Mist `#AFC4ED` supplies mineral seams, and Porcelain `#F7F5F0` supplies lighting.

This is an honest **stylised low-poly geometry prototype**, not an exact reconstruction of the approved raster or a film-production sculpt. It has deterministic irregular solid BufferGeometry, softened geometry normals, subtle mineral color variation, cylindrical UVs, a generated grayscale stone surface and geometric surface seams. The stone surface is used as diffuse coloration and subtle bump relief in the browser; zero metalness and high roughness keep its response mineral rather than plastic. It does not include scanned textures, high-frequency sculpted rock pores, physics, collision constraints, facial performance or production skin weighting. Some joints may intersect during exaggerated poses. The rendering is real 3D; the companion's action controls are scripted demonstrations, not a live agent connection.

## Integration

```js
import { mountCharacter } from './character3d.js';
const character = mountCharacter(viewport, {
  onStatus: message => { statusElement.textContent = message; }
});
character.setAction('wave');
character.setView('three-quarter');
character.setPaused(true);
const blob = await character.exportGLB();
character.reset();
character.dispose();
```

The container must have a nonzero CSS height. Its canvas fills the container; viewport sizing is observed automatically. Each mounted instance is independent. Module import and every dependency are same-origin, with no runtime CDN, remote model/texture host, account, audio, telemetry or network generation dependency. The generated texture loads locally from `assets/rocky-stone-surface.png`. If it cannot load, the renderer keeps the untextured solid rig and reports that the stone texture is unavailable; GLB export requires the texture to load successfully. Catch WebGL construction errors at the host level and offer the approved static character as the fallback.

Returned API:

- `setAction(name)`: `idle`, `wave`, `fist-bump`, `listen`, `think`, `celebrate`. Unknown names resolve to `idle`.
- `setView(preset)`: `front`, `three-quarter`, `side`, `back`. Unknown names resolve to `three-quarter`.
- `setPaused(bool)`: freeze/unfreeze the pose. Camera controls remain usable. Animation also stops under `prefers-reduced-motion`; an explicitly selected action shows a representative still pose.
- `reset()`: return to idle and the default three-quarter camera. Retains the caller's explicit pause setting and operating-system motion preference.
- `exportGLB()`: asynchronous `Blob` with MIME `model/gltf-binary`, containing a fresh neutral/base rig and all six animation clips, independent of the current on-screen action/view.
- `dispose()`: idempotently stop rendering, disconnect observers/listeners, dispose controls and GPU resources, release the WebGL context and remove its canvas. Host code must call this before removing/replacing a mounted route/widget.

`onStatus` receives a plain string at initial readiness and action changes. It is not a progress or error callback. OrbitControls provides drag rotation and wheel/pinch zoom. Host buttons provide keyboard-accessible view/action controls; canvas accessibility text describes the interaction. Rendering pauses offscreen and while the document is hidden. Reduced-motion and explicitly paused instances only redraw for relevant changes, rather than continuously repainting the stationary model.

## Exported GLB

`site/assets/rocky-rig.glb` is a standard self-contained binary glTF 2.0 export, approximately 5.77 MB. There are 28 solid meshes and 12,216 triangles. The diffuse stone texture is embedded in the GLB; no external texture URI or buffer is required. Standard glTF does not encode Three.js `bumpMap`, so the browser's fine bump relief is not present in the exported material. The exported model keeps its stone diffuse texture, actual rough geometry and roughness material. This is not a tangent-space normal-map export.

The hierarchy is rooted at `Rocky`, with `Body` plus exactly five `Limb1_Shoulder` through `Limb5_Shoulder` roots; each limb has an elbow and wrist pivot. This is an **articulated rigid-node rig**, not a skinned character. Animation is stored in standard node translation/quaternion tracks and works through a generic glTF loader/mixer. No Rocky-specific animation code is needed to play the exported clips.

Clip names are `idle`, `wave`, `fist-bump`, `listen`, `think`, `celebrate`. Each has 18 tracks. Fist-bump lasts 2.4 seconds; the others last 4 seconds. Host applications choose playback/loop behaviour. The exported clip starts from its corresponding action pose, while the asset's unanimated default is the original idle/base stance. It does not include the webpage's camera, lights or background.

## Dependencies and provenance

Three.js `0.170.0` is pinned and vendored under `site/vendor/three/`, with its MIT license. Files were taken from the official `three` npm package through `https://unpkg.com/three@0.170.0/`. Only ESM import specifiers were adjusted to local paths. The runtime uses `three.module.js`, `OrbitControls.js`, `GLTFExporter.js`, and `BufferGeometryUtils.js`. `GLTFLoader.js` is retained for independent asset validation and future same-origin GLB loading. No package or build configuration was changed.

API references: [Three.js GLTFExporter](https://threejs.org/docs/#examples/en/exporters/GLTFExporter), [OrbitControls](https://threejs.org/docs/#examples/en/controls/OrbitControls), [glTF 2.0](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html).

## Verification · 24 December 2026

A local Chromium WebGL run verified module import, initial render, all six action calls, camera presets, GLB export, pause/reset and repeated disposal. No JavaScript exceptions were observed, and the canvas was removed after disposal. The rendered front, side and celebration views were visually inspected to confirm real depth and five-limb design.

A separate `GLTFLoader` imported the saved GLB and rendered it using only standard Three.js scene/mixer code. It found all five limb roots, all six clips and the expected mesh/triangle counts, and sampled the animation tracks successfully. This checks the exported artifact, not just the live procedural renderer. Screenshot evidence is kept on the checked external media volume under `Media/rocky-2/3d-validation/`; it is not included in the public site bundle.

This verification is local Chromium, not exhaustive real-device testing or a claim that Apple Quick Look/USDZ, skeletal retargeting, Unity or Blender workflows have been tested. Export is GLB only.

### Stone surface refinement

The generated stone texture is embedded successfully as a GLB image bufferView and referenced by the stone material baseColorTexture. The updated saved artifact was independently reloaded and rendered after texture/UV changes. Six animation clips and exactly five limb roots were preserved, with no JavaScript errors. Support tips now taper instead of using short ring-like foot forms.
