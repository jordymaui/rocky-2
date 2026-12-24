Three.js 0.170.0 — MIT license (see LICENSE).
Source: official three npm package, retrieved via https://unpkg.com/three@0.170.0/
Vendored files: build/three.module.js; examples/jsm/controls/OrbitControls.js;
examples/jsm/exporters/GLTFExporter.js; examples/jsm/utils/BufferGeometryUtils.js;
examples/jsm/loaders/GLTFLoader.js.
Only imports were rewritten from bare 'three' and ../utils/BufferGeometryUtils.js
specifiers to local ./three.module.js and ./BufferGeometryUtils.js paths.
All runtime dependencies are local. GLTFLoader is included for GLB roundtrip validation.
