
// ===================== Soldaten: einfache Figuren mit Gelenken =====================

const FIGUR_FARBEN = {
  gi: {jacke: 0x6e6a4b, hose: 0x5e5a40, helm: 0x4a5032, haut: 0xc7977a, stiefel: 0x7a6c4c, gepaeck: 0x5d5a3e},
  de: {jacke: 0x5a6155, hose: 0x51574d, helm: 0x4b5048, haut: 0xc7977a, stiefel: 0x1e1b17, gepaeck: 0x3e3a2c}
};
const FIGUR_MAT = {};
function figurMat(art) {
  if (FIGUR_MAT[art]) return FIGUR_MAT[art];
  const f = FIGUR_FARBEN[art], m = {};
  for (const k in f) m[k] = new THREE.MeshLambertMaterial({color: f[k]});
  m.holz = new THREE.MeshLambertMaterial({color: 0x5a3a22}); m.schuh = new THREE.MeshLambertMaterial({color: art === "gi" ? 0x3b2a1c : 0x1a1714}); m.metall = new THREE.MeshLambertMaterial({color: 0x1c1c1c});
  return FIGUR_MAT[art] = m;
}
const weste_mat = new THREE.MeshLambertMaterial({color: 0x8c8a70}), stiel_mat = new THREE.MeshLambertMaterial({color: 0x6b4a2b});
function soldat(art, waffe = "gewehr") {
  const m = figurMat(art), g = new THREE.Group(), koerper = new THREE.Group(); g.add(koerper);
  const kapsel = (r, l, mat) => { const k = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 3, 8), mat); k.castShadow = true; return k; };
  const bein = (sx) => {
    const huefte = new THREE.Group(); huefte.position.set(sx * 0.1, 0.92, 0); koerper.add(huefte);
    const ober = kapsel(0.075, 0.34, m.hose); ober.position.y = -0.22; huefte.add(ober);
    const knie = new THREE.Group(); knie.position.y = -0.45; huefte.add(knie);
    const unter = kapsel(0.064, 0.32, art === "gi" ? m.stiefel : m.stiefel); unter.position.y = -0.2; knie.add(unter);
    // Stiefel: Schnürschuh mit Gamasche (GI) bzw. Knobelbecher (Deutsche)
    const fuss = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.26), m.schuh); fuss.position.set(0, -0.42, 0.05); fuss.castShadow = true; knie.add(fuss);
    return {huefte, knie};
  };
  const arm = (sx) => {
    const schulter = new THREE.Group(); schulter.position.set(sx * 0.24, 1.45, 0); koerper.add(schulter);
    const ober = kapsel(0.056, 0.25, m.jacke); ober.position.y = -0.16; schulter.add(ober);
    const ellbogen = new THREE.Group(); ellbogen.position.y = -0.32; schulter.add(ellbogen);
    const unter = kapsel(0.05, 0.22, m.jacke); unter.position.y = -0.14; ellbogen.add(unter);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), m.haut); hand.position.y = -0.3; ellbogen.add(hand);
    return {schulter, ellbogen};
  };
  const beine = [bein(-1), bein(1)], arme = [arm(-1), arm(1)];
  const rumpf = kapsel(0.17, 0.38, m.jacke); rumpf.scale.set(1.2, 1, 0.78); rumpf.position.y = 1.22; koerper.add(rumpf);
  const gurt = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.07, 10), m.gepaeck); gurt.scale.z = 0.8; gurt.position.y = 0.98; koerper.add(gurt);
  const kopf = new THREE.Group(); kopf.position.y = 1.67; koerper.add(kopf);
  const schaedel = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), m.haut); schaedel.scale.set(0.95, 1.1, 1); kopf.add(schaedel);
  if (art === "gi") {
    // M1-Helm: flache Glocke mit schmaler Krempe; Sturmgepäck auf dem Rücken
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), m.helm); helm.scale.y = 0.85; helm.position.y = 0.03; kopf.add(helm);
    const krempe = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.012, 14), m.helm); krempe.position.y = 0.03; kopf.add(krempe);
    // Sturmgepäck: Tornister mit Deckenrolle obendrauf und Klappspaten, Schwimmweste um den Bauch, Gasmaskentasche vor der Brust
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.2), m.gepaeck); pack.position.set(0, 1.24, -0.24); koerper.add(pack);
    const rolle = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.42, 8), m.gepaeck); rolle.rotation.z = Math.PI / 2; rolle.position.set(0, 1.5, -0.24); koerper.add(rolle);
    const huelle = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.22, 0.05), m.gepaeck); huelle.position.set(0.02, 1.1, -0.37); koerper.add(huelle);
    const stiel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.36, 6), stiel_mat); stiel.position.set(0.02, 1.38, -0.37); koerper.add(stiel);
    const weste = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.04, 6, 14), weste_mat); weste.rotation.x = Math.PI / 2; weste.position.y = 1.04; koerper.add(weste);
    const maske = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.08), m.gepaeck); maske.position.set(0.04, 1.2, 0.2); koerper.add(maske);
  } else {
    // Stahlhelm mit ausgestelltem Nackenschirm; Brotbeutel an der Seite
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), m.helm); helm.position.y = 0.03; kopf.add(helm);
    const schirm = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.09, 14, 1, true), m.helm); schirm.position.y = -0.01; kopf.add(schirm);
    const beutel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.08), m.gepaeck); beutel.position.set(-0.2, 0.9, -0.05); koerper.add(beutel);
    // Gasmaskenbüchse (geriffelter Zylinder) und Spaten am Koppel hinten
    const buechse = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.26, 10), m.helm); buechse.rotation.x = 0.3; buechse.position.set(0.12, 1.05, -0.2); koerper.add(buechse);
    const dspaten = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.22, 0.03), m.metall); dspaten.position.set(-0.15, 0.86, -0.22); koerper.add(dspaten);
  }

  // Waffe vor der Brust: Gewehr oder MG mit Zweibein
  const w = new THREE.Group(); w.position.set(0.06, 1.25, 0.3); koerper.add(w);
  if (waffe === "mg") {
    const lauf = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 1.2), m.metall); w.add(lauf);
    const kolben = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.3), m.metall); kolben.position.z = -0.7; w.add(kolben);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.08), new THREE.MeshLambertMaterial({color: 0xb8902e})); band.position.set(-0.12, -0.02, -0.1); w.add(band);
  } else {
    const schaft = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.9), m.holz); w.add(schaft);
    const lauf = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.35, 6), m.metall); lauf.rotation.x = Math.PI / 2; lauf.position.set(0, 0.03, 0.6); w.add(lauf);
  }
  scene.add(g);
  g.userData = {beine, arme, koerper, kopf, waffe: w, fall: 0, istDeutsch: art === "de"};
  return g;
}
// Haltung: Gehen/Rennen mit Gewehr vor der Brust, Zielen, Hocken, Fallen
// ===================== Ausrüstung je Aufgabe im Bootstrupp =====================
// Eine Sturmabteilung der 1. Infanteriedivision (rund 30 Mann je Boot) war nach Aufgaben eingeteilt: Offizier, Gewehrschützen,
// Drahtschneider, BAR-Trupp, Bazooka-Trupp, Flammenwerfer, Sprengtrupp; dazu Funker und Sanitäter. Die Gewehre steckten
// gegen das Salzwasser oft in Plastikhüllen. Offiziere trugen einen senkrechten, Unteroffiziere einen waagrechten weißen Streifen hinten am Helm.
const AUSR = {
  oliv: new THREE.MeshLambertMaterial({color: 0x51562f}), segel: new THREE.MeshLambertMaterial({color: 0x7a7656}),
  tank: new THREE.MeshLambertMaterial({color: 0x3f4430}), weiss: new THREE.MeshLambertMaterial({color: 0xe8e4d8, side: THREE.DoubleSide}),
  rot: new THREE.MeshLambertMaterial({color: 0xa01c16, side: THREE.DoubleSide}), metall: new THREE.MeshLambertMaterial({color: 0x2c2d2e}),
  plastik: new THREE.MeshLambertMaterial({color: 0xdfe3d6, transparent: true, opacity: 0.38, depthWrite: false})
};
function ruesteAus(g, rolle) {
  const u = g.userData, k = u.koerper, w = u.waffe;
  const box = (bx, by, bz, mat, x, y, z, eltern = k) => { const b = new THREE.Mesh(new THREE.BoxGeometry(bx, by, bz), mat); b.position.set(x, y, z); eltern.add(b); return b; };
  const rohr = (r, l, mat, x, y, z, eltern = k) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 8), mat); c.position.set(x, y, z); eltern.add(c); return c; };
  const ohneGewehr = () => { for (const c of w.children) c.visible = false; };
  u.rolle = rolle;

  // Gewehr in der Plastikhülle
  u.huelle = box(0.09, 0.12, 1.25, AUSR.plastik, 0, 0.01, 0.12, w);

  if (rolle === "bangalore") {
    // Zwei Rohre des Bangalore-Torpedos über der rechten Schulter, nach vorn oben
    const b = new THREE.Group(); b.position.set(0.2, 1.5, 0); b.rotation.x = 1.0; k.add(b);
    rohr(0.035, 1.6, AUSR.oliv, 0, 0.2, 0, b); rohr(0.035, 1.6, AUSR.oliv, 0.07, 0.1, 0, b);
    u.mitnahme = b;
  }
  if (rolle === "drahtschere") {
    // Drahtschere M1938 in der Segeltuchtasche am Koppel
    box(0.07, 0.26, 0.05, AUSR.segel, 0.23, 0.9, 0.06); box(0.03, 0.1, 0.03, AUSR.metall, 0.23, 1.06, 0.06);
  }
  if (rolle === "bar") {
    // Browning Automatic Rifle: Kastenmagazin und Zweibein, Magazintaschen am Koppel
    box(0.05, 0.12, 0.08, AUSR.metall, 0, -0.09, 0.12, w);
    for (const s of [-1, 1]) { const bein = rohr(0.008, 0.32, AUSR.metall, s * 0.04, -0.12, 0.5, w); bein.rotation.z = s * 0.25; }
    for (const x of [-0.13, 0, 0.13]) box(0.09, 0.11, 0.05, AUSR.segel, x, 0.95, 0.21);
  }
  if (rolle === "barhelfer") {
    // Trägt die Ersatzmagazine für das BAR: Taschen rund um das Koppel
    for (const x of [-0.13, 0, 0.13]) box(0.09, 0.11, 0.05, AUSR.segel, x, 0.95, 0.21);
    for (const s of [-1, 1]) box(0.05, 0.11, 0.09, AUSR.segel, s * 0.23, 0.95, 0.04);
  }
  if (rolle === "bazooka") {
    // Raketenwerfer M1A1 schräg über dem Rücken
    const t = rohr(0.045, 1.4, AUSR.oliv, 0, 1.2, -0.44); t.rotation.z = 0.75;
  }
  if (rolle === "raketen") {
    // Ladeschütze: Raketentasche auf dem Rücken, oben schauen die Raketen heraus
    box(0.26, 0.3, 0.12, AUSR.segel, 0, 1.15, -0.42);
    for (const x of [-0.06, 0.06]) rohr(0.03, 0.18, AUSR.oliv, x, 1.36, -0.42);
  }
  if (rolle === "flammenwerfer") {
    // Flammenwerfer M2: zwei Brennstofftanks und die Druckflasche auf dem Rücken, das Strahlrohr statt des Gewehrs
    for (const x of [-0.09, 0.09]) rohr(0.075, 0.52, AUSR.tank, x, 1.18, -0.48);
    rohr(0.04, 0.34, AUSR.tank, 0, 1.12, -0.58);
    ohneGewehr(); box(0.05, 0.07, 0.72, AUSR.metall, 0, 0, 0.12, w); u.ohneGewehr = true;
  }
  if (rolle === "spreng") {
    // Sprengtrupp: zwei Sprengladungstaschen an den Hüften
    const b = new THREE.Group(); k.add(b);
    for (const s of [-1, 1]) box(0.1, 0.2, 0.22, AUSR.segel, s * 0.25, 1.0, 0.0, b);
    u.mitnahme = b;
  }
  if (rolle === "funker") {
    // Funkgerät SCR-300 auf dem Rücken, die lange Antenne nach oben
    box(0.28, 0.42, 0.16, AUSR.tank, 0, 1.28, -0.47);
    rohr(0.006, 1.1, AUSR.metall, 0.1, 1.95, -0.5);
  }
  if (rolle === "offizier") {
    // Karabiner M1 statt Garand, Kartentasche an der Seite
    w.scale.z = 0.72;
    box(0.03, 0.2, 0.24, AUSR.segel, -0.24, 0.95, 0.04);
  }
  if (rolle === "sanitaeter") {
    // Unbewaffnet: weiße Armbinden, rotes Kreuz vorn und hinten am Helm
    ohneGewehr(); u.ohneGewehr = true;
    for (const a of u.arme) { const binde = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.08, 10), AUSR.weiss); binde.position.y = -0.12; a.schulter.add(binde); }
    for (const seite of [1, -1]) {
      const scheibe = new THREE.Mesh(new THREE.CircleGeometry(0.07, 12), AUSR.weiss); scheibe.position.set(0, 0.07, seite * 0.148); scheibe.rotation.set(-0.3 * seite, seite > 0 ? 0 : Math.PI, 0); u.kopf.add(scheibe);
      for (const [bx, by] of [[0.09, 0.025], [0.025, 0.09]]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(bx, by), AUSR.rot); q.position.set(0, 0.071, seite * 0.152); q.rotation.copy(scheibe.rotation); u.kopf.add(q); }
    }
  }
}
// Weißer Streifen hinten am Helm: senkrecht für Offiziere, waagrecht für Unteroffiziere
function helmStreifen(g, offizier) {
  const s = new THREE.Mesh(new THREE.PlaneGeometry(offizier ? 0.035 : 0.12, offizier ? 0.11 : 0.035), AUSR.weiss);
  s.position.set(0, 0.08, -0.142); s.rotation.set(0.45, Math.PI, 0); g.userData.kopf.add(s);
}

function bewegeSoldat(g, phase, tempo, haltung) {
  const {beine, arme, koerper, waffe, fall} = g.userData;
  if (fall > 0) {
    // Zu Boden gehen: nach hinten oder zur Seite kippen, dann liegen bleiben
    koerper.rotation.x = -Math.min(1, fall) * 1.5; koerper.position.y = Math.min(1, fall) * 0.2; koerper.position.z = -Math.min(1, fall) * 0.8;
    for (const a of arme) a.schulter.rotation.x = -0.4;
    return;
  }
  const s = Math.sin(phase), a = Math.min(1, tempo / 2) * 0.7;
  const kopf = g.userData.kopf;

  // Flach auf dem Bauch, Gewehr nach vorn; beim Robben arbeiten die Knie abwechselnd
  if (haltung === "liegt") {
    koerper.rotation.x = 1.45; koerper.position.set(0, 0.16, -0.85);
    kopf.rotation.x = -1.15;
    for (const [i, b] of beine.entries()) { b.huefte.rotation.x = tempo > 0 ? (i ? 1 : -1) * Math.max(0, s) * 0.5 - 0.1 : -0.05; b.knie.rotation.x = tempo > 0 ? Math.max(0, i ? -s : s) * 1.2 : 0.1; }
    arme[0].schulter.rotation.x = -2.75 + (tempo > 0 ? s * 0.3 : 0); arme[0].ellbogen.rotation.x = -0.35;
    arme[1].schulter.rotation.x = -2.55 - (tempo > 0 ? s * 0.3 : 0); arme[1].ellbogen.rotation.x = -0.6;
    waffe.position.set(0.06, 1.85, 0.16); waffe.rotation.x = -Math.PI / 2;
    return;
  }
  // Über die Bordwand gebeugt: Drehpunkt in der Hüfte (Höhe 0,92), die Beine bleiben senkrecht
  if (haltung === "bordwand") {
    const w = 0.85;
    koerper.rotation.x = w; koerper.position.set(0, 0.92 * (1 - Math.cos(w)), -0.92 * Math.sin(w));
    kopf.rotation.x = 0.35;
    for (const b of beine) { b.huefte.rotation.x = -w; b.knie.rotation.x = 0; }
    for (const a of arme) { a.schulter.rotation.x = -0.75; a.ellbogen.rotation.x = -0.9; }
    waffe.position.set(0.06, 1.2, 0.28); waffe.rotation.x = 0.5;
    return;
  }
  koerper.position.z = 0; kopf.rotation.x = 0;
  const hocke = haltung === "hocke", sprung = haltung === "sprung", geduckt = haltung === "geduckt";
  beine[0].huefte.rotation.x = hocke ? -1.2 : geduckt ? -0.5 : -s * a * (sprung ? 1.3 : 1) - (sprung ? 0.45 : 0); beine[1].huefte.rotation.x = hocke ? -0.3 : geduckt ? -0.5 : s * a * (sprung ? 1.3 : 1) - (sprung ? 0.45 : 0);
  beine[0].knie.rotation.x = hocke ? 1.9 : geduckt ? 0.9 : Math.max(0, s) * a * 1.5 + (sprung ? 0.6 : 0); beine[1].knie.rotation.x = hocke ? 1.5 : geduckt ? 0.9 : Math.max(0, -s) * a * 1.5 + (sprung ? 0.6 : 0);
  koerper.position.y = hocke ? -0.5 : geduckt ? -0.24 : sprung ? -0.26 + Math.abs(Math.cos(phase)) * 0.05 : Math.abs(Math.cos(phase)) * 0.04 * Math.min(1, tempo);
  koerper.rotation.x = sprung ? 0.6 : tempo > 3 ? 0.25 : hocke ? 0.15 : geduckt ? 0.2 : 0;
  const zielt = haltung === "zielen";
  arme[0].schulter.rotation.x = zielt ? -1.45 : -0.9; arme[0].ellbogen.rotation.x = zielt ? -0.15 : -0.7;
  arme[1].schulter.rotation.x = zielt ? -1.25 : -0.6; arme[1].ellbogen.rotation.x = zielt ? -0.6 : -1.1;
  waffe.position.set(0.06, zielt ? 1.45 : 1.2, zielt ? 0.35 : 0.28); waffe.rotation.x = zielt ? 0 : 0.5;
}

// ===================== Strandhindernisse, Wracks, Draht =====================

// Tschechenigel: drei gekreuzte Stahlträger
const igelGeo = (() => {
  const teile = [];
  for (const [rx, ry, rz] of [[0.75, 0, 0], [0, 0, 0.75], [0.75, Math.PI / 2, 0.75]]) {
    const b = new THREE.BoxGeometry(0.16, 2.1, 0.16); b.rotateX(rx); b.rotateY(ry); b.rotateZ(rz); b.translate(0, 0.72, 0); teile.push(b);
  }
  return mergeGeometries(teile);
})();
const IGEL = [];
function igel(x, z) {
  const h = hoehe(x, z), m = new THREE.Mesh(igelGeo, M.rost);
  m.position.set(x, h - 0.05, z); m.rotation.y = zufall() * 3; m.castShadow = true; scene.add(m);
  const k = kasten(x - 0.65, x + 0.65, h - 2, h + 1.35, z - 0.65, z + 0.65, M.unsichtbar); k.art = "stahl";
  IGEL.push({x, z});
}
// Schräger Holzpfahl mit Tellermine an der Spitze (gegen Landungsboote bei Flut)
const PFAHLMINEN = [];
function pfahl(x, z) {
  const h = hoehe(x, z), g = new THREE.Group(); g.position.set(x, h, z); g.rotation.y = Math.PI; scene.add(g);
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.2, 7), M.holz); p.rotation.x = -0.5; p.position.set(0, 1.3, 0.75); p.castShadow = true; g.add(p);
  const mine = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 12), M.stahl); mine.position.set(0, 2.72, 1.5); mine.rotation.x = -0.5; g.add(mine);
  PFAHLMINEN.push({x, y: h + 2.72, z: z - 1.5, m: mine, scharf: true});
  sperre(x - 0.25, x + 0.25, h - 2, h + 2.6, z - 1.7, z + 0.2);
}
// Holzrampe: langer Balken, zum Meer hin flach auf dem Sand, landwärts auf zwei Stützen, oben oft eine Tellermine.
// Ein Boot sollte bei Flut auflaufen, kippen oder auf die Mine fahren.
function holzrampe(x, z, mitMine) {
  const h = hoehe(x, z), g = new THREE.Group(); g.position.set(x, h, z); g.rotation.y = (zufall() - 0.5) * 0.3; scene.add(g);
  const balken = new THREE.CylinderGeometry(0.15, 0.17, 5.5, 7); balken.rotateX(-1.237); balken.translate(0, 0.9, 0);
  const teile = [balken];
  for (const sx of [-0.35, 0.35]) { const b = new THREE.CylinderGeometry(0.1, 0.11, 1.8, 6); b.rotateZ(sx * 0.35); b.translate(sx, 0.88, -2.3); teile.push(b); }
  const m = new THREE.Mesh(mergeGeometries(teile), M.holz); m.castShadow = true; g.add(m);
  sperre(x - 0.45, x + 0.45, h - 2, h + 1.9, z - 2.8, z + 2.8);
  if (mitMine) {
    const mine = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 12), M.stahl); mine.position.set(0, 1.86, -2.5); mine.rotation.x = 0.33; g.add(mine);
    PFAHLMINEN.push({x, y: h + 1.86, z: z - 2.5, m: mine, scharf: true});
  }
}
// Belgisches Tor („Element C“): Stahlgitter, 3 m breit und 2,5 m hoch, nach hinten abgestützt – ganz außen im Wasser
function belgischesTor(x, z) {
  const h = hoehe(x, z), teile = [], stab = (bx, by, bz, px, py, pz, rx = 0) => { const b = new THREE.BoxGeometry(bx, by, bz); if (rx) b.rotateX(rx); b.translate(px, py, pz); teile.push(b); };
  for (const sx of [-1.5, -0.75, 0, 0.75, 1.5]) stab(0.1, 2.5, 0.1, sx, 1.25, 0);
  for (const y of [0.1, 1.25, 2.45]) stab(3.1, 0.1, 0.1, 0, y, 0);
  for (const sx of [-1.5, 0, 1.5]) { stab(0.1, 3.4, 0.1, sx, 1.25, -1.2, -0.8); stab(0.1, 0.1, 2.9, sx, 0.05, -1.45); }
  const m = new THREE.Mesh(mergeGeometries(teile), M.rost); m.position.set(x, h - 0.05, z); m.rotation.y = (zufall() - 0.5) * 0.25; m.castShadow = true; scene.add(m);
  kasten(x - 1.6, x + 1.6, h - 2, h + 2.5, z - 2.9, z + 0.1, M.unsichtbar).art = "stahl";
}

// Ausgebrannter Sherman, liegengebliebenes Landungsboot
const RAUCHQUELLEN = [];
function sherman(x, z, dreh) {
  const h = hoehe(x, z), g = new THREE.Group(); g.position.set(x, h, z); g.rotation.y = dreh; scene.add(g);
  const mat = new THREE.MeshLambertMaterial({color: 0x3b3c30});
  const teil = (bx, by, bz, px, py, pz, m = mat) => { const b = new THREE.Mesh(new THREE.BoxGeometry(bx, by, bz), m); b.position.set(px, py, pz); b.castShadow = true; g.add(b); return b; };
  teil(5.8, 1.1, 2.6, 0, 0.95, 0); teil(5.4, 0.7, 0.55, 0, 0.45, 1.3, M.dunkel); teil(5.4, 0.7, 0.55, 0, 0.45, -1.3, M.dunkel);
  const turm = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.15, 0.8, 12), mat); turm.position.set(-0.3, 1.9, 0); turm.rotation.z = 0.12; g.add(turm);
  const rohr = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.6, 8), mat); rohr.rotation.z = Math.PI / 2 - 0.25; rohr.position.set(1.7, 2.1, 0.2); g.add(rohr);
  const c = Math.abs(Math.cos(dreh)), s = Math.abs(Math.sin(dreh)), hx = 2.9 * c + 1.3 * s, hz = 2.9 * s + 1.3 * c;
  kasten(x - hx, x + hx, h - 1, h + 2.2, z - hz, z + hz, M.unsichtbar).art = "stahl";
  RAUCHQUELLEN.push({x, y: h + 2, z, staerke: 1});
}
function bootWrack(x, z, dreh) {
  const h = Math.max(hoehe(x, z), -0.6), g = new THREE.Group(); g.position.set(x, h - 0.3, z); g.rotation.set(0.05, dreh, 0.25); scene.add(g);
  for (const [bx, by, bz, px, py, pz] of [[3.2, 0.12, 10, 0, 0, 0], [0.12, 1.8, 10, 1.55, 0.9, 0], [0.12, 1.8, 10, -1.55, 0.9, 0], [3.2, 1.8, 0.12, 0, 0.9, 5]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(bx, by, bz), M.boot); b.position.set(px, py, pz); b.castShadow = true; g.add(b);
  }
  const c = Math.abs(Math.cos(dreh)), s = Math.abs(Math.sin(dreh)), hx = 1.6 * c + 5 * s, hz = 1.6 * s + 5 * c;
  kasten(x - hx, x + hx, h - 2, h + 1.6, z - hz, z + hz, M.unsichtbar).art = "stahl";
  RAUCHQUELLEN.push({x, y: h + 1, z, staerke: 0.6});
}

// Stacheldraht vor dem Hangfuß: Rollen in Abschnitten von 6 m; der Bangalore-Torpedo sprengt ein Stück frei
const DRAHT_Z = -71, DAMM_DRAHT_Z = -61.4, DRAHT = [];
const rolleGeo = (() => {
  const teile = [];
  for (let i = 0; i < 17; i++) { const t = new THREE.TorusGeometry(0.42, 0.012, 3, 14); t.rotateY(Math.PI / 2); t.translate(-3 + i * 0.375, 0.42, (i % 2) * 0.06); teile.push(t); }
  for (const [x, z] of [[-3, 0], [0, 0.35], [3, 0]]) { const p = new THREE.CylinderGeometry(0.04, 0.05, 1.3, 5); p.translate(x, 0.6, z); teile.push(p); }
  return mergeGeometries(teile);
})();
function baueDraht() {
  for (let x = -156; x < 156; x += 6) {
    const h = hoehe(x + 3, DRAHT_Z), m = new THREE.Mesh(rolleGeo, M.draht);
    m.position.set(x + 3, h, DRAHT_Z); scene.add(m);
    const k = kasten(x, x + 6, h - 1, h + 1.15, DRAHT_Z - 0.7, DRAHT_Z + 0.7, M.unsichtbar, {durchsichtig: true});
    DRAHT.push({x0: x, x1: x + 6, z: DRAHT_Z, m, k, offen: false});
  }
  for (let x = -156; x < 156; x += 6) {
    if ([-60, -15, 25, 70].some(g => x < g + 3 && x + 6 > g - 3)) continue;
    const h = hoehe(x + 3, DAMM_DRAHT_Z), m = new THREE.Mesh(rolleGeo, M.draht);
    m.position.set(x + 3, h - 0.1, DAMM_DRAHT_Z); scene.add(m);
    const k = kasten(x, x + 6, h - 1, h + 1.1, DAMM_DRAHT_Z - 0.7, DAMM_DRAHT_Z + 0.7, M.unsichtbar, {durchsichtig: true});
    DRAHT.push({x0: x, x1: x + 6, z: DAMM_DRAHT_Z, m, k, offen: false});
  }
}

// Warnschilder „Achtung Minen!“
const texMinen = leinwand(128, 96, (g, w, h) => {
  g.fillStyle = "#e7dfc4"; g.fillRect(0, 0, w, h); g.strokeStyle = "#222"; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4);
  g.fillStyle = "#222"; g.beginPath(); g.ellipse(w / 2, 34, 15, 17, 0, 0, 7); g.fill(); g.fillStyle = "#e7dfc4"; g.fillRect(w / 2 - 9, 28, 6, 6); g.fillRect(w / 2 + 3, 28, 6, 6);
  g.fillStyle = "#a3271d"; g.font = "bold 16px sans-serif"; g.textAlign = "center"; g.fillText("Achtung", w / 2, 70); g.fillText("Minen!", w / 2, 88);
});
function minenSchild(x, z) {
  const h = hoehe(x, z), g = new THREE.Group(); g.position.set(x, h, z); g.rotation.z = (zufall() - 0.5) * 0.2; scene.add(g);
  const pf = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.2, 0.06), M.holz); pf.position.y = 0.6; g.add(pf);
  const s = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.45), new THREE.MeshLambertMaterial({map: texMinen, side: THREE.DoubleSide})); s.position.set(0, 1.05, 0.04); g.add(s);
}
const MINENFELD = {x0: 62, x1: 118, z0: -122, z1: -86}, MINEN = [];

// Büsche am Hang: verdecken die Sicht, man geht hindurch
const buschMat = new THREE.MeshLambertMaterial({color: 0x3e4a26});
function busch(x, z, r) {
  const h = hoehe(x, z), m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), buschMat);
  m.position.set(x, h + r * 0.5, z); m.scale.y = 0.7; m.rotation.y = zufall() * 3; m.castShadow = true; scene.add(m);
  const k = kasten(x - r * 0.7, x + r * 0.7, h - 1, h + r * 1.1, z - r * 0.7, z + r * 0.7, M.unsichtbar); k.begehbar = true; k.art = "busch";
}

// ===================== Deutsche Stellungen: Geschützbunker, MG-Nest, Schützenlöcher, Laufgraben =====================

const BUNKER = {x: -62, z: -100, name: "Geschützbunker im Westen", platte: true}, BUNKER2 = {x: 132, z: -100, name: "Kasematte im Osten"};
const BUNKER_LISTE = [BUNKER, BUNKER2];
const betonVerbrannt = weltMat(texBeton, 3, {color: 0x55524c});

// Kasematte (Regelbau H669) mit Feldkanone; s = +1 Scharte nach Osten, s = -1 Scharte nach Westen (flankierend den Strand entlang)
function baueKasematte(B, s) {
  const h = flachStelle(B.x, B.z, 7), x = B.x, z = B.z;
  B.h = h; B.s = s; B.waende = []; B.gesprengt = false;
  const wand = (a, b, y0, y1, z0, z1) => { const k = kasten(x + Math.min(s * a, s * b), x + Math.max(s * a, s * b), h + y0, h + y1, z0, z1, M.beton); B.waende.push(k); return k; };

  // Außenwände 1,5–2 m Stahlbeton; Scharte zur Flanke, Tür auf der Rückseite
  wand(-6, -4.5, -0.5, 2.6, z - 5, z - 0.7); wand(-6, -4.5, -0.5, 2.6, z + 0.7, z + 5); B.sturz = wand(-6, -4.5, 2.2, 2.6, z - 0.7, z + 0.7);
  wand(3.5, 6, -0.5, 1.0, z - 5, z + 5); wand(3.5, 6, 1.7, 2.6, z - 5, z + 5); wand(3.5, 6, 1.0, 1.7, z - 5, z - 1.5); wand(3.5, 6, 1.0, 1.7, z + 1.5, z + 5);
  wand(-4.5, 3.5, -0.5, 2.6, z - 5, z - 3); wand(-4.5, 3.5, -0.5, 2.6, z + 3, z + 5);
  B.dach = wand(-6.3, 6.3, 2.6, 3.7, z - 5.3, z + 5.3);
  // Flankenmauer schützt die Scharte vor Sicht von See
  wand(6, 8.5, -0.5, 2.2, z + 3.2, z + 5);
  // Erdanschüttung zur Seeseite und Erde mit Grasnarbe auf dem Dach: von unten sieht man fast nur die Scharte
  const erdMat = new THREE.MeshLambertMaterial({color: 0x51502f}), grasMat = new THREE.MeshLambertMaterial({color: 0x56603a});
  const fuss = Math.min(hoehe(x - 6, z + 15), hoehe(x + 6, z + 15), hoehe(x, z + 15)) - h;
  const keilForm = new THREE.Shape([new THREE.Vector2(0, fuss - 3), new THREE.Vector2(0, 4.6), new THREE.Vector2(-1.2, 4.6), new THREE.Vector2(-9.7, fuss - 0.4), new THREE.Vector2(-9.7, fuss - 3)]);
  const keil = new THREE.ExtrudeGeometry(keilForm, {depth: 15, bevelEnabled: false}); keil.rotateY(Math.PI / 2); keil.translate(-7.5, 0, 0);
  const erde = new THREE.Mesh(keil, grasMat); erde.position.set(x, h, z + 5.3); erde.castShadow = true; erde.receiveShadow = true; scene.add(erde);
  // Der Erdkeil haelt auf und deckt: drei Stufen unter seiner Schraege
  for (const [a, b] of [[0, 3.5], [3.5, 6.5], [6.5, 9.2]]) { const oben = 4.6 + (fuss - 0.4 - 4.6) * Math.max(0, (b - 1.2)) / 8.5; sperre(x - 7.5, x + 7.5, h + fuss - 3, h + oben, z + 5.3 + a, z + 5.3 + b); }
  const decke = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.9, 11.4), grasMat); decke.position.set(x, h + 4.15, z - 0.2); decke.castShadow = true; scene.add(decke);
  B.erde = [decke];

  // Geschütz in der Scharte
  const sockel = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.8, 1.0, 10), M.stahl); sockel.position.set(x + s * 1.5, h + 0.5, z); scene.add(sockel);
  B.rohr = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 4.4, 10), M.stahl); B.rohr.rotation.z = Math.PI / 2; B.rohr.position.set(x + s * 3.8, h + 1.35, z); scene.add(B.rohr);
  B.schild = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.0, 1.8), M.stahl); B.schild.position.set(x + s * 2.4, h + 1.3, z); scene.add(B.schild);
  for (const [dx, dz] of [[-3.5, -2.2], [-3.0, 1.8], [-2.2, 2.2]]) kasten(x + s * dx - 0.35, x + s * dx + 0.35, h, h + 0.5, z + dz - 0.25, z + dz + 0.25, M.holz);

  // Innenleben: Munitionsregal mit Granaten, Pritsche, Feldtelefon, Lampe – man kann hinein und sich umsehen
  const ix = (a, b) => [x + Math.min(s * a, s * b), x + Math.max(s * a, s * b)];
  { const [a, b] = ix(-4.45, -4.0); kasten(a, b, h, h + 1.9, z + 1.3, z + 2.9, M.holz);
    for (const y of [0.55, 1.15, 1.75]) { const [c, e] = ix(-4.45, -3.95); kasten(c, e, h + y - 0.04, h + y, z + 1.3, z + 2.9, M.holz, {kollision: false}); }
    for (let i = 0; i < 6; i++) { const g = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.5, 8), M.rost); g.rotation.x = Math.PI / 2; g.position.set(x + s * -4.22, h + 0.7 + Math.floor(i / 3) * 0.6, z + 1.55 + (i % 3) * 0.45); scene.add(g); } }
  { const [a, b] = ix(-1.6, 0.4); kasten(a, b, h, h + 0.48, z - 2.95, z - 2.15, M.holz); }
  { const tel = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.2, 0.12), M.stahl); tel.position.set(x + s * 0.8, h + 1.5, z - 2.94); scene.add(tel); }
  { const lampe = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({color: 0xffd890})); lampe.position.set(x - s * 1.5, h + 2.35, z); scene.add(lampe);
    B.licht = new THREE.PointLight(0xffc878, 1.2, 10, 1.6); B.licht.position.copy(lampe.position); scene.add(B.licht); B.lampe = lampe; }
  // Nahkampfscharte neben der Tür, sie bestreicht den Eingang
  const schlitz = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.55), M.dunkel); schlitz.position.set(x - s * 6.02, h + 1.3, z + 2.6); scene.add(schlitz);
  B.nahScharte = new THREE.Vector3(x - s * 6.4, h + 1.3, z + 2.6); B.nahZeit = 2;

  // Schartenplatte: Stahl vor der Geschützscharte, nur ein schmaler Schlitz für Rohr und Optik bleibt frei
  if (B.platte) {
    const aussen = x + s * 6.05, d = 0.12, x0 = Math.min(aussen, aussen + s * d), x1 = Math.max(aussen, aussen + s * d);
    kasten(x0, x1, h + 1.0, h + 1.7, z - 1.5, z - 0.55, M.rost); kasten(x0, x1, h + 1.0, h + 1.7, z + 0.55, z + 1.5, M.rost);
    kasten(x0, x1, h + 1.0, h + 1.2, z - 0.55, z + 0.55, M.rost); kasten(x0, x1, h + 1.5, h + 1.7, z - 0.55, z + 0.55, M.rost);
  }
  B.innen = {x0: x + Math.min(s * -4.5, s * 3.5), x1: x + Math.max(s * -4.5, s * 3.5), z0: z - 3, z1: z + 3, y0: h - 0.5, y1: h + 2.6};
  B.tuer = {x: x - s * 6.8, z};
  B.scharte = new THREE.Vector3(x + s * 6.3, h + 1.35, z);
  B.schussZeit = 8 + zufall() * 6;
}

// Ladung im Eingang: Die Besatzung ist tot, der Beton hält. Innen geschwärzt, das Geschütz aus der Lafette gerissen, Brand im Innern.
// So stehen die beiden Kasematten von WN 62 bis heute – mit Einschlägen, aber nicht gesprengt.
function zerstoereBunker(B) {
  if (B.gesprengt) return;
  B.gesprengt = true;
  for (const k of B.waende) if (k.mesh) k.mesh.material = betonVerbrannt;
  B.rohr.rotation.x = 0.35; B.rohr.position.y -= 0.35; B.schild.rotation.z = 0.5;
  if (B.licht) { B.licht.intensity = 0; B.lampe.visible = false; }

  // Abgeplatzter Beton: Brocken vor dem Eingang und unter der Scharte, wie man sie an den echten Kasematten noch sieht
  for (const [ox, oz, aussen] of [[B.tuer.x, B.tuer.z, -B.s], [B.scharte.x, B.scharte.z, B.s]]) {
    for (let i = 0; i < 8; i++) {
      const x = ox + aussen * (0.6 + zufall() * 2.6), z = oz + (zufall() - 0.5) * 3.2, g = 0.15 + zufall() * 0.35;
      const brocken = new THREE.Mesh(new THREE.BoxGeometry(g, g * 0.6, g * 0.8), zufall() < 0.6 ? betonVerbrannt : M.beton);
      brocken.position.set(x, hoehe(x, z) + g * 0.25, z); brocken.rotation.set(zufall() * 3, zufall() * 3, zufall() * 3); brocken.castShadow = true; scene.add(brocken);
    }
  }
  feuer(B.x, B.h + 0.2, B.z, 1.0, 240);
  RAUCHQUELLEN.push({x: B.scharte.x, y: B.scharte.y, z: B.scharte.z, staerke: 1.4}, {x: B.tuer.x, y: B.h + 1.5, z: B.tuer.z, staerke: 1});
}

const MGNEST = {x: 25, z: -112};
// Ringstand („Tobruk“): Betonring, darin steht der Schütze bis zur Brust gedeckt
function baueRingstand(T, sandsaecke) {
  const h = flachStelle(T.x, T.z, 3.5), x = T.x, z = T.z;
  T.h = h;
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, 1.0, 16, 1, true), M.beton); ring.position.set(x, h + 0.35, z); scene.add(ring);
  const kante = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.14, 4, 16), M.beton); kante.rotation.x = Math.PI / 2; kante.position.set(x, h + 0.85, z); scene.add(kante);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, cx = x + Math.cos(a) * 1.55, cz = z + Math.sin(a) * 1.55;
    sperre(cx - 0.42, cx + 0.42, h - 0.5, h + 0.95, cz - 0.42, cz + 0.42);
  }
  if (sandsaecke) for (let i = 0; i < 14; i++) {
    const a = Math.PI * 0.1 + i / 13 * Math.PI * 0.8, cx = x + Math.cos(a) * 2.4, cz = z + Math.sin(a) * 2.4;
    kasten(cx - 0.35, cx + 0.35, h - 0.3, h + 0.55, cz - 0.35, cz + 0.35, M.sandsack);
  }
  // Im Werfer-Ringstand: 5-cm-Granatwerfer auf dem Sockel
  if (T.werfer) {
    const rohr = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.9, 8), M.stahl); rohr.position.set(x + 0.4, h + 0.75, z + 0.2); rohr.rotation.x = 0.7; scene.add(rohr);
    const platte = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.5), M.stahl); platte.position.set(x + 0.4, h + 0.35, z - 0.1); scene.add(platte);
  }
  // Was auf dem Rand oder im Ring detoniert, trifft die Besatzung
  T.innen = {x0: x - 2.3, x1: x + 2.3, z0: z - 2.3, z1: z + 2.3, y0: h - 1, y1: h + 2};
}
function baueMGNest() { baueRingstand(MGNEST, true); }
const RINGSTAENDE = {werfer: {x: -4, z: -131, werfer: true}, mg: {x: 66, z: -138}};

// Laufgraben auf der Höhe: Brustwehr aus Sandsäcken, dahinter die Schützen
// Verbindungsgräben im Zickzack zu den Ringständen und nach hinten zu den Höfen
grabenZug([[-4, -133], [-1, -139], [-5, -144], [-3, -148]]);
grabenZug([[66, -140], [69, -144], [66, -148]]);
grabenZug([[-38, -150], [-31, -156], [-39, -162], [-29, -168], [-17, -172]]);
grabenZug([[52, -150], [60, -156], [51, -162], [44, -167]]);
grabenZug([[-80, -150], [-74, -157], [-82, -163], [-72, -166]]);
const UNTERSTAENDE = [{x: -84}, {x: -28}, {x: 40}, {x: 96}];
// Kammer hinter der Grabenrückwand ausheben: 1,1 m tief wie der Graben, darüber kommt die Decke aus Stämmen und Erde
for (const u of UNTERSTAENDE) grabenZug([[u.x, GRABEN_Z - 1.8], [u.x, GRABEN_Z - 6.2]], 2.1, 2.4, 1.1);
// Hohlweg durch den Bocage: tief eingeschnitten zwischen den Wallhecken; kreuzt die Querhecken bei x = 0
const HOHLWEG = [[0, -238], [3, -258], [0, -280], [-4, -305], [0, -330], [3, -355], [0, -380], [-3, -400], [0, -438]];
grabenZug(HOHLWEG, 2.2, 3.4, 1.0);
let bauHaus = null, brecheHauswand = () => 0;
const HAEUSER = [], FENSTERGLAS = [];
M.glas = new THREE.MeshLambertMaterial({color: 0xa8bcc6, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide});
function grabenY(x) { return hoehe(x, GRABEN_Z + 1); }
function baueGraben() {
  // Niedrige Brustwehr vor dem Auftritt: die Schützen sehen darüber hinweg, geduckt sind sie verschwunden
  for (let x = -112; x < 122; x += 3) {
    if (Math.abs(x - 8) < 4 || Math.abs(x - 70) < 4) continue;
    const h = hoehe(x + 1.5, GRABEN_Z + 2.6);
    kasten(x, x + 3, h - 0.5, h + 0.62, GRABEN_Z + 2.2, GRABEN_Z + 3.0, M.sandsack);
  }

  // Unterstände in der Rückwand des Grabens: Bohlenrahmen, dunkler Eingang, Erde und Stämme darüber
  const balken = new THREE.MeshLambertMaterial({color: 0x4a3a28}), erdHuegel = new THREE.MeshLambertMaterial({color: 0x56603a}), erdHuegelBeid = new THREE.MeshLambertMaterial({color: 0x56603a, side: THREE.DoubleSide});
  for (const u of UNTERSTAENDE) {
    // Begehbar: Tür in der Grabenrückwand, dahinter eine Kammer von 3 x 4 m mit Bohlenwänden
    const x = u.x, z = GRABEN_Z - 2.1, h = hoehe(x, GRABEN_Z - 1), boden = hoehe(x, z - 2.2), decke = boden + 2.25, hinten = z - 4.3;
    u.z = z; u.h = h; u.boden = boden; u.hinten = hinten;
    kasten(x - 1.75, x - 1.5, boden - 0.2, decke, hinten, z, balken);
    kasten(x + 1.5, x + 1.75, boden - 0.2, decke, hinten, z, balken);
    kasten(x - 1.75, x + 1.75, boden - 0.2, decke, hinten - 0.25, hinten, balken);
    // Vorderwand mit Türöffnung (1,2 m breit, 2 m hoch), Türrahmen aus Balken
    kasten(x - 1.75, x - 0.6, boden - 0.2, decke, z - 0.2, z, balken);
    kasten(x + 0.6, x + 1.75, boden - 0.2, decke, z - 0.2, z, balken);
    kasten(x - 1.75, x + 1.75, boden + 2.0, decke, z - 0.2, z, balken);
    for (const dx of [-0.68, 0.68]) kasten(x + dx - 0.08, x + dx + 0.08, boden, boden + 2.0, z - 0.02, z + 0.14, balken, {kollision: false});
    kasten(x - 0.9, x + 0.9, boden + 2.0, boden + 2.2, z - 0.02, z + 0.18, balken, {kollision: false});
    // Decke: Stämme quer, darüber Erde – oben kann man drüberlaufen
    for (let i = 0; i < 5; i++) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 3.7, 6), balken); st.rotation.z = Math.PI / 2; st.position.set(x, decke + 0.13, z - 0.35 - i * 0.95); st.castShadow = true; scene.add(st); }
    // Erdhügel darüber: abgeschrägt, deckt Grube und Wände; vorn bleibt nur die Bohlenfront mit der Tür frei
    const grund = hoehe(x + 5, z - 3), oben = decke + 0.65, unten = grund - 0.4, hoch = oben - unten;
    // Hohler Hügel: schräge Seiten, Rückseite und Kuppe; vorn eine senkrechte Erdfront mit Aussparung für die Bohlenwand
    { const B = 4.2, T = 2.3, L = 7.6, LT = 5.6, ecke = (px, py, pz) => [x + px, py, z + pz];
      const FL = ecke(-B, unten, 0), FR = ecke(B, unten, 0), BL = ecke(-B, unten, -L), BR = ecke(B, unten, -L);
      const TFL = ecke(-T, oben, 0), TFR = ecke(T, oben, 0), TBL = ecke(-T, oben, -LT), TBR = ecke(T, oben, -LT);
      const pos = [];
      for (const [a, b, c, d] of [[TFL, TFR, TBR, TBL], [FR, BR, TBR, TFR], [BL, FL, TFL, TBL], [BR, BL, TBL, TBR]]) pos.push(...a, ...b, ...c, ...a, ...c, ...d);
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
      const huegel = new THREE.Mesh(geo, erdHuegelBeid); huegel.castShadow = huegel.receiveShadow = true; scene.add(huegel);
      const front = new THREE.Shape([[-B, boden - 0.2], [-1.75, boden - 0.2], [-1.75, decke], [1.75, decke], [1.75, boden - 0.2], [B, boden - 0.2], [T, oben], [-T, oben]].map(([a, b]) => new THREE.Vector2(a, b)));
      const fm = new THREE.Mesh(new THREE.ShapeGeometry(front), erdHuegelBeid); fm.position.set(x, 0, z + 0.01); fm.receiveShadow = true; scene.add(fm); }
    // Boden aus Brettern
    kasten(x - 1.5, x + 1.5, boden - 0.05, boden + 0.03, hinten, z, M.holz, {kollision: false});
    // Kollision: Decke über dem Raum und der Hügel ringsum (oben drüber läuft man nicht)
    sperre(x - 1.75, x + 1.75, decke, oben, hinten - 0.25, z);
    sperre(x - 4.2, x - 1.75, boden - 0.2, oben, z - 7.6, z + 0.01); sperre(x + 1.75, x + 4.2, boden - 0.2, oben, z - 7.6, z + 0.01);
    sperre(x - 3.4, x + 3.4, unten, oben, z - 7.6, hinten - 0.25);
    // Einrichtung: Pritsche, Tisch mit Kerze, Munitionskisten, Mäntel am Haken
    kasten(x - 1.5, x - 0.7, boden, boden + 0.45, hinten + 0.1, hinten + 2.1, M.holz);
    kasten(x - 1.5, x - 0.7, boden + 1.15, boden + 1.2, hinten + 0.1, hinten + 2.1, M.holz, {kollision: false});
    kasten(x + 0.75, x + 1.5, boden, boden + 0.75, z - 2.9, z - 2.0, M.holz);
    kasten(x + 0.95, x + 1.5, boden, boden + 0.35, hinten + 0.05, hinten + 0.65, M.holz);
    kasten(x + 1.0, x + 1.45, boden + 0.35, boden + 0.65, hinten + 0.1, hinten + 0.55, M.holz);
    { const kerze = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 6), new THREE.MeshBasicMaterial({color: 0xffe2a0})); kerze.position.set(x + 1.1, boden + 0.81, z - 2.45); scene.add(kerze); }
    { const mantel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.45), figurMat("de").jacke); mantel.position.set(x - 1.44, boden + 1.35, z - 0.9); scene.add(mantel); }
  }

  // Normannische Höfe aus Bruchstein mit steilem Schieferdach – begehbar: Tür, Fenster mit Glas, Dielen, Möbel,
  // in zweistöckigen Häusern eine Treppe ins Obergeschoss. Scheiben lassen sich einschießen.
  const stein = weltMat(texBeton, 2, {color: 0xb9ab8c}), schiefer = new THREE.MeshLambertMaterial({color: 0x3d4045});
  const dielen = weltMat(texHolz, 1.2, {color: 0xb08a62, emissive: 0x2a2016}), moebel = M.holz, heu = new THREE.MeshLambertMaterial({color: 0xc2a35a});
  const rahmen = new THREE.MeshLambertMaterial({color: 0x3b2f22});

  // Feste Hausteile (Mauern, Dielen, Treppen, Rahmen) werden je Material zu einem Netz zusammengefasst –
  // das spart Zeichenaufrufe; die Kollision bleibt als unsichtbarer Kasten. Glas und Möbel bleiben einzeln (zerbrechlich).
  let haufen = null, hausJetzt = null;
  function festKasten(x0, x1, y0, y1, z0, z1, mat, opt = {}) {
    if (!haufen) return kasten(x0, x1, y0, y1, z0, z1, mat, opt);
    const k = opt.kollision === false ? null : kasten(x0, x1, y0, y1, z0, z1, M.unsichtbar, opt);
    const geo = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); geo.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    if (UVS.has(mat)) weltUV(geo, UVS.get(mat));
    if (!haufen.has(mat)) haufen.set(mat, []);
    const eintrag = {geo, k, mat, box: [x0, x1, y0, y1, z0, z1]};
    haufen.get(mat).push(eintrag);
    if (opt.bresche && hausJetzt) hausJetzt.bloecke.push(eintrag);
    return k;
  }
  function verschmelzeHaus() {
    for (const [mat, liste] of haufen) {
      const m = new THREE.Mesh(mergeGeometries(liste.map(e => e.geo)), mat); m.castShadow = true; m.receiveShadow = true; scene.add(m);
      if (hausJetzt) hausJetzt.meshes.set(mat, {m, liste});
    }
    haufen = null; hausJetzt = null;
  }

  // Wand mit Öffnungen: achse "x" = Wand läuft in x (Dicke in z von q0 bis q1), "z" umgekehrt
  function wandMitOeffnungen(achse, a0, a1, q0, q1, y0, y1, oeffnungen) {
    const stueck = (a, b, u, o) => {
      if (b - a < 0.02 || o - u < 0.02) return;
      const na = Math.ceil((b - a) / 1.6), nu = Math.ceil((o - u) / 1.4);
      for (let i = 0; i < na; i++) for (let j = 0; j < nu; j++) {
        const pa = a + (b - a) * i / na, pb = a + (b - a) * (i + 1) / na, pu = u + (o - u) * j / nu, po = u + (o - u) * (j + 1) / nu;
        achse === "x" ? festKasten(pa, pb, pu, po, q0, q1, stein, {bresche: true}) : festKasten(q0, q1, pu, po, pa, pb, stein, {bresche: true});
      }
    };
    // Wand in senkrechte Streifen zerlegen (an allen Kanten der Öffnungen); in jedem Streifen nur zwischen den
    // Öffnungen mauern – so bleiben übereinanderliegende Fenster (Erd- und Obergeschoss) und Fenster über der Tür frei
    const kanten = [...new Set([a0, a1, ...oeffnungen.flatMap(l => [l.a, l.b])].filter(k => k >= a0 && k <= a1))].sort((p, q) => p - q);
    for (let i = 0; i + 1 < kanten.length; i++) {
      const s0 = kanten[i], s1 = kanten[i + 1], mitte = (s0 + s1) / 2;
      const hier = oeffnungen.filter(l => l.a < mitte && l.b > mitte).sort((p, q) => p.unten - q.unten);
      let u = y0;
      for (const l of hier) { stueck(s0, s1, u, l.unten); u = Math.max(u, l.oben); }
      stueck(s0, s1, u, y1);
    }
    for (const l of oeffnungen) {

      // Fensterglas mit Sprossenkreuz; die Scheibe hält auf, lässt aber durchsehen
      if (l.glas) {
        const m = (q0 + q1) / 2, k = achse === "x" ? kasten(l.a, l.b, l.unten, l.oben, m - 0.03, m + 0.03, M.glas, {durchsichtig: true}) : kasten(m - 0.03, m + 0.03, l.unten, l.oben, l.a, l.b, M.glas, {durchsichtig: true});
        k.glas = true; k.mesh.castShadow = false; k.mesh.renderOrder = 2; FENSTERGLAS.push(k);
        const mitteA = (l.a + l.b) / 2, mitteY = (l.unten + l.oben) / 2;
        if (achse === "x") { festKasten(mitteA - 0.025, mitteA + 0.025, l.unten, l.oben, m - 0.04, m + 0.04, rahmen, {kollision: false, bresche: true}); festKasten(l.a, l.b, mitteY - 0.025, mitteY + 0.025, m - 0.04, m + 0.04, rahmen, {kollision: false, bresche: true}); }
        else { festKasten(m - 0.04, m + 0.04, l.unten, l.oben, mitteA - 0.025, mitteA + 0.025, rahmen, {kollision: false, bresche: true}); festKasten(m - 0.04, m + 0.04, mitteY - 0.025, mitteY + 0.025, l.a, l.b, rahmen, {kollision: false, bresche: true}); }
      }
    }
  }

  function haus(x, z, b, t, wand, first, tor) {
    const ecken = [hoehe(x - b / 2, z - t / 2), hoehe(x + b / 2, z - t / 2), hoehe(x - b / 2, z + t / 2), hoehe(x + b / 2, z + t / 2)];
    const h = Math.min(...ecken), boden = Math.max(...ecken) + 0.08, d = 0.45, oben = boden + wand;
    const x0 = x - b / 2, x1 = x + b / 2, z0 = z - t / 2, z1 = z + t / 2;
    const zweiStock = !tor && wand >= 4.4, decke = boden + Math.min(2.75, wand - 1.95);
    const H = {x, z, b, t, boden, oben, x0, x1, z0, z1, d, zweiStock, oberBoden: zweiStock ? decke : null, tor};
    HAEUSER.push(H);
    haufen = new Map(); hausJetzt = H; H.bloecke = []; H.meshes = new Map();

    // Bodenplatte über dem Gelände; vor der Tür eine Stufe, wenn der Boden höher liegt
    festKasten(x0 + d, x1 - d, h - 1.5, boden, z0 + d, z1 - d, dielen);

    // Fenster je Geschoss: unten Brüstung 0,9 m, oben im Obergeschoss
    const fensterUnten = {unten: boden + 0.95, oben: boden + 2.0}, fensterOben = {unten: decke + 0.75, oben: Math.min(decke + 1.85, oben - 0.12)};
    const reihe = (a0, a1, abstand, frei) => { const r = []; for (let a = a0 + 1.4; a < a1 - 1.0; a += abstand) if (!frei || !frei(a)) r.push(a); return r; };
    const geschosse = zweiStock ? [fensterUnten, fensterOben] : [fensterUnten];
    const tuerX = x - 1;

    // Vorderwand (Seeseite): Tür bzw. Scheunentor und Fenster
    const vorn = [];
    if (tor) vorn.push({a: x - 1.6, b: x + 1.6, unten: boden - 0.1, oben: boden + 3.2});
    else vorn.push({a: tuerX - 0.55, b: tuerX + 0.55, unten: boden - 0.1, oben: boden + 2.15});
    H.fensterVorn = [];
    for (const g of geschosse) for (const fx of reihe(x0, x1, 2.6, (a) => g === fensterUnten && Math.abs(a - (tor ? x : tuerX)) < (tor ? 2.4 : 1.2))) { vorn.push({a: fx - 0.42, b: fx + 0.42, ...g, glas: true}); H.fensterVorn.push({x: fx, oben: g === fensterOben}); }
    wandMitOeffnungen("x", x0, x1, z1 - d, z1, h - 1.5, oben, vorn);

    // Rückwand und Seiten mit Fenstern
    const hinten = [];
    for (const g of geschosse) for (const fx of reihe(x0, x1, 3.4)) hinten.push({a: fx - 0.42, b: fx + 0.42, ...g, glas: true});
    if (tor) hinten.length = 0, hinten.push({a: x - 0.4, b: x + 0.4, unten: boden + 2.0, oben: boden + 2.7, glas: true});
    wandMitOeffnungen("x", x0, x1, z0, z0 + d, h - 1.5, oben, hinten);
    for (const sx of [x0, x1]) wandMitOeffnungen("z", z0 + d, z1 - d, sx === x0 ? x0 : x1 - d, sx === x0 ? x0 + d : x1, h - 1.5, oben, geschosse.map(g => ({a: z - 0.42, b: z + 0.42, ...g, glas: true})));

    // Haustür steht offen
    if (!tor) { const blatt = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.1, 0.06), moebel); blatt.geometry.translate(0.52, 0, 0); blatt.position.set(tuerX - 0.53, boden + 1.05, z1 - d / 2); blatt.rotation.y = -1.9; scene.add(blatt); }
    // Stufen vor Tür oder Tor, wenn der Boden drinnen höher liegt als draußen
    { const sx = tor ? x : tuerX, sb = tor ? 1.7 : 0.7, diff = boden - hoehe(sx, z1 + 0.6);
      for (let i = 1; i * 0.32 < diff; i++) festKasten(sx - sb, sx + sb, h - 1, boden - i * 0.32, z1 + (i - 1) * 0.45, z1 + i * 0.45, stein); }

    // Obergeschoss: Decke mit Treppenloch an der Rückwand, Treppe aus Holzstufen (je 25 cm)
    if (zweiStock) {
      const xs = x0 + d + 0.4, stufen = Math.ceil((decke - boden) / 0.25), stufe = (decke - boden) / stufen, lauf = stufen * 0.3, tz0 = z0 + d, tz1 = z0 + d + 1.0;
      for (let i = 0; i < stufen; i++) festKasten(xs + i * 0.3, xs + (i + 1) * 0.3, boden, boden + (i + 1) * stufe, tz0, tz1, moebel);
      festKasten(x0 + d, x1 - d, decke - 0.2, decke, tz1 + 0.05, z1 - d, dielen);
      festKasten(xs + lauf + 0.2, x1 - d, decke - 0.2, decke, tz0, tz1 + 0.05, dielen);
      festKasten(x0 + d, xs - 0.1, decke - 0.2, decke, tz0, tz1 + 0.05, dielen);
      // Geländer am Treppenloch
      festKasten(xs, xs + lauf + 0.2, decke, decke + 0.9, tz1 + 0.05, tz1 + 0.12, moebel, {durchsichtig: true});
      // Oben: Bett, Kommode
      kasten(x1 - d - 2.1, x1 - d - 0.1, decke, decke + 0.5, z1 - d - 1.1, z1 - d - 0.1, moebel);
      kasten(x0 + d + 0.1, x0 + d + 0.6, decke, decke + 1.0, z - 0.5, z + 0.7, moebel);
    }

    // Unten: Tisch, Bänke, Schrank – oder Heuballen und ein Karren in der Scheune
    if (tor) {
      for (const [hx, hz, n] of [[x0 + d + 0.8, z0 + d + 0.7, 3], [x1 - d - 0.8, z0 + d + 0.7, 2], [x1 - d - 0.8, z0 + d + 1.9, 1]]) for (let i = 0; i < n; i++) kasten(hx - 0.6, hx + 0.6, boden + i * 0.6, boden + (i + 1) * 0.6, hz - 0.45, hz + 0.45, heu);
      kasten(x - 2.2, x - 0.4, boden + 0.45, boden + 0.9, z0 + d + 1.8, z0 + d + 3.4, moebel);
    } else {
      kasten(x + 0.6, x + 2.2, boden + 0.7, boden + 0.78, z - 0.2, z + 0.8, moebel); kasten(x + 1.3, x + 1.5, boden, boden + 0.7, z + 0.2, z + 0.4, moebel);
      kasten(x + 0.6, x + 2.2, boden, boden + 0.45, z + 1.0, z + 1.35, moebel);
      kasten(x1 - d - 0.55, x1 - d, boden, boden + 1.9, z - 1.0, z + 0.3, moebel);
    }

    // Dach und Kamin
    const form = new THREE.Shape([new THREE.Vector2(-t / 2 - 0.5, 0), new THREE.Vector2(t / 2 + 0.5, 0), new THREE.Vector2(0, first)]);
    const dg = new THREE.ExtrudeGeometry(form, {depth: b + 0.8, bevelEnabled: false}); dg.rotateY(Math.PI / 2); dg.translate(-(b + 0.8) / 2, 0, 0);
    const dach = new THREE.Mesh(dg, schiefer); dach.position.set(x, oben, z); dach.castShadow = true; scene.add(dach);
    festKasten(x0, x1, oben - 0.05, oben + 0.15, z0, z1, stein, {kollision: false});
    festKasten(x + b / 2 - 1.6, x + b / 2 - 0.8, oben + first * 0.6 - 1.1, oben + first * 0.6 + 1.1, z - 0.4, z + 0.4, stein, {kollision: false});
    verschmelzeHaus();
    return H;
  }
  bauHaus = haus;

  // Bresche: Blöcke im Umkreis fallen heraus, das Haus wird ohne sie neu zusammengesetzt; Schutt und Staub
  brecheHauswand = (x, y, z, r) => {
    let n = 0;
    for (const H of HAEUSER) {
      if (!H.bloecke || x < H.x0 - r || x > H.x1 + r || z < H.z0 - r || z > H.z1 + r) continue;
      const weg = H.bloecke.filter(b => !b.weg && Math.hypot((b.box[0] + b.box[1]) / 2 - x, (b.box[2] + b.box[3]) / 2 - y, (b.box[4] + b.box[5]) / 2 - z) < r);
      if (!weg.length) continue;
      for (const b of weg) {
        b.weg = true; if (b.k) b.k.aktiv = false; n++;
        const cx = (b.box[0] + b.box[1]) / 2, cy = (b.box[2] + b.box[3]) / 2, cz = (b.box[4] + b.box[5]) / 2;
        for (let i = 0; i < 4; i++) teilchen(cx, cy, cz, 0x8f8572, 0.9, 2.2, (zufall() - 0.5) * 3, 1 + zufall() * 2, (zufall() - 0.5) * 3, 1.5, 0.6);
        for (let i = 0; i < 2; i++) { const sx = cx + (zufall() - 0.5) * 2, sz = cz + (zufall() - 0.5) * 2, s = 0.25 + zufall() * 0.35; kasten(sx - s, sx + s, hoehe(sx, sz) - 0.1, hoehe(sx, sz) + s * 0.8, sz - s, sz + s, stein, {kollision: false}); }
      }
      for (const [, e] of H.meshes) {
        if (!weg.some(b => e.liste.includes(b))) continue;
        const rest = e.liste.filter(q => !q.weg);
        e.m.geometry.dispose(); e.m.geometry = mergeGeometries(rest.map(q => q.geo));
      }
      for (const k of FENSTERGLAS) if (k.aktiv && Math.hypot((k.x0 + k.x1) / 2 - x, (k.y0 + k.y1) / 2 - y, (k.z0 + k.z1) / 2 - z) < r + 0.8) zerbrichGlas(k);
    }
    return n;
  };
  haus(40, -174, 14, 7, 5, 4, false);
  haus(-70, -170, 16, 9, 4, 4.5, true);
  haus(95, -168, 10, 6, 3.2, 3, true);
  { const x = -15, z = -178, h = hoehe(x, z), stein = weltMat(texBeton, 2, {color: 0xb9ab8c});
    kasten(x - 6, x + 6, h - 0.5, h + 5, z - 4, z - 3.4, stein); kasten(x - 6, x - 5.4, h - 0.5, h + 4, z - 3.4, z + 4, stein); kasten(x + 5.4, x + 6, h - 0.5, h + 2.5, z - 3.4, z + 1, stein);
    kasten(x - 6, x - 1, h - 0.5, h + 3.4, z + 3.4, z + 4, stein); }
}
// Schützenloch am Hang: Halbrund aus Sandsäcken zur See hin
function schuetzenloch(x, z) {
  const h = flachStelle(x, z, 1.6);
  for (let i = 0; i < 6; i++) { const a = Math.PI * 0.15 + i / 5 * Math.PI * 0.7, cx = x + Math.cos(a) * 1.2, cz = z + Math.sin(a) * 1.2; kasten(cx - 0.32, cx + 0.32, h - 0.3, h + 0.95, cz - 0.32, cz + 0.32, M.sandsack); }
  return h;
}

// ===================== Das Landungsboot (LCVP) =====================

const BOOT = {g: new THREE.Group(), rampe: new THREE.Group(), x: 8, z: 245, ankunftZ: 74, rampeWinkel: 0, gegner: []};
function baueBoot() {
  const g = BOOT.g; scene.add(g);
  const teil = (bx, by, bz, px, py, pz, m = M.boot) => { const b = new THREE.Mesh(new THREE.BoxGeometry(bx, by, bz), m); b.position.set(px, py, pz); b.castShadow = true; b.receiveShadow = true; g.add(b); return b; };
  teil(3.2, 0.12, 10.6, 0, -0.06, 0, M.bootBoden);
  // Niedrige Bordwand: stehend schauen die Helme gerade darüber, wer den Kopf nicht einzieht, wird getroffen
  teil(0.14, 1.45, 10.6, 1.6, 0.68, 0); teil(0.14, 1.45, 10.6, -1.6, 0.68, 0);
  teil(3.34, 1.45, 0.14, 0, 0.68, 5.3);
  teil(3.34, 0.9, 1.8, 0, 0.45, 4.4, M.bootInnen);
  teil(3.4, 0.8, 11, 0, -0.5, 0.2);
  // Bugrampe: dreht sich um die untere Vorderkante nach vorn ins Wasser
  BOOT.rampe.position.set(0, 0, -5.3); g.add(BOOT.rampe);
  // Rampe mit kleinem Fenster (laut Navy-Handbuch mit Stahlklappe, die sich nach innen herunterklappen ließ)
  const rteil = (b, h, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(b, h, 0.14), M.boot); m.position.set(x, y, 0); m.castShadow = true; BOOT.rampe.add(m); };
  rteil(3.2, 1.12, 0, 0.56); rteil(3.2, 0.19, 0, 1.455); rteil(1.4, 0.24, -0.9, 1.24); rteil(1.4, 0.24, 0.9, 1.24);
  BOOT.klappe = new THREE.Group(); BOOT.klappe.position.set(0, 1.12, 0.09); BOOT.rampe.add(BOOT.klappe);
  { const k = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.27, 0.03), M.stahl); k.position.y = 0.135; BOOT.klappe.add(k); }
  for (let y = 0.3; y < 1.5; y += 0.3) { if (y > 1.05 && y < 1.4) continue;   // keine Leiste quer über das Fenster
    const l = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.05, 0.05), M.bootInnen); l.position.set(0, y, 0.09); BOOT.rampe.add(l); }
  // Bootsführer hinten erhöht
  const fuehrer = soldat("gi"); fuehrer.position.set(1.0, 0.9, 4.6); fuehrer.rotation.y = Math.PI; g.add(fuehrer);
  bewegeSoldat(fuehrer, 0, 0, "steh");
}
// Weitere Boote der Welle, die neben uns anlanden
const BOOTE = [];
function begleitBoot(x, z, tempo) {
  const g = new THREE.Group(); scene.add(g);
  for (const [bx, by, bz, px, py, pz] of [[3.2, 0.12, 10.6, 0, -0.06, 0], [0.14, 1.45, 10.6, 1.6, 0.68, 0], [0.14, 1.45, 10.6, -1.6, 0.68, 0], [3.34, 1.45, 0.14, 0, 0.68, 5.3], [3.4, 0.8, 11, 0, -0.5, 0.2], [3.2, 1.55, 0.14, 0, 0.78, -5.3]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(bx, by, bz), M.boot); b.position.set(px, py, pz); b.castShadow = true; g.add(b);
  }
  for (let i = 0; i < 4; i++) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), figurMat("gi").helm); h.position.set((i % 2 - 0.5) * 1.2, 1.5, -2 + Math.floor(i / 2) * 1.4); g.add(h); }
  BOOTE.push({g, x, z, tempo, ziel: 70 + zufall() * 10, versatz: z - 250, sinkt: 0, helme: g.children.slice(-4), rampe: g.children[5]});
}

// ===================== Welt aufbauen =====================

baueKasematte(BUNKER, 1);
baueKasematte(BUNKER2, -1);
baueMGNest();
baueRingstand(RINGSTAENDE.werfer, true);
baueRingstand(RINGSTAENDE.mg, true);
const LOECHER = [schuetzenloch(-22, -121), schuetzenloch(-40, -112)];

// Gelände erst jetzt, damit die Abflachungen unter den Stellungen drin sind
baueGelaende();
baueWasser();
baueGraben();
baueDraht();
baueBoot();
{
  // Panzersperren in Reihen, am Wasser dichter; Pfähle mit Minen weiter draußen
  // Direkt vor der Rampe (x = 8) bleibt eine Gasse frei, sonst rennt man beim Aussteigen gegen einen Pfahl
  for (const zr of [6, 18, 31]) for (let x = -150; x < 150; x += 7 + zufall() * 5) { const ix = x + (zufall() - 0.5) * 3, iz = zr + (zufall() - 0.5) * 4; if (Math.abs(ix - 8) > 2.6) igel(ix, iz); }
  for (let x = -146; x < 150; x += 11 + zufall() * 6) { const pz = 44 + zufall() * 8; if (Math.abs(x - 8) > 2.6) pfahl(x, pz); }
  const bootsgasse = (x) => [8, -30, 28, -10, 46, -54].some(b => Math.abs(x - b) < 3.6);
  for (let x = -150; x < 150; x += 12 + zufall() * 7) { const rz = 36 + zufall() * 5; if (!bootsgasse(x)) holzrampe(x, rz, zufall() < 0.55); }
  for (let x = -148; x < 150; x += 10 + zufall() * 8) { const tz = 58 + zufall() * 8; if (!bootsgasse(x)) belgischesTor(x, tz); }
  sherman(-18, 14, 0.4); sherman(64, -40, -0.2);
  bootWrack(46, 41, 0.5); bootWrack(-72, 50, -0.3);
  for (let i = 0; i < 9; i++) minenSchild(MINENFELD.x0 + i * 7, MINENFELD.z1 + 1 + (zufall() - 0.5) * 2);
  for (let i = 0; i < 14; i++) MINEN.push({x: MINENFELD.x0 + 3 + zufall() * (MINENFELD.x1 - MINENFELD.x0 - 6), z: MINENFELD.z0 + 3 + zufall() * (MINENFELD.z1 - MINENFELD.z0 - 6), scharf: true});
  for (let i = 0; i < 70; i++) { const x = -140 + zufall() * 280, z = -90 - zufall() * 55; if (BUNKER_LISTE.some(b => Math.hypot(x - b.x, z - b.z) < 12) || [MGNEST, RINGSTAENDE.werfer, RINGSTAENDE.mg].some(r => Math.hypot(x - r.x, z - r.z) < 6)) continue; busch(x, z, 0.8 + zufall() * 1.2); }
  for (const [x, z, t] of [[-30, 244, 6.2], [28, 252, 6.0], [-10, 262, 5.8], [46, 240, 6.3], [-54, 256, 6.1]]) begleitBoot(x, z, t);
}
