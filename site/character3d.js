import * as THREE from './vendor/three/three.module.js';
import { OrbitControls } from './vendor/three/OrbitControls.js';
import { GLTFExporter } from './vendor/three/GLTFExporter.js';

// Deterministic, solid, articulated geometry; no sprites, remote assets or audio.
const PALETTE = { cobalt: '#1646C8', night: '#0A1026', porcelain: '#F7F5F0', mist: '#AFC4ED' };
const ACTIONS = ['idle', 'wave', 'fist-bump', 'listen', 'think', 'celebrate'];
const clamp = THREE.MathUtils.clamp;
function noise(a, b = 0, seed = 1) { const n = Math.sin(a * 127.1 + b * 311.7 + seed * 74.7) * 43758.5453; return n - Math.floor(n); }

function stoneGeometry(width, height, depth, seed) {
  const sides = 18, rings = seed >= 100 ? 7 : 16, vertices = [], indices = [];
  for (let j = 0; j <= rings; j++) {
    const t = j / rings, taper = seed >= 100 ? .46 + t * .54 : (seed >= 71 && seed <= 75 ? .73 + t * .27 : 1);
    const cap = Math.min(1, .54 + Math.min(t, 1 - t) * 3.6) * taper;
    for (let i = 0; i < sides; i++) {
      const a = i / sides * Math.PI * 2;
      const irregular = .93 + noise(i, j, seed) * .13;
      const x = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .62;
      const z = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** .62;
      vertices.push(x * width * .5 * cap * irregular + Math.sin(t * 6 + seed) * width * .035,
        (t - .5) * height + (noise(i, j, seed + 2) - .5) * height * .035,
        z * depth * .5 * cap * irregular);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < sides; i++) {
    const a = j * sides + i, b = j * sides + (i + 1) % sides, c = a + sides, d = b + sides;
    indices.push(a, c, b, b, c, d);
  }
  vertices.push(0, -height * .5, 0, 0, height * .5, 0);
  const bottom = vertices.length / 3 - 2, top = bottom + 1;
  for (let i = 0; i < sides; i++) indices.push(bottom, i, (i + 1) % sides, top, rings * sides + (i + 1) % sides, rings * sides + i);
  const base = new THREE.BufferGeometry();
  base.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3)); base.setIndex(indices); base.computeVertexNormals();
  const geometry = base.toNonIndexed(); base.dispose();
  const colors = [], uvs = [], blue = new THREE.Color(PALETTE.cobalt).lerp(new THREE.Color(PALETTE.mist), .12), mist = new THREE.Color(PALETTE.mist), dark = new THREE.Color(PALETTE.night);
  for (let i = 0; i < geometry.attributes.position.count; i += 3) {
    const p = geometry.attributes.position, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
    const variation = noise(i / 3, seed, 4), stratum = Math.sin(y / height * 52 + seed);
    const color = blue.clone().lerp(variation > .98 || stratum > .99 ? mist : dark, variation > .98 ? .13 : .08 + variation * .07);
    color.multiplyScalar(.97 + noise(i, 3, seed) * .06);
    const us = [0, 1, 2].map(v => Math.atan2(p.getZ(i + v) / depth, p.getX(i + v) / width) / (Math.PI * 2) + .5);
    const crossesSeam = Math.max(...us) - Math.min(...us) > .5;
    for (let v = 0; v < 3; v++) { colors.push(color.r, color.g, color.b); uvs.push((crossesSeam && us[v] < .5 ? us[v] + 1 : us[v]) * 2, (p.getY(i + v) / height + .5) * 1.25); }
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); return geometry;
}

function buildRocky() {
  const root = new THREE.Group(); root.name = 'Rocky';
  root.userData = { title: 'Rocky · JordyMaui stone companion', design: 'Five-limb stylised geometry prototype', limbCount: 5, palette: PALETTE };
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .98, metalness: 0 });
  material.name = 'Cobalt mineral stone';
  const pale = new THREE.MeshStandardMaterial({ color: PALETTE.mist, roughness: 1, metalness: 0 }); pale.name = 'Mist mineral seams';
  const crevice = new THREE.MeshStandardMaterial({ color: PALETTE.night, roughness: 1 }); crevice.name = 'Night fractures';
  function rock(name, w, h, d, seed, owner, pos = [0, 0, 0]) {
    const mesh = new THREE.Mesh(stoneGeometry(w, h, d, seed), material); mesh.name = name; mesh.position.fromArray(pos); mesh.castShadow = true; mesh.receiveShadow = true; owner.add(mesh); return mesh;
  }
  const body = new THREE.Group(); body.name = 'Body'; body.position.y = .62; root.add(body);
  rock('Core monolith', 1.52, 2.23, 1.01, 11, body);
  rock('Left weathered ridge', .37, 1.83, .69, 27, body, [-.64, .03, -.04]).rotation.z = -.09;
  rock('Right weathered ridge', .3, 1.62, .7, 31, body, [.65, -.03, -.05]).rotation.z = .06;
  rock('Basal plate', 1.05, .3, .84, 41, body, [0, -1.03, 0]);
  // Actual raised, tapered mineral seams on the front surface, not a decal.
  for (let s = 0; s < 7; s++) {
    const points = [], start = -.78 + s * .25;
    for (let j = 0; j < 5; j++) points.push(new THREE.Vector3(-.54 + j * .26, start + Math.sin(j * 2 + s) * .065, .51 + Math.sin(j) * .015));
    const seam = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 8, s % 3 === 0 ? .009 : .005, 3, false), s % 3 === 0 ? pale : crevice);
    seam.name = `Mineral stratum ${s + 1}`; body.add(seam);
  }
  const joints = [];
  function limb(index, position, angle, bend, upperLength, lowerLength, width, depthAngle, fingers = false) {
    const shoulder = new THREE.Group(); shoulder.name = `Limb${index}_Shoulder`; shoulder.position.fromArray(position); shoulder.rotation.set(depthAngle, 0, angle); root.add(shoulder);
    shoulder.userData = { limb: index, role: index === 1 ? 'expressive wave limb' : index === 2 ? 'expressive front limb' : 'support limb' };
    rock(`Limb${index}_UpperStone`, width, upperLength, width * .88, 50 + index, shoulder, [0, -upperLength / 2, 0]);
    const elbow = new THREE.Group(); elbow.name = `Limb${index}_Elbow`; elbow.position.y = -upperLength; elbow.rotation.z = bend; shoulder.add(elbow);
    rock(`Limb${index}_LowerStone`, width * .86, lowerLength, width * .75, 70 + index, elbow, [0, -lowerLength / 2, 0]);
    const wrist = new THREE.Group(); wrist.name = `Limb${index}_Wrist`; wrist.position.y = -lowerLength + .02; elbow.add(wrist);
    if (fingers) {
      for (let f = 0; f < 2; f++) {
        const finger = rock(`Limb${index}_Finger${f + 1}`, width * .29, .39, width * .42, 90 + index * 2 + f, wrist, [(f ? 1 : -1) * width * .19, -.14, 0]); finger.rotation.z = (f ? 1 : -1) * .06;
      }
    } else rock(`Limb${index}_Tip`, width * .5, .42, width * .53, 100 + index, wrist, [0, -.1, .035]);
    joints.push({ shoulder, elbow, wrist, angle, bend, depthAngle });
  }
  limb(1, [.66, 1.38, .02], .78, 1.83, 1.12, .95, .47, 0, true);
  limb(2, [-.66, 1.12, .43], -.43, 1.2, 1.06, 1.14, .52, -.04, true);
  limb(3, [-.65, .62, -.29], -.54, .28, 1.36, 1.3, .49, .09);
  limb(4, [.64, .48, -.23], .53, -.32, 1.27, 1.3, .47, -.07);
  limb(5, [-.16, -.11, -.44], -.16, .1, 1.12, 1.04, .39, .26);
  return { root, body, joints };
}

function pose(rig, name, time) {
  const { root, body, joints } = rig, wave = Math.sin(time * Math.PI * 2), slow = Math.sin(time * Math.PI);
  root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); body.rotation.set(0, 0, 0);
  for (const joint of joints) { joint.shoulder.rotation.set(joint.depthAngle, 0, joint.angle); joint.elbow.rotation.set(0, 0, joint.bend); joint.wrist.rotation.set(0, 0, 0); }
  root.position.y = slow * .025; body.rotation.z = slow * .009;
  joints[0].elbow.rotation.z += slow * .035;
  if (name === 'wave') { joints[0].elbow.rotation.z += wave * .22; joints[0].wrist.rotation.z = wave * .24; body.rotation.z = slow * .025; }
  if (name === 'fist-bump') { const reach = Math.sin(Math.PI * clamp(time / 2.4, 0, 1)) ** 2; joints[1].shoulder.rotation.x = -reach * 1.15; joints[1].shoulder.rotation.z += reach * .35; joints[1].elbow.rotation.z -= reach * .68; root.rotation.y = -reach * .12; }
  if (name === 'listen') { body.rotation.z = -.09; joints[0].shoulder.rotation.z -= .16; joints[0].elbow.rotation.z += .23; root.rotation.y = -.13 + slow * .02; }
  if (name === 'think') { body.rotation.z = .08; joints[1].shoulder.rotation.z = -.75; joints[1].elbow.rotation.z = 2.65 + slow * .04; joints[1].shoulder.rotation.x = -.28; root.rotation.y = .13; }
  if (name === 'celebrate') { root.position.y = (1 - Math.cos(time * Math.PI * 4)) * .08; root.rotation.z = wave * .05; joints[0].shoulder.rotation.z = 1.22 + wave * .13; joints[0].elbow.rotation.z = 1.3; joints[1].shoulder.rotation.z = -1.34 - wave * .13; joints[1].elbow.rotation.z = -1.3; }
}

function makeClips(rig) {
  const nodes = [rig.root, rig.body, ...rig.joints.flatMap(j => [j.shoulder, j.elbow, j.wrist])];
  const clips = ACTIONS.map(name => {
    const duration = name === 'fist-bump' ? 2.4 : 4, times = [], rotations = nodes.map(() => []), positions = [];
    for (let frame = 0; frame <= 48; frame++) {
      const time = frame / 48 * duration; times.push(time); pose(rig, name, time);
      nodes.forEach((node, i) => rotations[i].push(...node.quaternion.toArray())); positions.push(...rig.root.position.toArray());
    }
    return new THREE.AnimationClip(name, duration, [...nodes.map((node, i) => new THREE.QuaternionKeyframeTrack(`${node.name}.quaternion`, times, rotations[i])), new THREE.VectorKeyframeTrack('Rocky.position', times, positions)]);
  });
  pose(rig, 'idle', 0); return clips;
}

async function loadStoneTexture() {
  const texture = await new THREE.TextureLoader().loadAsync(new URL('./assets/rocky-stone-surface.png', import.meta.url).href);
  texture.name = 'Rocky fine stone surface'; texture.colorSpace = THREE.SRGBColorSpace; texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.anisotropy = 4; return texture;
}

function applyStoneTexture(rig, texture) {
  rig.root.traverse(node => {
    if (node.material?.name === 'Cobalt mineral stone') {
      node.material.map = texture; node.material.bumpMap = texture; node.material.bumpScale = .045; node.material.needsUpdate = true;
    }
  });
}

export function mountCharacter(container, { onStatus = () => {} } = {}) {
  if (!container) throw new Error('A character viewport container is required.');
  const scene = new THREE.Scene(), rig = buildRocky(), clips = makeClips(rig); scene.add(rig.root);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setClearColor(0, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;';
  renderer.domElement.setAttribute('role', 'img'); renderer.domElement.setAttribute('aria-label', 'Interactive three-dimensional cobalt stone Rocky with five articulated limbs. Drag to orbit; scroll or pinch to zoom.');
  container.appendChild(renderer.domElement);
  const camera = new THREE.PerspectiveCamera(35, 1, .1, 60), controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = .09; controls.enablePan = false; controls.minDistance = 5; controls.maxDistance = 16; controls.minPolarAngle = .25; controls.maxPolarAngle = Math.PI * .84; controls.target.set(0, -.05, 0);
  scene.add(new THREE.HemisphereLight(0xf7f5f0, 0x4868b0, 1.9));
  const key = new THREE.DirectionalLight(0xf7f5f0, 3); key.position.set(-3, 5, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xafc4ed, 3); rim.position.set(4, 2, -4); scene.add(rim);
  const fill = new THREE.DirectionalLight(0x7598ff, 1.4); fill.position.set(-4, -1, -2); scene.add(fill);
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = false, reduced = motion.matches, disposed = false, actionName = 'idle', time = 0, previous = 0, raf = 0, view = 'three-quarter';
  let visible = true;
  function render() { if (!disposed) renderer.render(scene, camera); }
  function setView(preset = 'three-quarter') {
    view = ['front', 'three-quarter', 'side', 'back'].includes(preset) ? preset : 'three-quarter';
    const aspect = Math.max(.35, camera.aspect), distance = Math.max(8.5, 7.3 / aspect);
    const theta = { front: 0, 'three-quarter': .28, side: Math.PI / 2, back: Math.PI }[view];
    camera.position.set(Math.sin(theta) * distance, .55, Math.cos(theta) * distance); controls.target.set(0, -.05, 0); controls.maxDistance = Math.max(16, distance * 1.7); controls.update(); render();
  }
  function resize() { if (disposed) return; const width = Math.max(container.clientWidth, 1), height = Math.max(container.clientHeight, 1); renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix(); setView(view); }
  function setAction(name) { actionName = ACTIONS.includes(name) ? name : 'idle'; time = 0; pose(rig, actionName, reduced || paused ? .6 : 0); render(); onStatus(actionName === 'idle' ? 'Idle · real 3D' : actionName.replace('-', ' ')); }
  function setPaused(value) { paused = Boolean(value); previous = 0; render(); }
  function reset() { setAction('idle'); setView('three-quarter'); }
  function onMotion(event) { reduced = event.matches; previous = 0; if (reduced) pose(rig, actionName, .6); render(); }
  motion.addEventListener('change', onMotion);
  const resizeObserver = new ResizeObserver(resize); resizeObserver.observe(container);
  const intersection = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; previous = 0; }); intersection.observe(container);
  function tick(now) {
    if (disposed) return;
    raf = requestAnimationFrame(tick);
    const dt = previous ? Math.min((now - previous) / 1000, .05) : 0; previous = now;
    if (!visible || document.hidden) return;
    if (!paused && !reduced) { time += dt; const duration = actionName === 'fist-bump' ? 2.4 : 4; pose(rig, actionName, time % duration); }
    const moved = controls.update(); if (moved || (!paused && !reduced)) render();
  }
  async function exportGLB() {
    if (disposed) throw new Error('This character viewport has been disposed.');
    const exportRig = buildRocky(), exportClips = makeClips(exportRig);
    const exportScene = new THREE.Scene(); exportScene.name = 'Rocky JordyMaui'; exportScene.add(exportRig.root);
    try {
      applyStoneTexture(exportRig, await loadStoneTexture());
      const buffer = await new GLTFExporter().parseAsync(exportScene, { binary: true, animations: exportClips, onlyVisible: true, trs: true });
      return new Blob([buffer], { type: 'model/gltf-binary' });
    } finally { releaseTree(exportScene); }
  }
  function dispose() {
    if (disposed) return; disposed = true; cancelAnimationFrame(raf); resizeObserver.disconnect(); intersection.disconnect(); motion.removeEventListener('change', onMotion); controls.dispose(); releaseTree(scene); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
  }
  resize(); pose(rig, 'idle', 0); render(); raf = requestAnimationFrame(tick); onStatus('Ready · real 3D');
  loadStoneTexture().then(texture => { if (disposed) { texture.dispose(); return; } applyStoneTexture(rig, texture); render(); }).catch(() => { if (!disposed) onStatus('Real 3D · stone texture unavailable'); });
  return { setAction, setView, setPaused, reset, dispose, exportGLB };
}

function releaseTree(root) {
  const geometries = new Set(), materials = new Set(), textures = new Set();
  root.traverse(node => { if (node.geometry) geometries.add(node.geometry); if (node.material) for (const material of Array.isArray(node.material) ? node.material : [node.material]) materials.add(material); });
  geometries.forEach(geometry => geometry.dispose()); materials.forEach(material => { for (const value of Object.values(material)) if (value?.isTexture) textures.add(value); material.dispose(); }); textures.forEach(texture => texture.dispose());
}
