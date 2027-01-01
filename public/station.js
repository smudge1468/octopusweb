/* King Edward Square Station: the platform and the Group line train, built in Three.js. */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js';

const BLUE = '#1a2480', RED = '#c4231c', PALE = '#8dbfdc';
export const CARS = [
  { id: 'news', name: 'The Financial Times', colour: '#9e1c17', x: 16.2 },
  { id: 'employment', name: 'Employment Advice', colour: '#00647c', x: 0 },
  { id: 'consulting', name: 'Business Consulting', colour: '#372b86', x: -16.2 },
];

const clamp = v => Math.min(1, Math.max(0, v));
const span = (p, a, b) => clamp((p - a) / (b - a));
const inOut = t => t * t * (3 - 2 * t);
const outQuart = t => 1 - (1 - t) ** 3.2;

export function createStation(canvas, onPick, onRide) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0d0e11');
  scene.fog = new THREE.Fog('#0d0e11', 30, 95);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
  const clip = [new THREE.Plane(new THREE.Vector3(1, 0, 0), 41.9), new THREE.Plane(new THREE.Vector3(-1, 0, 0), 41.9)];
  let dirty = true;

  /* ---------- textures ---------- */
  function paint(w, h, draw, repeat) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
    return t;
  }
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const tiles = (base, grout, cols, rows, vary) => (g, w, h) => {
    g.fillStyle = grout; g.fillRect(0, 0, w, h);
    const tw = w / cols, th = h / rows;
    for (let r = 0; r < rows; r++) for (let c = -1; c < cols; c++) {
      const l = base + (rnd() - .5) * vary;
      g.fillStyle = `hsl(100 6% ${l}%)`;
      g.fillRect(c * tw + (r % 2) * tw / 2 + 2, r * th + 2, tw - 3, th - 3);
    }
  };
  const speckle = base => (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) { g.fillStyle = rnd() < .5 ? '#ffffff12' : '#00000018'; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
  };

  const std = (color, rough = .45, metal = .1, extra) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
  const lam = (color, extra) => new THREE.MeshLambertMaterial({ color, ...extra });
  const glow = color => new THREE.MeshBasicMaterial({ color, toneMapped: false });
  function add(parent, geo, mat, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m;
  }
  const box = (parent, w, h, d, mat, x, y, z) => add(parent, new THREE.BoxGeometry(w, h, d), mat, x, y, z);
  const plane = (parent, w, h, mat, x, y, z) => add(parent, new THREE.PlaneGeometry(w, h), mat, x, y, z);

  /* ---------- lights and reflections ---------- */
  scene.add(new THREE.HemisphereLight('#ffffff', '#565a63', 1.9));
  const sun = new THREE.DirectionalLight('#fff4e2', 1.1); sun.position.set(6, 10, 9); scene.add(sun);
  const env = new THREE.Scene();
  env.background = new THREE.Color('#3a3d44');
  [[0, 8, 0, 40, .5, 3], [0, 3, 12, 40, 1, .5], [0, 3, -12, 40, 2, .5]].forEach(([x, y, z, w, h, d]) =>
    box(env, w, h, d, glow('#ffffff'), x, y, z));
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envMap = pmrem.fromScene(env, .04).texture;

  /* ---------- tunnel vault ---------- */
  const R = 5, ZC = 2, YC = .7, A0 = -.37, A1 = Math.PI + .37, LEN = 84;
  function vault(radius, width, x, mat, a0 = A0, a1 = A1) {
    const N = 56, pos = [], nor = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const a = a0 + (a1 - a0) * i / N, c = Math.cos(a), s = Math.sin(a);
      for (const side of [-1, 1]) {
        const px = x + side * width / 2;
        pos.push(px, YC + radius * s, ZC + radius * c); nor.push(0, -s, -c); uv.push(px / 2, radius * a / 2);
      }
      if (i < N) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return add(scene, g, mat);
  }
  const wallTex = paint(512, 512, tiles(88, '#b9bdb9', 4, 10, 6), [1, 1]);
  vault(R, LEN, 0, lam('#ffffff', { map: wallTex, emissive: '#2a2b2c', side: THREE.DoubleSide, shadowSide: THREE.FrontSide }));
  const vaultMesh = scene.children[scene.children.length - 1];
  // only draw the inner face, so a camera standing outside the arch can see in
  { const i = vaultMesh.geometry.index.array; vaultMesh.material.side = THREE.FrontSide;
    const p = vaultMesh.geometry.attributes.position, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    a.fromBufferAttribute(p, i[0]); b.fromBufferAttribute(p, i[1]); c.fromBufferAttribute(p, i[2]);
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    if (n.dot(new THREE.Vector3(0, YC - a.y, ZC - a.z)) < 0) for (let k = 0; k < i.length; k += 3) [i[k + 1], i[k + 2]] = [i[k + 2], i[k + 1]]; }
  const inner = vaultMesh.material;
  const flat = color => new THREE.MeshLambertMaterial({ color, emissive: new THREE.Color(color).multiplyScalar(.18), side: inner.side });
  const rib = flat('#24408f'), pale = flat(PALE);
  const orient = mesh => { mesh.geometry.setIndex(Array.from(mesh.geometry.index.array)); const i = mesh.geometry.index.array;
    const p = mesh.geometry.attributes.position, a = new THREE.Vector3().fromBufferAttribute(p, i[0]), b = new THREE.Vector3().fromBufferAttribute(p, i[1]), c = new THREE.Vector3().fromBufferAttribute(p, i[2]);
    if (b.sub(a).cross(c.sub(a)).dot(new THREE.Vector3(0, YC - a.y, ZC - a.z)) < 0) for (let k = 0; k < i.length; k += 3) { const t = i[k + 1]; i[k + 1] = i[k + 2]; i[k + 2] = t; } };
  for (let x = -38; x <= 40; x += 8.1) {
    orient(vault(R - .04, .3, x, rib));
    orient(vault(R - .03, .5, x + 1.2, pale, A0, .62)); orient(vault(R - .03, .5, x + 1.2, pale, Math.PI - .62, A1));
  }
  orient(vault(R - .05, LEN, 0, pale, .02, .05)); orient(vault(R - .05, LEN, 0, pale, Math.PI - .05, Math.PI - .02));
  // strip lights
  for (let x = -38; x <= 38; x += 4) box(scene, 2.6, .07, .22, glow('#fdfcf4'), x, YC + R - .12, ZC);

  /* ---------- platform and track ---------- */
  const floorTex = paint(512, 512, speckle('#83868b'), [60, 14]);
  box(scene, LEN, 1.1, 18, [lam('#3b3d41'), lam('#3b3d41'), lam('#ffffff', { map: floorTex }), lam('#222'), lam('#3b3d41'), lam('#46484d')], 0, -.56, 10.6);
  const dots = paint(64, 64, (g, w) => { g.fillStyle = '#a9acaf'; g.fillRect(0, 0, w, w); g.fillStyle = '#777b80';
    for (let y = 8; y < 64; y += 16) for (let x = 8; x < 64; x += 16) { g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fill(); } }, [200, 1.2]);
  const flatOn = (w, d, mat, y, z) => { plane(scene, w, d, mat, 0, y, z).rotation.x = -Math.PI / 2; };
  flatOn(LEN, .12, lam('#e9e9e4'), .004, 1.68);
  flatOn(LEN, .2, lam('#f0c000', { emissive: '#3a2e00' }), .004, 2.14);
  flatOn(LEN, .46, lam('#ffffff', { map: dots }), .004, 2.55);
  flatOn(LEN, 4.8, lam('#2a2826', { map: paint(256, 256, speckle('#55504a'), [40, 3]) }), -1.1, -.8);
  [-.72, .72].forEach(z => box(scene, LEN, .14, .09, std('#8c8f93', .3, .85, { envMap }), 0, -.98, z));
  const sleeper = new THREE.InstancedMesh(new THREE.BoxGeometry(.28, .08, 2.3), lam('#3a2f27'), 120);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 120; i++) sleeper.setMatrixAt(i, m4.makeTranslation(-41.6 + i * .7, -1.08, 0));
  scene.add(sleeper);

  const gap = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: paint(512, 200, g => {
    g.fillStyle = '#f0c000'; g.font = '900 62px Overpass, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.setTransform(1, 0, 0, 2.6, 0, 0); g.fillText('MIND THE GAP', 256, 40, 500);
  }) });
  [-16.2, 0, 16.2].forEach(c => [-2.5, 2.5].forEach(d => { plane(scene, 2.3, .9, gap, c + d, .008, 3.75).rotation.x = -Math.PI / 2; }));

  /* ---------- end walls with tunnel mouths ---------- */
  const brick = paint(512, 512, (g, w, h) => {
    g.fillStyle = '#8f8a84'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 16; r++) for (let c = -1; c < 6; c++) { g.fillStyle = `hsl(32 12% ${66 + rnd() * 16}%)`; g.fillRect(c * 96 + (r % 2) * 48 + 3, r * 32 + 3, 90, 26); }
  }, [.42, .42]);
  [-LEN / 2, LEN / 2].forEach(x => {
    // shape is drawn in (-z, y) for the left wall
    const s = x < 0 ? 1 : -1, P = (z, y) => [-s * z, y];
    const shape = new THREE.Shape();
    shape.moveTo(...P(-3.3, -1.1)); shape.lineTo(...P(7.3, -1.1)); shape.lineTo(...P(7.3, 6)); shape.lineTo(...P(-3.3, 6));
    const hole = new THREE.Path();
    hole.moveTo(...P(-1.8, -1.1)); hole.lineTo(...P(-1.8, 2.3));
    hole.bezierCurveTo(...P(-1.8, 4.5), ...P(1.8, 4.5), ...P(1.8, 2.3)); hole.lineTo(...P(1.8, -1.1));
    shape.holes.push(hole);
    add(scene, new THREE.ShapeGeometry(shape, 24), lam('#ffffff', { map: brick }), x, 0, 0).rotation.y = s * Math.PI / 2;
  });

  /* ---------- far wall: name signs and framed town photos ---------- */
  const nameSign = paint(1024, 224, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    g.fillStyle = BLUE; g.fillRect(14, 14, w - 28, h - 28);
    g.fillStyle = '#fff'; g.font = '800 92px Overpass, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('King Edward Square', w / 2, h / 2 + 6, w - 70);
  });
  const signMat = new THREE.MeshBasicMaterial({ map: nameSign, color: '#e8e8e8' });
  [-24.3, -8.1, 8.1, 24.3].forEach(x => plane(scene, 4.6, 1, signMat, x, 1.95, -2.5));
  const loader = new THREE.TextureLoader();
  [['img/street.jpg', -16.2], ['img/hall.jpg', 0], ['img/street.jpg', 16.2], ['img/hall.jpg', 32.4]].forEach(([src, x]) => {
    box(scene, 4.3, 2.15, .06, lam('#16171a'), x, 1.6, -2.54);
    const mat = new THREE.MeshBasicMaterial({ color: '#777' });
    plane(scene, 4.1, 1.95, mat, x, 1.6, -2.5);
    loader.load(src, t => {
      t.colorSpace = THREE.SRGBColorSpace;
      const a = t.image.width / t.image.height, b = 4.1 / 1.95;
      if (a > b) { t.repeat.x = b / a; t.offset.x = (1 - b / a) / 2; } else { t.repeat.y = a / b; t.offset.y = (1 - a / b) / 2; }
      mat.map = t; mat.color.set('#fff'); mat.needsUpdate = true; dirty = true; requestAnimationFrame(() => dirty && frame());
    });
  });

  /* ---------- benches ---------- */
  const benches = new THREE.Group(); scene.add(benches);
  const wood = lam('#8a5a32'), iron = lam('#222428');
  [-27, -13, -1, 9].forEach(x => {
    for (let i = 0; i < 3; i++) box(benches, 2.4, .07, .18, wood, x, .48, 5.95 + i * .21);
    for (let i = 0; i < 3; i++) box(benches, 2.4, .13, .05, wood, x, .72 + i * .18, 6.55);
    [-1.05, 0, 1.05].forEach(dx => { box(benches, .07, .48, .6, iron, x + dx, .24, 6.15); box(benches, .07, .7, .06, iron, x + dx, .8, 6.6); });
  });

  /* ---------- dot matrix indicator ---------- */
  const boardCanvas = document.createElement('canvas'); boardCanvas.width = 768; boardCanvas.height = 192;
  const boardTex = new THREE.CanvasTexture(boardCanvas); boardTex.colorSpace = THREE.SRGBColorSpace;
  let boardText = '';
  function board(a, b) {
    if (a + b === boardText) return; boardText = a + b;
    const g = boardCanvas.getContext('2d');
    g.fillStyle = '#08090a'; g.fillRect(0, 0, 768, 192);
    g.fillStyle = '#ffb21c'; g.font = '800 60px Doto, monospace'; g.textBaseline = 'middle'; g.textAlign = 'center';
    g.fillText(a, 384, 60, 730); g.fillText(b, 384, 136, 730);
    boardTex.needsUpdate = true; dirty = true;
  }
  const indicator = new THREE.Group(); indicator.position.set(6, 3.55, 3.6); indicator.rotation.y = Math.PI / 2; scene.add(indicator);
  box(indicator, 3.2, .9, .2, lam('#1b1d21'), 0, 0, 0);
  plane(indicator, 3, .74, new THREE.MeshBasicMaterial({ map: boardTex, toneMapped: false }), 0, 0, .11);
  [-1.2, 1.2].forEach(x => box(indicator, .05, 1.6, .05, iron, x, 1.2, 0));

  /* ---------- the train ---------- */
  const train = new THREE.Group(); scene.add(train);

  // paint reflects long strip lights, which is what makes a bodyshell read as gloss
  const studio = new THREE.Scene();
  studio.background = new THREE.Color('#2b2e34');
  [[0, 9, 1, 60, .3, 5], [0, 4.6, 12, 60, 1.5, .3], [0, 1.4, 12, 60, .45, .3], [0, -4, 9, 60, 3, .3],
   [0, 4.6, -12, 60, 1.5, .3], [14, 3, 4, .3, 5, 3], [-14, 3, 4, .3, 5, 3]].forEach(([x, y, z, w, h, d]) =>
    box(studio, w, h, d, glow(y < 0 ? '#6c675f' : '#ffffff'), x, y, z));
  const gloss = pmrem.fromScene(studio, .02).texture;

  const M = (color, rough, metal, extra) => std(color, rough, metal, { envMap: gloss, envMapIntensity: .5, clippingPlanes: clip, ...extra });
  const P = (color, extra) => new THREE.MeshPhysicalMaterial({ color, roughness: .42, metalness: .08, clearcoat: 1, clearcoatRoughness: .1,
    envMap: gloss, envMapIntensity: .62, clippingPlanes: clip, ...extra });
  const white = P('#e9ebee', { vertexColors: true }), red = P('#bd1a12', { vertexColors: true }), blue = P('#141f7a', { vertexColors: true }),
    cabRed = P('#bd1a12'), black = M('#0c0d10', .35, .2), rubber = M('#15161a', .85, 0), seam = M('#8b9097', .6, .2),
    roofPaint = M('#9da2a9', .55, .35), under = M('#1d1f24', .65, .5), chassis = M('#34373d', .5, .7), steel = M('#9a9ea5', .28, .9),
    rail = M('#e9b200', .32, .35), seat = M('#27337f', .95, 0), seatTrim = M('#b3261e', .9, 0), floor = M('#4c4f55', .7, .1),
    lining = M('#e4e0d4', .65, 0, { emissive: '#4e4a40' }), tread = M('#b8bcc2', .4, .8);
  const glass = M('#22384a', .03, .7, { transparent: true, opacity: .24, depthWrite: false, envMapIntensity: 1.5 });
  const screen = M('#0a1118', .03, .85, { envMapIntensity: 1.3 });
  const basic = (color, extra) => new THREE.MeshBasicMaterial({ color, clippingPlanes: clip, toneMapped: false, ...extra });
  const lamp = basic('#fff3d2'), tail = basic('#ff2a18'), green = basic('#3ee07a'), amber = basic('#ffb21c');

  /* the tube-shaped profile: sides tuck in towards the roof and a little at the sill */
  const off = y => (y > 1.72 ? .21 * ((y - 1.72) / .84) ** 2 : 0) + (y < .3 ? .05 * ((.3 - y) / .3) ** 2 : 0);
  const slope = y => (y > 1.72 ? .42 * (y - 1.72) / .7056 : 0) - (y < .3 ? .1 * (.3 - y) / .09 : 0);

  // split triangles until no edge is taller than STEP, then curve them
  function bend(source, lift, side, move = [0, 0, 0]) {
    const STEP = .1, src = source.index ? source.toNonIndexed() : source.clone();
    const p = src.attributes.position, n = src.attributes.normal, P3 = [], N3 = [], C3 = [];
    const split = (t, nn) => {
      let k = -1, tall = STEP;
      for (let i = 0; i < 3; i++) { const h = Math.abs(t[i][1] - t[(i + 1) % 3][1]); if (h > tall) { tall = h; k = i; } }
      if (k < 0) {
        t.forEach(([x, y, z]) => {
          const h = y + move[1] + lift;
          P3.push(x + move[0], y + move[1], z + move[2] - side * off(h));
          if (Math.abs(nn[2]) > .9) { const s = slope(h), f = Math.sign(nn[2]), l = Math.hypot(1, s); N3.push(0, s * side * f / l, f / l); }
          else N3.push(...nn);
          const shade = .8 + .2 * Math.min(1, Math.max(0, h / 1.25)); C3.push(shade, shade, shade);
        });
        return;
      }
      const a = t[k], b = t[(k + 1) % 3], c = t[(k + 2) % 3], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
      split([a, m, c], nn); split([m, b, c], nn);
    };
    for (let i = 0; i < p.count; i += 3) split([0, 1, 2].map(j => [p.getX(i + j), p.getY(i + j), p.getZ(i + j)]), [n.getX(i), n.getY(i), n.getZ(i)]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N3, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C3, 3));
    if (src.attributes.uv) {
      // textured panels are plain rectangles, so their uv follows from the new position
      src.computeBoundingBox(); const { min, max } = src.boundingBox, uv = [];
      for (let i = 0; i < P3.length; i += 3) uv.push((P3[i] - move[0] - min.x) / (max.x - min.x), (P3[i + 1] - move[1] - min.y) / (max.y - min.y));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    }
    return g;
  }

  const rectPath = (path, x, y, w, h, r = .12) => {
    path.moveTo(x + r, y); path.lineTo(x + w - r, y); path.quadraticCurveTo(x + w, y, x + w, y + r);
    path.lineTo(x + w, y + h - r); path.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    path.lineTo(x + r, y + h); path.quadraticCurveTo(x, y + h, x, y + h - r);
    path.lineTo(x, y + r); path.quadraticCurveTo(x, y, x + r, y);
    return path;
  };
  const rect = (x, y, w, h, r) => rectPath(new THREE.Shape(), x, y, w, h, r);
  const ring = (x, y, w, h, r, edge) => { const s = rect(x, y, w, h, r); s.holes.push(rectPath(new THREE.Path(), x + edge, y + edge, w - 2 * edge, h - 2 * edge, Math.max(.01, r - edge))); return s; };
  const extrude = (shape, depth) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 8 });
  const slab = (x, y, w, h, d = .008, r = .004) => extrude(rect(x, y, w, h, r), d);

  const DOORS = [-4.3, 4.3], WINDOWS = [[-7.3, 1.6], [-2.95, 2.85], [.1, 2.85], [5.7, 1.6]], WY = 1.28, WH = 1.04;

  const sideShape = new THREE.Shape();
  sideShape.moveTo(-7.75, 0); sideShape.lineTo(7.75, 0); sideShape.lineTo(7.75, 2.56); sideShape.lineTo(-7.75, 2.56);
  DOORS.forEach(x => sideShape.holes.push(rectPath(new THREE.Path(), x - .95, .04, 1.9, 2.4, .1)));
  WINDOWS.forEach(([x, w]) => sideShape.holes.push(rectPath(new THREE.Path(), x, WY, w, WH, .2)));
  const sideBase = extrude(sideShape, .07);

  // every part of one side of a carriage, curved once and shared between cars
  const sideParts = side => {
    const z = side > 0 ? 1.3 : -1.37, face = side > 0 ? 1.37 : -1.378, out = [];
    const put = (geo, mat, dz = face, lift = 0) => out.push([bend(geo, lift, side, [0, 0, dz]), mat]);
    put(sideBase, white, z);
    WINDOWS.forEach(([x, w]) => {
      put(extrude(ring(x - .075, WY - .075, w + .15, WH + .15, .27, .11), .014), rubber, side > 0 ? 1.366 : -1.38);
      put(extrude(ring(x + .03, WY + .03, w - .06, WH - .06, .18, .018), .012), steel, side > 0 ? 1.362 : -1.374);
      put(slab(x + .02, WY + .02, w - .04, WH - .04, .006, .18), glass, side > 0 ? 1.325 : -1.335);
      put(slab(x + .05, WY + WH * .72, w - .1, .028), steel, side > 0 ? 1.334 : -1.345);
    });
    [[-7.75, -5.27], [-3.33, 3.33], [5.27, 7.75]].forEach(([a, b]) => {
      put(slab(a, 0, b - a, .34), blue);
      put(slab(a, .34, b - a, .025), steel);
      put(slab(a, 2.43, b - a, .07), red);
      put(slab(a, 2.415, b - a, .012), seam);
    });
    [-7.55, -5.45, -3.15, 3.14, 5.44, 7.54].forEach(x => put(slab(x, .37, .012, 2.04), seam));
    DOORS.forEach(x => {
      put(extrude(ring(x - 1.02, .02, 2.04, 2.47, .14, .072), .02), side > 0 ? steel : seam, side > 0 ? 1.368 : -1.386);
      put(slab(x - .95, 2.5, 1.9, .03), rubber);
    });
    return out;
  };
  const near = sideParts(1), far = sideParts(-1);

  // door leaves, one set per handing so both faces follow the curve
  const leafParts = (side, hand) => {
    const s = new THREE.Shape(); s.moveTo(-.472, 0); s.lineTo(.472, 0); s.lineTo(.472, 2.38); s.lineTo(-.472, 2.38);
    s.holes.push(rectPath(new THREE.Path(), -.31, 1.02, .62, 1.18, .22));
    const out = [], put = (geo, mat, dz) => out.push([bend(geo, .04, side, [0, 0, dz]), mat]);
    const front = d => side > 0 ? .045 + d : -.012 - d;
    put(extrude(s, .045), red, 0);
    put(extrude(ring(-.355, .975, .71, 1.27, .26, .065), .012), rubber, front(0));
    put(slab(-.3, 1.03, .6, 1.16, .005, .2), glass, side > 0 ? .02 : .025);
    put(slab(-hand * .472 - .016, 0, .032, 2.38), rubber, front(.002));
    put(slab(-.45, .02, .9, .16), steel, front(0));
    return out;
  };
  const leaves = {};
  [1, -1].forEach(side => [-1, 1].forEach(hand => { leaves[side + ':' + hand] = leafParts(side, hand); }));

  const profile = (s, half = 1.37) => {
    s.moveTo(-half + off(0), 0); s.lineTo(half - off(0), 0);
    for (let i = 1; i <= 24; i++) { const y = 2.56 * i / 24; s.lineTo(half - off(y), y); }
    const w = half - off(2.56);
    s.bezierCurveTo(w - .22, 3.0, w - .5, 3.38, 0, 3.38);
    s.bezierCurveTo(-w + .5, 3.38, -w + .22, 3.0, -w, 2.56);
    for (let i = 23; i >= 0; i--) { const y = 2.56 * i / 24; s.lineTo(-half + off(y), y); }
    return s;
  };
  const endGeo = extrude(profile(new THREE.Shape()), .09);
  const roofShape = new THREE.Shape();
  { const w = 1.37 - off(2.56);
    roofShape.moveTo(-w, 2.53); roofShape.lineTo(-w, 2.56);
    roofShape.bezierCurveTo(-w + .22, 3.0, -w + .5, 3.38, 0, 3.38); roofShape.bezierCurveTo(w - .5, 3.38, w - .22, 3.0, w, 2.56); roofShape.lineTo(w, 2.53);
    roofShape.lineTo(w - .08, 2.53); roofShape.bezierCurveTo(w - .3, 2.95, w - .55, 3.26, 0, 3.26); roofShape.bezierCurveTo(-w + .55, 3.26, -w + .3, 2.95, -w + .08, 2.53); }
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 15.5, bevelEnabled: false, curveSegments: 24 });

  const decal = (w, h, draw, pw = 256) => basic('#ffffff', { map: paint(pw, Math.round(pw * h / w), draw), transparent: true });
  const label = (text, size, colour = '#2a2e36') => (g, w, h) => {
    g.fillStyle = colour; g.font = `800 ${size}px Overpass, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + size * .08, w);
  };
  function vinyl(car) {
    return basic('#e6e6e6', { map: paint(2048, 272, (g, w, h) => {
        g.fillStyle = car.colour; g.fillRect(0, 0, w, h);
        g.strokeStyle = '#ffffffd0'; g.lineWidth = 7; g.strokeRect(18, 18, w - 36, h - 36);
        g.fillStyle = '#fff'; g.font = '800 164px Overpass, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(car.name, w / 2, h / 2 + 14, w - 130);
      }) });
  }
  const soft = (stops, vertical = true) => paint(64, 64, (g, w, h) => {
    const gr = vertical ? g.createLinearGradient(0, 0, 0, h) : g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    stops.forEach(([at, c]) => gr.addColorStop(at, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  const shade = (w, d, tex, x, y, z, parent) => {
    const m = plane(parent, w, d, basic('#ffffff', { map: tex, transparent: true, depthWrite: false }), x, y, z);
    m.rotation.x = -Math.PI / 2; return m;
  };
  const underShadow = soft([[0, '#00000000'], [.5, '#000000e0'], [1, '#00000000']]);
  const edgeShadow = soft([[0, '#00000090'], [1, '#00000000']]);
  const spillMat = basic('#ffffff', { map: soft([[0, '#ffe9b877'], [1, '#ffe9b800']]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
  const halo = new THREE.SpriteMaterial({ map: soft([[0, '#fff2ccff'], [.25, '#ffe9b866'], [1, '#ffe9b800']], false), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });

  const doors = [], pickable = [], wheels = [], halos = [];
  const cyl = (parent, r, len, mat, x, y, z, seg = 24) => add(parent, new THREE.CylinderGeometry(r, r, len, seg), mat, x, y, z);

  function bogie(g, x) {
    [-.86, .86].forEach(z => {
      box(g, 2.9, .13, .12, chassis, x, -.47, z);
      box(g, .5, .22, .14, chassis, x, -.4, z);
      [-.17, .17].forEach(dx => cyl(g, .09, .24, steel, x + dx, -.28, z * 1.06, 12));
      [-1, 1].forEach(d => {
        box(g, .3, .24, .16, under, x + d * .98, -.6, z * 1.1);
        const w = new THREE.Group(); w.position.set(x + d * .98, -.58, z * .84); g.add(w); wheels.push(w);
        cyl(w, .37, .12, chassis, 0, 0, 0, 32).rotation.x = Math.PI / 2;
        cyl(w, .3, .135, steel, 0, 0, 0, 32).rotation.x = Math.PI / 2;
        cyl(w, .25, .15, under, 0, 0, 0, 32).rotation.x = Math.PI / 2;
        for (let k = 0; k < 5; k++) box(w, .05, .24, .165, chassis, Math.sin(k * 1.257) * .12, Math.cos(k * 1.257) * .12, 0).rotation.z = -k * 1.257;
        cyl(w, .07, .2, steel, 0, 0, 0, 16).rotation.x = Math.PI / 2;
      });
    });
    box(g, .4, .16, 1.8, under, x, -.45, 0);
  }

  CARS.forEach((car, index) => {
    const g = new THREE.Group(); g.position.x = car.x; train.add(g);
    [...near, ...far].forEach(([geo, mat]) => add(g, geo, mat));
    add(g, roofGeo, roofPaint, -7.75, 0, 0).rotation.y = Math.PI / 2;
    [-7, -4.6, -2.2, .2, 2.6, 5].forEach(x => { box(g, 1.5, .04, .9, roofPaint, x + 1, 3.375, 0); for (let i = 0; i < 6; i++) box(g, .06, .012, .76, chassis, x + .5 + i * .2, 3.398, 0); });
    [-7.75, 7.66].forEach(x => add(g, endGeo, roofPaint, x, 0, 0).rotation.y = Math.PI / 2);
    plane(g, 6.36, .86, vinyl(car), 0, .8, 1.386);
    plane(g, .5, .16, decal(.5, .16, label(`${51001 + index}`, 56)), -6.5, .75, 1.383);
    plane(g, .5, .16, decal(.5, .16, label(`${51001 + index}`, 56)), 6.5, .75, 1.383);

    // underframe
    box(g, 15.4, .16, 2.56, under, 0, -.08, 0);
    [[-2.3, 1.7], [-.35, 1.9], [1.95, 2.3]].forEach(([x, w]) => {
      box(g, w, .42, 2.2, under, x, -.39, 0); box(g, w - .2, .3, .03, chassis, x, -.39, 1.11);
      for (let i = 1; i < 6; i++) box(g, .018, .26, .04, under, x - w / 2 + i * w / 6, -.39, 1.115);
    });
    cyl(g, .17, 1.4, chassis, 3.7, -.36, .9).rotation.z = Math.PI / 2;
    bogie(g, -5.5); bogie(g, 5.5);

    // saloon
    box(g, 15.3, .04, 2.5, floor, 0, .03, 0);
    box(g, 15.3, .05, 1.9, lining, 0, 2.68, 0);
    [-.6, .6].forEach(z => box(g, 14.6, .025, .2, lamp, 0, 2.645, z));
    // the far wall of the saloon stops at each doorway, so the doors opposite show
    [[-7.65, -5.25], [-3.35, 3.35], [5.25, 7.65]].forEach(([a, b]) => box(g, b - a, 1.22, .02, lining, (a + b) / 2, .66, -1.28));
    for (let i = 0; i < 6; i++) plane(g, 1.3, .2, basic(['#1a2480', '#9e1c17', '#00647c', '#372b86'][i % 4]), -6 + i * 2.4, 2.47, -1.14);
    [[-6.4, 1.9], [0, 6.2], [6.4, 1.9]].forEach(([x, w]) => [-.95, .95].forEach(z => {
      const s = Math.sign(z), n = Math.round(w / .62);
      box(g, w, .34, .5, under, x, .22, z);
      for (let i = 0; i < n; i++) {
        const sx = x - w / 2 + (i + .5) * w / n;
        box(g, w / n - .05, .14, .48, seat, sx, .47, z); box(g, w / n - .08, .6, .12, seat, sx, .86, z + s * .2);
        box(g, w / n - .2, .1, .125, seatTrim, sx, 1.08, z + s * .2);
      }
      for (let i = 0; i <= n; i++) box(g, .05, .08, .46, rubber, x - w / 2 + i * w / n, .66, z);
    }));
    DOORS.forEach(x => [-1.05, 1.05].forEach(d => {
      cyl(g, .025, 2.62, rail, x + d, 1.34, .9, 10); cyl(g, .025, 2.62, rail, x + d, 1.34, -.9, 10);
      box(g, .04, 1.05, .5, glass, x + d, 1.1, .98);
    }));
    [-2.1, 0, 2.1].forEach(x => cyl(g, .025, 2.62, rail, x, 1.34, 0, 10));
    [-.55, .55].forEach(z => cyl(g, .02, 14.8, rail, 0, 2.28, z, 8).rotation.z = Math.PI / 2);

    // doorways: step plate, open button, sliding leaves
    DOORS.forEach(x => {
      box(g, 1.9, .03, .16, tread, x, .035, 1.3);
      const spill = shade(1.9, 1.5, spillMat.map, x, .012, 2.4, g); spill.material = spillMat;
      [-1, 1].forEach(hand => [1, -1].forEach(side => {
        const leaf = new THREE.Group(); leaf.position.set(x + hand * .475, .04, side > 0 ? 1.385 : -1.43); g.add(leaf);
        leaves[side + ':' + hand].forEach(([geo, mat]) => add(leaf, geo, mat));
        if (side > 0) doors.push({ leaf, home: leaf.position.x, side: hand });
      }));
      const sx = x + (x < 0 ? 1.14 : -1.14);
      box(g, .13, .2, .03, rubber, sx, 1.18, 1.39);
      add(g, new THREE.RingGeometry(.026, .044, 20), green, sx, 1.19, 1.41);
    });

    shade(16.2, 3.6, underShadow, 0, -1.085, 0, g);
    shade(16.2, .65, edgeShadow, 0, .0062, 1.93, g);
    const hit = box(g, 15.5, 3.3, .1, new THREE.MeshBasicMaterial({ visible: false }), 0, 1.6, 1.45);
    hit.userData.id = car.id; pickable.push(hit);

    if (index < CARS.length - 1) {
      // concertina gangway
      for (let i = 0; i < 6; i++) {
        const s = i % 2 ? .93 : 1;
        box(train, .11, 2.55 * s, 2 * s, rubber, car.x - 7.82 - i * .112, 1.32, 0);
      }
      box(train, .7, .12, .5, chassis, car.x - 8.1, -.22, 0);
    }
  });

  /* driving cabs at both ends */
  const destination = basic('#ffffff', { map: paint(768, 128, (g, w, h) => {
    g.fillStyle = '#050607'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffb21c'; g.font = '800 76px Doto, monospace';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('King Edward Sq', w / 2, h / 2 + 2, w - 30);
  }) });
  const badge = decal(1, .2, (g, w, h) => { g.fillStyle = '#fff'; g.font = '800 40px Overpass, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('OCTOPUS GROUP', w / 2, h / 2 + 3, w); }, 384);
  [[CARS[0].x + 7.75, 1], [CARS[CARS.length - 1].x - 7.75, -1]].forEach(([x, s]) => {
    const cab = new THREE.Group(); cab.position.x = x; cab.rotation.y = s * Math.PI / 2; train.add(cab);
    const nose = new THREE.ExtrudeGeometry(profile(new THREE.Shape(), 1.375), { depth: .12, bevelEnabled: true, bevelSize: .035, bevelThickness: .09, bevelSegments: 5, curveSegments: 20 });
    add(cab, nose, cabRed, 0, 0, .02);
    const on = (geo, mat, z, px = 0, py = 0) => add(cab, geo, mat, px, py, z);
    // black windscreen surround with two screens and the centre door
    on(extrude(rect(-1.07, 1.06, 2.14, 1.6, .3), .02), black, .225);
    [-.695, .695].forEach(c => { on(extrude(rect(-.3, 1.18, .6, 1.12, .16), .008), screen, .247, c); on(new THREE.BoxGeometry(.022, .5, .02), steel, .266, c - .12, 1.42); cab.children.at(-1).rotation.z = -.7; });
    on(extrude(ring(-.34, .2, .68, 2.3, .1, .022), .02), seam, .23);
    on(extrude(rect(-.23, 1.2, .46, 1.08, .14), .008), screen, .25);
    on(new THREE.BoxGeometry(.04, .14, .05), steel, .26, .24, .9);
    on(new THREE.PlaneGeometry(1.5, .25), destination, .25, 0, 2.47);
    on(new THREE.PlaneGeometry(.66, .132), badge, .241, -.69, .93);
    // lamp clusters
    [-.82, .82].forEach(c => {
      on(extrude(rect(-.27, .42, .54, .24, .11), .03), black, .22, c);
      [-.11, .11].forEach((d, i) => on(new THREE.CircleGeometry(.075, 24), s > 0 ? lamp : tail, .256, c + d * Math.sign(c), .54));
      if (s > 0) { const h = new THREE.Sprite(halo); h.scale.set(1.25, 1.25, 1); h.position.set(c + .11 * Math.sign(c), .54, .34); cab.add(h); halos.push(h); }
    });
    on(new THREE.BoxGeometry(2.5, .2, .24), black, .12, 0, -.06);
    on(new THREE.BoxGeometry(.34, .14, .42), chassis, .3, 0, -.2);
    [-.95, .95].forEach(c => cyl(cab, .075, .26, steel, c, -.06, .32, 16).rotation.x = Math.PI / 2);
    [-1.2, 1.2].forEach(c => cyl(cab, .018, 1.15, rail, c, 1.62, .24, 8));
  });
  const headlight = new THREE.PointLight('#fff1d0', 0, 22, 1.4); scene.add(headlight);

  /* ---------- camera and timeline ---------- */
  let W = 1, H = 1, progress = 0;
  const pos = new THREE.Vector3(), look = new THREE.Vector3();
  function resize() {
    W = canvas.clientWidth || 1; H = canvas.clientHeight || 1;
    renderer.setSize(W, H, false); camera.aspect = W / H; dirty = true;
  }
  const turn0 = p => inOut(span(p, .27, .42));
  /* The camera stays put and the train does the moving: doors close, it pulls
     forward one carriage, brakes, and the doors open again. Time-based, so it
     runs at train speed however fast the page is scrolled. */
  let stop = 0, offset = -CARS[0].x, speed = 0, doorState = 1, ticking = 0, then = 0;
  const goal = () => -CARS[stop].x;
  const settled = () => Math.abs(goal() - offset) < .02 && Math.abs(speed) < .08;
  function step(now) {
    const dt = Math.min(.05, (now - then) / 1000 || .016); then = now;
    if (!settled()) {
      doorState = Math.max(0, doorState - dt / .32);
      if (doorState === 0 || Math.abs(speed) > .01) {
        const w = 4.2, n = 4, h = dt / n;
        for (let i = 0; i < n; i++) { speed += (w * w * (goal() - offset) - 2 * w * speed) * h; offset += speed * h; }
      }
    } else {
      offset = goal(); speed = 0;
      doorState = Math.min(1, doorState + dt / .5);
    }
    onRide?.(offset / 16.2 + 1);
    frame();
    ticking = !settled() || doorState < 1 ? requestAnimationFrame(step) : 0;
  }
  function run() { if (!ticking) { then = performance.now(); ticking = requestAnimationFrame(step); } }

  function frame() {
    const p = progress, tall = camera.aspect < 1;
    const arrive = outQuart(span(p, .05, .3)), leave = span(p, .9, 1) ** 2.2;
    train.position.x = offset * arrive - 100 * (1 - arrive) + 100 * leave;
    const open = inOut(doorState) * inOut(span(p, .36, .42)) * (1 - inOut(span(p, .875, .9)));
    doors.forEach(d => {
      d.leaf.position.z = 1.385 - .15 * Math.min(1, open * 4);
      d.leaf.position.x = d.home + d.side * .9 * inOut(span(open, .25, 1));
    });
    spillMat.opacity = open;
    wheels.forEach(w => { w.rotation.z = -train.position.x / .37; });
    halos.forEach(h => { h.material.opacity = 1 - turn0(p) * .75; });
    const nose = train.position.x + CARS[0].x + 9;
    headlight.position.set(Math.max(-41, nose), .8, .2);
    headlight.intensity = 28 * span(p, .05, .1) * (1 - span(p, .26, .32));

    const fov = tall ? 66 : 42;
    const tan = Math.tan(fov * Math.PI / 360);
    const width = tall ? 7.4 : Math.max(15.2, 8 * camera.aspect);
    const yaw = tall ? .2 : .3;
    const dist = 1.38 + width / 2 / (tan * camera.aspect);
    const x = 0;
    const turn = inOut(span(p, .27, .42));
    pos.set(23, 2.05, 4.9).lerp(new THREE.Vector3(x + Math.sin(yaw) * (dist - 1.38), tall ? 2.1 : 2.25, 1.38 + Math.cos(yaw) * (dist - 1.38)), turn);
    look.set(-12, tall ? 1.3 : 1, .6).lerp(new THREE.Vector3(x, tall ? .7 : .8, 1), turn);
    camera.position.copy(pos); camera.lookAt(look);
    camera.fov = (tall ? 74 : 52) + (fov - (tall ? 74 : 52)) * turn;
    camera.updateProjectionMatrix();
    scene.fog.near = 30 + turn * 10; scene.fog.far = 95 + turn * 20;
    benches.visible = camera.position.z < 6;
    indicator.visible = turn < .5;
    if (p < .04) board('1  The Group line   2 min', 'King Edward Square');
    else if (p < .28) board('Train approaching', 'Stand behind the yellow line');
    else board('This is the Group line', 'Mind the doors');
    renderer.render(scene, camera);
    dirty = false;
  }

  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  function pick(e) {
    const r = canvas.getBoundingClientRect();
    ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ptr, camera);
    return progress > .4 && progress < .86 ? ray.intersectObjects(pickable)[0]?.object.userData.id : undefined;
  }
  canvas.addEventListener('click', e => { const id = pick(e); if (id) onPick(id); });
  canvas.addEventListener('pointermove', e => { canvas.style.cursor = pick(e) ? 'pointer' : ''; });
  new ResizeObserver(() => { resize(); frame(); }).observe(canvas);
  resize();

  return {
    set(p) { if (p !== progress) { progress = p; dirty = true; } if (dirty) frame(); },
    stop(i) { if (i !== stop) { stop = i; run(); } },
    refresh() { if (dirty) frame(); },
    redraw() { dirty = true; frame(); },
  };
}
