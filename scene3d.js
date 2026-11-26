// LENTERA 3D campus engine (Three.js r160). Conceptual model: positions and shapes are not surveyed.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const CX = 180, CY = 135;
const W2 = (x, y) => [x - CX, y - CY];            // plan -> world (x, z)
const COL = {
  grass:0x4c7a43, lawn:0x5f914f, asphalt:0x2c3135, path:0xc8c1b1, water:0x1f5866,
  roof:0x8d928c, parapet:0xd9d5ca, pv:0x13284a, gold:0xd99a35, lime:0xaed458, trunk:0x5a4632
};
const TIME = {
  day:{ sun:[-140,160,110], sunCol:0xfff1dc, sunI:2.6, hemiSky:0xdcebf5, hemiGround:0x3c5a3a, hemiI:0.9, fog:0xc9d9df, exp:0.92, win:0.0 },
  dusk:{ sun:[-260,38,-40], sunCol:0xffb56b, sunI:2.4, hemiSky:0xf3c68c, hemiGround:0x22382a, hemiI:0.55, fog:0xd7a46a, exp:1.0, win:0.9 }
};

function rnd(seed){ let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647) / 2147483647; }

function facadeTex(kind, lit){
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  const R = rnd(kind === 'lab' ? 7 : kind === 'adm' ? 11 : 3);
  const base = kind === 'adm' ? '#e8e2d2' : kind === 'lab' ? '#d9dcd8' : '#ecebe6';
  g.fillStyle = lit ? '#000' : base; g.fillRect(0, 0, 512, 512);
  for (let fy = 0; fy < 4; fy++) for (let bx = 0; bx < 4; bx++) {
    const x = bx * 128, y = fy * 128;
    if (!lit) {
      if (kind === 'lab') { g.fillStyle = '#2c4650'; g.fillRect(x, y + 46, 128, 44); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x, y + 46, 128, 8); g.fillStyle = '#c7cbc6'; g.fillRect(x + 62, y + 46, 4, 44); }
      else {
        const gx = x + 14, gy = y + 26, gw = 100, gh = 74;
        g.fillStyle = kind === 'adm' ? '#30505a' : '#2a4752'; g.fillRect(gx, gy, gw, gh);
        const grd = g.createLinearGradient(gx, gy, gx + gw, gy + gh); grd.addColorStop(0, 'rgba(255,255,255,.22)'); grd.addColorStop(.5, 'rgba(255,255,255,0)'); g.fillStyle = grd; g.fillRect(gx, gy, gw, gh);
        g.fillStyle = base; g.fillRect(gx + gw / 2 - 2, gy, 4, gh); g.fillRect(gx, gy + gh * 0.38, gw, 3);
        if (kind === 'adm') { g.fillStyle = '#d2cab6'; g.fillRect(x, y, 10, 128); }
        g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(x, y + 118, 128, 10);
      }
    } else if (R() < 0.42) {
      g.fillStyle = R() < 0.5 ? '#ffd9a0' : '#ffe9c4';
      if (kind === 'lab') g.fillRect(x, y + 46, 128, 44); else g.fillRect(x + 14, y + 26, 100, 74);
    }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function grassTex(){
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const R = rnd(5);
  g.fillStyle = '#4c7a43'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5000; i++) { const v = R(); g.fillStyle = v < .33 ? 'rgba(92,138,70,.35)' : v < .66 ? 'rgba(58,98,52,.35)' : 'rgba(120,150,80,.18)'; g.fillRect(R() * 256, R() * 256, 2 + R() * 3, 2 + R() * 3); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(90, 90); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function dashTex(){
  const c = document.createElement('canvas'); c.width = 64; c.height = 8; const g = c.getContext('2d');
  g.fillStyle = 'rgba(255,255,255,0)'; g.fillRect(0, 0, 64, 8); g.fillStyle = '#fff'; g.fillRect(0, 0, 30, 8);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function flatRect(poly, color, y, mat){
  const sh = new THREE.Shape(poly.map(p => { const w = W2(p[0], p[1]); return new THREE.Vector2(w[0], -w[1]); }));
  const geo = new THREE.ShapeGeometry(sh); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, mat || new THREE.MeshStandardMaterial({ color, roughness: .95 }));
  m.position.y = y; m.receiveShadow = true; return m;
}

class Campus3D {
  constructor(el, opts){
    this.el = el; this.o = Object.assign({ mode:'map', time:'day', labels:true, interactive:true }, opts);
    this.state = null; this.active = true; this.sel = null;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias:true, alpha:true, powerPreference:'high-performance' });
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.setClearColor(0x000000, 0);
    r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.domElement.className = 'l3d-canvas'; el.appendChild(r.domElement);
    this.css = new CSS2DRenderer(); this.css.domElement.className = 'l3d-labels'; el.appendChild(this.css.domElement);
    this.scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(r); this.scene.environment = pm.fromScene(new RoomEnvironment(r), 0.04).texture;
    this.cam = new THREE.PerspectiveCamera(this.o.mode === 'hero' ? 18 : 38, 1, 1, 3000);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x334433, 0.8); this.scene.add(this.hemi);
    const sun = this.sun = new THREE.DirectionalLight(0xffffff, 2.5); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -280; sc.right = 280; sc.top = 280; sc.bottom = -280; sc.near = 10; sc.far = 900;
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.6; this.scene.add(sun); this.scene.add(sun.target);
    this.scene.fog = new THREE.Fog(0xcccccc, 420, 1300);
    this.tex = { std: facadeTex('std'), stdL: facadeTex('std', true), lab: facadeTex('lab'), labL: facadeTex('lab', true), adm: facadeTex('adm'), admL: facadeTex('adm', true), grass: grassTex(), dash: dashTex() };
    this.aniso = r.capabilities.getMaxAnisotropy(); Object.values(this.tex).forEach(t => t.anisotropy = this.aniso);
    this.world = new THREE.Group(); this.scene.add(this.world);
    this.dyn = new THREE.Group(); this.scene.add(this.dyn);
    this.flows = []; this.bodies = []; this.edges = {}; this.labels = []; this.winMats = [];
    this.buildStatic();
    if (this.o.mode === 'hero') { this.heroR = 315; this.target = new THREE.Vector3(0, 33, 200 - this.heroR); this.cam.position.set(0, 3, 200); this.cam.lookAt(this.target); this.scene.fog.near = 240; this.scene.fog.far = 1100; }
    else {
      this.cam.position.set(-210, 190, 290);
      this.ctl = new OrbitControls(this.cam, r.domElement); this.ctl.target.set(10, 0, 0); this.ctl.enableDamping = true; this.ctl.dampingFactor = .08;
      this.ctl.maxPolarAngle = 1.38; this.ctl.minDistance = 90; this.ctl.maxDistance = 760; this.ctl.update();
    }
    this.setTime(this.o.time);
    this.clock = new THREE.Clock();
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(el); this.resize();
    if (this.o.interactive) this.bindPointer();
    const loop = () => { this.raf = requestAnimationFrame(loop); this.frame(); }; loop();
  }
  resize(){ const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return; this.renderer.setSize(w, h, false); this.renderer.domElement.style.width = w + 'px'; this.renderer.domElement.style.height = h + 'px'; this.css.setSize(w, h); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  setActive(v){ this.active = v; if (v) this.resize(); }
  setTime(m){
    const t = TIME[m] || TIME.day; this.time = m;
    this.sun.position.set(...t.sun); this.sun.color.setHex(t.sunCol); this.sun.intensity = t.sunI;
    this.hemi.color.setHex(t.hemiSky); this.hemi.groundColor.setHex(t.hemiGround); this.hemi.intensity = t.hemiI;
    this.scene.fog.color.setHex(t.fog); this.renderer.toneMappingExposure = t.exp;
    this.winMats.forEach(mm => mm.emissiveIntensity = t.win);
    this.el.dataset.time = m;
  }
  clearGroup(g){ while (g.children.length) { const c = g.children.pop(); c.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isCSS2DObject && o.element.parentNode) o.element.parentNode.removeChild(o.element); }); } }
  buildStatic(){
    this.clearGroup(this.world); this.bodies = []; this.edges = {}; this.labels = []; this.winMats = [];
    const ground = new THREE.Mesh(new THREE.CircleGeometry(1400, 64), new THREE.MeshStandardMaterial({ map: this.tex.grass, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; this.world.add(ground);
    this.campusKey = null;
  }
  buildCampus(key){
    this.buildStatic(); this.campusKey = key;
    const L = SCENE_LAYOUT[key], B = BUILDINGS[key], wd = this.world;
    const asphalt = new THREE.MeshStandardMaterial({ color: COL.asphalt, roughness: .92 });
    const lineMat = new THREE.MeshStandardMaterial({ color: 0xe8e4d8, roughness: .8 });
    L.lawn.forEach(p => wd.add(flatRect(p, COL.lawn, .03)));
    L.paths.forEach(p => wd.add(flatRect(p, COL.path, .05)));
    L.roads.forEach(p => {
      wd.add(flatRect(p, 0, .06, asphalt));
      const xs = p.map(q => q[0]), ys = p.map(q => q[1]); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const horiz = (x1 - x0) > (y1 - y0);
      if (horiz) { const cy = (y0 + y1) / 2; for (let x = x0 + 4; x < x1 - 4; x += 10) wd.add(flatRect([[x, cy - .15], [x + 4, cy - .15], [x + 4, cy + .15], [x, cy + .15]], 0, .08, lineMat)); }
      else { const cx = (x0 + x1) / 2; for (let y = y0 + 4; y < y1 - 4; y += 10) wd.add(flatRect([[cx - .15, y], [cx + .15, y], [cx + .15, y + 4], [cx - .15, y + 4]], 0, .08, lineMat)); }
      // sidewalks
      if (horiz) { wd.add(flatRect([[x0, y0 - 2.5], [x1, y0 - 2.5], [x1, y0], [x0, y0]], COL.path, .05)); wd.add(flatRect([[x0, y1], [x1, y1], [x1, y1 + 2.5], [x0, y1 + 2.5]], COL.path, .05)); }
      else { wd.add(flatRect([[x0 - 2.5, y0], [x0, y0], [x0, y1], [x0 - 2.5, y1]], COL.path, .05)); wd.add(flatRect([[x1, y0], [x1 + 2.5, y0], [x1 + 2.5, y1], [x1, y1]], COL.path, .05)); }
    });
    L.park.forEach(pk => {
      wd.add(flatRect(pk.poly, 0, .06, asphalt));
      const xs = pk.poly.map(q => q[0]), ys = pk.poly.map(q => q[1]); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      if (x1 - x0 > y1 - y0) for (let x = x0 + 2; x < x1; x += 2.8) { wd.add(flatRect([[x, y0 + 1], [x + .12, y0 + 1], [x + .12, y0 + 6], [x, y0 + 6]], 0, .08, lineMat)); wd.add(flatRect([[x, y1 - 6], [x + .12, y1 - 6], [x + .12, y1 - 1], [x, y1 - 1]], 0, .08, lineMat)); }
      else for (let y = y0 + 2; y < y1; y += 2.8) { wd.add(flatRect([[x0 + 1, y], [x0 + 6, y], [x0 + 6, y + .12], [x0 + 1, y + .12]], 0, .08, lineMat)); }
    });
    const waterMat = new THREE.MeshPhysicalMaterial({ color: COL.water, roughness: .05, metalness: .15, envMapIntensity: 1.6, clearcoat: 1 });
    L.water.forEach(w => { const m = flatRect(w.poly, 0, .09, waterMat); m.receiveShadow = false; wd.add(m); this.waterMesh = m; });
    // buildings
    const roofMat = new THREE.MeshStandardMaterial({ color: COL.roof, roughness: .9 });
    const parMat = new THREE.MeshStandardMaterial({ color: COL.parapet, roughness: .7 });
    const hvacMat = new THREE.MeshStandardMaterial({ color: 0xb9bdb8, roughness: .5, metalness: .3 });
    B.forEach((b, i) => {
      const h = b.fl * 4, [X, Z] = W2(b.x + b.w / 2, b.y + b.d / 2);
      const kind = b.type === 'Laboratorium' ? 'lab' : b.type === 'Administrasi' ? 'adm' : 'std';
      const mk = (len) => { const m = this.tex[kind].clone(), e = this.tex[kind + 'L'].clone(); [m, e].forEach(t => { t.repeat.set(len / 16, h / 16); t.needsUpdate = true; t.anisotropy = this.aniso; });
        const mat = new THREE.MeshStandardMaterial({ map: m, emissiveMap: e, emissive: 0xffc47a, emissiveIntensity: 0, roughness: .55, metalness: .05 }); this.winMats.push(mat); return mat; };
      const mD = mk(b.d), mW = mk(b.w);
      const body = new THREE.Mesh(new THREE.BoxGeometry(b.w, h, b.d), [mD, mD, roofMat, roofMat, mW, mW]);
      body.position.set(X, h / 2, Z); body.castShadow = body.receiveShadow = true; body.userData.id = b.id; wd.add(body); this.bodies.push(body);
      const slab = new THREE.Mesh(new THREE.BoxGeometry(b.w + .8, .5, b.d + .8), roofMat); slab.position.set(X, h + .25, Z); slab.castShadow = slab.receiveShadow = true; wd.add(slab);
      [[b.w + .8, .4, 0, (b.d + .8) / 2], [b.w + .8, .4, 0, -(b.d + .8) / 2], [.4, b.d + .8, (b.w + .8) / 2, 0], [.4, b.d + .8, -(b.w + .8) / 2, 0]].forEach(([sx, sz, ox, oz]) => {
        const p = new THREE.Mesh(new THREE.BoxGeometry(sx, 1.1, sz), parMat); p.position.set(X + ox, h + 1.05, Z + oz); p.castShadow = true; wd.add(p); });
      if (b.fl >= 2) { const R = rnd(i + 3); const n = 1 + Math.floor(R() * 3); for (let k = 0; k < n; k++) { const u = new THREE.Mesh(new THREE.BoxGeometry(3 + R() * 2, 1.6, 2.4), hvacMat); u.position.set(X - b.w / 2 + 4 + k * 5, h + 1.3, Z - b.d / 2 + 3.5); u.castShadow = true; wd.add(u); } }
      const eg = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(b.w + 1.2, h + 1.6, b.d + 1.2)), new THREE.LineBasicMaterial({ color: COL.lime }));
      eg.position.set(X, (h + 1.6) / 2, Z); eg.visible = false; wd.add(eg); this.edges[b.id] = eg;
      if (this.o.labels) { const d = document.createElement('div'); d.className = 'l3d-lbl'; d.innerHTML = `<b>${b.name}</b><span class="l3d-kpi"></span>`; const lo = new CSS2DObject(d); lo.position.set(X, h + 7, Z); lo.userData.id = b.id; wd.add(lo); this.labels.push(lo); }
    });
    this.buildTrees(key);
  }
  inBuilding(x, y, m){ return BUILDINGS[this.campusKey].some(b => x > b.x - m && x < b.x + b.w + m && y > b.y - m && y < b.y + b.d + m); }
  inPoly(x, y, poly){ let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) c = !c; } return c; }
  blocked(x, y){ const L = SCENE_LAYOUT[this.campusKey]; return this.inBuilding(x, y, 4) || L.roads.some(p => this.inPoly(x, y, p)) || L.water.some(w => this.inPoly(x, y, w.poly)) || L.park.some(p => this.inPoly(x, y, p.poly)) || L.paths.some(p => this.inPoly(x, y, p)); }
  buildTrees(key){
    const R = rnd(key === 'ulm' ? 42 : 77), pts = [];
    const L = SCENE_LAYOUT[key];
    L.roads.forEach(p => { const xs = p.map(q => q[0]), ys = p.map(q => q[1]); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      if (x1 - x0 > y1 - y0) for (let x = Math.max(x0, -60); x < Math.min(x1, 420); x += 13) { pts.push([x + R() * 3, y0 - 6]); pts.push([x + R() * 3, y1 + 6]); }
      else for (let y = Math.max(y0, -30); y < Math.min(y1, 240); y += 13) { pts.push([x0 - 6, y + R() * 3]); pts.push([x1 + 6, y + R() * 3]); } });
    for (let i = 0; i < 260; i++) pts.push([-40 + R() * 440, -30 + R() * 280]);
    for (let i = 0; i < 520; i++) { const a = R() * Math.PI * 2, rr = 300 + R() * 260; pts.push([CX + Math.cos(a) * rr * 1.25, CY + Math.sin(a) * rr]); }
    const ok = pts.filter(([x, y]) => !this.blocked(x, y) && !(this.o.mode === 'hero' && y > 205 && y < 470 && x > -120 && x < 480));
    const n = ok.length, trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(.28, .4, 4, 6), new THREE.MeshStandardMaterial({ color: COL.trunk, roughness: 1 }), n);
    const crownGeo = new THREE.IcosahedronGeometry(3, 1); const crown = new THREE.InstancedMesh(crownGeo, new THREE.MeshStandardMaterial({ roughness: .95, flatShading: true }), n * 2);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
    const greens = [0x2f6b3c, 0x3e7d45, 0x4f8a43, 0x356f3a, 0x5d9449];
    ok.forEach(([x, y], i) => { const [X, Z] = W2(x, y), sc = .8 + R() * .8;
      m4.compose(p.set(X, 2 * sc, Z), q.identity(), s.set(sc, sc, sc)); trunk.setMatrixAt(i, m4);
      for (let k = 0; k < 2; k++) { const ss = sc * (k ? .75 : 1.05); q.setFromEuler(new THREE.Euler(R(), R() * 3, R())); m4.compose(p.set(X + (k ? 1.2 : 0) * sc, (5 + k * 1.8) * sc, Z + (k ? .8 : 0) * sc), q, s.set(ss * 1.1, ss * .9, ss * 1.1)); crown.setMatrixAt(i * 2 + k, m4); crown.setColorAt(i * 2 + k, c.setHex(greens[Math.floor(R() * greens.length)])); }
    });
    trunk.castShadow = crown.castShadow = true; crown.receiveShadow = true; this.world.add(trunk, crown);
  }
  update(st){
    this.state = st;
    if (st.campus !== this.campusKey) { this.buildCampus(st.campus); this.sel = null; }
    this.clearGroup(this.dyn); this.flows = [];
    const L = SCENE_LAYOUT[st.campus], B = BUILDINGS[st.campus], dy = this.dyn, ly = st.layers || {};
    const pvMat = new THREE.MeshPhysicalMaterial({ color: COL.pv, metalness: .45, roughness: .16, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: 1.3 });
    const goldLine = new THREE.LineBasicMaterial({ color: COL.gold });
    const panelGeo = new THREE.BoxGeometry(1.95, .06, 1.05);
    const mods = [];
    B.forEach(b => {
      const kwp = (st.alloc && st.alloc[b.id]) || 0, lbl = this.labels.find(l => l.userData.id === b.id);
      if (lbl) { const k = lbl.element.querySelector('.l3d-kpi'); k.textContent = kwp && ly.pv !== false ? `PV usulan ${Math.round(kwp)} kWp` : ''; lbl.visible = ly.labels !== false && ly.bld !== false; }
      if (!kwp || ly.pv === false || ly.bld === false) return;
      const h = b.fl * 4, need = kwp * st.m2kWp, uw = b.w - 4, ud = b.d - 6;
      const cols = Math.floor(uw / 2.1), rows = Math.floor(ud / 2.6); const nMod = Math.min(cols * rows, Math.ceil(need / 5.46));
      if (nMod <= 0) return;
      const usedRows = Math.ceil(nMod / cols);
      for (let k = 0; k < nMod; k++) { const r = Math.floor(k / cols), c = k % cols; mods.push([b.x + 2 + 1.05 + c * 2.1, b.y + b.d - 3 - .6 - r * 2.6, h + .95]); }
      if (ly.prop !== false) { const x0 = b.x + 1.6, x1 = b.x + 2 + cols * 2.1 + .4, y1 = b.y + b.d - 2.4, y0 = y1 - usedRows * 2.6 - .6;
        const pts = [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map(([x, y]) => { const [X, Z] = W2(x, y); return new THREE.Vector3(X, h + 1.25, Z); });
        dy.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), goldLine)); }
    });
    if (mods.length) { const im = new THREE.InstancedMesh(panelGeo, pvMat, mods.length); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.17, 0, 0)), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
      mods.forEach(([x, y, z], i) => { const [X, Z] = W2(x, y); m4.compose(p.set(X, z, Z), q, s); im.setMatrixAt(i, m4); }); im.castShadow = true; im.receiveShadow = true; dy.add(im); }
    const edgeBox = (o, color, mat) => { const g = new THREE.Group(); const [X, Z] = W2(o.x + o.w / 2, o.y + o.d / 2);
      const m = new THREE.Mesh(new THREE.BoxGeometry(o.w, o.h, o.d), mat); m.position.set(X, o.h / 2, Z); m.castShadow = m.receiveShadow = true; g.add(m);
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(o.w + .3, o.h + .3, o.d + .3)), new THREE.LineBasicMaterial({ color })); e.position.copy(m.position); g.add(e); return g; };
    if (ly.prop !== false && st.hasPV) {
      dy.add(edgeBox(L.hub, COL.gold, new THREE.MeshStandardMaterial({ color: 0xe7e2d4, roughness: .6 })));
      if (st.hasBess) { const c = edgeBox(L.bess, COL.gold, new THREE.MeshStandardMaterial({ color: 0xf1ede2, roughness: .45, metalness: .2 })); dy.add(c);
        const [X, Z] = W2(L.bess.x + L.bess.w / 2, L.bess.y + L.bess.d / 2); const stripe = new THREE.Mesh(new THREE.BoxGeometry(L.bess.w + .05, .5, L.bess.d + .05), new THREE.MeshStandardMaterial({ color: COL.gold, roughness: .5 })); stripe.position.set(X, L.bess.h * .7, Z); dy.add(stripe); }
      if (this.o.labels) { const add = (o, t) => { const d = document.createElement('div'); d.className = 'l3d-lbl l3d-prop'; d.innerHTML = `<b>${t}</b><span class="l3d-kpi">USULAN</span>`; const lo = new CSS2DObject(d); const [X, Z] = W2(o.x + o.w / 2, o.y + o.d / 2); lo.position.set(X, o.h + 5, Z); dy.add(lo); };
        add(L.hub, 'Energy hub'); if (st.hasBess) add(L.bess, `BESS ${Math.round(st.bessKWh)} kWh`); }
    }
    if (ly.bio !== false && st.hasBio) { const [X, Z] = W2(L.bio.x, L.bio.y);
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(L.bio.r, L.bio.r, 3, 28), new THREE.MeshStandardMaterial({ color: 0xd8cfbb, roughness: .7 })); tank.position.set(X, 1.5, Z); tank.castShadow = true; dy.add(tank);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(L.bio.r, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: COL.gold, roughness: .45 })); dome.position.set(X, 3, Z); dome.castShadow = true; dy.add(dome);
      if (this.o.labels) { const d = document.createElement('div'); d.className = 'l3d-lbl l3d-prop'; d.innerHTML = '<b>Digester biogas</b><span class="l3d-kpi">USULAN</span>'; const lo = new CSS2DObject(d); lo.position.set(X, 9, Z); dy.add(lo); } }
    if (ly.flow !== false && st.hasPV) {
      const hub = L.hub, [hx, hz] = W2(hub.x + hub.w / 2, hub.y + hub.d / 2), busY = hub.y + hub.d + 8;
      const mkFlow = (pts, color) => { const cp = new THREE.CurvePath(); for (let i = 0; i < pts.length - 1; i++) cp.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
        const len = cp.getLength(); const t = this.tex.dash.clone(); t.repeat.set(len / 5, 1); t.needsUpdate = true;
        const m = new THREE.Mesh(new THREE.TubeGeometry(cp, Math.max(20, Math.round(len / 3)), .45, 6, false), new THREE.MeshBasicMaterial({ color, map: t, transparent: true, depthWrite: false })); dy.add(m); this.flows.push(t); };
      B.filter(b => st.alloc && st.alloc[b.id] > 0).forEach(b => { const h = b.fl * 4, [X, Z] = W2(b.x + b.w / 2, b.y + b.d);
        const [, zb] = W2(0, busY);
        mkFlow([new THREE.Vector3(X, h + 1, Z - 2), new THREE.Vector3(X, h + 1, Z + .8), new THREE.Vector3(X, .7, Z + .8), new THREE.Vector3(X, .7, zb), new THREE.Vector3(hx, .7, zb), new THREE.Vector3(hx, .7, hz)], COL.lime); });
      const gd = B.find(b => b.id === 'gardu'); if (gd) { const [gx, gz] = W2(gd.x + gd.w / 2, gd.y + gd.d / 2); mkFlow([new THREE.Vector3(hx, .9, hz), new THREE.Vector3(gx, .9, hz), new THREE.Vector3(gx, .9, gz)], COL.gold); }
      if (st.hasBio) { const [bx, bz] = W2(L.bio.x, L.bio.y), [, zb] = W2(0, busY); mkFlow([new THREE.Vector3(bx, .7, bz), new THREE.Vector3(bx, .7, zb), new THREE.Vector3(hx, .7, zb)], COL.lime); }
    }
    this.world.traverse(o => { if (o.isInstancedMesh || (o.isMesh && o.geometry.type === 'ShapeGeometry')) {} });
    this.select(this.sel);
  }
  select(id){ this.sel = id; Object.entries(this.edges).forEach(([k, e]) => e.visible = k === id); this.labels.forEach(l => l.element.classList.toggle('on', l.userData.id === id)); }
  pick(ev){ const r = this.renderer.domElement.getBoundingClientRect(); const v = new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    this.ray = this.ray || new THREE.Raycaster(); this.ray.setFromCamera(v, this.cam); const hit = this.ray.intersectObjects(this.bodies, false)[0]; return hit ? hit.object.userData.id : null; }
  bindPointer(){
    const c = this.renderer.domElement; let down = null;
    c.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
    c.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 5) { const id = this.pick(e); this.select(id); this.o.onSelect && this.o.onSelect(id); } down = null; });
    let last = 0; c.addEventListener('pointermove', e => { const t = performance.now(); if (t - last < 60) return; last = t; const id = this.pick(e); c.style.cursor = id ? 'pointer' : 'grab'; this.o.onHover && this.o.onHover(id, e); });
    c.addEventListener('pointerleave', () => this.o.onHover && this.o.onHover(null));
  }
  zoom(f){ if (!this.ctl) return; const d = this.cam.position.clone().sub(this.ctl.target).multiplyScalar(f); const len = THREE.MathUtils.clamp(d.length(), this.ctl.minDistance, this.ctl.maxDistance); this.cam.position.copy(this.ctl.target).add(d.setLength(len)); }
  rotate(a){ if (!this.ctl) return; const p = this.cam.position.clone().sub(this.ctl.target); p.applyAxisAngle(new THREE.Vector3(0, 1, 0), a); this.cam.position.copy(this.ctl.target).add(p); }
  reset(){ if (!this.ctl) return; this.cam.position.set(-210, 190, 290); this.ctl.target.set(10, 0, 0); }
  frame(){
    if (!this.active) return; const dt = Math.min(.05, this.clock.getDelta()), t = this.clock.elapsedTime;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduce) this.flows.forEach(tx => tx.offset.x -= dt * 0.9);
    if (this.o.mode === 'hero') { const a = reduce ? 0 : Math.sin(t * 0.1) * 0.06; const R = this.heroR; this.cam.position.set(this.target.x + Math.sin(a) * R, 3, this.target.z + Math.cos(a) * R); this.cam.lookAt(this.target); }
    else if (this.ctl) this.ctl.update();
    this.sun.target.position.set(0, 0, 0);
    this.renderer.render(this.scene, this.cam); this.css.render(this.scene, this.cam);
  }
}

window.L3D = { create: (el, opts) => new Campus3D(el, opts), THREE };
window.dispatchEvent(new Event('l3d-ready'));
