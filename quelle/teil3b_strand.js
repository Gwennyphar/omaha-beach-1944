
// ===================== Das Grauen am Strand: Gefallene, Verwundete, Feuer, Gerümpel =====================

// Eigener Zufall fuer die Ausstattung, damit die uebrige Welt unveraendert bleibt
let saatStrand = 66;
function zufallStrand() { saatStrand = (saatStrand * 1664525 + 1013904223) >>> 0; return saatStrand / 4294967296; }
const zs = (a, b) => a + zufallStrand() * (b - a);

// Statische Teile sammeln und je Material zu einem einzigen Netz verschmelzen (wenige Zeichenaufrufe)
const STATISCH = new Map();
function sammleStatisch(objekt) {
  objekt.updateMatrixWorld(true);
  objekt.traverse((m) => {
    if (!m.isMesh || m.material === M.unsichtbar) return;

    // Unsichtbare Teile und Teile unter unsichtbaren Eltern (weggelegte Waffe) ueberspringen
    let p = m, sichtbar = true;
    while (p) { if (!p.visible) sichtbar = false; p = p.parent; }
    if (!sichtbar) return;

    const geo = m.geometry.clone();
    geo.applyMatrix4(m.matrixWorld);
    for (const name of Object.keys(geo.attributes)) if (!["position", "normal", "uv"].includes(name)) geo.deleteAttribute(name);
    const nichtIndiziert = geo.index ? geo.toNonIndexed() : geo;
    if (!STATISCH.has(m.material)) STATISCH.set(m.material, []);
    STATISCH.get(m.material).push(nichtIndiziert);
  });
  if (objekt.parent) objekt.parent.remove(objekt);
}
function verschmelzeStatisch() {
  for (const [mat, liste] of STATISCH) {
    const geo = mergeGeometries(liste);
    if (!geo) continue;
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true; m.receiveShadow = true; scene.add(m);
  }
  STATISCH.clear();
}

// Liegende Figur: auf dem Ruecken oder auf dem Bauch
// Rueckenlage: Kopf zeigt nach (-sin dreh, -cos dreh); Bauchlage: Kopf zeigt nach (sin dreh, cos dreh)
function lege(g, x, z, dreh, rueckenlage) {
  const h = Math.max(hoehe(x, z), -0.9);
  g.rotation.order = "YXZ";
  g.rotation.set(rueckenlage ? -Math.PI / 2 : Math.PI / 2, dreh, 0);
  g.position.set(x, h + 0.17, z);
}
function gefallener(x, z) {
  const g = soldat("gi"), {beine, arme, kopf, waffe} = g.userData, ruecken = zufallStrand() < 0.5;
  lege(g, x, z, zs(0, 6.28), ruecken);

  // Verdrehte Glieder: jeder liegt anders
  for (const a of arme) { a.schulter.rotation.set(zs(-2.8, 0.3), 0, zs(-1.2, 1.2)); a.ellbogen.rotation.x = zs(-1.6, 0); }
  for (const b of beine) { b.huefte.rotation.set(zs(-1.1, 0.2), 0, zs(-0.4, 0.4)); b.knie.rotation.x = zs(0, 1.4); }
  kopf.rotation.set(zs(-0.4, 0.4), zs(-0.9, 0.9), 0);

  // Viele haben ihr Gewehr verloren; es liegt dann daneben
  if (zufallStrand() < 0.6) {
    waffe.visible = false;
    if (zufallStrand() < 0.6) gewehrAmBoden(x + zs(-1.5, 1.5), z + zs(-1.5, 1.5));
  }
  sammleStatisch(g);
}

// Gerümpel
const GERUEMPEL_MAT = {
  oliv: new THREE.MeshLambertMaterial({color: 0x4d5233}),
  helm: figurMat("gi").helm,
  pack: figurMat("gi").gepaeck,
  holz: figurMat("gi").holz,
  metall: figurMat("gi").metall,
  weste: new THREE.MeshLambertMaterial({color: 0x8a8462}),
  verbrannt: new THREE.MeshLambertMaterial({color: 0x1d1a17}),
  krater: new THREE.MeshLambertMaterial({color: 0x3b3428, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}),
  kraterRand: new THREE.MeshLambertMaterial({color: 0x5e5340, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1})
};
function teilAmBoden(geo, mat, x, z, hoch) {
  const m = new THREE.Mesh(geo, mat), h = Math.max(hoehe(x, z), -0.9);
  m.position.set(x, h + hoch, z);
  m.rotation.set(zs(-0.3, 0.3), zs(0, 6.28), zs(-0.3, 0.3));
  scene.add(m); sammleStatisch(m);
}
function gewehrAmBoden(x, z) {
  const g = new THREE.Group(), h = Math.max(hoehe(x, z), -0.9);
  const schaft = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.9), GERUEMPEL_MAT.holz); g.add(schaft);
  const lauf = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.35, 6), GERUEMPEL_MAT.metall); lauf.rotation.x = Math.PI / 2; lauf.position.set(0, 0.03, 0.6); g.add(lauf);
  g.position.set(x, h + 0.05, z); g.rotation.set(0, zs(0, 6.28), zufallStrand() < 0.5 ? Math.PI / 2 : 0); scene.add(g); sammleStatisch(g);
}
const RUEMPEL_GEO = [
  [new THREE.SphereGeometry(0.15, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), GERUEMPEL_MAT.helm, 0.02],
  [new THREE.BoxGeometry(0.3, 0.36, 0.16), GERUEMPEL_MAT.pack, 0.08],
  [new THREE.BoxGeometry(0.5, 0.3, 0.3), GERUEMPEL_MAT.oliv, 0.15],
  [new THREE.BoxGeometry(0.17, 0.34, 0.46), GERUEMPEL_MAT.oliv, 0.09],
  [new THREE.CylinderGeometry(0.3, 0.3, 0.9, 10).rotateZ(Math.PI / 2), M.rost, 0.28],
  [new THREE.TorusGeometry(0.22, 0.05, 6, 12).rotateX(Math.PI / 2), GERUEMPEL_MAT.weste, 0.05],
  [new THREE.BoxGeometry(0.25, 0.05, 2.5), M.holz, 0.03],
  [new THREE.CylinderGeometry(0.045, 0.045, 1.4, 8).rotateX(Math.PI / 2), GERUEMPEL_MAT.oliv, 0.05],
  [new THREE.BoxGeometry(0.22, 0.2, 0.1), GERUEMPEL_MAT.pack, 0.05],
  [new THREE.BoxGeometry(1.2, 0.08, 0.7), GERUEMPEL_MAT.verbrannt, 0.04]
];

// Granattrichter: echte Mulde im Gelaende (das Netz hat 2 m Raster, darum mindestens 2 m Halbmesser)
function krater(x, z, r, sofort = false) {
  if (hoehe(x, z) < 0.05 && z > 0) return;
  for (const f of FLACH) if (Math.hypot(x - f.x, z - f.z) < f.r + 5) return;
  const halb = Math.max(2, r * 1.3);
  graebeKrater(x, z, halb, Math.min(1.6, 0.4 + halb * 0.27), sofort);
}

// ===================== Feuer: brennende Boote und Panzer =====================

const FEUER = [];
const flammeAussen = new THREE.MeshBasicMaterial({color: 0xff6a1a, transparent: true, opacity: 0.8, depthWrite: false});
const flammeInnen = new THREE.MeshBasicMaterial({color: 0xffd36a, transparent: true, opacity: 0.9, depthWrite: false});
const flammeGeo = new THREE.ConeGeometry(0.5, 1.6, 7, 1, true).translate(0, 0.8, 0);
function feuer(x, y, z, staerke, dauer = Infinity) {
  const zungen = [];
  for (let i = 0; i < 3 + Math.round(staerke * 3); i++) {
    const g = new THREE.Group(), s = staerke * zs(0.6, 1.2);
    g.position.set(x + zs(-1.2, 1.2) * staerke, y, z + zs(-1.2, 1.2) * staerke); scene.add(g);
    const a = new THREE.Mesh(flammeGeo, flammeAussen); a.scale.setScalar(s); g.add(a);
    const b = new THREE.Mesh(flammeGeo, flammeInnen); b.scale.setScalar(s * 0.55); g.add(b);
    zungen.push({g, s, phase: zs(0, 6.28)});
  }
  const rauch = {x, y: y + 1.5, z, staerke: Math.min(1.6, staerke * 1.3)};
  RAUCHQUELLEN.push(rauch);
  FEUER.push({x, y, z, staerke, zungen, dauer, rauch});
}
// Zwei flackernde Lichter an den groessten Braenden
const FEUERLICHT = [];
function feuerLicht(x, y, z) { const l = new THREE.PointLight(0xff8a3a, 60, 28, 1.6); l.position.set(x, y + 1.5, z); scene.add(l); FEUERLICHT.push(l); }

function brennendesBoot(x, z, dreh) {
  bootWrack(x, z, dreh);
  feuer(x, Math.max(hoehe(x, z), -0.6) + 0.4, z, 1.6);
}

// ===================== Verwundete: liegen, sitzen, kriechen, rufen =====================

const VERWUNDETE = [];
function verwundeter(art, x, z, dreh) {
  const g = soldat("gi"), u = g.userData;
  const v = {art, g, x, z, dreh, phase: zs(0, 6.28), weg: 0, pause: zs(1, 4), rufZeit: zs(4, 14)};
  if (art === "winkt" || art === "liegt") { lege(g, x, z, dreh, true); u.waffe.visible = false; }
  if (art === "kriecht") lege(g, x, z, dreh, false);
  if (art === "sitzt") {
    // Mit dem Ruecken an Kiesdamm oder Panzersperre, Beine nach vorn (Blick nach +z gedreht um dreh)
    g.position.set(x, hoehe(x, z), z); g.rotation.y = dreh;
    u.koerper.position.y = -0.78; u.koerper.rotation.x = -0.35;
    for (const b of u.beine) { b.huefte.rotation.x = -Math.PI / 2 + 0.35; b.knie.rotation.x = 0.15; }
    u.beine[1].knie.rotation.x = 0.9; u.beine[1].huefte.rotation.x = -1.0;
    u.waffe.visible = false;
  }
  if (art === "sanitaeter") {
    // Sanitaeter kniet neben einem Verwundeten: weisse Armbinden und Helmkreis mit rotem Kreuz
    g.position.set(x, hoehe(x, z), z); g.rotation.y = dreh; u.waffe.visible = false;
    const weiss = new THREE.MeshLambertMaterial({color: 0xe8e4d8}), rot = new THREE.MeshLambertMaterial({color: 0xa01c16});
    const scheibe = new THREE.Mesh(new THREE.CircleGeometry(0.07, 12), weiss); scheibe.position.set(0, 0.07, 0.148); scheibe.rotation.x = -0.3; u.kopf.add(scheibe);
    const k1 = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.025), rot), k2 = new THREE.Mesh(new THREE.PlaneGeometry(0.025, 0.09), rot);
    k1.position.set(0, 0.071, 0.152); k2.position.copy(k1.position); k1.rotation.x = k2.rotation.x = -0.3; u.kopf.add(k1, k2);
    for (const a of u.arme) { const binde = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.08, 10), weiss); binde.position.y = -0.12; a.schulter.add(binde); }
  }
  VERWUNDETE.push(v);
  return v;
}
function bewegeVerwundete(dt) {
  for (const v of VERWUNDETE) {
    const u = v.g.userData, t = laufzeit + v.phase;
    // Die Flut kommt über die Verwundeten, die nicht mehr wegkommen
    if (v.ertrunken) continue;
    if (v.art !== "sanitaeter" && pegelBei(v.x, v.z) - hoehe(v.x, v.z) > 0.3) { v.ertrunken = true; continue; }
    if (Math.abs(v.x - spieler.x) > 90 || Math.abs(v.z - spieler.z) > 90) continue;

    if (v.art === "winkt") {
      // Ein Arm hebt sich immer wieder und winkt nach Hilfe, ein Bein angezogen
      u.arme[1].schulter.rotation.x = -1.3 - Math.max(0, Math.sin(t * 0.7)) * 0.9; u.arme[1].ellbogen.rotation.x = -0.3 + Math.sin(t * 5) * 0.35;
      u.arme[0].schulter.rotation.x = -0.5; u.arme[0].ellbogen.rotation.x = -1.6;
      u.beine[0].huefte.rotation.x = -0.9; u.beine[0].knie.rotation.x = 1.5 + Math.sin(t * 0.9) * 0.15;
      u.kopf.rotation.y = Math.sin(t * 0.5) * 0.6;
    }
    if (v.art === "liegt") {
      // Haelt sich den Bauch und waelzt sich leicht
      for (const a of u.arme) { a.schulter.rotation.x = -0.6; a.ellbogen.rotation.x = -1.9; }
      u.beine[0].huefte.rotation.x = -0.7 + Math.sin(t * 1.3) * 0.2; u.beine[0].knie.rotation.x = 1.3;
      v.g.rotation.z = Math.sin(t * 0.8) * 0.18;
      u.kopf.rotation.x = Math.sin(t * 1.1) * 0.25;
    }
    if (v.art === "sitzt") {
      // Haelt das verletzte Bein, wiegt den Oberkoerper
      u.arme[0].schulter.rotation.x = -1.1; u.arme[0].ellbogen.rotation.x = -0.4;
      u.arme[1].schulter.rotation.x = -0.9 + Math.sin(t * 2.2) * 0.12; u.arme[1].ellbogen.rotation.x = -0.7;
      u.koerper.rotation.x = -0.35 + Math.sin(t * 1.4) * 0.08;
      u.kopf.rotation.x = 0.35 + Math.sin(t * 0.6) * 0.15;
    }
    if (v.art === "kriecht") {
      // Robbt muehsam in Kopfrichtung Richtung Kiesdamm, haelt erschoepft an
      if (v.pause > 0) v.pause -= dt;
      else {
        v.weg += dt;
        const vor = 0.32 * dt;
        v.x += Math.sin(v.dreh) * vor; v.z += Math.cos(v.dreh) * vor;
        if (v.z < -55) v.z = -55;
        if (v.weg > 3 + v.phase) { v.weg = 0; v.pause = zs(2, 6); }
        v.g.position.set(v.x, Math.max(hoehe(v.x, v.z), -0.9) + 0.17, v.z);
      }
      const k = v.pause > 0 ? 0 : t * 3;
      u.arme[0].schulter.rotation.x = -2.6 + Math.sin(k) * 0.5; u.arme[1].schulter.rotation.x = -2.6 - Math.sin(k) * 0.5;
      u.arme[0].ellbogen.rotation.x = -0.8; u.arme[1].ellbogen.rotation.x = -0.8;
      u.beine[0].huefte.rotation.z = 0.3 + Math.sin(k) * 0.2; u.beine[0].knie.rotation.x = 0.8 + Math.sin(k) * 0.4;
      u.kopf.rotation.x = -0.5;
    }
    if (v.art === "sanitaeter") {
      // Kniet und verbindet: Haende arbeiten ueber dem Verwundeten
      bewegeSoldat(v.g, 0, 0, "hocke");
      u.arme[0].schulter.rotation.x = -1.0 + Math.sin(t * 3.1) * 0.25; u.arme[0].ellbogen.rotation.x = -0.5;
      u.arme[1].schulter.rotation.x = -1.0 + Math.cos(t * 2.7) * 0.25; u.arme[1].ellbogen.rotation.x = -0.6;
      u.koerper.rotation.x = 0.45; u.kopf.rotation.x = 0.5;
    }

    // Rufe nach dem Sanitaeter, wenn man nah genug ist
    v.rufZeit -= dt;
    if (v.rufZeit <= 0) {
      v.rufZeit = zs(9, 20);
      const d = Math.hypot(v.x - spieler.x, v.z - spieler.z);
      if (d < 22 && v.art !== "sanitaeter" && !v.ertrunken) ruf(v.art === "sitzt" ? ["Medic!", "Medic! Over here!", "My leg... my leg!"] : v.art === "kriecht" ? ["Help me!", "Somebody help me!", "I can't feel my legs"] : ["Medic!", "Mama...", "I'm hit! Medic!"], d);
    }
  }
}
// Sprachausgabe des Browsers, leise und nur einer zur Zeit.
// Männerstimmen bevorzugt; die natürlichen Stimmen (Edge: „Online (Natural)“) klingen am echtesten.
// Gibt es keine Männerstimme, wird die vorhandene Stimme tiefer gestellt.
let rufLaeuft = false;
const MAENNERSTIMME = /david|mark|guy|christopher|eric|roger|steffan|andrew|brian|ryan|thomas|daniel|alex|fred|george|james|oliver|stefan|conrad|killian|florian|ralf|male|männlich/i;
const FRAUENSTIMME = /zira|hedda|katja|amala|female|aria|jenny|michelle|emma|ava|samantha|victoria|karen|moira|susan|hazel|libby|sonia|anna|helena|elsa|seraphina|louisa/i;
function maennerStimmen(sprache) {
  const alle = window.speechSynthesis ? speechSynthesis.getVoices() : [], la = (v) => v.lang.replace("_", "-");
  const maenner = alle.filter(v => MAENNERSTIMME.test(v.name) && !FRAUENSTIMME.test(v.name));
  const genau = maenner.filter(v => la(v) === sprache), gleicheSprache = maenner.filter(v => la(v).slice(0, 2) === sprache.slice(0, 2));
  const liste = genau.length ? genau : gleicheSprache;
  const natuerlich = liste.filter(v => /natural|online|neural/i.test(v.name));
  return natuerlich.length ? natuerlich : liste;
}
function ruf(saetze, abstand, sprache = "en-US") {
  try {
    if (rufLaeuft || !window.speechSynthesis || pausiert || TEST) return;
    const u = new SpeechSynthesisUtterance(saetze[Math.floor(zufallStrand() * saetze.length)]);
    const stimmen = maennerStimmen(sprache), stimme = stimmen[Math.floor(zufallStrand() * stimmen.length)];
    u.lang = sprache; u.rate = 1.05; u.volume = Math.max(0.15, 0.8 - abstand / 30);
    // Jeder Mann klingt etwas anders; ohne Männerstimme deutlich tiefer
    if (stimme) { u.voice = stimme; u.pitch = 0.85 + zufallStrand() * 0.2; } else u.pitch = 0.5 + zufallStrand() * 0.1;
    u.onend = u.onerror = () => { rufLaeuft = false; };
    rufLaeuft = true; speechSynthesis.speak(u);
    setTimeout(() => { rufLaeuft = false; }, 4000);
  } catch (e) { rufLaeuft = false; }
}
// Tote treiben in der Brandung
const TREIBENDE = [];
function treibender(x, z) {
  const g = soldat("gi"); lege(g, x, z, zs(0, 6.28), false); g.userData.waffe.visible = false;
  for (const a of g.userData.arme) a.schulter.rotation.x = zs(-2.6, -1.5);
  TREIBENDE.push({g, x, z});
}

function bewegeFeuer(dt) {
  for (let i = FEUER.length - 1; i >= 0; i--) {
    const f = FEUER[i];

    // Kurze Braende (nach Explosionen) erloeschen wieder
    f.dauer -= dt;
    if (f.dauer <= 0) { for (const z of f.zungen) scene.remove(z.g); RAUCHQUELLEN.splice(RAUCHQUELLEN.indexOf(f.rauch), 1); FEUER.splice(i, 1); continue; }

    if (Math.abs(f.x - spieler.x) > 150 || Math.abs(f.z - spieler.z) > 170) continue;
    const klein = f.dauer < 3 ? f.dauer / 3 : 1;
    for (const z of f.zungen) {
      const t = laufzeit * 9 + z.phase;
      z.g.scale.set(klein * (1 + Math.sin(t * 1.3) * 0.12), klein * (0.8 + Math.abs(Math.sin(t)) * 0.45 + Math.sin(t * 2.7) * 0.1), klein * (1 + Math.cos(t * 1.1) * 0.12));
      z.g.rotation.y += dt * 2;
    }
    if (zufall() < dt * 10 * f.staerke) teilchen(f.x + (zufall() - 0.5) * 2 * f.staerke, f.y + 0.6, f.z + (zufall() - 0.5) * 2 * f.staerke, zufall() < 0.5 ? 0xff7a20 : 0xffc040, 0.5 * f.staerke, 0.6, (zufall() - 0.5) * 0.6, 2.5 + zufall() * 2, (zufall() - 0.5) * 0.6, 1.2, 0.85);
  }
  for (const l of FEUERLICHT) l.intensity = 45 + Math.sin(laufzeit * 17 + l.position.x) * 12 + Math.sin(laufzeit * 31) * 8;
  for (const tr of TREIBENDE) tr.g.position.y = Math.max(wellenHoehe(tr.x, tr.z, laufzeit) - 0.08, hoehe(tr.x, tr.z) + 0.17);
}

{
  // Liegengebliebene und brennende Landungsboote in der Brandung, brennende Panzer am Strand
  brennendesBoot(-34, 38, 0.35); brennendesBoot(26, 52, -0.25); brennendesBoot(92, 34, 0.7); brennendesBoot(-98, 42, -0.5);
  bootWrack(-120, 46, 0.2); bootWrack(130, 44, -0.4);
  feuer(46, Math.max(hoehe(46, 41), -0.6) + 0.5, 41, 0.9);
  sherman(-52, -10, 1.2); feuer(-52, hoehe(-52, -10) + 2.2, -10, 0.9);
  feuer(-18, hoehe(-18, 14) + 2.2, 14, 0.8);
  sherman(104, 22, -0.6); feuer(104, hoehe(104, 22) + 2.2, 22, 0.9);
  feuerLicht(-34, Math.max(hoehe(-34, 38), -0.6), 38); feuerLicht(-52, hoehe(-52, -10) + 1.5, -10);

  // Granattrichter im Sand, nicht unter Panzersperren und Wracks
  const besetzt = (x, z, r) => IGEL.some(i => Math.hypot(i.x - x, i.z - z) < r + 1.5) || [[-18, 14], [64, -40], [-52, -10], [104, 22]].some(([px, pz]) => Math.hypot(px - x, pz - z) < r + 4);
  for (let i = 0; i < 40; i++) { const x = zs(-120, 130), z = zs(-52, 24), r = zs(2.2, 3.6); if (Math.abs(x - 8) > 4 && !besetzt(x, z, r * 1.5)) krater(x, z, r, false); }
  gelaende.geometry.computeVertexNormals();

  // Gefallene: in der Brandung dicht, auf dem Sand verstreut, am Kiesdamm gehaeuft; der Laufweg vom Boot bleibt frei
  const frei = (x, z) => Math.abs(x - 8) > 2.5 || z < -60 || z > 60;
  for (let i = 0; i < 26; i++) { const x = zs(-110, 120), z = zs(14, 40); if (frei(x, z)) gefallener(x, z); }
  for (let i = 0; i < 26; i++) { const x = zs(-100, 110), z = zs(-50, 14); if (frei(x, z)) gefallener(x, z); }
  for (let i = 0; i < 12; i++) { const x = zs(-70, 80), z = zs(-56, -52); if (frei(x, z)) gefallener(x, z); }
  for (let i = 0; i < 9; i++) { const x = zs(-40, 60), z = zs(-12, 30); if (frei(x, z)) gefallener(x, z); }

  // Gerümpel: Helme, Gepaeck, Kisten, Kanister, Faesser, Schwimmwesten, Planken, Bazookas
  for (let i = 0; i < 340; i++) {
    const x = zufallStrand() < 0.6 ? zs(-50, 70) : zs(-130, 140), z = zs(-56, 44);
    if (!frei(x, z)) continue;
    const [geo, mat, hoch] = RUEMPEL_GEO[Math.floor(zufallStrand() * RUEMPEL_GEO.length)];
    teilAmBoden(geo, mat, x, z, hoch);
  }
  for (let i = 0; i < 40; i++) gewehrAmBoden(zs(-90, 100), zs(-55, 30));


  verschmelzeStatisch();

  // Verwundete nahe am Weg des Spielers
  verwundeter("winkt", 14, 22, 0.4);
  verwundeter("sitzt", 3, -53.5, 0);
  verwundeter("sitzt", 18, -54, 0.2);
  verwundeter("liegt", -4, -20, 2.1);
  verwundeter("kriecht", 12, 8, Math.PI + 0.15);
  verwundeter("kriecht", -14, -30, Math.PI - 0.2);
  verwundeter("liegt", 30, -46, 0.8);
  verwundeter("winkt", -24, 4, 1.8);
  verwundeter("liegt", 21.2, -50.5, 1.6);
  verwundeter("sanitaeter", 21.0, -49.6, Math.PI);
  for (const [x, z] of [[-12, 46], [30, 44], [60, 48], [-60, 42], [5, 52]]) treibender(x, z);
}

// ===================== Hinterland: Wallhecken (Bocage), Obstwiese, Bäume =====================
{
  const wallMat = new THREE.MeshLambertMaterial({color: 0x4d5530}), laub = new THREE.MeshLambertMaterial({color: 0x3e4a26}), apfel = new THREE.MeshLambertMaterial({color: 0x4f6129}), rinde = new THREE.MeshLambertMaterial({color: 0x4a3c2c});
  const baum = (x, z, hoch, krone, mat) => {
    const h = hoehe(x, z);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, hoch, 6), rinde); st.position.set(x, h + hoch / 2, z); scene.add(st); sammleStatisch(st);
    const kr = new THREE.Mesh(new THREE.IcosahedronGeometry(krone, 1), mat); kr.position.set(x, h + hoch + krone * 0.6, z); kr.scale.y = 0.8; scene.add(kr); sammleStatisch(kr);
    sperre(x - 0.3, x + 0.3, h - 1, h + hoch + krone, z - 0.3, z + 0.3);
  };

  // Erdwall mit Gebüsch obendrauf; hält auf und verdeckt, Lücken als Durchgänge
  let baumAnteil = 0.18;
  const wall = (ax, az, bx, bz, luecken) => {
    const l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / 4);
    for (const [lx, lz] of luecken) DURCHGAENGE.push({x: lx, z: lz, quer: Math.abs(bx - ax) > Math.abs(bz - az) ? "z" : "x"});
    for (let i = 0; i < n; i++) {
      const x = ax + (bx - ax) * (i + 0.5) / n, z = az + (bz - az) * (i + 0.5) / n;
      if (luecken.some(([lx, lz]) => Math.hypot(lx - x, lz - z) < 4)) continue;
      const h = hoehe(x, z), laengs = Math.abs(bx - ax) > Math.abs(bz - az), s = l / n;
      const b = new THREE.Mesh(new THREE.BoxGeometry(laengs ? s + 0.2 : 2.2, 1.6, laengs ? 2.2 : s + 0.2), wallMat); b.position.set(x, h + 0.3, z); scene.add(b); sammleStatisch(b);
      // Der Erdwall ist brusthoch: man kommt nicht hinüber, kann aber darüber schießen; das Gebüsch oben verdeckt nur
      kasten(x - (laengs ? s / 2 : 1.1), x + (laengs ? s / 2 : 1.1), h - 1, h + 1.2, z - (laengs ? 1.1 : s / 2), z + (laengs ? 1.1 : s / 2), M.unsichtbar);
      const k = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1 + zufallStrand() * 0.6, 0), laub); k.position.set(x + zs(-0.5, 0.5), h + 1.6, z + zs(-0.5, 0.5)); k.scale.y = 0.75; scene.add(k); sammleStatisch(k);
      if (zufallStrand() < baumAnteil) baum(x, z, zs(5, 8), zs(2, 3), laub);
    }
  };
  wall(-160, -196, 160, -196, [[0, -196], [64, -196], [-90, -196]]);
  wall(-160, -236, 160, -236, [[0, -236], [-60, -236], [70, -236]]);
  wall(-112, -196, -112, -236, [[-112, -215]]);
  wall(112, -196, 112, -236, [[112, -220]]);
  wall(-30, -196, -30, -236, [[-30, -210]]);

  // Bocage weiter im Hinterland: kleine Felder, Hohlweg zwischen zwei Wallhecken, Querhecken mit Durchlass am Weg
  baumAnteil = 0.35;
  wall(-9, -240, -9, -436, [[-9, -262], [-9, -300], [-9, -352], [-9, -398]]);
  wall(9, -240, 9, -436, [[9, -270], [9, -318], [9, -362], [9, -392]]);
  for (const zq of [-280, -330, -380]) wall(-160, zq, 160, zq, [[0, zq], [-60, zq], [55, zq], [-115, zq], [110, zq]]);
  wall(-70, -240, -70, -436, [[-70, -305], [-70, -355]]);
  wall(70, -240, 70, -436, [[70, -300], [70, -350], [70, -410]]);

  // Obstwiese hinter dem Hof
  for (let x = 22; x <= 62; x += 7) for (let z = -203; z >= -228; z -= 7) baum(x + zs(-1, 1), z + zs(-1, 1), zs(1.6, 2.2), zs(1.3, 1.8), apfel);

  // Einzelne hohe Bäume an den Höfen
  for (const [x, z] of [[-84, -180], [-58, -184], [28, -184], [58, -186], [108, -178], [-24, -188]]) baum(x, z, zs(7, 10), zs(2.5, 3.5), laub);
  verschmelzeStatisch();
}

// Weiler am Ende des Hohlwegs
const WEILER = [bauHaus(-26, -412, 12, 7, 4.5, 4, false), bauHaus(26, -416, 14, 8, 4, 4.5, true), bauHaus(34, -392, 9, 6, 3.5, 3, false)];
