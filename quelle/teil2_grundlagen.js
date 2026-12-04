
// ===================== Grundlagen: Renderer, Licht, Zufall =====================

const param = new URLSearchParams(location.search);
const TEST = param.has("test");
let saat = 1944;
function zufall() { saat = (saat * 1664525 + 1013904223) >>> 0; return saat / 4294967296; }

const canvas = document.getElementById("c");
const renderer = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = !(TEST && param.has("ohneSchatten"));
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// Bedeckter Morgen über dem Kanal: grauer Himmel, Dunst über dem Wasser
const HIMMEL = 0x8e99a1;
const scene = new THREE.Scene();
scene.background = new THREE.Color(HIMMEL);
scene.fog = new THREE.Fog(HIMMEL, 70, 560);
const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.05, 1200);
scene.add(camera);

const himmelLicht = new THREE.HemisphereLight(0xc9d3dc, 0x57503f, 1.35);
scene.add(himmelLicht);
const sonne = new THREE.DirectionalLight(0xfff0dc, 1.5);
sonne.position.set(-120, 160, 140);
sonne.castShadow = true;
sonne.shadow.mapSize.set(TEST ? 1024 : 2048, TEST ? 1024 : 2048);
Object.assign(sonne.shadow.camera, {left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 500});
sonne.shadow.bias = -0.0006; sonne.shadow.normalBias = 0.05;
scene.add(sonne, sonne.target);
const sonnenRichtung = sonne.position.clone().normalize();

// ===================== Texturen aus dem Zeichenbrett =====================

function leinwand(w, h, mal) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  mal(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function flecken(g, w, h, n, farbe, rmax = 14) {
  for (let i = 0; i < n; i++) { g.fillStyle = farbe.replace("A", (0.05 + zufall() * 0.2).toFixed(2)); g.beginPath(); g.arc(zufall() * w, zufall() * h, 1 + zufall() * rmax, 0, 7); g.fill(); }
}
function kachel(farbe, mal, groesse = 256) {
  const t = leinwand(groesse, groesse, (g, w, h) => { g.fillStyle = farbe; g.fillRect(0, 0, w, h); mal(g, w, h); });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const texKorn = kachel("#ffffff", (g, w, h) => { for (let i = 0; i < 9000; i++) { const v = 150 + Math.floor(zufall() * 105); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(zufall() * w, zufall() * h, 1 + zufall() * 2, 1 + zufall() * 2); } });
const texBeton = kachel("#8c8a82", (g, w, h) => { flecken(g, w, h, 260, "rgba(40,40,36,A)", 10); flecken(g, w, h, 60, "rgba(170,165,150,A)", 6); for (let y = 0; y < h; y += 42) { g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(0, y, w, 2); } });
const texSandsack = kachel("#a08f68", (g, w, h) => { for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 * 32; x < w; x += 64) { g.fillStyle = "rgba(60,48,30,.45)"; g.fillRect(x, y, 64, 3); g.fillRect(x, y, 3, 32); } flecken(g, w, h, 160, "rgba(70,60,40,A)", 8); });
const texHolz = kachel("#5d4a33", (g, w, h) => { for (let x = 0; x < w; x += 6) { g.fillStyle = `rgba(0,0,0,${0.05 + zufall() * 0.2})`; g.fillRect(x, 0, 2, h); } });
const texRost = kachel("#5a4434", (g, w, h) => { flecken(g, w, h, 300, "rgba(130,70,30,A)", 9); flecken(g, w, h, 80, "rgba(30,25,20,A)", 12); });

const UVS = new WeakMap();
function weltMat(t, uvS = 2.5, extra = {}) { const m = new THREE.MeshLambertMaterial({map: t, ...extra}); UVS.set(m, uvS); return m; }
const M = {
  beton: weltMat(texBeton, 3),
  sandsack: weltMat(texSandsack, 1.6),
  holz: weltMat(texHolz, 1.5),
  rost: weltMat(texRost, 1.5),
  stahl: new THREE.MeshLambertMaterial({color: 0x3c3f3c}),
  dunkel: new THREE.MeshLambertMaterial({color: 0x141414}),
  boot: new THREE.MeshLambertMaterial({color: 0x56645c}),
  bootInnen: new THREE.MeshLambertMaterial({color: 0x48544d}),
  // Bootsboden aus Sperrholz, nass und abgetreten: heller als die Stiefel
  bootBoden: new THREE.MeshLambertMaterial({color: 0x7a7262}),
  draht: new THREE.MeshLambertMaterial({color: 0x3a3631}),
  schild: new THREE.MeshLambertMaterial({color: 0xd8cfb0}),
  unsichtbar: new THREE.MeshBasicMaterial({visible: false})
};

// Texturkoordinaten aus der Lage, damit Beton und Sandsäcke überall gleich groß sind
function weltUV(geo, s) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i));
    if (ny > 0.5) uv.setXY(i, p.getX(i) / s, p.getZ(i) / s);
    else if (nx > 0.5) uv.setXY(i, p.getZ(i) / s, p.getY(i) / s);
    else uv.setXY(i, p.getX(i) / s, p.getY(i) / s);
  }
}

// ===================== Gelände: Meer, Strand, Kiesdamm, Grasstreifen, Steilhang =====================

// Abflachungen für Bunker und MG-Nest
const FLACH = [];
function hRoh(x, z) {
  let h;
  if (z > 40) h = -(z - 40) * 0.035;
  else if (z > -54) h = (40 - z) * 0.0095;
  else if (z > -64) { const t = (-54 - z) / 10; h = 0.9 + Math.sin(t * Math.PI) * 1.1 + t * 0.4; }
  else if (z > -84) h = 1.3 + (-64 - z) * 0.01;
  else {
    // Steilhang mit einer flacheren Rinne (Draw) bei x = 35
    const rinne = Math.exp(-(((x - 35) / 22) ** 2)), lang = 60 + rinne * 34;
    const t = Math.min(1, (-84 - z) / lang), s = t * t * (3 - 2 * t);
    h = 1.5 + 36 * s * (1 - rinne * 0.22);
    if (t >= 1) h += (-84 - lang - z) * 0.03;
  }
  h += Math.sin(x * 0.11 + z * 0.05) * 0.12 + Math.sin(x * 0.033 - z * 0.07) * (z < -70 ? 0.35 : 0.08);
  return h;
}
// Laufgräben: Hauptgraben oben an der Hangkante mit Schützenauftritt zur See hin, dazu Verbindungsgräben im Zickzack
const GRABEN_Z = -149, GRAEBEN = [];
// Wasserstand über dem Stand bei der Landung (Flut); die Wasserfläche wird mit angehoben
let PEGEL = 0, wasserFlaeche = null;
// Wasser steht nur, wo der Strand selbst (ohne Trichter) unter dem Wasserspiegel liegt; ein Trichter im trockenen Sand bleibt trocken
const wasserPegel = {value: 0};
const pegelBei = (x, z) => hRoh(x, z) > PEGEL + 0.05 ? -99 : PEGEL;
// Durchgänge in langen Hindernissen (Lücken in den Wallhecken); quer = Richtung, in der man hindurchgeht
const DURCHGAENGE = [];
function grabenTiefe(x, z) {
  if (z > -125 || z < -460) return 0;
  let tiefe = 0;

  // Hauptgraben: hinten 1,1 m tief, vorn ein Auftritt (0,35 m), auf dem die Schützen stehen
  if (x > -114 && x < 124) {
    const u = z - GRABEN_Z;
    if (u > -2.6 && u < 2.2) tiefe = u < -2.2 ? 1.1 * (u + 2.6) / 0.4 : u < 0 ? 1.1 : u < 1.6 ? 0.35 : 0.35 * (2.2 - u) / 0.6;
  }
  for (const s of GRAEBEN) {
    if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue;
    const dx = s.bx - s.ax, dz = s.bz - s.az, l2 = dx * dx + dz * dz;
    const k = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / l2));
    const d = Math.hypot(x - s.ax - dx * k, z - s.az - dz * k);
    if (d < s.rand) tiefe = Math.max(tiefe, d < s.voll ? s.tiefe : s.tiefe * (s.rand - d) / (s.rand - s.voll));
  }
  return tiefe;
}
function grabenZug(punkte, voll = 1.1, rand = 1.9, tiefe = 1.1) {
  for (let i = 0; i + 1 < punkte.length; i++) {
    const [ax, az] = punkte[i], [bx, bz] = punkte[i + 1];
    GRAEBEN.push({ax, az, bx, bz, voll, rand, tiefe, x0: Math.min(ax, bx) - rand, x1: Math.max(ax, bx) + rand, z0: Math.min(az, bz) - rand, z1: Math.max(az, bz) + rand});
  }
}

// Granattrichter: Mulde mit aufgeworfenem Rand; ueber ein Raster schnell gefunden
const KRATER = [], kraterRaster = new Map();
const kraterSchluessel = (ix, iz) => ix * 100003 + iz;
function kraterProfil(k, x, z) {
  const u = Math.hypot(x - k.x, z - k.z) / k.r;
  if (u >= 1.5) return 0;
  const rand = k.tiefe * 0.3;
  if (u < 1) return -k.tiefe * (1 - u * u) + rand * u * u;
  const v = 1 - (u - 1) / 0.5;
  return rand * v * v;
}
function hoehe(x, z) {
  let h = hRoh(x, z);
  for (const f of FLACH) {
    const d = Math.hypot(x - f.x, z - f.z);
    if (d < f.r + 4) { const w = d < f.r ? 1 : 1 - (d - f.r) / 4; h = h * (1 - w) + f.h * w; }
  }
  const liste = kraterRaster.get(kraterSchluessel(Math.floor(x / 8), Math.floor(z / 8)));
  if (liste) for (const k of liste) h += kraterProfil(k, x, z);
  return h - grabenTiefe(x, z);
}

// Trichter graben: Hoehe, Netz und Farbe des Gelaendes anpassen (normalen = false spart das Neuberechnen bei vielen auf einmal)
let gelaende = null;
function graebeKrater(x, z, r, tiefe, normalen = true) {
  const k = {x, z, r, tiefe};
  KRATER.push(k);
  const aussen = r * 1.5;
  for (let ix = Math.floor((x - aussen) / 8); ix <= Math.floor((x + aussen) / 8); ix++) for (let iz = Math.floor((z - aussen) / 8); iz <= Math.floor((z + aussen) / 8); iz++) {
    const s = kraterSchluessel(ix, iz);
    if (!kraterRaster.has(s)) kraterRaster.set(s, []);
    kraterRaster.get(s).push(k);
  }
  if (!gelaende) return;

  // Netzpunkte im Umkreis: Raster 2 m, Zeile 0 liegt bei z = -440, Spalte 0 bei x = -180
  const geo = gelaende.geometry, pos = geo.attributes.position, farbe = geo.attributes.color;
  for (let zeile = Math.max(0, Math.floor((z - aussen + 440) / 2)); zeile <= Math.min(380, Math.ceil((z + aussen + 440) / 2)); zeile++) {
    for (let spalte = Math.max(0, Math.floor((x - aussen + 180) / 2)); spalte <= Math.min(180, Math.ceil((x + aussen + 180) / 2)); spalte++) {
      const i = zeile * 181 + spalte, px = pos.getX(i), pz = pos.getZ(i);
      pos.setY(i, hoehe(px, pz));

      // Innen dunkle aufgewuehlte Erde
      const u = Math.hypot(px - x, pz - z) / r;
      if (u < 1.15) { const w = 0.85 * Math.sqrt(1 - u / 1.15); farbe.setXYZ(i, farbe.getX(i) * (1 - w) + 0.26 * w, farbe.getY(i) * (1 - w) + 0.22 * w, farbe.getZ(i) * (1 - w) + 0.17 * w); }
    }
  }
  pos.needsUpdate = true; farbe.needsUpdate = true;
  if (normalen) geo.computeVertexNormals();
}
function flachStelle(x, z, r) { FLACH.push({x, z, r, h: hRoh(x, z)}); return FLACH[FLACH.length - 1].h; }

function baueGelaende() {
  const geo = new THREE.PlaneGeometry(360, 760, 180, 380);
  geo.rotateX(-Math.PI / 2); geo.translate(0, 0, -60);
  const p = geo.attributes.position, farben = [];
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), h = hoehe(x, z);
    p.setY(i, h);

    // Nasser dunkler Sand am Wasser, heller trockener Sand, grauer Kies, grünes Gras, Erde am Hang
    const steil = Math.abs(hoehe(x, z - 1) - hoehe(x, z + 1)) / 2;
    if (z > 30) c.setRGB(0.42, 0.39, 0.31);
    else if (z > -54) c.setRGB(0.66, 0.6, 0.46).lerp(new THREE.Color(0.45, 0.41, 0.32), Math.max(0, (z + 5) / 35));
    else if (z > -64) c.setRGB(0.45, 0.45, 0.43);
    else if (grabenTiefe(x, z) > 0.25) c.setRGB(0.36, 0.3, 0.21);
    else if (steil > 0.45) c.setRGB(0.42, 0.38, 0.27);
    else c.setRGB(0.36, 0.42, 0.24).lerp(new THREE.Color(0.47, 0.45, 0.3), zufall() * 0.3);
    farben.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(farben, 3));
  geo.computeVertexNormals();
  const korn = texKorn.clone(); korn.needsUpdate = true; korn.repeat.set(90, 190);
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({vertexColors: true, map: korn}));
  m.receiveShadow = true; scene.add(m); gelaende = m;
}

// Meer: Wellen im Vertex-Shader, leicht durchsichtig über dem flachen Strand
const wasserZeit = {value: 0};
const wasserBoote = {value: Array.from({length: 6}, () => new THREE.Vector2(9999, 9999))};
function baueWasser() {
  // Reicht bis an den Kiesdamm, damit die Flut den Strand hinaufsteigen kann
  const geo = new THREE.PlaneGeometry(900, 700, 180, 140); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, 290);
  const mat = new THREE.MeshPhongMaterial({color: 0x3c5258, specular: 0x6a7a80, shininess: 40, transparent: true, opacity: 0.86});
  mat.onBeforeCompile = (s) => {
    s.uniforms.zeit = wasserZeit; s.uniforms.boote = wasserBoote; s.uniforms.pegel = wasserPegel;
    s.vertexShader = "uniform float zeit;\nvarying vec3 vWelt;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nfloat see = (1.0 + 3.6 * clamp((position.z - 70.0) / 260.0, 0.0, 1.0)) * clamp((position.z + 20.0) / 60.0, 0.3, 1.0);\nfloat w = (sin(position.z * 0.22 + zeit * 1.6) * 0.18 + sin(position.x * 0.13 + position.z * 0.07 + zeit * 1.1) * 0.12) * see + sin(position.x * 0.5 - zeit * 2.3) * 0.04;\ntransformed.y += w;\nvWelt = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    // Im Rumpf (3,2 x 10,6 m) kein Wasser
    // Auf trockenem Strand (gleiche Formel wie hRoh) kein Wasser, auch nicht in Trichtern
    s.fragmentShader = "uniform vec2 boote[6];\nuniform float pegel;\nvarying vec3 vWelt;\n" + s.fragmentShader.replace("void main() {", "void main() {\nfor (int i = 0; i < 6; i++) { if (abs(vWelt.x - boote[i].x) < 1.55 && abs(vWelt.z - boote[i].y) < 5.25) discard; }\nif (vWelt.z < 40.0) { float hb = vWelt.z > -54.0 ? (40.0 - vWelt.z) * 0.0095 : 0.9 + sin(clamp((-54.0 - vWelt.z) / 10.0, 0.0, 1.0) * 3.14159) * 1.1 + clamp((-54.0 - vWelt.z) / 10.0, 0.0, 1.0) * 0.4; hb += sin(vWelt.x * 0.11 + vWelt.z * 0.05) * 0.12 + sin(vWelt.x * 0.033 - vWelt.z * 0.07) * 0.08; if (hb > pegel + 0.05) discard; }");
  };
  const m = new THREE.Mesh(geo, mat); m.position.y = 0.05; scene.add(m); wasserFlaeche = m;
}
// Raue See am 6. Juni: draußen bis rund 1,5 m Welle, zum Strand hin flacher (gleiche Formel wie im Shader)
// Im flachen Wasser am Strand nur kleine Wellen
const seeGang = (z) => (1 + 3.6 * Math.max(0, Math.min(1, (z - 70) / 260))) * Math.max(0.3, Math.min(1, (z + 20) / 60));
function wellenHoehe(x, z, t) { return PEGEL + 0.05 + (Math.sin(z * 0.22 + t * 1.6) * 0.18 + Math.sin(x * 0.13 + z * 0.07 + t * 1.1) * 0.12) * seeGang(z); }

// ===================== Kollision: Kästen in einem Raster =====================

const KAESTEN = [], RASTER = 8, raster = new Map();
const schluessel = (ix, iz) => ix * 100003 + iz;
function rasterRein(k) {
  for (let ix = Math.floor(k.x0 / RASTER); ix <= Math.floor(k.x1 / RASTER); ix++) for (let iz = Math.floor(k.z0 / RASTER); iz <= Math.floor(k.z1 / RASTER); iz++) {
    const s = schluessel(ix, iz); if (!raster.has(s)) raster.set(s, []); raster.get(s).push(k);
  }
}
function kaestenBei(x, z) { return raster.get(schluessel(Math.floor(x / RASTER), Math.floor(z / RASTER))) || []; }

// Sichtbarer Kasten mit Kollision (achsparallel); durchsichtig = hält auf, verdeckt aber nicht (Draht)
function kasten(x0, x1, y0, y1, z0, z1, mat, opt = {}) {
  let mesh = null;
  if (mat && mat !== M.unsichtbar) {
    const geo = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); geo.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    if (UVS.has(mat)) weltUV(geo, UVS.get(mat));
    mesh = new THREE.Mesh(geo, mat); mesh.castShadow = true; mesh.receiveShadow = true;
    (opt.gruppe || scene).add(mesh);
  }
  if (opt.kollision === false) return {mesh};
  const k = {x0, x1, y0, y1, z0, z1, durchsichtig: !!opt.durchsichtig, aktiv: true, mesh};
  KAESTEN.push(k); rasterRein(k);
  return k;
}
// Nur Kollision für eine fertige Form
function sperre(x0, x1, y0, y1, z0, z1, opt = {}) { return kasten(x0, x1, y0, y1, z0, z1, M.unsichtbar, opt); }

// Freie Sicht zwischen zwei Punkten: Gelände und undurchsichtige Kästen
function frei(ax, ay, az, bx, by, bz, schritt = 1.2) {
  const d = Math.hypot(bx - ax, by - ay, bz - az), n = Math.ceil(d / schritt);
  for (let i = 1; i < n; i++) {
    const t = i / n, x = ax + (bx - ax) * t, y = ay + (by - ay) * t, z = az + (bz - az) * t;
    if (y < hoehe(x, z) - 0.05) return false;
    for (const k of kaestenBei(x, z)) if (k.aktiv && !k.durchsichtig && x > k.x0 && x < k.x1 && z > k.z0 && z < k.z1 && y > k.y0 && y < k.y1) return false;
  }
  return true;
}
// Strahl gegen Gelände und Kästen: Abstand bis zum ersten Hindernis und was getroffen wurde
function strahl(o, r, weit = 450) {
  let vorher = 0;
  for (let t = 0.3; t < weit; t += t < 30 ? 0.25 : 0.6) {
    const x = o.x + r.x * t, y = o.y + r.y * t, z = o.z + r.z * t;
    if (y < hoehe(x, z)) return {t, x, y, z, art: z > 38 && y < 0.3 ? "wasser" : "erde"};
    if (y < PEGEL + 0.05 && hoehe(x, z) < pegelBei(x, z)) return {t, x, y: PEGEL + 0.05, z, art: "wasser"};
    for (const k of kaestenBei(x, z)) if (k.aktiv && !k.durchsichtig && x > k.x0 && x < k.x1 && z > k.z0 && z < k.z1 && y > k.y0 && y < k.y1) return {t, x, y, z, art: k.art || "beton"};
    vorher = t;
  }
  return {t: weit, x: o.x + r.x * weit, y: o.y + r.y * weit, z: o.z + r.z * weit, art: "luft"};
}

// ===================== Rauch, Staub, Spritzer, Mündungsfeuer =====================

const texWolke = leinwand(64, 64, (g, w, h) => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.5, "rgba(255,255,255,.55)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, w, h); });
const TEILCHEN = [];
function teilchen(x, y, z, farbe, groesse, leben, vx = 0, vy = 0, vz = 0, wachsen = 1.5, deckkraft = 0.8) {
  let t = TEILCHEN.find(q => q.leben <= 0);
  if (!t) {
    if (TEILCHEN.length > 500) return;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({map: texWolke, transparent: true, depthWrite: false, fog: true}));
    scene.add(s); t = {s}; TEILCHEN.push(t);
  }
  Object.assign(t, {leben, max: leben, vx, vy, vz, groesse, wachsen, deckkraft});
  t.s.position.set(x, y, z); t.s.material.color.set(farbe); t.s.visible = true; t.s.scale.setScalar(groesse);
}
function bewegeTeilchen(dt) {
  for (const t of TEILCHEN) {
    if (t.leben <= 0) continue;
    t.leben -= dt;
    if (t.leben <= 0) { t.s.visible = false; continue; }
    const a = 1 - t.leben / t.max;
    t.s.position.x += t.vx * dt; t.s.position.y += t.vy * dt; t.s.position.z += t.vz * dt;
    t.vy -= (t.schwer ? 9 : 0) * dt;
    t.s.scale.setScalar(t.groesse * (1 + a * t.wachsen));
    t.s.material.opacity = t.deckkraft * (1 - a);
  }
}
// Einschlag einer Kugel: Sandfontäne, Wasserspritzer oder Betonstaub
function einschlag(x, y, z, art) {
  if (art === "wasser") { for (let i = 0; i < 3; i++) teilchen(x, 0.2, z, 0xdfe6e6, 0.35, 0.6, (zufall() - 0.5), 2.5 + zufall() * 2, (zufall() - 0.5), 1.2, 0.85); }
  else if (art === "erde") { for (let i = 0; i < 3; i++) teilchen(x, y + 0.1, z, 0x9a8a68, 0.3, 0.8, (zufall() - 0.5), 1.2 + zufall(), (zufall() - 0.5), 2, 0.75); }
  else if (art !== "luft") teilchen(x, y, z, 0xb0aca0, 0.25, 0.5, 0, 0.6, 0, 2, 0.7);
}
// Leuchtspur eines MG-Geschosses
const SPUREN = [];
const spurMat = new THREE.LineBasicMaterial({color: 0xffd68a, transparent: true, opacity: 0.9});
function leuchtspur(a, b) {
  let s = SPUREN.find(q => q.leben <= 0);
  if (!s) { const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]); s = {l: new THREE.Line(geo, spurMat)}; scene.add(s.l); SPUREN.push(s); }
  s.a = a.clone(); s.b = b.clone(); s.leben = 0.18; s.l.visible = true;
}
function bewegeSpuren(dt) {
  for (const s of SPUREN) {
    if (s.leben <= 0) continue;
    s.leben -= dt;
    if (s.leben <= 0) { s.l.visible = false; continue; }
    const t = 1 - s.leben / 0.18, p = s.l.geometry.attributes.position;
    const k = new THREE.Vector3().lerpVectors(s.a, s.b, t), v = new THREE.Vector3().lerpVectors(s.a, s.b, Math.min(1, t + 0.25));
    p.setXYZ(0, k.x, k.y, k.z); p.setXYZ(1, v.x, v.y, v.z); p.needsUpdate = true;
  }
}

// ===================== Ton: alles synthetisch =====================

let audio = null;
function ton() { try { audio = audio || new AudioContext(); if (audio.state === "suspended") audio.resume(); } catch (e) {} return audio; }
function rauschen(dauer, filterArt, frequenz, laut, abfall = 3, verzoegerung = 0) {
  const a = ton(); if (!a) return;
  const n = Math.floor(a.sampleRate * dauer), puffer = a.createBuffer(1, n, a.sampleRate), d = puffer.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, abfall);
  const q = a.createBufferSource(), f = a.createBiquadFilter(), v = a.createGain();
  f.type = filterArt; f.frequency.value = frequenz; v.gain.value = laut;
  q.buffer = puffer; q.connect(f); f.connect(v); v.connect(a.destination); q.start(a.currentTime + verzoegerung);
}
// Lautstärke nach Entfernung
const laut = (x, z, basis) => basis / (1 + Math.hypot(x - camera.position.x, z - camera.position.z) / 25);
function knallGewehr(x, z, eigen) { rauschen(0.35, "lowpass", eigen ? 2400 : 1500, eigen ? 0.9 : laut(x, z, 0.8), 5); }
function knallMG(x, z) { rauschen(0.09, "lowpass", 1700, laut(x, z, 0.7), 2); }
function knallExplosion(x, z, stark = 1) { rauschen(1.6, "lowpass", 420, laut(x, z, 1.4 * stark), 2.5); rauschen(0.3, "lowpass", 2000, laut(x, z, 0.5 * stark), 4); }
function ping() {
  const a = ton(); if (!a) return;
  const t = a.currentTime, o = a.createOscillator(), v = a.createGain();
  o.type = "sine"; o.frequency.setValueAtTime(2650, t); v.gain.setValueAtTime(0.18, t); v.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
  o.connect(v); v.connect(a.destination); o.start(t); o.stop(t + 0.72);
}
function pfiff(dauer = 1.1) {
  const a = ton(); if (!a) return;
  const t = a.currentTime, o = a.createOscillator(), v = a.createGain();
  o.type = "sine"; o.frequency.setValueAtTime(1400, t); o.frequency.exponentialRampToValueAtTime(380, t + dauer);
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(0.06, t + 0.2); v.gain.linearRampToValueAtTime(0, t + dauer);
  o.connect(v); v.connect(a.destination); o.start(t); o.stop(t + dauer);
}
function klick() { rauschen(0.05, "highpass", 3000, 0.25, 6); }
let brandung = null;
function starteBrandung() {
  const a = ton(); if (!a || brandung) return;
  const n = a.sampleRate * 4, puffer = a.createBuffer(1, n, a.sampleRate), d = puffer.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (0.6 + 0.4 * Math.sin(i / n * Math.PI * 2));
  const q = a.createBufferSource(), f = a.createBiquadFilter(); brandung = a.createGain();
  f.type = "lowpass"; f.frequency.value = 500; brandung.gain.value = 0.08;
  q.buffer = puffer; q.loop = true; q.connect(f); f.connect(brandung); brandung.connect(a.destination); q.start();
}
