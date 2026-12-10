import * as THREE from 'three/webgpu';
import { pass, mrt, output, normalView, velocity, vec3, vec4, float, screenUV, sample, packNormalToRGB, unpackRGBToNormal, builtinAOContext, uniform, mix, smoothstep, length, color } from 'three/tsl';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { traa } from 'three/addons/tsl/display/TRAANode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { ROOMS, FY, YARD, rectsOf, KX, KZ } from './data.js';
import { Batcher } from './geo.js';
import { makeMaterials, neighborMats, pending } from './mats.js';
import { buildHouse } from './house.js';
import { buildSite, buildFence, loadTrees, buildNeighbors, buildGrass, buildLeaves, GY } from './site.js';
import { buildIvy, buildPavilion } from './garden.js';
import { buildSetups, buildGym, SETUPS, groupKey, furnList, GYM } from './setups.js';

const $ = s => document.querySelector(s);
const img = n => 'img/' + n + '.jpg';
const fmt = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
const status = t => { const el = $('#loading p'); if (el) el.textContent = t; };
const params = new URLSearchParams(location.search);
// the 5 bedrooms, numbered for the team's picks
const BEDS = [
  { id: 'bedR', feat: '3 walk-in closets, dormer window', bath: 'Shares the upstairs full bath with bedroom 2.' },
  { id: 'bedL', feat: 'Walk-in closet, corner room', bath: 'Shares the upstairs full bath with bedroom 1.' },
  { id: 'bedF', feat: 'Wall of closets, windows on two sides', bath: 'Shares the main-level full bath with bedroom 4.' },
  { id: 'bedB', feat: 'French doors to the patio', bath: 'Shares the main-level full bath with bedroom 3.' },
  { id: 'office', feat: 'Bay window, own half bath, through the den', bath: 'Own half bath (toilet and sink). Shower in the main-level full bath.' },
];
BEDS.forEach((b, i) => { const rm = ROOMS.find(x => x.id === b.id); Object.assign(rm, { no: i + 1, feat: b.feat, bath: b.bath }); });

async function start() {
  if (!navigator.gpu && !params.has('webgl')) status('WebGPU is not available here, falling back to WebGL 2.');
  const renderer = new THREE.WebGPURenderer({ antialias: false, reversedDepthBuffer: true, forceWebGL: params.has('webgl') });
  renderer.setPixelRatio(Math.min(devicePixelRatio, params.has('hq') ? 2 : 1.5));
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = +(params.get('exp') || 0.98);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  $('#app').appendChild(renderer.domElement);
  await renderer.init();
  const css = new CSS2DRenderer();
  css.setSize(innerWidth, innerHeight);
  Object.assign(css.domElement.style, { position: 'fixed', inset: '0', pointerEvents: 'none' });
  $('#app').appendChild(css.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.5, 4000);
  const orbit = new OrbitControls(camera, renderer.domElement);
  orbit.enableDamping = true; orbit.dampingFactor = 0.07; orbit.maxPolarAngle = Math.PI * 0.51; orbit.minDistance = 8; orbit.maxDistance = 520;
  const SHOTS = {
    street: { pos: [23.6, 3.6, -38], tgt: [22.7, 4.3, 10], fov: 56 },   // registered to listing photo zillow-01 (iPhone 1x, at the open gate)
    hero: { pos: [58, 62, -118], tgt: [26, 5, 18], fov: 36 },
    aerial: { pos: [30, 230, -60], tgt: [30, 0, 30], fov: 38 },
    garden: { pos: [24, 3.4, 59.6], tgt: [12, 9.5, 112], fov: 64 },   // from the pergola across the lawn to the terrace (zillow-02)
    rooms: { pos: [18, 122, -52], tgt: [18, 0, 31], fov: 40 },   // bedroom overview: main and upper level side by side
  };
  // bedroom overview: fit both floors (side by side) into the screen area right of the sidebar
  function fitRooms() {
    const nav = document.querySelector('#nav'), nr = nav.getBoundingClientRect();
    const navW = innerWidth < 760 || nav.classList.contains('folded') ? 0 : nr.right + 8;
    const v = THREE.MathUtils.degToRad(40), aspW = (innerWidth - navW) / innerHeight;
    const dist = Math.max(62 / (Math.tan(v / 2) * aspW), 40 / Math.tan(v / 2));
    const dir = new THREE.Vector3(0, 122, -83).normalize(), wpp = 2 * dist * Math.tan(v / 2) / innerHeight;
    const tgt = new THREE.Vector3(4.5 + navW / 2 * wpp, 0, 31), pos = tgt.clone().add(dir.multiplyScalar(dist));
    SHOTS.rooms = { pos: pos.toArray(), tgt: tgt.toArray(), fov: 40 };
  }
  if (!params.has('shot')) { if (innerWidth < 760) document.querySelector('#nav').classList.add('folded'); fitRooms(); }
  const shot = SHOTS[params.get('shot')] || SHOTS.rooms;
  camera.position.set(...shot.pos); orbit.target.set(...shot.tgt); camera.fov = shot.fov; camera.updateProjectionMatrix();

  // ---------- sky and sun ----------
  // Sun for Palo Alto, late November afternoon (about 3:30 pm): azimuth ~228 deg, elevation ~19 deg.
  // House frame: north = (0.779, -0.627), east = (0.626, 0.779) in x/z (from the OSM outline fit).
  const N = new THREE.Vector2(0.779, -0.627), E = new THREE.Vector2(0.626, 0.779);
  const sun = new THREE.DirectionalLight('#FFE9CF', 4.2);
  // afternoon matches the listing photo: low sun from behind the right shoulder of the street camera, raking across the front
  const TIMES = { morning: [128, 24, '#FFF1DD', 5.2], afternoon: [251, 12, '#FFDDB0', 6.2], golden: [247, 5, '#FFBE7A', 5.0], noon: [180, 33, '#FFF4E4', 6.0] };
  const sunDir = new THREE.Vector3();
  function setTime(k) {
    const [az, el, col, inten] = TIMES[k];
    const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el);
    const h = N.clone().multiplyScalar(Math.cos(a)).add(E.clone().multiplyScalar(Math.sin(a)));
    sunDir.set(h.x * Math.cos(e), Math.sin(e), h.y * Math.cos(e)).normalize();
    sun.color.set(col); sun.intensity = inten;
    sun.position.copy(sunDir).multiplyScalar(400).add(new THREE.Vector3(28, 0, 20));
    sun.target.position.set(28, 0, 20);
    // cooler, dimmer sky fill when the sun is low so shade reads blue and sunlit surfaces carry the image
    scene.environmentIntensity = 0.32 + 0.012 * el;
    if (skyTex) alignSky();
    document.querySelectorAll('[data-time]').forEach(b => b.classList.toggle('on', b.dataset.time === k));
  }
  sun.castShadow = true;
  // tight frustum around the lot (house, front yard, near garden) so leaf and branch shadows stay crisp
  Object.assign(sun.shadow.camera, { left: -105, right: 105, top: 105, bottom: -105, near: 5, far: 800 });   // near stays small: tall trees toward the sun must not fall in front of it
  sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.04; sun.shadow.radius = 1.5;
  scene.add(sun, sun.target);

  let skyTex = null, skySunAz = 0;
  function alignSky() {
    // rotate the sky so its sun sits behind the light's sun
    const want = Math.atan2(sunDir.x, sunDir.z);
    const rot = want - skySunAz;
    scene.backgroundRotation.set(0, rot, 0); scene.environmentRotation.set(0, rot, 0);
  }
  status('Loading sky');
  skyTex = await new HDRLoader().loadAsync('assets/hdri/sky_2k.hdr');
  skyTex.mapping = THREE.EquirectangularReflectionMapping;
  {
    // find the sun in the HDR (brightest pixel) to line the sky up with the light
    const { data, width, height } = skyTex.image; let best = 0, bi = 0;
    const toF = data instanceof Uint16Array ? THREE.DataUtils.fromHalfFloat : (v => v);
    for (let i = 0; i < width * height; i += 3) { const l = toF(data[i * 4]) + toF(data[i * 4 + 1]); if (l > best) { best = l; bi = i; } }
    const u = (bi % width) / width; skySunAz = (u - 0.5) * Math.PI * 2 * -1 + Math.PI / 2;
    // the listing photo's sky is a deep saturated blue behind white cirrus: push the blue sky (not the clouds
    // or the sun) toward it, more toward the zenith
    const fromH = data instanceof Uint16Array ? THREE.DataUtils.fromHalfFloat : (v => v), toH = data instanceof Uint16Array ? THREE.DataUtils.toHalfFloat : (v => v);
    for (let y = 0; y < height / 2; y++) {
      const up = 1 - y / (height / 2);   // 1 at the zenith, 0 at the horizon
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        const r = fromH(data[i]), g = fromH(data[i + 1]), b = fromH(data[i + 2]);
        const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        const blue = Math.max(0, Math.min(1, (b - r) / (b + 1e-4) * 2.2));   // clouds are grey-white, sky is blue
        if (blue <= 0 || L > 20) continue;
        const k = 1 + blue * (0.55 + 0.45 * up), dk = 1 - blue * 0.12 * (0.4 + 0.6 * up);
        data[i] = toH(Math.max(0, (L + (r - L) * k) * dk)); data[i + 1] = toH(Math.max(0, (L + (g - L) * k) * dk)); data[i + 2] = toH(Math.max(0, (L + (b - L) * k) * dk));
      }
    }
    skyTex.needsUpdate = true;
  }
  scene.background = skyTex; scene.environment = skyTex;
  scene.backgroundIntensity = 1.3;
  scene.fog = new THREE.FogExp2('#B7C8D6', 0.0009);
  setTime(params.get('time') || 'afternoon');

  // ---------- build ----------
  status('Building the house');
  const M = makeMaterials();
  const root = new THREE.Group(); root.name = '604 Tennyson Ave'; scene.add(root);
  const G = { f0: new THREE.Group(), f1: new THREE.Group(), roof: new THREE.Group(), ceil: new THREE.Group(), garden: new THREE.Group(), trees: new THREE.Group(), nb: new THREE.Group(), furn0: new THREE.Group(), furn1: new THREE.Group(), fb: new THREE.Group() };
  Object.entries(G).forEach(([k, g]) => g.name = k);
  root.add(G.f0, G.f1, G.fb, G.roof, G.ceil, G.garden, G.trees, G.nb); G.f0.add(G.furn0); G.f1.add(G.furn1);
  const B = new Batcher();
  const floorRooms = [];
  buildHouse(B, floorRooms);
  buildSite(B);
  // furniture setups: Jason's real furniture, one switchable layout per option, plus the outdoor gym
  M.flag = new THREE.MeshStandardNodeMaterial({ color: '#3C3B6E', roughness: 1 });
  M.bag = new THREE.MeshStandardNodeMaterial({ color: '#7A2A2A', roughness: 0.8 });
  Object.keys(SETUPS).forEach(k => ['0', '1', 'b'].forEach(l => { const g = new THREE.Group(); g.name = groupKey(k, l); G[groupKey(k, l)] = g; (l === '0' ? G.f0 : l === '1' ? G.f1 : G.fb).add(g); }));
  buildSetups(B); buildGym(B);
  B.build(G, M);
  buildFence(G.garden, M);
  buildGrass(G.garden); buildLeaves(G.garden); buildIvy(G.garden); buildPavilion(G.garden, M);

  // floors: one mesh per room so rooms can be picked and highlighted
  const floorMeshes = [], labels = [];
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const hiMat = new THREE.MeshBasicNodeMaterial({ color: '#C8392F', transparent: true, opacity: 0.32, depthWrite: false });
  const bedMat = new THREE.MeshBasicNodeMaterial({ color: '#E0A23A', transparent: true, opacity: 0.22, depthWrite: false });
  function floorBox(grp, rm, r, th, lift) {
    const m = new THREE.Mesh(boxGeo, M[rm.floor] || M.oak);
    m.scale.set(r[2] - r[0], th, r[3] - r[1]); m.position.set((r[0] + r[2]) / 2, FY[rm.f] - th / 2 + lift, (r[1] + r[3]) / 2);
    m.receiveShadow = true; m.castShadow = rm.f === 1; m.userData.room = rm; m.name = rm.name + ' floor';
    grp.add(m); floorMeshes.push(m); return m;
  }
  const holeRects = (r, h) => [[r[0], r[1], h[0], r[3]], [h[2], r[1], r[2], r[3]], [h[0], r[1], h[2], h[1]], [h[0], h[3], h[2], r[3]]];
  const groupOf = rm => YARD.includes(rm.id) ? G.garden : rm.f === 1 ? G.f1 : rm.f === -1 ? G.fb : G.f0;
  for (const rm of ROOMS) {
    const yard = YARD.includes(rm.id), grp = groupOf(rm), rects = rectsOf(rm);
    if (rm.out) {
      const y = yard || rm.id === 'pergola' ? GY + 0.12 : rm.f === 1 ? 10.1 : rm.id === 'porch' ? 0.04 : -0.2;
      rm.meshes = rects.map(r => { const k = new THREE.Mesh(boxGeo, hiMat); k.scale.set(r[2] - r[0], 0.05, r[3] - r[1]); k.position.set((r[0] + r[2]) / 2, y, (r[1] + r[3]) / 2);
        k.userData.room = rm; k.userData.invisible = true; k.visible = false; grp.add(k); floorMeshes.push(k); return k; });
    } else {
      const fr = rects.flatMap((q, i) => i === 0 && rm.hole ? holeRects(q, rm.hole) : [q]);
      rm.meshes = rm.nofloor ? [] : fr.map(r => floorBox(grp, rm, r, rm.f === 1 ? 0.9 : 0.3, rm.mini ? 0.02 : 0));
      if (rm.no) rm.tint = fr.map(r => { const k = new THREE.Mesh(boxGeo, bedMat); k.scale.set(Math.max(0.1, r[2] - r[0] - 0.4), 0.02, Math.max(0.1, r[3] - r[1] - 0.4)); k.position.set((r[0] + r[2]) / 2, FY[rm.f] + 0.05, (r[1] + r[3]) / 2); k.renderOrder = 1; grp.add(k); return k; });
      rm.hi = fr.map(r => { const k = new THREE.Mesh(boxGeo, hiMat); k.scale.set(Math.max(0.1, r[2] - r[0] - 0.4), 0.02, Math.max(0.1, r[3] - r[1] - 0.4)); k.position.set((r[0] + r[2]) / 2, FY[rm.f] + 0.06, (r[1] + r[3]) / 2); k.visible = false; k.renderOrder = 2; grp.add(k); return k; });
    }
    const div = document.createElement('div');
    div.className = 'lbl' + (rm.out ? ' out' : '') + (rm.mini ? ' mini' : '') + (rm.no ? ' bed' : '');
    if (rm.no) { const b = document.createElement('b'); b.textContent = rm.no; div.append(b, rm.name); } else div.textContent = rm.name;
    const lbl = new CSS2DObject(div);
    const [cx, cz] = rm.lbl || [(rm.r[0] + rm.r[2]) / 2, (rm.r[1] + rm.r[3]) / 2];
    if (yard) lbl.position.set(rm.id === 'front' ? 30 : rm.id === 'side' ? 69 : 24, GY + 1, rm.id === 'front' ? -22 : rm.id === 'side' ? 10 : 84);
    else lbl.position.set(cx, rm.out && rm.f === 0 && rm.id !== 'porch' ? GY + 1 : FY[rm.f] + (rm.out ? 1 : 1.2), cz);
    grp.add(lbl); labels.push(lbl); rm.label = div; rm.lblObj = lbl;
  }
  // level names for the side-by-side view
  const levelTags = [['Main level', G.f0, 0], ['Upper level', G.f1, FY[1]]].map(([t, g, y]) => { const d = document.createElement('div'); d.className = 'lbl out lvl'; d.textContent = t;
    const l = new CSS2DObject(d); l.position.set(t === 'Main level' ? 28 : 40, y, -6); g.add(l); return l; });
  { const d = document.createElement('div'); d.className = 'lbl out gym'; d.textContent = 'Outdoor gym'; const l = new CSS2DObject(d); l.position.set(GYM.x, GY + 1, GYM.z); G.garden.add(l); labels.push(l); }
  { const st = (t, x, z) => { const d = document.createElement('div'); d.className = 'lbl out street'; d.textContent = t; const l = new CSS2DObject(d); l.position.set(x, GY, z); G.garden.add(l); labels.push(l); };
    st('Tennyson Ave', 10, -58); st('Webster St', -66, 40); }

  // ---------- post-processing ----------
  const pipeline = new THREE.RenderPipeline(renderer);
  const prePass = pass(scene, camera);
  prePass.transparent = false;
  prePass.setMRT(mrt({ output: packNormalToRGB(normalView), velocity }));
  prePass.getTexture('output').type = THREE.UnsignedByteType;
  const preNormal = sample(uvn => unpackRGBToNormal(prePass.getTextureNode().sample(uvn)));
  const preDepth = prePass.getTextureNode('depth');
  const preVel = prePass.getTextureNode('velocity');
  const aoPass = ao(preDepth, preNormal, camera);
  aoPass.radius.value = 2.2; aoPass.thickness.value = 2.5; aoPass.distanceExponent.value = 1.4; aoPass.scale.value = 1.0; aoPass.samples.value = 12;
  aoPass.resolutionScale = 0.5;
  const scenePass = pass(scene, camera);
  scenePass.contextNode = builtinAOContext(aoPass.getTextureNode().sample(screenUV).r);
  const aa = traa(scenePass, preDepth, preVel, camera);
  aa.useSubpixelCorrection = false;
  const glow = bloom(aa, 0.12, 0.35, 0.92);
  // gentle lens vignette
  const vig = smoothstep(1.25, 0.35, length(screenUV.sub(0.5).mul(vec3(1.6, 1.0, 0).xy)));
  // grade toward the listing photos: a little more saturation and a lifted midtone
  const graded = aa.rgb.add(glow.rgb);
  const luma = graded.dot(vec3(0.2126, 0.7152, 0.0722));
  pipeline.outputNode = vec4(mix(vec3(luma), graded, float(1.14)).max(0).mul(mix(float(0.86), float(1), vig)), 1);

  // ---------- neighbours and trees (streamed in after first frame) ----------
  const nmats = neighborMats();
  buildNeighbors(G.nb, M, nmats).catch(e => console.warn('neighbors', e));
  const treesReady = loadTrees(G.trees).catch(e => console.warn('trees', e));

  // ---------- ui ----------
  const roomsEl = $('#rooms');
  const T = 0.35, FT = 0.3048, m1 = ft => (ft * FT).toFixed(2), m2 = sqft => (sqft * FT * FT).toFixed(1);
  const area = r => Math.round(rectsOf(r).reduce((s, q) => s + (q[2] - q[0] - T) * (q[3] - q[1] - T), 0) - (r.hole ? (r.hole[2] - r.hole[0]) * (r.hole[3] - r.hole[1]) : 0));
  const dimsFt = rm => rm.dims ? rm.dims.split(' x ').map(Number) : [rm.r[2] - rm.r[0] - T, rm.r[3] - rm.r[1] - T].map(v => Math.round(v * 2) / 2);
  const sqftOf = rm => rm.dims ? dimsFt(rm)[0] * dimsFt(rm)[1] : area(rm);
  const LEVEL = { '-1': 'Basement', 0: 'Main level', 1: 'Upper level' };
  [['Main level', r => r.f === 0 && !r.out], ['Upper level', r => r.f === 1 && !r.out], ['Basement', r => r.f === -1], ['Outside', r => r.out]].forEach(([h, fn]) => {
    const sec = document.createElement('div'); sec.innerHTML = `<h2>${h}</h2><ul></ul>`;
    ROOMS.filter(r => fn(r) && !r.mini).forEach(rm => { const li = document.createElement('li'); const b = document.createElement('button');
      b.innerHTML = `${rm.name}<span>${rm.out && !rm.dims ? '' : (rm.dims ? '' : '~') + m2(sqftOf(rm)) + ' m²'}</span>`; b.onclick = () => select(rm, true); rm.btn = b; li.appendChild(b); sec.querySelector('ul').appendChild(li); });
    roomsEl.appendChild(sec);
  });
  const bedList = $('#bedList');
  BEDS.forEach(b => { const rm = ROOMS.find(x => x.id === b.id); const li = document.createElement('li'); const bt = document.createElement('button');
    bt.innerHTML = `<b class="no">${rm.no}</b><span class="t"><strong>${rm.name}</strong><small>${LEVEL[rm.f]} | ${m2(sqftOf(rm))} m² | ${Math.round(sqftOf(rm))} sq ft</small><small>${rm.feat}</small></span>`;
    bt.onclick = () => select(rm, true); rm.card = bt; li.appendChild(bt); bedList.appendChild(li); });
  const panel = $('#panel');
  let selected = null;
  const lb = $('#lb'), vd = $('#vd'), video = vd.querySelector('video');
  let videoOK = false;
  video.src = '604-tennyson-house-tour.mp4'; video.preload = 'metadata';
  video.addEventListener('loadedmetadata', () => { videoOK = true; if (selected) select(selected); });
  function playAt(t) { vd.showModal(); video.currentTime = t; video.play().catch(() => {}); }
  vd.addEventListener('close', () => video.pause());
  function select(rm, fly) {
    if (selected) { (selected.hi || selected.meshes || []).forEach(m => m.visible = false); selected.label.classList.remove('sel'); selected.btn?.classList.remove('on'); selected.card?.classList.remove('on'); }
    selected = rm;
    if (!rm) { panel.hidden = true; updateLabels(); return; }
    (rm.hi || rm.meshes).forEach(m => m.visible = true);
    rm.label.classList.add('sel'); rm.btn?.classList.add('on'); rm.card?.classList.add('on'); updateLabels();
    const [w, d] = dimsFt(rm);
    panel.querySelector('.fl').textContent = (rm.no ? 'Bedroom ' + rm.no + ' | ' : '') + (rm.out ? 'Outside' : LEVEL[rm.f]) + (rm.id === 'terrace' ? ' | upper level' : '');
    panel.querySelector('h2').textContent = rm.name;
    panel.querySelector('.size').textContent = rm.out && !rm.dims ? '' : (rm.dims ? '' : 'About ') + `${m2(sqftOf(rm))} m² | ${m1(w)} x ${m1(d)} m | ${w} x ${d} ft`;
    panel.querySelector('.desc').textContent = rm.desc;
    panel.querySelector('.furn').textContent = furnList(setup, rm);
    const bath = panel.querySelector('.bath'); bath.hidden = !rm.bath; bath.textContent = rm.bath || '';
    const wb = panel.querySelector('.watch'); wb.hidden = rm.t == null || !videoOK; wb.textContent = `Watch in the tour at ${fmt(rm.t || 0)}`; wb.onclick = () => playAt(rm.t);
    const ph = panel.querySelector('.photos'); ph.innerHTML = '';
    ph.hidden = !rm.imgs.length;
    rm.imgs.forEach((n, i) => { const im = new Image(); im.src = img(n); im.alt = rm.name + ' photo'; im.loading = 'lazy'; if (n[0] === 'z' && i === 0) im.className = 'wide'; im.onclick = () => { lb.querySelector('img').src = im.src; lb.showModal(); }; ph.appendChild(im); });
    panel.hidden = false;
    if (fly) {
      if (!rm.out || rm.id === 'terrace') { setRoof(false); if (rm.f === 0 && view !== 'g') setView('g'); if (rm.f === 1 && view !== 'u' && view !== 'x') setView('u'); if (rm.f === -1 && view !== 'b') setView('b'); }
      const [cx, cz] = rm.lbl || [(rm.r[0] + rm.r[2]) / 2, (rm.r[1] + rm.r[3]) / 2];
      const cy = rm.out && rm.f !== 1 ? GY : (rm.f === 1 ? FY[1] + (view === 'x' ? XOFF : 0) : FY[rm.f]);
      flyTo(new THREE.Vector3(cx, cy, cz), rm.out ? 120 : 62);
    }
  }
  panel.querySelector('.x').onclick = () => select(null);
  let fly = null;
  function flyTo(target, dist) {
    const dir = camera.position.clone().sub(orbit.target).normalize();
    if (dir.y < 0.55) { dir.y = 0.55; dir.normalize(); }
    fly = { t0: performance.now(), p0: camera.position.clone(), q0: orbit.target.clone(), p1: target.clone().add(dir.multiplyScalar(dist)), q1: target.clone() };
  }
  let view = 'all'; const XOFF = 22, SIDE = -64;
  const roofOn = () => $('#tRoof').checked;
  function setRoof(on) { $('#tRoof').checked = on; setView(view); }
  function setView(v) {
    view = v;
    document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === v));
    const side = v === 'beds';
    G.f0.visible = v === 'all' || v === 'x' || v === 'g' || side; G.f1.visible = v === 'all' || v === 'x' || v === 'u' || side; G.fb.visible = v !== 'u' && !side;
    const gOn = $('#tGarden').checked && v !== 'b'; G.garden.visible = gOn; G.trees.visible = G.nb.visible = gOn && !side;
    G.f1.position.set(side ? SIDE : 0, v === 'x' ? XOFF : side ? -6 : 0, 0);
    levelTags.forEach(l => l.visible = side && !walking);
    G.roof.position.y = v === 'x' ? XOFF * 2 : 0;
    G.roof.visible = roofOn() && (v === 'all' || v === 'x');
    G.ceil.visible = (G.roof.visible && v === 'all') || walking;
    const enclosed = G.roof.visible || walking;
    M.interior.forEach(k => { M[k].envMapIntensity = enclosed ? 0.55 : 1; });
    updateLabels();
  }
  function updateLabels() {
    const on = $('#tLabels').checked, roof = G.roof.visible;
    ROOMS.forEach(rm => { if (!rm.lblObj) return;
      const covered = (view === 'all' && rm.f === 0 && !rm.out) || (roof && !rm.out) || (rm.mini && view !== 'g' && view !== 'u' && view !== 'b') || (rm.f === -1 && view !== 'b');
      let o = rm.lblObj.parent, shown = true; while (o) { if (!o.visible) shown = false; o = o.parent; }
      rm.lblObj.visible = !walking && shown && (on || !!rm.no) && (!covered || rm === selected); });
    labels.filter(l => l.element.classList.contains('street') || l.element.classList.contains('gym')).forEach(l => l.visible = on && !walking);
  }
  document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => { if (b.dataset.view !== 'all') $('#tRoof').checked = false; setView(b.dataset.view); });
  document.querySelectorAll('[data-time]').forEach(b => b.onclick = () => setTime(b.dataset.time));
  const flyShot = k => { const s = SHOTS[k]; fly = { t0: performance.now(), p0: camera.position.clone(), q0: orbit.target.clone(), p1: new THREE.Vector3(...s.pos), q1: new THREE.Vector3(...s.tgt), fov0: camera.fov, fov1: s.fov }; };
  document.querySelectorAll('[data-shot]').forEach(b => b.onclick = () => { setRoof(b.dataset.shot !== 'aerial'); setView('all'); flyShot(b.dataset.shot); });
  $('#overview').onclick = () => { select(null); $('#tRoof').checked = false; setView('beds'); fitRooms(); flyShot('rooms'); };
  $('#fold').onclick = () => { const f = $('#nav').classList.toggle('folded'); $('#fold').setAttribute('aria-expanded', String(!f)); $('#fold').setAttribute('aria-label', f ? 'Open the sidebar' : 'Fold the sidebar'); };
  if (innerWidth < 760) $('#fold').setAttribute('aria-expanded', 'false');
  $('#tRoof').onchange = () => setView(view);
  $('#tLabels').onchange = updateLabels;
  let setup = null;
  function setSetup(k) {
    setup = SETUPS[k] ? k : null;
    Object.keys(SETUPS).forEach(key => ['0', '1', 'b'].forEach(l => G[groupKey(key, l)].visible = key === setup));
    document.querySelectorAll('[data-setup]').forEach(b => b.classList.toggle('on', (b.dataset.setup || '') === (setup || '')));
    $('#setupText').textContent = setup ? SETUPS[setup].text : '';
    if (selected) select(selected);
  }
  document.querySelectorAll('[data-setup]').forEach(b => b.onclick = () => setSetup(b.dataset.setup));
  $('#tGarden').onchange = () => setView(view);

  // picking
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let down = null;
  renderer.domElement.addEventListener('pointerdown', e => down = [e.clientX, e.clientY]);
  renderer.domElement.addEventListener('pointerup', e => {
    if (walking || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
    ptr.set(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1); ray.setFromCamera(ptr, camera);
    const vis = floorMeshes.filter(m => { if (m.userData.invisible) { let o = m.parent; while (o) { if (!o.visible) return false; o = o.parent; } return true; } let o = m; while (o) { if (!o.visible) return false; o = o.parent; } return true; });
    vis.forEach(m => { if (m.userData.invisible) m.visible = true; });
    const hit = ray.intersectObjects(vis, false)[0];
    vis.forEach(m => { if (m.userData.invisible && !(selected && selected.meshes && selected.meshes.includes(m))) m.visible = false; });
    if (G.roof.visible && hit && !hit.object.userData.room.out) return;
    select(hit ? hit.object.userData.room : null, false);
  });

  // walk mode
  const plc = new PointerLockControls(camera, document.body);
  let walking = false, walkFloor = 0, saved = null; const keys = {};
  $('#walk').onclick = () => plc.lock();
  plc.addEventListener('lock', () => {
    walking = true; saved = { p: camera.position.clone(), t: orbit.target.clone(), v: view, roof: roofOn(), fov: camera.fov };
    orbit.enabled = false; $('#tRoof').checked = true; setView('all'); walkFloor = 0;
    camera.fov = 62; camera.updateProjectionMatrix();
    camera.position.set(22.7, 4.0, -14); camera.lookAt(22.7, 4.5, 10);
    $('#walkhint').hidden = false; $('#cross').hidden = false; select(null);
  });
  plc.addEventListener('unlock', () => {
    walking = false; orbit.enabled = true; camera.position.copy(saved.p); orbit.target.copy(saved.t); camera.fov = saved.fov; camera.updateProjectionMatrix();
    $('#tRoof').checked = saved.roof; setView(saved.v);
    $('#walkhint').hidden = true; $('#cross').hidden = true;
  });
  addEventListener('keydown', e => { keys[e.code] = true; if (walking && e.code === 'KeyF') {
    walkFloor = walkFloor === 0 ? 1 : walkFloor === 1 ? -1 : 0;
    if (walkFloor === 1) camera.position.set(36.8, 0, 29.9); else if (walkFloor === -1) camera.position.set(28, 0, 33); else camera.position.set(28, 0, 28.5); } });
  addEventListener('keyup', e => keys[e.code] = false);

  if (params.has('shot')) { $('#tRoof').checked = true; setView('all'); } else setView('beds');
  setSetup(params.has('setup') ? params.get('setup') : 'beds');
  window.__api = { setView, setSetup, setTime, select: id => select(ROOMS.find(r => r.id === id), true), camera, orbit, G, scene, renderer, aoPass, sun, treesReady,
    shot: k => { const s = SHOTS[k]; camera.position.set(...s.pos); orbit.target.set(...s.tgt); camera.fov = s.fov; camera.updateProjectionMatrix(); orbit.update(); } };

  status('Loading textures');
  await Promise.race([Promise.all(pending), new Promise(r => setTimeout(r, 8000))]);
  // compile before first frame to avoid a stall when the user starts moving
  await renderer.compileAsync(scene, camera).catch(() => {});

  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    if (fly) {
      const k = Math.min(1, (performance.now() - fly.t0) / 1100), e = k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
      camera.position.lerpVectors(fly.p0, fly.p1, e); orbit.target.lerpVectors(fly.q0, fly.q1, e);
      if (fly.fov1) { camera.fov = fly.fov0 + (fly.fov1 - fly.fov0) * e; camera.updateProjectionMatrix(); }
      if (k >= 1) fly = null;
    }
    if (walking) {
      const sp = (keys.ShiftLeft ? 16 : 8) * dt;
      if (keys.KeyW) plc.moveForward(sp); if (keys.KeyS) plc.moveForward(-sp); if (keys.KeyD) plc.moveRight(sp); if (keys.KeyA) plc.moveRight(-sp);
      camera.position.y = walkFloor === 1 ? 15.4 : walkFloor === -1 ? -2.6 : 5.4;
    } else orbit.update();
    pipeline.render();
    css.render(scene, camera);
  });
  $('#loading').classList.add('done');
  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); css.setSize(innerWidth, innerHeight); });
  await treesReady;
  window.__ready = true;
}

start().catch(e => { console.error(e); status('Could not start: ' + e.message); });
