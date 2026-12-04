
// ===================== Gegner =====================

const FEINDE = [];
function feind(gruppe, x, z, art, blick = 0) {
  const g = soldat("de", art === "mg" ? "mg" : "gewehr"), y = hoehe(x, z);
  g.position.set(x, y, z); g.rotation.y = blick;
  const f = {g, gruppe, art, x, y, z, blick, lebt: true, fall: 0, feuer: 1 + zufall() * 3, salve: 0, sicht: 0, sieht: false, pruef: zufall() * 0.3, phase: zufall() * 6};
  FEINDE.push(f);
  return f;
}
{
  // Laufgraben oben, MG in der Mitte; MG-Nest im Hang; zwei Schützenlöcher; Geschützbedienung im Bunker
  for (const x of [-92, -64, -38, -20, 3, 28, 52, 80, 104]) { const f = feind("graben", x, GRABEN_Z + 1, x === -20 ? "mg" : "gewehr"); if (x === -20) Object.assign(f, {name: "Grenadier Riedel", nachruf: "Das MG im Graben ist still."}); }
  // Reserve sitzt im Unterstand: sichtbar, aber ahnungslos, bis Alarm kommt oder jemand hereinkommt
  for (const u of UNTERSTAENDE) { const f = feind("reserve", u.x + 0.4, u.hinten + 1.2, "gewehr"); f.versteckt = true; f.unterstand = u; f.g.rotation.y = zufall() - 0.5; }
  feind("nest", MGNEST.x, MGNEST.z, "mg"); feind("nest", MGNEST.x + 0.8, MGNEST.z - 0.9, "gewehr");
  feind("loch", -22, -122.2, "gewehr"); feind("loch", -40, -113.2, "gewehr");
  for (const [B, gruppe] of [[BUNKER, "bunker"], [BUNKER2, "bunker2"]]) for (const [dx, dz] of [[-1.5, -1.2], [0.2, 1.4], [-2.6, 0.8]]) { const f = feind(gruppe, B.x + B.s * dx, B.z + dz, "crew", B.s * Math.PI / 2); f.y = B.h; f.g.position.y = B.h; }

  // Ringstände wie in WN 62: einer mit MG, einer mit 5-cm-Granatwerfer
  // Am MG über dem Strand: ein zäher, erfahrener Schütze (erfundene Figur)
  Object.assign(feind("ring", RINGSTAENDE.mg.x, RINGSTAENDE.mg.z, "mg"), {name: "Gefreiter Wedekamp", zaeh: 2, nachruf: "Das MG über dem Strand schweigt."});
  // Ein Leutnant lenkt als Beobachter das Feuer der Artillerie (erfundene Figur)
  Object.assign(feind("werfer", RINGSTAENDE.werfer.x - 0.4, RINGSTAENDE.werfer.z - 0.3, "crew", 0), {name: "Leutnant Sommer", beobachter: true, nachruf: "Die Artillerie schießt jetzt ohne Beobachter – seltener und ungezielter."}); feind("werfer", RINGSTAENDE.werfer.x + 0.6, RINGSTAENDE.werfer.z - 0.6, "gewehr");
}
const lebende = (gruppe) => FEINDE.filter(f => f.gruppe === gruppe && f.lebt).length;
function toete(f, grund) {
  if (!f.lebt) return;
  f.lebt = false; f.fall = 0.01; f.weg = null; f.geduckt = 0;
  if (f.name && !sieg) melde(`${f.name} ist gefallen. ${f.nachruf || ""}`, 3.5);
  if (zufall() < 0.3) ruf(["Sanitäter!", "Mich hat's erwischt!", "Ahh – Sani!"], Math.hypot(f.g.position.x - spieler.x, f.g.position.z - spieler.z), "de-DE");
  if (grund === "schuss") statistik.treffer++;
}

// ===================== Kameraden =====================

const GIS = [];
{
  // Im eigenen Boot drei Reihen zu fünf Gliedern, dicht gedrängt (ein LCVP fasste bis zu 36 Mann); dein Platz ist im zweiten Glied in der Mitte.
  // Dazu Männer aus früheren Wellen, die schon am Strand in Deckung liegen
  // Wie schlimm es dein Boot trifft, entscheidet jede Fahrt neu: Die Boote der zweiten Welle erlebten alles, von fast ohne
  // Verluste bis zum Volltreffer. An der Rampe fallen ruhig 0–1, unter Feuer 2–4, schwer 1–3 Mann (dazu der Volltreffer);
  // vorn öfter als hinten, der Offizier ganz vorn am häufigsten – aber nicht jedes Mal.
  const wuerfel = Math.random, r0 = wuerfel();
  BOOT.lage = (TEST && param.get("bootlage")) || (r0 < 0.3 ? "ruhig" : r0 < 0.8 ? "feuer" : "schwer");
  BOOT.faellt = {};
  const anzahl = {ruhig: Math.floor(wuerfel() * 2), feuer: 2 + Math.floor(wuerfel() * 3), schwer: 1 + Math.floor(wuerfel() * 3)}[BOOT.lage];
  const gewicht = (k) => k === 0 ? 3 : k < 3 ? 2 : k < 8 ? 1 : 0.4;
  for (let n = 0; n < anzahl; n++) {
    let summe = 0;
    for (let k = 0; k < 14; k++) if (!(k in BOOT.faellt)) summe += gewicht(k);
    let w = wuerfel() * summe;
    for (let k = 0; k < 14; k++) {
      if (k in BOOT.faellt) continue;
      w -= gewicht(k);
      if (w <= 0) { BOOT.faellt[k] = k < 8 ? 0.6 + wuerfel() * 3 : 8 + wuerfel() * 8; break; }
    }
  }
  // Volltreffer: irgendwann in den letzten 25 Sekunden vor der Rampe (Anteil, weil FAHRT hier noch nicht bekannt ist)
  BOOT.volltrefferVor = BOOT.lage === "schwer" ? 7 + wuerfel() * 18 : -1;
  let i = 0;
  for (let reihe = 0; reihe < 5; reihe++) for (const lx of [-0.95, 0, 0.95]) {
    if (reihe === 1 && lx === 0) continue;
    const g = soldat("gi"); BOOT.g.add(g);
    const lz = -4.0 + reihe * 1.15 + (zufall() - 0.5) * 0.15, vx = lx + (zufall() - 0.5) * 0.12;
    // Geduckt sinken die Füße sonst in den Bootsboden
    g.position.set(vx, 0.15, lz); g.rotation.y = Math.PI + (zufall() - 0.5) * 0.25;
    // Wer vorn an der Rampe steht, trifft das MG zuerst
    GIS.push({g, i, zustand: "boot", lx: vx, lz, x: 0, z: 0, ziele: [], warte: 0, phase: zufall() * 6, faellt: BOOT.faellt[i] ?? -1, schuss: 2 + zufall() * 4, seekrank: lx !== 0 && zufall() < 0.45});
    i++;
  }
  for (let i = 0; i < 14; i++) {
    const x = -90 + zufall() * 190, z = i < 9 ? -57 - zufall() * 2 : 6 + zufall() * 25, g = soldat("gi");
    g.position.set(x, hoehe(x, z), z); g.rotation.y = Math.PI + (zufall() - 0.5);
    const gi = {g, i: 100 + i, zustand: i % 5 === 4 ? "gefallen" : "deckung", x, z, ziele: [], warte: 999, phase: zufall() * 6, faellt: -1, schuss: zufall() * 5, fest: true};
    if (gi.zustand === "gefallen") { g.userData.fall = 1; bewegeSoldat(g, 0, 0, "steh"); }
    GIS.push(gi);
  }
}
// Wegpunkte für einen Mann aus unserem Boot: über die Panzersperren zum Kiesdamm
function giWeg(gi) {
  const x = gi.x, ziele = [];
  for (const zr of [31, 18, 6]) {
    const n = IGEL.filter(p => Math.abs(p.z - zr) < 4).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
    if (n) ziele.push({x: n.x + (zufall() - 0.5), z: n.z + 1.3, deckung: true});
  }
  ziele.push({x: x + (zufall() - 0.5) * 8, z: -57.5, deckung: true, bleib: true});
  return ziele;
}

// ===================== Spieler =====================

const spieler = {x: 0, z: 0, fuss: 0, vy: 0, yaw: 0, pitch: -0.05, hocke: 0, leben: 100, letzterTreffer: 99, imBoot: true, bx: 0, bz: -2.85, amBoden: true, laeuft: false, rennt: false};
const vorrat = {schuss: 8, reserve: 64, granaten: 4, bangalore: 0, ladung: 2};
const statistik = {schuesse: 0, treffer: 0, granaten: 0, gefallen: 0, start: 0};
const tasten = {};
let pausiert = true, offenesPanel = "start", laufzeit = 0, zielen = false, nachladen = 0, schussPause = 0, ruckel = 0, feuerHalten = false;
// Gespielt wird im Realismus-Modus; der leichte Modus ist zum Kennenlernen (Tests wie bisher ohne Realismus)
let REAL = TEST ? param.get("real") === "1" : param.get("leicht") !== "1";
// Sterben läuft ein paar Sekunden, bevor der Gefallen-Dialog kommt; Fernglas M3 auf B
let STERBEN = null, todesKnall = null, fernglas = false;
// Fahrt vom Transporter zum Strand: drei Stunden, im Spiel drei Minuten
const FAHRT = 180, SCHIFF_Z = 600;
let bootZeit = 0, rampeUnten = false, sieg = false, unverwundbar = false, abgefangenerSchaden = 0, schadenNach = {};

// Gewehr vor der Kamera: M1 Garand
const garand = new THREE.Group();
let spielerHuelle = null;
{
  const holz = new THREE.MeshLambertMaterial({color: 0x6b3f20}), metall = new THREE.MeshLambertMaterial({color: 0x26282a});
  const teil = (bx, by, bz, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(bx, by, bz), m); b.position.set(x, y, z); garand.add(b); return b; };
  teil(0.045, 0.07, 0.62, 0, -0.01, -0.05, holz);
  teil(0.05, 0.11, 0.26, 0, -0.04, 0.33, holz).rotation.x = -0.1;
  teil(0.035, 0.05, 0.2, 0, 0.035, -0.02, metall);
  const lauf = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.62, 8), metall); lauf.rotation.x = Math.PI / 2; lauf.position.set(0, 0.03, -0.55); garand.add(lauf);
  teil(0.012, 0.03, 0.012, 0, 0.06, -0.83, metall);
  teil(0.03, 0.025, 0.02, 0, 0.065, 0.06, metall);
  // Plastikhülle gegen das Salzwasser; am Strand reißt du sie ab
  spielerHuelle = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.15, 1.36), new THREE.MeshLambertMaterial({color: 0xdfe3d6, transparent: true, opacity: 0.3, depthWrite: false}));
  spielerHuelle.position.set(0, 0, -0.2); garand.add(spielerHuelle);
  garand.position.set(0.19, -0.2, -0.42); camera.add(garand);
}
// Scharfschuetzengewehr M1903A4 Springfield mit Weaver-Zielfernrohr (2,5fach)
const springfield = new THREE.Group();
{
  const holz = new THREE.MeshLambertMaterial({color: 0x5e3a1e}), metall = new THREE.MeshLambertMaterial({color: 0x1f2123});
  const teil = (bx, by, bz, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(bx, by, bz), m); b.position.set(x, y, z); springfield.add(b); return b; };
  teil(0.04, 0.065, 0.66, 0, -0.01, -0.07, holz);
  teil(0.045, 0.1, 0.26, 0, -0.04, 0.33, holz).rotation.x = -0.1;
  teil(0.03, 0.045, 0.18, 0, 0.03, -0.02, metall);
  const lauf = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.011, 0.66, 8), metall); lauf.rotation.x = Math.PI / 2; lauf.position.set(0, 0.03, -0.6); springfield.add(lauf);
  const rohr = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.3, 10), metall); rohr.rotation.x = Math.PI / 2; rohr.position.set(0, 0.085, -0.03); springfield.add(rohr);
  teil(0.06, 0.012, 0.012, 0.035, 0.035, 0.08, metall);
  springfield.position.set(0.19, -0.2, -0.42); springfield.visible = false; camera.add(springfield);
}
// Bazooka M1A1: Rohr auf der Schulter
const bazooka = new THREE.Group();
{
  const oliv = new THREE.MeshLambertMaterial({color: 0x4d5233}), metall = new THREE.MeshLambertMaterial({color: 0x26282a});
  const rohr = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.5, 12), oliv); rohr.rotation.x = Math.PI / 2; rohr.position.set(0, 0.02, -0.35); bazooka.add(rohr);
  const trichter = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.12, 12), metall); trichter.rotation.x = Math.PI / 2; trichter.position.set(0, 0.02, 0.42); bazooka.add(trichter);
  const griff = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.05), holzGriff()); griff.position.set(0, -0.08, -0.2); bazooka.add(griff);
  const visier = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.01), metall); visier.position.set(-0.07, 0.06, -0.6); bazooka.add(visier);
  bazooka.position.set(0.25, -0.13, -0.36); bazooka.visible = false; camera.add(bazooka);
}
function holzGriff() { return new THREE.MeshLambertMaterial({color: 0x5a3a20}); }
const WAFFEN = {
  garand: {modell: garand, magazin: 8, pause: 0.14, nachladeZeit: 2.0, streuZiel: 0.003, fov: 32, rueckstoss: 0.025, kurz: "M1 Garand"},
  bazooka: {modell: bazooka, magazin: 1, pause: 0.6, nachladeZeit: 3.5, streuZiel: 0.004, fov: 50, rueckstoss: 0.012, kurz: "Bazooka M1A1", anschlag: new THREE.Vector3(0.11, -0.06, -0.3), huefte: new THREE.Vector3(0.25, -0.13, -0.36)},
  springfield: {modell: springfield, magazin: 5, pause: 1.25, nachladeZeit: 2.8, streuZiel: 0.0005, fov: 18, rueckstoss: 0.045, kurz: "Springfield mit Zielfernrohr"}
};
let waffe = "garand", hatSpringfield = false, hatBazooka = false;
const ablage = {garand: {schuss: 8, reserve: 64}, springfield: {schuss: 5, reserve: 25}, bazooka: {schuss: 1, reserve: 5}};
const W = () => WAFFEN[waffe];

const muendung = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshBasicMaterial({color: 0xffd58a}));
muendung.position.set(0, 0.03, -0.9); muendung.visible = false; garand.add(muendung);

// Waffe wechseln: Munition der alten Waffe ablegen, die der neuen holen
function wechsleWaffe(neu) {
  if (neu === waffe || spieler.amMG || (neu === "springfield" && !hatSpringfield) || (neu === "bazooka" && !hatBazooka) || nachladen > 0) return;
  ablage[waffe].schuss = vorrat.schuss; ablage[waffe].reserve = vorrat.reserve;
  W().modell.visible = false;

  waffe = neu;
  vorrat.schuss = ablage[waffe].schuss; vorrat.reserve = ablage[waffe].reserve;
  W().modell.visible = true; W().modell.add(muendung);
  schussPause = 0.4; klick(); zeigeMunition();
  melde(W().kurz, 1.2);
}

const $ = (id) => document.getElementById(id);
let meldungZeit = 0;
function melde(t, dauer = 3) { $("meldung").textContent = t; $("meldung").style.opacity = 1; meldungZeit = dauer; }
function zeigeMunition() {
  $("munition").innerHTML = `<small>${spielerName}${REAL && spieler.verwundet ? (spieler.verbunden ? " · verwundet, verbunden" : " · <b style='color:#ff7b6b'>blutet!</b>") : ""}</small><small>${W().kurz}${waffe === "mg42" ? " · Lauf " + Math.round(Math.min(1, mgLauf.hitze) * 100) + " %" + (mgLauf.ueberhitzt ? " – glüht!" : "") + " · E verlassen" : hatSpringfield || hatBazooka ? " (Q wechseln)" : ""}</small>${vorrat.schuss} / ${vorrat.reserve}<small>Granaten ${vorrat.granaten}${vorrat.bangalore ? " · Bangalore" : ""}${vorrat.ladung ? " · Sprengladung" + (vorrat.ladung > 1 ? " ×" + vorrat.ladung : "") : ""}</small>`;
}
let wackelYaw = 0, wackelPitch = 0;
const verwundung = () => Math.max(0, Math.min(1, 1 - spieler.leben / 100));
function blick() { const y = spieler.yaw + wackelYaw, p = spieler.pitch + wackelPitch; return new THREE.Vector3(-Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p)); }
function auge() { return spieler.fuss + 1.62 - spieler.hocke * 0.6 + (spieler.reckt ? 0.12 : 0); }

// Treffer am Spieler
function schaden(n, quelle) {
  if (STERBEN) return;
  if (spieler.veteran && !REAL) n *= 0.65;
  if (spieler.veteran && REAL && n < 60 && !spieler.verwundet && zufall() < 0.35) { melde("Streifschuss – Glück gehabt.", 2); return; }
  if (unverwundbar) { abgefangenerSchaden += n; schadenNach[quelle] = (schadenNach[quelle] || 0) + Math.round(n); return; }
  if (sieg || offenesPanel) return;
  if (REAL) {

    // Kleine Splitter streifen nur; ein richtiger Treffer verwundet schwer, der zweite oder ein schwerer Einschlag tötet
    if (n < 15) return;
    spieler.letzterTreffer = 0; ruckel = 0.35;
    $("blitz").style.transition = "none"; $("blitz").style.background = "#a01010"; $("blitz").style.opacity = 0.55;
    requestAnimationFrame(() => { $("blitz").style.transition = "opacity 1.2s"; $("blitz").style.opacity = 0; });
    if (spieler.verwundet || n >= 60) { spieler.leben = 0; gefallen(quelle); return; }
    spieler.verwundet = true; spieler.verbunden = false; spieler.leben = 45; spieler.hocke = 1;
    blutFleck(spieler.x, spieler.z, 0.4);
    melde("Getroffen! Du blutest – H: Sanitäter rufen oder verbinden, T: ein Kamerad übernimmt", 4);
    zeigeMunition();
    return;
  }
  spieler.leben -= n; spieler.letzterTreffer = 0;
  $("blitz").style.transition = "none"; $("blitz").style.background = "#a01010"; $("blitz").style.opacity = 0.35;
  requestAnimationFrame(() => { $("blitz").style.transition = "opacity .6s"; $("blitz").style.opacity = 0; });
  ruckel = 0.25;
  if (spieler.leben <= 0) gefallen(quelle);
  else if (spieler.leben < 55 && !spieler.warnte) { spieler.warnte = true; melde("Verwundet! Bleib in Deckung, bis du dich gefangen hast.", 3); }
  if (spieler.leben > 90) spieler.warnte = false;
}

// ===================== Aufträge und Abschnitte =====================

let drahtOffen = false, bunkerGesprengt = false;
const ZIELE = [
  {get text() { return spieler.anBord ? "Geh an die Reling und klettere ins Netz (E)" : spieler.amNetz ? "Klettere hinunter (S) und spring ins Boot, wenn es oben ist (Leertaste)" : "Die Rampe fällt gleich – halt dich bereit"; }, fertig: () => !spieler.imBoot && !spieler.anBord && !spieler.amNetz},
  {text: "Raus aus dem Wasser – lauf von Panzersperre zu Panzersperre", fertig: () => spieler.z < 26},
  {text: "Vorwärts zum Kiesdamm – dahinter gibt es Deckung", fertig: () => spieler.z < -56},
  {text: "Hol dir einen Bangalore-Torpedo am Kiesdamm und spreng den Stacheldraht (E)", fertig: () => drahtOffen},
  {text: "Den Hang hinauf – schalte das MG-Nest in der Rinne aus", fertig: () => lebende("nest") === 0},
  {text: "Säubere den Laufgraben oben auf der Höhe", fertig: () => lebende("graben") === 0 && lebende("loch") === 0},
  {text: "Schalte die Ringstände oben aus – MG und Granatwerfer (Granate hinein)", fertig: () => lebende("ring") === 0 && lebende("werfer") === 0},
  {text: "Bring die Kasematte im Osten zum Schweigen – Sprengladung in den Eingang (E), Granate durch Scharte oder Eingang", fertig: () => BUNKER2.gesprengt || lebende("bunker2") === 0},
  {text: "Schalte den Geschützbunker im Westen aus – Sprengladung in den Eingang (E), Granate durch Scharte oder Eingang", fertig: () => bunkerGesprengt || lebende("bunker") === 0},
  {text: "Gegenangriff! Halte den Graben – die Deutschen kommen über die Hecken", fertig: () => GEGEN.aktiv && GEGEN.welle >= WELLEN.length && lebende("gegen") === 0},
  {text: "Schalte den Panzer IV im Hohlweg aus – Bazooka (Q oder 3) von der Seite oder von hinten", fertig: () => PANZER.zerstoert},
  {text: "Nimm den Weiler am Ende des Hohlwegs – säubere Hecken und Häuser", fertig: () => PANZER.zerstoert && lebende("bocage") === 0 && lebende("haus") === 0}
];
let zielNr = 0, rueckkehr = null;
// Drei Level: Landung (Aufträge 0–8), Gegenangriff (9), Bocage (10–11)
const LEVEL = [{von: 0, bis: 8, name: "Omaha Beach"}, {von: 9, bis: 9, name: "Gegenangriff"}, {von: 10, bis: 11, name: "Bocage"}];
const levelVon = (n) => LEVEL.find(l => n >= l.von && n <= l.bis) || LEVEL[0];
function zeigeZiel() { const l = levelVon(zielNr); $("ziel").innerHTML = `${l.name} · Auftrag ${zielNr - l.von + 1}/${l.bis - l.von + 1}: <b>${ZIELE[zielNr].text}</b>`; }
function pruefeZiele() {
  if (sieg || !ZIELE[zielNr].fertig()) return;
  zielNr++;
  rueckkehr = {x: spieler.x, z: spieler.z, ziel: zielNr};
  if (zielNr >= ZIELE.length || LEVEL.some(l => l.bis + 1 === zielNr)) { gewonnen(zielNr); return; }
  speichereStand(zielNr);
  zeigeZiel(); melde(["", "Raus aus dem Boot!", "Deckung – weiter!", "Am Kiesdamm. Wo es blinkt, liegt ein Scharfschützengewehr.", "Der Draht ist offen – hoch den Hang!", "MG-Nest erledigt!", "Graben gesäubert!", "Ringstände erledigt!", "Die Kasematte schweigt!"][zielNr] || "Weiter!");
}
function gefallen(quelle) {
  if (STERBEN) return;
  if (spieler.schleppt) lasseVerwundetenLos();
  if (TEST && !param.has("minentod")) { zeigeGefallen(quelle); return; }

  // Im Realismus-Modus und bei einer Mine: Blick von außen, wie der Körper durch die Luft fliegt
  const knall = todesKnall && laufzeit - todesKnall.zeit < 0.3 ? todesKnall : null;
  const aussen = REAL && knall && (knall.typ === "smine" || knall.typ === "mine");
  STERBEN = {zeit: 0, dauer: aussen ? 5 : 1.7, quelle, start: new THREE.Vector3(spieler.x, auge(), spieler.z), yaw: spieler.yaw, pitch: spieler.pitch};
  feuerHalten = false; zielen = false; fernglas = false; tasten.Feuer = false;
  W().modell.visible = false;
  if (aussen) {
    const g = soldat("gi"); scene.add(g); g.position.set(spieler.x, spieler.fuss, spieler.z); g.rotation.y = spieler.yaw + Math.PI;
    const dx = spieler.x - knall.x, dz = spieler.z - knall.z, l = Math.hypot(dx, dz) || 1;
    STERBEN.koerper = {g, v: new THREE.Vector3(dx / l * 3.5, 7.5, dz / l * 3.5), dreh: new THREE.Vector3((zufall() - 0.5) * 7, 0, (zufall() - 0.5) * 7)};
    zerfetze(g, knall.x, knall.z);
  }
}
// Die letzten Sekunden: Kamera sackt zu Boden (oder fährt bei der Mine aus dem Kopf heraus), das Bild wird blass und unscharf
function bewegeSterben(dt) {
  const S = STERBEN, t = Math.min(1, S.zeit / (S.koerper ? 1.4 : 0.65));
  S.zeit += dt;
  if (S.koerper) {
    const k = S.koerper, g = k.g;

    // Körper fliegt, dreht sich und schlägt auf
    if (!k.liegt) {
      k.v.y -= 9.8 * dt; g.position.addScaledVector(k.v, dt); g.rotation.x += k.dreh.x * dt; g.rotation.z += k.dreh.z * dt;
      const boden = Math.max(hoehe(g.position.x, g.position.z), PEGEL - 1.4);
      if (g.position.y <= boden && k.v.y < 0) { k.liegt = true; g.position.y = boden; g.rotation.set(0, g.rotation.y, 0); g.userData.fall = 1; bewegeSoldat(g, 0, 0, "steh"); blutFleck(g.position.x, g.position.z, 0.6); }
    }

    // Kamera: nach hinten oben heraus, Blick auf den Körper
    const hinten = new THREE.Vector3(Math.sin(S.yaw), 0, Math.cos(S.yaw)), ziel = S.start.clone().addScaledVector(hinten, 6.5).add(new THREE.Vector3(0, 4.5, 0));
    camera.position.lerpVectors(S.start, ziel, 1 - (1 - t) ** 2);
    camera.lookAt(g.position.x, g.position.y + 0.6, g.position.z);
  } else {
    // Zusammensacken: zu Boden und zur Seite kippen
    camera.position.set(S.start.x, S.start.y + (spieler.fuss + 0.25 - S.start.y) * t * t, S.start.z);
    camera.rotation.set(S.pitch * (1 - t) - 0.3 * t, S.yaw, 1.3 * t * t, "YXZ");
  }
  const f = Math.min(1, S.zeit / S.dauer);
  canvas.style.filter = `grayscale(${(f * 0.9).toFixed(2)}) blur(${(f * 3).toFixed(1)}px) brightness(${(1 - f * 0.45).toFixed(2)})`;
  if (S.zeit >= S.dauer) zeigeGefallen(S.quelle);
}
function zeigeGefallen(quelle) {
  statistik.gefallen++;
  const n = kameradenFuerWechsel().length;
  $("gefallenText").textContent = (quelle || "Getroffen.") + ` ${spielerName} ist gefallen.` + (n ? ` Ein Kamerad in der Nähe kann weitermachen – noch ${n} Mann.` : " Von deinen Leuten ist keiner mehr da – am letzten erreichten Abschnitt kommt ein Mann der nächsten Welle an.");
  const nachbar = !n && nachbarbootFrei();
  if (nachbar) $("gefallenText").textContent = (quelle || "Getroffen.") + ` ${spielerName} ist gefallen. In deinem Boot lebt keiner mehr – im Boot nebenan geht es weiter.`;
  else if (!n && levelJetzt() === 0 && zielNr <= 2) $("gefallenText").textContent = (quelle || "Getroffen.") + ` ${spielerName} ist gefallen. Von deinen Leuten ist keiner mehr da – mit einem Boot der nächsten Welle geht es weiter.`;
  $("weiterSoldat").hidden = !n && !nachbar;
  if (nachbar) { $("weiterSoldat").textContent = "Im Boot nebenan weiterkämpfen"; oeffne("gefallen"); return; }
  const naechster = kameradenFuerWechsel().sort((a, b) => Math.hypot(a.x - spieler.x, a.z - spieler.z) - Math.hypot(b.x - spieler.x, b.z - spieler.z))[0];
  $("weiterSoldat").textContent = n ? `Als ${naechster.name || "Kamerad"}${naechster.veteran ? " (erfahren)" : ""} weiterkämpfen` : "";
  oeffne("gefallen");
}

// ===================== Andere Soldaten übernehmen =====================

// Alle Namen sind erfunden. Erfahrene Soldaten (Nordafrika, Sizilien) bewegen sich klüger: seltener getroffen, besser im Schuss.
// Verlauf über die Level: Wer gefallen ist, bleibt gefallen; im nächsten Level rücken Männer anderer Kompanien nach.
const VERLAUF_SPEICHER = "dday-verlauf", LEVEL_JETZT = Math.max(0, LEVEL.indexOf(levelVon(+param.get("abschnitt") || 0)));
const verlauf = (() => { const leer = {gefallen: [], spieler: null, lebend: []}; if (LEVEL_JETZT === 0 || TEST) return leer; try { return JSON.parse(localStorage.getItem(VERLAUF_SPEICHER)) || leer; } catch (e) { return leer; } })();
function speichereVerlauf() { if (TEST) return; try { localStorage.setItem(VERLAUF_SPEICHER, JSON.stringify(verlauf)); } catch (e) {} }
speichereVerlauf();
function vermerkeGefallen(name) { if (name && !verlauf.gefallen.includes(name)) { verlauf.gefallen.push(name); speichereVerlauf(); } }
// Vorrat je Level: am Morgen Kompanie E und F des 16. IR, am Nachmittag nachgerückt G und L, im Bocage das 18. IR
const KOMPANIEN = [
  [{name: "Sgt. Leon Haskell", veteran: true}, {name: "Lt. Paul Ridgeway"}, {name: "T/Sgt. Arne Lindgren", veteran: true}, {name: "T/5 Roy Kettering"}, {name: "Sgt. Frank Molina", veteran: true}, {name: "Pfc. Gene Albright"}],
  [{name: "Capt. Russell Harmon", veteran: true}, {name: "Lt. Owen Pratt"}, {name: "S/Sgt. Lou Kessler", veteran: true}, {name: "Pvt. Andy Pruitt"}, {name: "Pfc. Stan Wojcik"}],
  [{name: "S/Sgt. Clay Benning", veteran: true}, {name: "Pvt. Dale Marsh"}, {name: "Sgt. Bill Novak", veteran: true}, {name: "Pfc. Jim Carver"}, {name: "Pvt. Charlie Yates"}]
];
const VORNAMEN = ["Joe", "Eddie", "Henry", "Tom", "Leo", "Ray", "Sam", "Earl", "Mike", "Danny", "Walt", "Jim", "Andy", "Charlie", "Bob", "Harold", "Gus", "Pete", "Al", "Ed"];
const NACHNAMEN = ["Kaminski", "Morales", "Olsen", "Brennan", "Schmidt", "Dubois", "Whitaker", "Tucker", "Russo", "Hughes", "Lindqvist", "Kowalski", "Riordan", "Mancini", "Haugen", "Fisher", "Delgado", "O’Malley", "Petersen", "Novotny", "Baxter", "Sullivan"];
const DIENSTGRADE = ["Pvt.", "Pvt.", "Pfc.", "Pfc.", "Cpl.", "T/5"];
const vergeben = new Set([...verlauf.gefallen, "Col. Harlan Whitcomb"]);
let namensSaat = 7 + LEVEL_JETZT * 31;
function neuerName(vorrat = []) {
  for (const k of vorrat) if (!vergeben.has(k.name)) { vergeben.add(k.name); return {...k}; }
  for (let i = 0; i < 500; i++) {
    namensSaat = (namensSaat * 1103515245 + 12345) >>> 0;
    const n = `${DIENSTGRADE[namensSaat % DIENSTGRADE.length]} ${VORNAMEN[(namensSaat >>> 8) % VORNAMEN.length]} ${NACHNAMEN[(namensSaat >>> 16) % NACHNAMEN.length]}`;
    if (!vergeben.has(n)) { vergeben.add(n); return {name: n}; }
  }
  return {name: "Pvt. Unbekannt"};
}
// Spieler: am Morgen Pfc. Tommy Hollis; später der Mann, mit dem man das letzte Level beendet hat – oder ein Neuer
const spielerVorher = LEVEL_JETZT > 0 && verlauf.spieler && !verlauf.gefallen.includes(verlauf.spieler.name) ? verlauf.spieler : null;
// Beim Fortsetzen geht es mit dem Mann weiter, der zuletzt gespielt wurde
const FORTSETZ = (() => { if (TEST || !param.has("fortsetzen")) return null; try { const s = JSON.parse(localStorage.getItem("dday-spielstand")); return s && s.name ? s : null; } catch (e) { return null; } })();
let spielerName = FORTSETZ ? FORTSETZ.name : spielerVorher ? spielerVorher.name : LEVEL_JETZT === 0 ? "Pfc. Tommy Hollis" : neuerName().name;
vergeben.add(spielerName); spieler.veteran = FORTSETZ ? !!FORTSETZ.veteran : !!(spielerVorher && spielerVorher.veteran);
// Ein aufgenommenes Scharfschützengewehr behält derselbe Mann auch im nächsten Level
if (FORTSETZ ? FORTSETZ.springfield : spielerVorher && spielerVorher.springfield) hatSpringfield = true;
// Überlebende der früheren Level zuerst, dann die nachgerückten Kompanien
const VORRAT = [...(verlauf.lebend || []).filter(k => !verlauf.gefallen.includes(k.name) && k.name !== spielerName), ...KOMPANIEN.slice(0, LEVEL_JETZT + 1).reverse().flat()];
const KAMERAD_NAME = () => neuerName(VORRAT);
// Die Toten früherer Wellen bleiben namenlos; wer gleich fallen wird, bekommt keinen der bekannten Namen
for (const gi of GIS) if (gi.zustand !== "gefallen") Object.assign(gi, gi.faellt > 0 ? neuerName() : KAMERAD_NAME());
// Aufgaben im eigenen Boot (vorn der Offizier, wie üblich als Erster an der Rampe); die Männer am Strand zum Teil auch
const BOOTSROLLEN = ["offizier", "bangalore", "drahtschere", "bar", "barhelfer", "bangalore", "bazooka", "raketen", "flammenwerfer", "spreng", "funker", "sanitaeter", "spreng", "drahtschere"];
for (const gi of GIS) {
  const rolle = gi.i < 14 ? BOOTSROLLEN[gi.i] : gi.i >= 100 && gi.i < 200 ? ["bar", "bangalore", "drahtschere", "funker", "spreng", null, null, null][Math.floor(zufall() * 8)] : null;
  ruesteAus(gi.g, rolle); gi.ohneGewehr = !!gi.g.userData.ohneGewehr;
  if (rolle === "offizier" && gi.name) gi.name = gi.name.replace(/^\S+/, "2nd Lt.");
  if (rolle === "offizier" || /^(Sgt|S\/Sgt|T\/Sgt)\./.test(gi.name || "")) helmStreifen(gi.g, rolle === "offizier");
}
// Ein Oberst liegt mit seinem Stab am Kiesdamm und treibt die Männer vom Strand
const OBERST = LEVEL_JETZT === 0 ? GIS.find(g => g.i >= 100 && g.zustand === "deckung" && g.z < -50) : null;
if (OBERST) Object.assign(OBERST, {name: "Col. Harlan Whitcomb", veteran: true});
// Nach jedem Level: wer lebt, wer man selbst ist
function merkeUeberlebende() {
  verlauf.spieler = {name: spielerName, veteran: !!spieler.veteran, springfield: hatSpringfield};
  verlauf.lebend = GIS.filter(g => g.name && g.zustand !== "gefallen" && !g.uebernommen && !g.abwesend && g !== OBERST).map(g => ({name: g.name, veteran: !!g.veteran}));
  speichereVerlauf();
}
const kameradenFuerWechsel = () => {
  const frei = GIS.filter(g => g.zustand !== "gefallen" && g.g.visible);
  if (!spieler.imBoot) return frei.filter(g => g.zustand !== "boot");
  const imBoot = frei.filter(g => g.zustand === "boot");
  return imBoot.length || !rampeUnten ? imBoot : frei.filter(g => g.zustand !== "boot");
};
// Lebt im eigenen Boot keiner mehr und die Rampe ist noch oben, geht es in einem Boot nebenan weiter
const nachbarbootFrei = () => spieler.imBoot && !rampeUnten && BOOTE.some(q => !q.tot && !q.aus);
function wechsleSoldat(tot) {
  const gi = kameradenFuerWechsel().sort((a, b) => Math.hypot(a.x - spieler.x, a.z - spieler.z) - Math.hypot(b.x - spieler.x, b.z - spieler.z))[0];
  if (!gi && nachbarbootFrei()) return wechsleInsNachbarboot(tot);
  if (!gi) { melde("Keiner mehr da, der übernehmen könnte.", 2.5); return false; }
  if (spieler.amMG) verlasseMG();
  if (spieler.schleppt) lasseVerwundetenLos();

  // Wer zurückbleibt: gefallen oder verwundet am Boden; im Boot bleibt er dort liegen
  const imBoot = spieler.imBoot && gi.zustand === "boot";
  if (imBoot) { const k = soldat("gi"); BOOT.g.add(k); (BOOT.leichen = BOOT.leichen || []).push(k); k.rotation.order = "YXZ"; k.rotation.set(-Math.PI / 2, zufall() * 6.28, 0); k.position.set(spieler.bx, 0.35, spieler.bz); k.userData.waffe.visible = false; }
  else if (tot) { const k = soldat("gi"); lege(k, spieler.x, spieler.z, spieler.yaw, zufall() < 0.5); k.userData.waffe.visible = false; for (const a of k.userData.arme) a.schulter.rotation.x = -0.5 - zufall() * 2; }
  else verwundeter("liegt", spieler.x, spieler.z, spieler.yaw);
  if (hatSpringfield && !imBoot) legeSpringfieldAb(spieler.x + 0.9, spieler.z + 0.3);

  // Den Kameraden übernehmen: seine Stelle, seine Ausrüstung; Sprengladung und Bangalore nimmt er mit auf
  const alterName = spielerName;
  if (imBoot) { spieler.bx = gi.lx; spieler.bz = gi.lz; spieler.vy = 0; }
  else { spieler.x = gi.x; spieler.z = gi.z; spieler.fuss = Math.max(hoehe(gi.x, gi.z), PEGEL - 1.45); spieler.vy = 0; spieler.imBoot = false; }
  spieler.leben = 100; spieler.verwundet = false; spieler.verbunden = false; spieler.morphium = false; spieler.letzterTreffer = 99; spieler.hocke = 1; spieler.warnte = false;
  gi.zustand = "gefallen"; gi.g.visible = false; gi.uebernommen = true;
  if (tot) vermerkeGefallen(alterName);
  spielerName = gi.name || neuerName().name; spieler.veteran = !!gi.veteran;
  speichereStand();
  if (spieler.veteran) setTimeout(() => melde(spielerName + " hat schon in Nordafrika und auf Sizilien gekämpft – er weiß, wann er den Kopf unten hält.", 4), 4200);
  nachladen = 0; arbeit = null;
  frischeAusruestung(false);
  hatSpringfield = false;
  for (const f of FEINDE) f.sicht = 0;
  zeigeMunition();
  melde(`Du bist jetzt ${spielerName}.` + (tot ? ` ${alterName} ist gefallen.` : ` ${alterName} bleibt verwundet zurück.`), 4);
  return true;
}
// Verbandspäckchen: vier Sekunden still halten, dann steht die Blutung
function verbinde() {
  if (!REAL || !spieler.verwundet || spieler.verbunden || arbeit || spieler.imBoot) return;
  melde("Verbandspäckchen …", 2);
  arbeit = {zeit: 4, gesamt: 4, x: spieler.x, z: spieler.z, fertig: () => { spieler.verbunden = true; melde("Verbunden. Die Blutung steht – aber du bleibst verwundet.", 3); zeigeMunition(); }};
}
// Ist keiner mehr da, kommt mit dem Mann der nächsten Welle ein kleiner Trupp: er wird der neuen Kompanie zugeteilt
function neuerTrupp(n) {
  const stufe = zielNr >= 6 ? 3 : zielNr >= 5 ? 2 : 0;
  let gesetzt = 0;
  for (let k = 0; k < n; k++) {
    const g = soldat("gi");
    let [x, z] = kiSchieben(spieler.x + (k - (n - 1) / 2) * 2.2 + (zufall() - 0.5), zielNr === 9 ? GRABEN_Z + 0.4 : spieler.z + 2 + zufall() * 3, hoehe(spieler.x, spieler.z));
    g.position.set(x, Math.max(hoehe(x, z), PEGEL - 1.4), z); g.rotation.y = Math.PI; scene.add(g);
    const gi = {g, i: 300 + GIS.length, zustand: "deckung", x, z, ziele: [], warte: 999, fest: true, stufe, phase: zufall() * 6, faellt: -1, schuss: 2 + zufall() * 4};
    Object.assign(gi, KAMERAD_NAME(gi)); GIS.push(gi); gesetzt++;
  }
  return gesetzt;
}
// Ein anderer Mann hat seine eigene Munition: Garand voll, Handgranaten; im Bocage bringt der Ladeschütze Raketen mit.
// voll = Mann der nächsten Welle (volle Ausstattung), sonst ein Kamerad, der schon gekämpft hat
function frischeAusruestung(voll) {
  if (waffe !== "garand") { nachladen = 0; wechsleWaffe("garand"); }
  ablage.garand = {schuss: 8, reserve: voll ? 64 : 56}; ablage.springfield = {schuss: 5, reserve: 25};
  if (hatBazooka) ablage.bazooka = {schuss: 1, reserve: voll ? 5 : 3};
  vorrat.schuss = 8; vorrat.reserve = ablage.garand.reserve; vorrat.granaten = voll ? 4 : 2;
  zeigeMunition();
}
function wiederAufstehen() {
  spieler.liegt = false; spieler.duckFest = false;
  if (spieler.amMG) verlasseMG();
  spieler.leben = 100; spieler.letzterTreffer = 99; spieler.vy = 0; spieler.verwundet = false; spieler.verbunden = false; spieler.morphium = false;
  if (rueckkehr) { spieler.x = rueckkehr.x; spieler.z = rueckkehr.z; }
  else { spieler.x = BOOT.x; spieler.z = BOOT.ankunftZ - 8; spieler.imBoot = false; }
  spieler.fuss = Math.max(hoehe(spieler.x, spieler.z), PEGEL - 1.45); spieler.hocke = 1;
  vorrat.reserve = Math.max(vorrat.reserve, waffe === "garand" ? 32 : 15); vorrat.granaten = Math.max(vorrat.granaten, 2); zeigeMunition();
  for (const f of FEINDE) { f.sicht = 0; f.feuer = 2 + zufall() * 2; }
}
// Mission beendet: nach kurzer Pause der Hauptbildschirm mit Bilanz, Capa-Foto und der Wahl, wie es weitergeht
function gewonnen(bis) {
  sieg = true;
  merkeUeberlebende();
  if (spieler.amMG) verlasseMG();
  const min = Math.floor((laufzeit - statistik.start) / 60), sek = Math.floor((laufzeit - statistik.start) % 60);
  setTimeout(() => zeigeHauptbildschirm(bis, min, sek), 3500);
}

// ===================== Eingabe =====================

const PANELE = ["start", "pause", "gefallen", "sieg", "galerie"];
function oeffne(id) {
  offenesPanel = id; pausiert = true; feuerHalten = false;
  for (const p of PANELE) $(p).hidden = p !== id;
  if (document.pointerLockElement) document.exitPointerLock();
}
function schliesse() {
  for (const p of PANELE) $(p).hidden = true;
  offenesPanel = null; ton(); starteBrandung(); starteRegenTon();
  if (STERBEN && STERBEN.zeit >= STERBEN.dauer) { STERBEN = null; canvas.style.filter = ""; }
  if (TEST) { pausiert = false; return; }
  canvas.requestPointerLock();
  setTimeout(() => { if (!offenesPanel) pausiert = false; }, 50);
}
document.addEventListener("pointerlockchange", () => {
  if (document.pointerLockElement === canvas) { pausiert = false; offenesPanel = null; }
  else if (!offenesPanel && !TEST) oeffne("pause");
});
$("los").onclick = () => { statistik.start = laufzeit; schliesse(); };
$("weiter").onclick = schliesse;
// Ein Gefallener steht nicht wieder auf: am letzten erreichten Abschnitt übernimmt ein Mann der nächsten Welle
$("nochmal").onclick = () => { vermerkeGefallen(spielerName); const n = neuerName(); spielerName = n.name; spieler.veteran = false; hatSpringfield = false;
  if (levelJetzt() === 0 && zielNr <= 2 && !sieg) { wiederAufstehen(); neueWelleImBoot(); frischeAusruestung(true); schliesse(); melde(`Du bist jetzt ${spielerName} in einem Boot der nächsten Welle. Gleich fällt die Rampe.`, 5); speichereStand(); return; }
  wiederAufstehen(); frischeAusruestung(true); schliesse(); const neu = neuerTrupp(4); melde(`Du bist jetzt ${spielerName} aus der nächsten Welle – mit dir rücken ${neu} Mann nach.`, 4); speichereStand(); };
$("neu").onclick = () => starteAbschnitt(levelVon(Math.min(zielNr, ZIELE.length) - 1).von);
$("neustart").onclick = () => starteAbschnitt(0);
$("abschnittNeu").onclick = () => starteAbschnitt(Math.min(zielNr, ZIELE.length - 1));

// Realismus-Modus ein- und ausschalten; die Adresse merkt es sich, damit es beim Abschnittswechsel bleibt
function setzeRealismus(an) {
  REAL = an; $("realismus").checked = !an; $("realismus2").checked = !an;
  const url = new URL(location.href);
  if (an) url.searchParams.delete("leicht"); else url.searchParams.set("leicht", "1");
  try { history.replaceState(null, "", url.toString()); } catch (e) {}
  if (!an) { spieler.verwundet = false; spieler.verbunden = false; }
  zeigeMunition();
}
// Der Haken steht für den leichten Modus
$("realismus").onchange = (e) => setzeRealismus(!e.target.checked);
$("realismus2").onchange = (e) => setzeRealismus(!e.target.checked);
$("realismus").checked = $("realismus2").checked = !REAL;
$("weiterSoldat").onclick = () => { if (wechsleSoldat(true)) schliesse(); };

// Abschnitte zum Anspringen; frische Seite, damit Gegner, Draht und Bunker wieder im Ausgangszustand sind
const ABSCHNITTE = ["1 · An Bord und ins Boot", "2 · Raus ins Wasser", "3 · Über den Strand", "4 · Kiesdamm und Draht", "5 · Hang und MG-Nest", "6 · Laufgraben", "7 · Ringstände", "8 · Kasematte Ost", "9 · Bunker West", "Level 2 · Gegenangriff am Nachmittag", "Level 3 · Bocage, Juni 1944"];
function starteAbschnitt(n) {
  const url = new URL(location.href);
  if (n > 0) url.searchParams.set("abschnitt", n); else url.searchParams.delete("abschnitt");
  url.searchParams.delete("fortsetzen");
  location.href = url.toString();
}
for (const feld of document.querySelectorAll("[data-wahl]")) ABSCHNITTE.forEach((name, n) => {
  const b = document.createElement("button"); b.textContent = name;
  if (n === (+param.get("abschnitt") || 0)) b.className = "aktiv";
  b.onclick = () => starteAbschnitt(n);
  feld.appendChild(b);
});
addEventListener("keydown", (e) => {
  if (e.code === "Space" || e.code.startsWith("Arrow") || e.code === "Numpad0" || e.code === "Insert" || e.code.startsWith("Numpad")) e.preventDefault();
  if (pausiert || STERBEN) return;
  tasten[e.code] = true;

  // Schiessen auch ueber die Tastatur: Strg oder Eingabe; am MG Dauerfeuer, solange gedrueckt
  if (e.code === "ControlLeft" || e.code === "ControlRight" || e.code === "Enter") { e.preventDefault(); tasten.Feuer = true; feuerHalten = true; }
  // Für Linkshänder (Maus links, Pfeiltasten rechts): alles auch auf dem Block über den Pfeiltasten
  const alias = {Delete: "KeyE", End: "KeyR", PageDown: "KeyG", Home: "KeyQ", PageUp: "KeyH", Backspace: "KeyT", NumpadDecimal: "KeyB", Numpad2: "KeyV"}[e.code];
  if (alias) { e.preventDefault(); return window.dispatchEvent(new KeyboardEvent("keydown", {code: alias})); }
  if (e.code === "KeyR") ladeNach();
  // Fernglas M3: an- und absetzen
  if (e.code === "KeyB" && !spieler.amMG) { fernglas = !fernglas; zielen = false; klick(); }
  if (e.code === "KeyQ") { const reihe = ["garand", hatSpringfield && "springfield", hatBazooka && "bazooka"].filter(Boolean); wechsleWaffe(reihe[(reihe.indexOf(waffe) + 1) % reihe.length]); }
  if (e.code === "Digit3") wechsleWaffe("bazooka");
  if (e.code === "Digit1") wechsleWaffe("garand");
  if (e.code === "Digit2") wechsleWaffe("springfield");
  if (e.code === "KeyG") werfeGranate();
  if (e.code === "KeyE") aktion();
  if (e.code === "KeyH" && !rufeSanitaeter()) verbinde();
  if (e.code === "KeyT" && !spieler.imBoot && (spieler.verwundet || spieler.leben < 60)) wechsleSoldat(false);
  if (e.code === "KeyV" && !spieler.imBoot && !spieler.amNetz && !spieler.anBord && !spieler.amMG && !spieler.schleppt) {
    if (!spieler.liegt && pegelBei(spieler.x, spieler.z) - hoehe(spieler.x, spieler.z) > 0.25) melde("Hier ist es zu tief zum Hinlegen.", 1.5);
    else spieler.liegt = !spieler.liegt;
  }
  if (spieler.liegt && e.code === "KeyC") spieler.liegt = false;
  // Für Linkshänder: 0 im Ziffernblock und Einfg schalten das Ducken an und aus – so bleibt die Hand frei für Pfeiltasten und rechte Umschalt
  if (e.code === "Numpad0" || e.code === "Insert") { if (spieler.liegt) { spieler.liegt = false; spieler.duckFest = true; } else spieler.duckFest = !spieler.duckFest; }
  if (e.code === "KeyV" || (e.code === "Space" && !spieler.imBoot)) spieler.duckFest = false;
  if (e.code === "Space" && spieler.liegt) { spieler.liegt = false; return; }
  if (e.code === "Space") {
    if (spieler.amNetz) lasseNetzLos();
    else if (spieler.imBoot && rampeUnten) springeUeberBord();
    else if (spieler.amBoden) { spieler.vy = 4.6; spieler.amBoden = false; }
  }
});
addEventListener("keyup", (e) => { tasten[e.code] = false; if (e.code === "ControlLeft" || e.code === "ControlRight" || e.code === "Enter") { tasten.Feuer = false; feuerHalten = false; } });
addEventListener("mousemove", (e) => {
  if (document.pointerLockElement !== canvas) return;
  const f = 0.0022 * Math.min(1, camera.fov / 60);
  spieler.yaw -= e.movementX * f; spieler.pitch = Math.max(-1.4, Math.min(1.4, spieler.pitch - e.movementY * f));
});
addEventListener("contextmenu", (e) => e.preventDefault());
addEventListener("mousedown", (e) => { if (pausiert || STERBEN) return; if (fernglas) { fernglas = false; return; } if (e.button === 0) { tasten.Feuer = true; feuerHalten = true; } if (e.button === 2) zielen = true; });
addEventListener("mouseup", (e) => { if (e.button === 0) { tasten.Feuer = false; feuerHalten = false; } if (e.button === 2) zielen = false; });
addEventListener("resize", () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

// ===================== Schießen, Nachladen, Granaten =====================

function schiesse() {
  if (schussPause > 0 || nachladen > 0 || spieler.imBoot && !rampeUnten || spieler.schleppt) return;
  if (vorrat.schuss <= 0) { klick(); schussPause = 0.3; return; }
  if (waffe === "mg42" && mgLauf.ueberhitzt) { schussPause = 0.5; melde("Der Lauf glüht – kurz warten!", 1.2); return; }
  vorrat.schuss--; schussPause = W().pause; statistik.schuesse++;
  if (waffe === "bazooka") { feuereRakete(); zeigeMunition(); if (vorrat.reserve > 0) setTimeout(ladeNach, 300); return; }
  if (waffe === "springfield" && vorrat.schuss > 0) setTimeout(klick, 550);
  if (waffe === "mg42") { knallMG(spieler.x, spieler.z); mgLauf.hitze += 0.028; mgLauf.zaehler++; if (mgLauf.hitze >= 1) { mgLauf.ueberhitzt = true; melde("Lauf überhitzt! Feuerpause.", 2); } }
  else knallGewehr(spieler.x, spieler.z, true);
  muendung.visible = true; setTimeout(() => { muendung.visible = false; }, 60); ruckel = Math.max(ruckel, waffe === "mg42" ? 0.03 : 0.06);


  // Streuung: aus der Hüfte und in Bewegung ungenau, über Kimme und Korn genau
  const streu = (zielen ? W().streuZiel : (W().huefteStreu || 0.03)) * (spieler.laeuft ? 2 : 1) * (spieler.rennt ? 2 : 1);
  const o = camera.position.clone(), r = (zielen ? zielhilfe(o, blick()) : blick()).add(new THREE.Vector3((zufall() - 0.5) * streu, (zufall() - 0.5) * streu, (zufall() - 0.5) * streu)).normalize();
  const hit = strahl(o, r);
  let bester = null, bt = hit.t, freund = null;

  // Fensterscheiben auf dem Weg klirren und zerspringen; die Kugel fliegt weiter
  for (const k of FENSTERGLAS) { if (!k.aktiv) continue; const t = strahlKasten(o, r, k); if (t !== null && t < bt) zerbrichGlas(k); }
  if (waffe === "mg42" && mgLauf.zaehler % 3 === 0) { const mund = o.clone().addScaledVector(r, 1.2); mund.y -= 0.15; leuchtspur(mund, o.clone().addScaledVector(r, Math.min(bt, 300))); }
  for (const f of FEINDE) {
    if (!f.lebt) continue;
    const t = treffeFigur(o, r, f, bt); if (t !== null && t < bt) { bt = t; bester = f; }
  }
  if (PANZER.aktiv) {
    const v = new THREE.Vector3(PANZER.x - o.x, PANZER.g.position.y + 1.4 - o.y, PANZER.z - o.z), tp = v.dot(r);
    if (tp > 0 && tp < bt && v.addScaledVector(r, -tp).length() < 1.7) { bt = tp; bester = null; const h = o.clone().addScaledVector(r, tp); teilchen(h.x, h.y, h.z, 0xffe0a0, 0.15, 0.08, 0, 0, 0, 0, 1); if (!PANZER.abprallMeldung) { PANZER.abprallMeldung = true; melde("Die Kugeln prallen ab – nimm die Bazooka (Q oder 3)!", 3); } }
  }
  for (const pm of PFAHLMINEN) {
    if (!pm.scharf) continue;
    const v = new THREE.Vector3(pm.x - o.x, pm.y - o.y, pm.z - o.z), t = v.dot(r);
    // Der Kollisionskasten des Pfahls umschliesst die Mine; darum ein Stueck hinter dem ersten Treffer noch gelten lassen
    if (t > 0 && t < bt + 2.2 && v.addScaledVector(r, -t).length() < 0.22) { zuendePfahlmine(pm); bester = null; bt = t; }
  }
  for (const f of FEINDE) {
    if (!f.lebt || f === bester || f.versteckt) continue;
    const pp = new THREE.Vector3(f.g.position.x - o.x, f.g.position.y + 1.3 - o.y, f.g.position.z - o.z), d = pp.length();
    if (d < 170) f.alarm = 12;
    const tt = Math.max(0, Math.min(bt, pp.dot(r)));
    if (pp.addScaledVector(r, -tt).length() < 2.2) reagiere(f, "beschuss");
  }
  // Eigenbeschuss: steht ein Kamerad vor dem Ziel, trifft es ihn
  for (const gi of GIS) {
    if (gi.zustand === "gefallen" || gi.zustand === "boot" || gi.abwesend || !gi.g.visible) continue;
    const t = treffeFigur(o, r, {g: gi.g, liegt: gi.flach && gi.zustand === "deckung" || gi.hinwerfen > 0, geduckt: gi.zustand === "deckung" ? 1 : 0}, bt);
    if (t !== null && t < bt) { bt = t; bester = null; freund = gi; }
  }
  if (freund) toeteGI(freund, "schuss");
  if (bester && bester.zaeh > 1) {
    bester.zaeh--; bester.geduckt = 2.5; bester.alarm = 15;
    { const hp = o.clone().addScaledVector(r, bt); blutSpritzer(hp.x, hp.y, hp.z, 4); }
    melde(`${bester.name || "Der Schütze"} ist getroffen – aber er schießt weiter!`, 2.5);
    $("treffer").style.transition = "none"; $("treffer").style.opacity = 1; requestAnimationFrame(() => { $("treffer").style.transition = "opacity .4s"; $("treffer").style.opacity = 0; });
  } else if (bester) {
    toete(bester, "schuss");
    { const hp = o.clone().addScaledVector(r, bt); blutTreffer(bester.g, hp.x, hp.y, hp.z); }
    $("treffer").style.transition = "none"; $("treffer").style.opacity = 1;
    requestAnimationFrame(() => { $("treffer").style.transition = "opacity .4s"; $("treffer").style.opacity = 0; });
  } else {
    einschlag(hit.x, hit.y, hit.z, hit.art);

    // Auf Entfernung eine groessere Staubwolke, damit man sieht, wo die Kugel lag, und nachkorrigieren kann
    const weit = Math.hypot(hit.x - o.x, hit.z - o.z);
    if (weit > 40 && hit.art !== "luft") for (let i = 0; i < 3; i++) teilchen(hit.x, hit.y + 0.2, hit.z, hit.art === "wasser" ? 0xdfe6e6 : 0x9a8a68, weit / 90, 1.2, (zufall() - 0.5) * 0.6, 1 + zufall(), (zufall() - 0.5) * 0.6, 1.5, 0.8);
  }

  // Rückstoß reißt den Lauf hoch
  spieler.pitch += W().rueckstoss + zufall() * 0.015; spieler.yaw += (zufall() - 0.5) * 0.012;

  // Leerer Ladestreifen fliegt heraus – Ping
  if (vorrat.schuss === 0) { if (waffe === "garand") setTimeout(ping, 120); if (vorrat.reserve > 0) setTimeout(ladeNach, 500); }
  zeigeMunition();
}
// Zielhilfe im Anschlag: liegt ein sichtbarer Gegner knapp neben dem Korn, zieht der Schuss auf seine Brust
function zielhilfe(o, r) {
  const toleranz = waffe === "springfield" ? 0.006 : 0.011;
  let bester = null, besterWinkel = toleranz;
  for (const f of FEINDE) {
    if (!f.lebt) continue;
    const p = f.g.position;
    for (const hoch of f.geduckt > 0 ? [1.0, 0.8] : [1.65, 1.35]) {
      const v = new THREE.Vector3(p.x - o.x, p.y + hoch - o.y, p.z - o.z), d = v.length();
      if (d > 300) break;
      const w = v.normalize().angleTo(r);
      if (w < besterWinkel && frei(o.x, o.y, o.z, p.x, p.y + hoch, p.z)) { besterWinkel = w; bester = v.clone(); }
    }
  }
  return bester || r;
}
// Schnitt eines Strahls mit einer stehenden Figur (senkrechter Zylinder); Kopf und Schultern genügen
// Ein Kamerad fällt; von eigener Hand gibt es eine Meldung
function toeteGI(gi, art, ex, ez) {
  const g = gi.g;
  gi.zustand = "gefallen";
  if (ex !== undefined && ["granate", "stiel", "smine", "mine", "rakete", "ladung"].includes(art) && Math.hypot(g.position.x - ex, g.position.z - ez) < 2.6) zerfetze(g, ex, ez);
  else blutTreffer(g, g.position.x, g.position.y + 1.3, g.position.z);
  if (["granate", "rakete", "ladung", "schuss"].includes(art)) { statistik.eigenbeschuss = (statistik.eigenbeschuss || 0) + 1; melde(`Eigenbeschuss! ${gi.name || "Ein Kamerad"} ist gefallen.`, 3); }
}
function treffeFigur(o, r, f, weit) {
  const p = f.g.position, rad = 0.3, dx = o.x - p.x, dz = o.z - p.z;
  const a = r.x * r.x + r.z * r.z, b = 2 * (dx * r.x + dz * r.z), c = dx * dx + dz * dz - rad * rad, D = b * b - 4 * a * c;
  if (D < 0 || a < 1e-6) return null;
  for (const t of [(-b - Math.sqrt(D)) / (2 * a), (-b + Math.sqrt(D)) / (2 * a)]) {
    if (t < 0 || t > weit) continue;
    const y = o.y + r.y * t - p.y;
    if (y > 0 && y < (f.fall > 0 || f.liegt || (f.gruppe === "gegen" && f.geduckt > 0) ? 0.45 : f.geduckt > 0 ? 1.1 : 1.85)) return t;
  }
  return null;
}
function ladeNach() {
  if (nachladen > 0 || vorrat.reserve <= 0 || vorrat.schuss === W().magazin) return;
  nachladen = W().nachladeZeit;
}

const GRANATEN = [];
const granateGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.09, 8), granateMat = new THREE.MeshLambertMaterial({color: 0x4b5230});
function werfeGranate() {
  if (vorrat.granaten <= 0 || spieler.imBoot) return;
  vorrat.granaten--; statistik.granaten++; zeigeMunition();
  const r = blick(), m = new THREE.Mesh(granateGeo, granateMat); scene.add(m);
  m.position.copy(camera.position).addScaledVector(r, 0.5);
  GRANATEN.push({m, v: r.multiplyScalar(13).add(new THREE.Vector3(0, 3, 0)), zuender: 3.6, typ: "granate"});
  melde("Granate!", 1.2);
}
function bewegeGranaten(dt) {
  for (let i = GRANATEN.length - 1; i >= 0; i--) {
    const g = GRANATEN[i], p = g.m.position;
    g.zuender -= dt;
    if (g.v) {
      g.v.y -= 9.8 * dt;
      const vorher = p.clone(); p.addScaledVector(g.v, dt); g.m.rotation.x += dt * 8;

      // Durch eine Scheibe: sie zerspringt; sonst abprallen an Kästen und am Boden; im Wasser versinkt sie langsam
      for (const k of kaestenBei(p.x, p.z)) if (k.glas && k.aktiv && p.x > k.x0 - 0.1 && p.x < k.x1 + 0.1 && p.z > k.z0 - 0.1 && p.z < k.z1 + 0.1 && p.y > k.y0 && p.y < k.y1) zerbrichGlas(k);
      for (const k of kaestenBei(p.x, p.z)) if (k.aktiv && !k.begehbar && !k.durchsichtig && p.x > k.x0 && p.x < k.x1 && p.z > k.z0 && p.z < k.z1 && p.y > k.y0 && p.y < k.y1) {
        if (vorher.y >= k.y1) { p.y = k.y1 + 0.02; g.v.y = -g.v.y * 0.3; g.v.x *= 0.6; g.v.z *= 0.6; }
        else { p.copy(vorher); g.v.x = -g.v.x * 0.35; g.v.z = -g.v.z * 0.35; }
      }
      const h = hoehe(p.x, p.z);
      if (p.y < h + 0.04) { p.y = h + 0.04; g.v.y = Math.abs(g.v.y) * 0.2; g.v.x *= 0.3; g.v.z *= 0.3; if (h < 0) g.v.multiplyScalar(0.2); }
    }
    if (g.typ === "granate") {
      g.gesehen = g.gesehen || new Set();
      for (const f of FEINDE) {
        if (!f.lebt || g.gesehen.has(f) || f.versteckt) continue;
        const fp = f.g.position;
        if (Math.hypot(fp.x - p.x, fp.z - p.z) > 8) continue;
        g.gesehen.add(f);
        if (zufall() < 0.75 && frei(fp.x, fp.y + 1.5, fp.z, p.x, p.y + 0.1, p.z)) reagiere(f, "granate", p);
      }
    }
    if (g.zuender <= 0) { scene.remove(g.m); GRANATEN.splice(i, 1); explosion(p.x, p.y + 0.2, p.z, g.typ === "granate" || g.typ === "stiel" ? 1 : 2.2, g.typ); nachExplosion(g, p); }
  }
}
// Explosion: Feuerball, Rauch, Erde oder Wasser; Gegner und Spieler in der Nähe
let letzteExplosion = null;
function explosion(x, y, z, staerke, typ) {
  letzteExplosion = [x.toFixed(1), y.toFixed(1), z.toFixed(1), typ];
  knallExplosion(x, z, staerke);
  const wasser = hoehe(x, z) < pegelBei(x, z) - 0.2 && z > -55;
  for (let i = 0; i < 6 * staerke; i++) teilchen(x, y + 0.3, z, 0xffb25a, 0.7 * staerke, 0.25, (zufall() - 0.5) * 6, 2 + zufall() * 4, (zufall() - 0.5) * 6, 1.5, 1);
  for (let i = 0; i < 10 * staerke; i++) teilchen(x + (zufall() - 0.5) * 2, y + zufall(), z + (zufall() - 0.5) * 2, wasser ? 0xdfe6e6 : 0x6a604c, (wasser ? 0.8 : 1.1) * staerke, 1.6 + zufall() * 1.5, (zufall() - 0.5) * 3, (wasser ? 8 : 4) + zufall() * 4, (zufall() - 0.5) * 3, 2.5, 0.85);
  for (let i = 0; i < 6; i++) teilchen(x, y + 1, z, 0x3a3834, 1.5 * staerke, 4 + zufall() * 3, (zufall() - 0.5), 1.5 + zufall(), (zufall() - 0.5), 3, 0.55);
  const nah = Math.hypot(x - spieler.x, z - spieler.z);
  if (nah < 30) { $("blitz").style.transition = "none"; $("blitz").style.background = "#fff2d8"; $("blitz").style.opacity = Math.max(0, 0.5 - nah / 60); requestAnimationFrame(() => { $("blitz").style.transition = "opacity .5s"; $("blitz").style.opacity = 0; }); ruckel = Math.max(ruckel, 0.6 * staerke * Math.max(0, 1 - nah / 30)); }

  // Wirkung: Gegner im Radius mit freier Linie, in Bunker und MG-Nest auch ohne
  const radius = typ === "granate" || typ === "stiel" ? 5.5 : typ === "ladung" ? 9 : typ === "smine" ? 7 : 4;
  const drin = (b) => b && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && y > b.y0 && y < b.y1;
  const innenVon = {bunker: BUNKER.innen, bunker2: BUNKER2.innen, nest: MGNEST.innen, ring: RINGSTAENDE.mg.innen, werfer: RINGSTAENDE.werfer.innen};
  for (const f of FEINDE) {
    if (!f.lebt) continue;
    const d = Math.hypot(f.g.position.x - x, f.g.position.z - z);
    if (drin(innenVon[f.gruppe]) || (typ === "ladung" && d < 14) || (d < radius && frei(x, y + 0.4, z, f.g.position.x, f.g.position.y + 1.2, f.g.position.z))) {
      toete(f, "explosion");
      if (d < 2.6 && ["granate", "smine", "mine", "rakete", "einschlag"].includes(typ)) zerfetze(f.g, x, z);
      else blutTreffer(f.g, f.g.position.x, f.g.position.y + 1.2, f.g.position.z);
    }
  }
  zerstoere(x, y, z, staerke, typ, wasser);

  // Steinwände: Bazooka und Sprengladung reißen ein Loch hinein
  if (typ === "rakete" || typ === "ladung") brecheHauswand(x, y, z, typ === "ladung" ? 2.6 : 1.7);

  // Eigene Leute in der Nähe trifft es genauso – auch der Beschuss des Strandes
  for (const gi of GIS) {
    if (gi.zustand === "gefallen" || gi.zustand === "boot" || gi.abwesend || !gi.g.visible) continue;
    const gp = gi.g.position;
    const dgi = Math.hypot(gp.x - x, gp.z - z);
    if (dgi < radius * (typ === "einschlag" ? 0.45 : 0.7) && frei(x, y + 0.4, z, gp.x, gp.y + 1.2, gp.z)) toeteGI(gi, typ, x, z);
    else if (dgi < radius * 2.5) gi.bedroht = 4;
  }
  if (nah < radius + 2 && frei(x, y + 0.4, z, spieler.x, auge() - 0.5, spieler.z)) {
    let wucht = (1 - nah / (radius + 2)) * 130;
    if (typ === "smine") wucht *= spieler.liegt ? 0.25 : spieler.hocke > 0.5 ? 0.45 : 1.6;
    if (typ === "mine" && nah < 1.5) wucht = 200;
    todesKnall = {x, z, typ, zeit: laufzeit};
    schaden(wucht, typ === "stiel" ? "Eine deutsche Stielgranate ist neben dir detoniert." : typ === "granate" ? "Deine eigene Granate lag zu nah." : typ === "smine" ? "Eine S-Mine ist neben dir hochgesprungen." : typ === "mine" ? "Eine Tellermine ist neben dir hochgegangen." : "Ein Einschlag direkt neben dir.");
  }
}

// ===================== Reaktionen der Verteidiger =====================

let grabenAlarm = false;
function reagiere(f, art, wo) {
  if (!f.lebt || f.versteckt || f.art === "crew") return;
  f.alarm = 15;

  // Im Graben und draußen läuft man weg, in Ringstand, Nest und Loch kann man sich nur hinwerfen
  const kannLaufen = ["graben", "bunker", "bunker2", "gegen", "bocage"].includes(f.gruppe);
  if (art === "granate") {
    if (kannLaufen) {
      const fp = f.g.position;
      if (f.gruppe === "graben") { const seite = Math.sign(fp.x - wo.x) || (zufall() < 0.5 ? -1 : 1); f.weg = [{x: Math.max(-110, Math.min(120, fp.x + seite * (7 + zufall() * 3))), z: GRABEN_Z + 1}]; }
      else { const dx = fp.x - wo.x, dz = fp.z - wo.z, l = Math.hypot(dx, dz) || 1; f.weg = [{x: fp.x + dx / l * 8, z: fp.z + dz / l * 8}]; }
      f.tempo = 4.6; f.geduckt = 0;
    } else f.geduckt = 4;
    ruf(["Handgranate!", "Achtung, Granate!", "Deckung!"], Math.hypot(f.g.position.x - spieler.x, f.g.position.z - spieler.z), "de-DE");
    return;
  }
  if (f.weg) return;
  f.geduckt = Math.max(f.geduckt || 0, art === "explosion" ? 2 + zufall() * 1.5 : 1.2 + zufall() * 1.8);
  if (f.gruppe === "graben" && zufall() < 0.4) f.wechsel = true;
}
// Läuft einen Wegpunkt nach dem anderen ab; im Graben auf dem Auftritt
// KI-Soldaten stoßen an dieselben Hindernisse wie du: Draht, Igel, Pfähle, Mauern, Hecken
function kiSchieben(x, z, fuss) {
  const r = 0.3, y0 = fuss + 0.4, y1 = fuss + 1.6;
  for (let n = 0; n < 2; n++) for (const k of kaestenBei(x, z)) {
    if (!k.aktiv || k.begehbar) continue;
    if (x > k.x0 - r && x < k.x1 + r && z > k.z0 - r && z < k.z1 + r) {
      if (k.y1 <= fuss + 0.45 || y1 <= k.y0 || y0 >= k.y1) continue;
      const links = x - (k.x0 - r), rechts = k.x1 + r - x, vorn = z - (k.z0 - r), hinten = k.z1 + r - z, m = Math.min(links, rechts, vorn, hinten);
      if (m === links) x = k.x0 - r; else if (m === rechts) x = k.x1 + r; else if (m === vorn) z = k.z0 - r; else z = k.z1 + r;
    }
  }
  return [x, z];
}
// Alle Durchgänge: Heckenlücken, gesprengte Stellen im Draht, die Gassen im Draht am Kiesdamm
function alleDurchgaenge() {
  return [...DURCHGAENGE, ...DRAHT.filter(d => d.offen).map(d => ({x: (d.x0 + d.x1) / 2, z: d.z, quer: "z"})), ...GASSEN.map(g => ({x: g, z: DAMM_DRAHT_Z, quer: "z"}))];
}
// Festgefahren? Dann zum nächsten Durchgang zwischen hier und dem Ziel, sonst das Ziel aufgeben
function umgehe(wer, liste, x, z, bewegt, soll, dt) {
  wer.klemmt = bewegt < soll * 0.3 ? (wer.klemmt || 0) + dt : 0;
  if (wer.klemmt < 0.8 || !liste.length) return;
  wer.klemmt = 0;
  const ziel = liste[0];
  const kandidaten = alleDurchgaenge().filter(p => p.quer === "z" ? (z - p.z) * (ziel.z - p.z) < 0 : (x - p.x) * (ziel.x - p.x) < 0);
  const p = kandidaten.sort((a, b) => Math.hypot(a.x - x, a.z - z) + Math.hypot(a.x - ziel.x, a.z - ziel.z) - Math.hypot(b.x - x, b.z - z) - Math.hypot(b.x - ziel.x, b.z - ziel.z))[0];
  if (!p || wer.umweg === p) { liste.shift(); wer.umweg = null; return; }
  wer.umweg = p;
  const s = p.quer === "z" ? Math.sign(z - p.z) || 1 : Math.sign(x - p.x) || 1;
  const vor = p.quer === "z" ? {x: p.x, z: p.z + s * 2.2, durch: true} : {x: p.x + s * 2.2, z: p.z, durch: true};
  const nach = p.quer === "z" ? {x: p.x, z: p.z - s * 2.2, durch: true} : {x: p.x - s * 2.2, z: p.z, durch: true};
  liste.unshift(vor, nach);
}
// Einen Kameraden suchen, den der Schütze sieht
function sucheZielGI(mund) {
  const kandidaten = GIS.filter(gi => (gi.zustand === "lauf" || gi.zustand === "deckung") && !gi.abwesend && gi.g.visible);
  for (let n = 0; n < 4 && kandidaten.length; n++) {
    const gi = kandidaten.splice(Math.floor(zufall() * kandidaten.length), 1)[0], p = gi.g.position, h = gi.flach && gi.zustand === "deckung" || gi.hinwerfen > 0 ? 0.35 : gi.zustand === "deckung" ? 0.8 : 1.3;
    if (Math.hypot(p.x - mund.x, p.z - mund.z) < 200 * umgebung.sicht && frei(mund.x, mund.y, mund.z, p.x, p.y + h, p.z) && !rauchVerdeckt(mund.x, mund.y, mund.z, p.x, p.y + h, p.z)) return gi;
  }
  return null;
}
// Nächster lebender Gegner im Umkreis (für die Lagebeurteilung der Kameraden)
function naechsterFeind(x, z, weit) {
  let best = null, bd = weit;
  for (const f of FEINDE) { if (!f.lebt || f.versteckt) continue; const d = Math.hypot(f.g.position.x - x, f.g.position.z - z); if (d < bd) { bd = d; best = f; } }
  return best;
}
function laufeFeind(f, dt) {
  const g = f.g, ziel = f.weg[0], dx = ziel.x - g.position.x, dz = ziel.z - g.position.z, d = Math.hypot(dx, dz);
  if (d < 0.3) { f.weg.shift(); if (!f.weg.length) f.weg = null; return; }
  const s = Math.min(d, (f.tempo || 3.5) * dt), ax = g.position.x, az = g.position.z;
  [g.position.x, g.position.z] = kiSchieben(ax + dx / d * s, az + dz / d * s, g.position.y);
  g.position.y = hoehe(g.position.x, g.position.z);
  umgehe(f, f.weg, g.position.x, g.position.z, Math.hypot(g.position.x - ax, g.position.z - az), s, dt);
  if (!f.weg.length) f.weg = null;
  g.rotation.y = Math.atan2(dx, dz); f.phase += dt * (f.tempo || 3.5) * 2.4;
  bewegeSoldat(g, f.phase, f.tempo || 3.5, "lauf");
}
// Lagebeurteilung jedes Bildes: Bunkerbesatzung geht raus, Reserve kommt aus den Unterständen
function beurteileLage() {
  if (!grabenAlarm && (FEINDE.filter(q => q.gruppe === "graben" && !q.lebt).length >= 3 || (spieler.z < -122 && !spieler.imBoot))) {
    grabenAlarm = true;
    ruf(["Alarm! Alle raus!", "Raus, raus! Sie kommen hoch!"], Math.abs(spieler.z - GRABEN_Z), "de-DE");
  }
  for (const [B, gruppe] of [[BUNKER, "bunker"], [BUNKER2, "bunker2"]]) {
    if (B.raus || B.gesprengt || lebende(gruppe) < 2) continue;
    if (Math.hypot(spieler.x - B.x, spieler.z - B.z) > 32 && !B.alarm) continue;

    // Der Richtschütze bleibt am Geschütz, die anderen verteidigen den Eingang von draußen
    B.raus = true;
    FEINDE.filter(q => q.gruppe === gruppe && q.lebt && q.art === "crew").slice(1).forEach((q, i) => {
      q.art = "gewehr"; q.tempo = 3.4; q.alarm = 15;
      q.weg = [{x: B.x - B.s * 3.8, z: B.z}, {x: B.tuer.x + B.s * 0.4, z: B.tuer.z}, {x: B.tuer.x - B.s * 2.5, z: B.tuer.z + (i ? -3.5 : 3.5)}];
    });
  }
}

// Was eine Explosion kaputt macht: Sandsäcke fliegen weg, Draht reißt, Holz splittert; im Sand bleibt ein Trichter
let kraterZahl = 0;
function zerstoere(x, y, z, staerke, typ, wasser) {
  for (const f of FEINDE) if (f.lebt && Math.hypot(f.g.position.x - x, f.g.position.z - z) < 15) reagiere(f, "explosion");
  for (const B of BUNKER_LISTE) if (Math.hypot(B.x - x, B.z - z) < 18) B.alarm = true;
  if (Math.abs(z - GRABEN_Z) < 10 && x > -115 && x < 125) grabenAlarm = true;
  const reichweite = typ === "ladung" ? 5 : typ === "granate" ? 2.2 : 2.6 * staerke;
  const gesehen = new Set();
  for (let ix = -1; ix <= 1; ix++) for (let iz = -1; iz <= 1; iz++) for (const k of kaestenBei(x + ix * RASTER, z + iz * RASTER)) {
    if (gesehen.has(k)) continue;
    gesehen.add(k);
    if (!k.aktiv || !k.mesh || !k.mesh.visible) continue;
    if (k.mesh.material !== M.sandsack && k.mesh.material !== M.holz) continue;
    const cx = (k.x0 + k.x1) / 2, cz = (k.z0 + k.z1) / 2, cy = (k.y0 + k.y1) / 2;
    if (Math.hypot(cx - x, cz - z, cy - y) > reichweite) continue;

    // Bauten aus Holz ab 4 m Breite (Baracken) halten einer Granate stand
    if (k.mesh.material === M.holz && (k.x1 - k.x0 > 4 || k.z1 - k.z0 > 4) && typ !== "ladung") continue;
    k.aktiv = false; k.mesh.visible = false;
    const farbe = k.mesh.material === M.sandsack ? 0xa08f68 : 0x5d4a33;
    for (let i = 0; i < 5; i++) teilchen(cx, cy, cz, farbe, 0.35, 1.4, (cx - x) * 2 + (zufall() - 0.5) * 3, 3 + zufall() * 3, (cz - z) * 2 + (zufall() - 0.5) * 3, 0.6, 0.95);
  }

  // Fensterscheiben im Umkreis zerspringen
  for (const k of FENSTERGLAS) if (k.aktiv && Math.hypot((k.x0 + k.x1) / 2 - x, (k.z0 + k.z1) / 2 - z, (k.y0 + k.y1) / 2 - y) < reichweite * 3 + 2) zerbrichGlas(k);

  // Minen in der Nähe gehen mit hoch: so räumen Granattrichter den Weg
  for (const m of MINEN) if (m.scharf && Math.hypot(m.x - x, m.z - z) < (typ === "smine" ? 1.2 : typ === "granate" ? 2 : 3)) loeseMineAus(m, false);
  for (const pm of PFAHLMINEN) if (pm.scharf && Math.hypot(pm.x - x, pm.z - z, pm.y - y) < 3) zuendePfahlmine(pm);

  // Stacheldraht reißt bei Granaten und Ladungen in der Nähe auf
  if (typ !== "einschlag") for (const d of DRAHT) if (!d.offen && Math.abs(z - d.z) < 3 && x > d.x0 - 2 && x < d.x1 + 2) { d.offen = true; d.k.aktiv = false; d.m.visible = false; if (d.z === DRAHT_Z) drahtOffen = true; }

  // Trichter und kurzer Brand an Land
  const jemandDa = (PANZER.aktiv && Math.hypot(PANZER.x - x, PANZER.z - z) < 7) || FEINDE.some(f => Math.hypot(f.g.position.x - x, f.g.position.z - z) < 4) || GIS.some(g => g.zustand !== "boot" && Math.hypot(g.g.position.x - x, g.g.position.z - z) < 3.5);
  if (!wasser && !jemandDa && typ !== "ladung" && y < hoehe(x, z) + 1.2 && kraterZahl < 120) { kraterZahl++; krater(x, z, typ === "granate" ? 1.4 : 1.4 + staerke * 0.8, true); }
  if (!wasser && (typ === "ladung" || zufall() < 0.25)) feuer(x, hoehe(x, z) + 0.1, z, typ === "ladung" ? 0.8 : 0.4, 8 + zufall() * 10);
}

// ===================== Bazooka-Raketen =====================

const RAKETEN = [];
const raketenGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.5, 8), raketenMat = new THREE.MeshLambertMaterial({color: 0x3c4230});
function feuereRakete() {
  const r = blick(), m = new THREE.Mesh(raketenGeo, raketenMat); scene.add(m);
  const p = camera.position.clone().addScaledVector(r, 0.9); p.y -= 0.05;
  m.position.copy(p); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), r);
  RAKETEN.push({m, p, v: r.clone().multiplyScalar(82), weg: 0});
  knallExplosion(spieler.x, spieler.z, 0.45);

  // Feuerstrahl nach hinten
  const hinten = camera.position.clone().addScaledVector(r, -1.2);
  for (let i = 0; i < 6; i++) teilchen(hinten.x, hinten.y, hinten.z, i < 2 ? 0xffb050 : 0xb8b4a8, 0.6, i < 2 ? 0.15 : 1.2, -r.x * 6 + (zufall() - 0.5) * 2, 0.5, -r.z * 6 + (zufall() - 0.5) * 2, 2, 0.7);
}
function bewegeRaketen(dt) {
  for (let i = RAKETEN.length - 1; i >= 0; i--) {
    const rk = RAKETEN[i];
    let fertig = false;
    for (let s = 0; s < 4 && !fertig; s++) {
      const sdt = dt / 4;
      rk.v.y -= 2.5 * sdt; rk.p.addScaledVector(rk.v, sdt); rk.weg += rk.v.length() * sdt;
      const p = rk.p;

      // Panzer
      if (PANZER.aktiv && !PANZER.zerstoert) {
        const dx = p.x - PANZER.x, dz = p.z - PANZER.z, sn = Math.sin(PANZER.dreh), cs = Math.cos(PANZER.dreh);
        const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs, ly = p.y - PANZER.g.position.y;
        if (Math.abs(lx) < 1.75 && Math.abs(lz) < 3.1 && ly > 0.2 && ly < 2.9) { panzerTreffer(rk.v.clone().normalize()); explosion(p.x, p.y, p.z, 1.0, "rakete"); fertig = true; break; }
      }
      // Gelände, Hecken, Mauern, Gegner
      if (p.y < hoehe(p.x, p.z)) fertig = true;
      for (const k of kaestenBei(p.x, p.z)) if (k.aktiv && !k.durchsichtig && !k.begehbar && p.x > k.x0 && p.x < k.x1 && p.z > k.z0 && p.z < k.z1 && p.y > k.y0 && p.y < k.y1) fertig = true;
      for (const f of FEINDE) if (f.lebt && Math.hypot(f.g.position.x - p.x, f.g.position.z - p.z) < 0.5 && p.y > f.g.position.y && p.y < f.g.position.y + 1.8) fertig = true;
      if (rk.weg > 420) { scene.remove(rk.m); RAKETEN.splice(i, 1); fertig = null; break; }
      if (fertig) explosion(p.x, p.y, p.z, 1.1, "rakete");
    }
    if (fertig === null) continue;
    if (fertig) { scene.remove(rk.m); RAKETEN.splice(i, 1); continue; }
    rk.m.position.copy(rk.p); rk.m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), rk.v.clone().normalize());
    if (zufall() < 0.6) teilchen(rk.p.x, rk.p.y, rk.p.z, 0xc8c4b8, 0.25, 0.7, 0, 0.3, 0, 2, 0.5);
  }
}

// ===================== Panzer IV im Hohlweg =====================

const PANZER = {g: new THREE.Group(), turm: new THREE.Group(), x: 0, z: -432, dreh: 0, hp: 2, aktiv: false, zerstoert: false, ri: 0, feuer: 5, mgZeit: 2, salve: 0, sicht: 0, pruef: 0, warte: 0};
{
  const gelb = new THREE.MeshLambertMaterial({color: 0x9a8655}), gruen = new THREE.MeshLambertMaterial({color: 0x4d5a32}), dunkel = new THREE.MeshLambertMaterial({color: 0x2a2924}), weiss = new THREE.MeshLambertMaterial({color: 0xe6e2d6}), schwarz = new THREE.MeshLambertMaterial({color: 0x161616});
  const teil = (eltern, bx, by, bz, x, y, z, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(bx, by, bz), mat); m.position.set(x, y, z); m.castShadow = true; eltern.add(m); return m; };
  const g = PANZER.g;
  teil(g, 2.5, 0.9, 5.9, 0, 1.05, 0, gelb);
  teil(g, 2.6, 0.6, 3.4, 0, 1.75, -0.4, gelb);
  teil(g, 2.5, 0.55, 0.4, 0, 1.6, 2.1, gelb).rotation.x = -0.3;
  for (const sx of [-1, 1]) {
    teil(g, 0.5, 0.95, 6.1, sx * 1.42, 0.55, 0, dunkel);
    for (let i = 0; i < 8; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 10), schwarz); r.rotation.z = Math.PI / 2; r.position.set(sx * 1.45, 0.38, -2.5 + i * 0.7); g.add(r); }
    teil(g, 0.05, 0.85, 4.8, sx * 1.78, 1.45, -0.3, gelb);
    teil(g, 0.06, 0.4, 0.6, sx * 1.81, 1.45, -0.6, gruen);
    teil(g, 0.02, 0.32, 0.08, sx * 1.81, 1.45, 0.6, schwarz); teil(g, 0.02, 0.08, 0.32, sx * 1.81, 1.45, 0.6, schwarz);
    teil(g, 0.025, 0.42, 0.12, sx * 1.8, 1.45, 0.6, weiss).position.x = sx * 1.79;
  }
  teil(g, 0.9, 0.05, 1.4, -0.6, 2.08, 1.2, gruen);
  const turm = PANZER.turm; turm.position.set(0, 2.05, 0.2); g.add(turm);
  teil(turm, 1.9, 0.85, 2.3, 0, 0.42, -0.2, gelb);
  teil(turm, 0.7, 0.05, 1.0, 0.4, 0.87, -0.5, gruen);
  const kuppel = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.35, 0.35, 12), gelb); kuppel.position.set(0, 1.0, -1.0); turm.add(kuppel);
  for (const [bx, bz, x, z] of [[0.04, 2.6, -1.25, -0.3], [0.04, 2.6, 1.25, -0.3], [2.6, 0.04, 0, -1.6]]) teil(turm, bx, 0.75, bz, x, 0.42, z, gelb);
  const rohr = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 3.7, 10), gelb); rohr.rotation.x = Math.PI / 2; rohr.position.set(0, 0.45, 2.75); turm.add(rohr);
  const bremse = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.28, 10), dunkel); bremse.rotation.x = Math.PI / 2; bremse.position.set(0, 0.45, 4.6); turm.add(bremse);
  PANZER.mund = new THREE.Object3D(); PANZER.mund.position.set(0, 0.45, 4.8); turm.add(PANZER.mund);
  g.rotation.order = "YXZ"; g.visible = false; scene.add(g);
  PANZER.route = HOHLWEG.slice(1, -1).reverse().map(([x, z]) => ({x, z}));
}
function panzerTreffer(richtung) {
  const vorn = new THREE.Vector3(Math.sin(PANZER.dreh), 0, Math.cos(PANZER.dreh)), w = richtung.x * vorn.x + richtung.z * vorn.z;
  if (w < -0.6) { melde("Abpraller! Die Frontpanzerung hält – von der Seite oder von hinten!", 3); return; }
  PANZER.hp -= w > 0.5 ? 2 : 1;
  if (PANZER.hp > 0) { melde("Treffer! Der Panzer qualmt – noch einmal!", 2.5); RAUCHQUELLEN.push({x: PANZER.x, y: PANZER.g.position.y + 2.5, z: PANZER.z, staerke: 0.8}); return; }
  PANZER.zerstoert = true;
  melde("Der Panzer brennt!", 3);
  setTimeout(() => explosion(PANZER.x, PANZER.g.position.y + 2.2, PANZER.z, 2.2, "einschlag"), 700);
  feuer(PANZER.x, PANZER.g.position.y + 2.4, PANZER.z, 1.2, 600);
  PANZER.turm.rotation.z = 0.12; PANZER.turm.position.y += 0.1;

  // Zwei Mann der Besatzung steigen aus und laufen zur nächsten Hecke
  for (const seite of [-1, 1]) {
    const f = feind("bocage", PANZER.x + seite * 2.2, PANZER.z, "gewehr");
    f.weg = [{x: PANZER.x + seite * 12, z: PANZER.z - 4}]; f.tempo = 4.5; f.alarm = 15;
  }
}
function bewegePanzer(dt) {
  const P = PANZER;
  if (!P.aktiv) return;
  P.g.visible = true;
  const hv = hoehe(P.x + Math.sin(P.dreh) * 2.5, P.z + Math.cos(P.dreh) * 2.5), hh = hoehe(P.x - Math.sin(P.dreh) * 2.5, P.z - Math.cos(P.dreh) * 2.5);
  P.g.position.set(P.x, (hv + hh) / 2, P.z); P.g.rotation.set(-Math.atan2(hv - hh, 5), P.dreh, 0);
  if (P.zerstoert) return;

  // Sicht auf dich: über die Wallhecken hinweg aus der Turmluke
  const auge3 = new THREE.Vector3(P.x, P.g.position.y + 2.7, P.z), ziel = new THREE.Vector3(spieler.x, auge() - 0.3, spieler.z), d = auge3.distanceTo(ziel);
  P.pruef -= dt;
  if (P.pruef <= 0) { P.pruef = 0.25; P.sieht = d < 160 && frei(auge3.x, auge3.y, auge3.z, ziel.x, ziel.y, ziel.z); }
  P.sicht = P.sieht ? P.sicht + dt : Math.max(0, P.sicht - dt);

  // Fahren, solange er dich nicht sieht; sonst anhalten und kämpfen
  if (P.sicht < 0.5) {
    P.warte -= dt;
    const wp = P.route[P.ri];
    if (wp && P.warte <= 0) {
      const dx = wp.x - P.x, dz = wp.z - P.z, l = Math.hypot(dx, dz);
      let dd = Math.atan2(dx, dz) - P.dreh; dd = Math.atan2(Math.sin(dd), Math.cos(dd));
      P.dreh += Math.max(-0.5 * dt, Math.min(0.5 * dt, dd));
      if (Math.abs(dd) < 0.4) { P.x += dx / l * 2.6 * dt; P.z += dz / l * 2.6 * dt; }
      if (l < 1.5) { P.ri++; if (P.ri >= P.route.length) { P.route.reverse(); P.ri = 1; P.warte = 12; } }
    }
  }
  let soll = P.sicht > 0 ? Math.atan2(spieler.x - P.x, spieler.z - P.z) - P.dreh : 0, dt2 = soll - P.turm.rotation.y;
  dt2 = Math.atan2(Math.sin(dt2), Math.cos(dt2)); P.turm.rotation.y += Math.max(-0.6 * dt, Math.min(0.6 * dt, dt2));
  if (P.sicht < 1.2) return;

  // Kanone: wenn der Turm steht, ein Schuss alle 7–11 s; das Ziel streut, wer sich bewegt, ist schwerer zu treffen
  P.feuer -= dt;
  if (P.feuer <= 0 && Math.abs(dt2) < 0.05) {
    P.feuer = 7 + zufall() * 4;
    const m = new THREE.Vector3(); P.mund.getWorldPosition(m);
    knallExplosion(m.x, m.z, 1.4);
    for (let i = 0; i < 8; i++) teilchen(m.x, m.y, m.z, i < 3 ? 0xffc070 : 0x8a8478, 0.9, i < 3 ? 0.15 : 1.6, (zufall() - 0.5) * 2, 0.6, (zufall() - 0.5) * 2, 3, 0.8);
    const streu = 1.5 + zufall() * 3.5 + (spieler.laeuft ? 3 : 0), w = zufall() * 6.3;
    let x = spieler.x + Math.cos(w) * streu, z = spieler.z + Math.sin(w) * streu, y = hoehe(x, z) + 0.3;
    // Liegt ein Erdwall dazwischen, schlägt die Granate dort ein
    { const ziel3 = new THREE.Vector3(x, y, z), r = ziel3.clone().sub(m), l = r.length(); r.normalize(); const h = strahl(m, r, l); if (h.t < l - 0.6) { x = h.x; y = h.y; z = h.z; } }
    setTimeout(() => explosion(x, y, z, 1.6, "einschlag"), d / 0.75);
  }

  // Bug-MG und Turm-MG in Feuerstößen
  P.mgZeit -= dt;
  if (P.mgZeit <= 0) {
    if (P.salve <= 0) P.salve = 8 + Math.floor(zufall() * 6);
    P.salve--; P.mgZeit = P.salve > 0 ? 0.07 : 1.4 + zufall() * 1.4;
    const m = new THREE.Vector3(P.x + Math.sin(P.dreh) * 3, P.g.position.y + 1.4, P.z + Math.cos(P.dreh) * 3);
    knallMG(m.x, m.z);
    const rz = ziel.clone().sub(m), lz = rz.length(); rz.normalize(); const wall = strahl(m, rz, lz);
    if (wall.t < lz - 0.6) { einschlag(wall.x, wall.y, wall.z, wall.art); leuchtspur(m, new THREE.Vector3(wall.x, wall.y, wall.z)); }
    else if (zufall() < trefferChance(d) * 0.22) { schaden(22, "Das MG des Panzers hat dich erwischt."); leuchtspur(m, ziel); }
    else { const ein = new THREE.Vector3(spieler.x + (zufall() - 0.5) * 4, 0, spieler.z + (zufall() - 0.5) * 4); ein.y = hoehe(ein.x, ein.z); einschlag(ein.x, ein.y, ein.z, "erde"); leuchtspur(m, ein); }
  }
}
// Spieler kann nicht durch den Panzer laufen
function schiebeVomPanzer() {
  const P = PANZER;
  if (!P.aktiv) return;
  const dx = spieler.x - P.x, dz = spieler.z - P.z, sn = Math.sin(P.dreh), cs = Math.cos(P.dreh);
  const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs, ax = 2.1 - Math.abs(lx), az = 3.5 - Math.abs(lz);
  if (ax <= 0 || az <= 0) return;
  let nx = lx, nz = lz;
  if (ax < az) nx = Math.sign(lx || 1) * 2.1; else nz = Math.sign(lz || 1) * 3.5;
  spieler.x = P.x + nx * cs + nz * sn; spieler.z = P.z - nx * sn + nz * cs;
}

// ===================== Level 10: Gegenangriff am Nachmittag =====================

const GEGEN = {aktiv: false, welle: 0, pause: 4};
const WELLEN = [
  [[-4, "gewehr"], [4, "gewehr"], [8, "gewehr"], [58, "gewehr"], [66, "gewehr"], [72, "gewehr"]],
  [[-94, "gewehr"], [-86, "gewehr"], [-2, "mg"], [6, "gewehr"], [60, "gewehr"], [68, "gewehr"]],
  [[-92, "gewehr"], [-84, "gewehr"], [-6, "gewehr"], [2, "gewehr"], [10, "gewehr"], [62, "mg"], [70, "gewehr"]]
];
function starteGegenangriff() { GEGEN.aktiv = true; GEGEN.welle = 0; GEGEN.pause = 5; }
function bewegeGegenangriff(dt) {
  if (!GEGEN.aktiv || GEGEN.welle >= WELLEN.length) return;
  if (lebende("gegen") > 2) return;
  GEGEN.pause -= dt;
  if (GEGEN.pause > 0) return;

  // Nächste Welle: hinter der Hecke sammeln, durch die Lücken, von Deckung zu Deckung bis an den Graben
  const welle = WELLEN[GEGEN.welle++];
  GEGEN.pause = 25;
  melde(GEGEN.welle === 1 ? "Gegenangriff! Sie kommen über die Hecken!" : "Die nächste Welle!", 3);
  ruf(["Vorwärts! Marsch, marsch!", "Los, los, vorwärts!"], 60, "de-DE");
  welle.forEach(([x0, art], i) => {
    const luecke = x0 < -40 ? -90 : x0 > 40 ? 64 : 0;
    const f = feind("gegen", x0, -207 - zufall() * 6, art, 0);
    const zx = luecke + (zufall() - 0.5) * 30;
    f.route = art === "mg"
      ? [{x: luecke + (zufall() - 0.5) * 2, z: -198, halt: 1}, {x: luecke < 0 ? 30.5 : 49.5, z: -175, halt: 999}]
      : [{x: luecke + (zufall() - 0.5) * 2, z: -198, halt: 1}, {x: luecke + (zufall() - 0.5) * 16, z: -188, halt: 4 + zufall() * 3}, {x: zx, z: -176 - zufall() * 4, halt: 5 + zufall() * 3}, {x: zx + (zufall() - 0.5) * 8, z: -162, halt: 4 + zufall() * 3}, {x: zx + (zufall() - 0.5) * 6, z: -153, halt: 999}];
    f.haltZeit = 1 + i * 0.7; f.alarm = 15;
  });
}

// ===================== Level 11: Bocage, Juni 1944 =====================

function starteBocage() {
  hatBazooka = true;
  PANZER.aktiv = true;
  for (const [x, z, art] of [[-20, -283, "gewehr"], [35, -284, "gewehr"], [-30, -333, "gewehr"], [-14, -333, "mg"], [18, -334, "gewehr"], [45, -332, "gewehr"], [-60, -331.5, "gewehr"], [-12, -383, "mg"], [25, -382.5, "gewehr"], [-40, -384, "gewehr"], [-26, -404, "gewehr"], [24, -407, "gewehr"], [30, -387, "gewehr"]]) feind("bocage", x, z, art, 0);

  // Schützen in den Häusern des Weilers, hinter den Fenstern zur Hohlwegseite – oben und unten
  for (const H of WEILER) {
    if (H.tor) continue;
    const plaetze = H.fensterVorn.filter(f => f.oben).slice(0, 2).concat(H.fensterVorn.filter(f => !f.oben).slice(-1));
    for (const p of plaetze) {
      const hoch = p.oben ? H.oberBoden : H.boden, f = feind("haus", p.x, H.z1 - H.d - 0.55, "gewehr", 0);
      f.y = hoch; f.g.position.y = hoch;
    }
  }
  melde("Panzer im Hohlweg! Bazooka mit Q oder 3 – von der Seite oder von hinten.", 5);
}

// ===================== Minen =====================

const GASSEN = [];

// Schützenmine 35 („S-Mine“): Nach dem Klick springt sie gut einen Meter hoch und streut Stahlkugeln; wer sich sofort hinwirft, hat eine Chance
function loeseMineAus(m, klickt) {
  if (!m.scharf) return;
  m.scharf = false;
  if (klickt) { klick(); melde("Klick! – S-Mine! Runter!", 1.6); }
  setTimeout(() => explosion(m.x, hoehe(m.x, m.z) + (klickt ? 1.0 : 0.2), m.z, 1.0, "smine"), klickt ? 850 : 200);
}
// Tellermine auf einem Pfahl: geht hoch, wenn eine Kugel oder eine Explosion sie trifft
function zuendePfahlmine(pm) {
  if (!pm.scharf) return;
  pm.scharf = false; pm.m.visible = false;
  setTimeout(() => explosion(pm.x, pm.y, pm.z, 1.8, "mine"), 120);
}
{
  // Streifen zwischen Kiesdamm und Draht: verminte Felder mit Schild, Scheinfelder nur mit Schild, dazu einzelne Minen ohne jede Markierung
  // Pioniere der ersten Welle haben an den Stellen der Bangalore-Torpedos Gassen geräumt und mit weißem Band markiert
  GASSEN.push(-60, -15, 25, 70);
  const inGasse = (x) => GASSEN.some(g => Math.abs(x - g) < 2.2);
  const bandMat = new THREE.MeshLambertMaterial({color: 0xeeeae0}), pflockMat = new THREE.MeshLambertMaterial({color: 0x6a5a44});
  for (const g of GASSEN) for (const seite of [-1.4, 1.4]) {
    const x = g + seite;
    for (let z = -60.5; z > -70.6; z -= 2.5) { const h = hoehe(x, z), pf = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 0.05), pflockMat); pf.position.set(x, h + 0.25, z); scene.add(pf); }
    const za = -60.5, ze = -70.5, mitte = (za + ze) / 2, band = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, za - ze), bandMat);
    band.position.set(x, hoehe(x, mitte) + 0.42, mitte); scene.add(band);
  }
  let saatMinen = 1306;
  const zm = () => { saatMinen = (saatMinen * 1664525 + 1013904223) >>> 0; return saatMinen / 4294967296; };
  for (let x0 = -140; x0 < 140; x0 += 18 + zm() * 8) {
    const art = zm(), breite = 8 + zm() * 6;
    if (art < 0.2) continue;

    // Schilder vorn am Feld, zum Strand hin; auch die Scheinfelder bekommen welche
    for (let i = 0; i < 2; i++) { const sx = x0 + breite * (0.25 + i * 0.5); if (!inGasse(sx)) minenSchild(sx, -62.2 - zm() * 0.6); }
    if (art < 0.42) continue;
    for (let i = 0; i < 7; i++) { const x = x0 + zm() * breite, z = -63 - zm() * 6.5; if (!inGasse(x)) MINEN.push({x, z, scharf: true}); }
  }
  for (let i = 0; i < 14; i++) { const x = -140 + zm() * 280, z = -62.5 - zm() * 7.5; if (!inGasse(x)) MINEN.push({x, z, scharf: true}); }
}

// ===================== Aktionen: Bangalore, Sprengladung, Munition =====================

const AUFNAHMEN = [];
let springfieldGlanz = null;
{
  // Bangalore-Torpedos liegen hinter dem Kiesdamm, Munitionskisten am Damm und am Hangfuß
  const rohrMat = new THREE.MeshLambertMaterial({color: 0x51562f});
  for (const x of [-60, -15, 25, 70]) {
    const z = -59, h = hoehe(x, z), m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 8), rohrMat);
    m.rotation.z = Math.PI / 2; m.position.set(x, h + 0.08, z); scene.add(m);
    AUFNAHMEN.push({art: "bangalore", x, z, m});
  }
  // Gefallener Scharfschuetze am Kiesdamm: sein Springfield mit Zielfernrohr liegt neben ihm
  // Er liegt direkt am Weg vom Boot, gut 2 m rechts; das Zielfernrohr blinkt in der Sonne
  {
    const x = 10.5, z = -57.2, h = hoehe(x, z), m = springfield.clone(); m.visible = true;
    m.rotation.set(0, 0.6, Math.PI / 2); m.position.set(x, h + 0.06, z); m.scale.setScalar(1.6); scene.add(m);
    AUFNAHMEN.push({art: "springfield", x, z, m});
    const toter = soldat("gi"); lege(toter, x + 1.3, z - 0.9, 2.4, false); toter.userData.waffe.visible = false;
    toter.userData.arme[0].schulter.rotation.x = -2.6; toter.userData.arme[1].schulter.rotation.x = -1.2;
    const glanzTextur = leinwand(32, 32, (g, w) => { const v = g.createRadialGradient(16, 16, 0, 16, 16, 16); v.addColorStop(0, "rgba(255,255,255,1)"); v.addColorStop(0.3, "rgba(255,250,220,0.7)"); v.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = v; g.fillRect(0, 0, w, w); });
    springfieldGlanz = new THREE.Sprite(new THREE.SpriteMaterial({map: glanzTextur, transparent: true, depthWrite: false}));
    springfieldGlanz.position.set(x, h + 0.35, z); springfieldGlanz.scale.setScalar(0.5); scene.add(springfieldGlanz);
  }
  // Bei den Gefallenen: Patronengurte (Garand-Ladestreifen) und Granatbeutel
  const gurtMat = new THREE.MeshLambertMaterial({color: 0x6f6a45}), granatMat = new THREE.MeshLambertMaterial({color: 0x4b5230});
  for (const [x, z] of [[2, 12], [14, -6], [-6, -24], [20, -38], [5, -47], [-18, -52], [33, -52], [16, 24], [-10, 2], [40, -20]]) {
    const h = hoehe(x, z), m = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 5, 12), gurtMat); m.rotation.x = Math.PI / 2; m.scale.set(1, 0.6, 1); m.position.set(x, h + 0.05, z); scene.add(m);
    AUFNAHMEN.push({art: "gurt", x, z, m});
  }
  for (const [x, z] of [[11, 0], [-2, -40], [26, -50], [-12, -14], [8, -86], [36, -104]]) {
    const h = hoehe(x, z), m = new THREE.Group();
    for (const dx of [-0.06, 0.06]) { const gr = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), granatMat); gr.scale.y = 1.3; gr.position.set(dx, 0.06, 0); m.add(gr); }
    m.position.set(x, h, z); scene.add(m);
    AUFNAHMEN.push({art: "granaten", x, z, m});
  }
  for (const [x, z] of [[-35, -59], [45, -59], [10, -80], [-50, -86]]) {
    const h = hoehe(x, z), m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.3), new THREE.MeshLambertMaterial({color: 0x4a5030})); m.position.set(x, h + 0.15, z); scene.add(m);
    AUFNAHMEN.push({art: "munition", x, z, m, mehrfach: true});
  }
}
let arbeit = null;
function aktionHier() {
  if (spieler.imBoot && !rampeUnten) return vordermann() ? {text: BOOT.klappeOffen ? "Vordermann: Klappe wieder zu" : "Vordermann: Klappe im Rampenfenster öffnen und hinausschauen", art: "klappe"} : null;
  if (spieler.imBoot) return {text: "seitlich über die Bordwand springen (oder Leertaste)", art: "bord"};
  if (spieler.anBord) return Math.abs(spieler.z - SCHIFF_Z) < 1.6 && spieler.x < SCHIFF.x0 + 1.3 ? {text: "über die Reling ins Netz klettern", art: "netz"} : null;
  if (spieler.amNetz) return spieler.fuss - schiffsDuenung() < 3.4 ? {text: "loslassen und ins Boot springen (oder Leertaste)", art: "loslassen"} : null;
  if (spieler.amMG) return {text: "MG 42 verlassen", art: "mgweg"};
  if (spieler.schleppt) return {text: "Verwundeten loslassen", art: "loslassenV"};
  { const v = verwundeterInDerNaehe(); if (v) return {text: (v.name || "Verwundeten") + " packen und an den Kiesdamm ziehen", art: "schleppen", v}; }
  for (const m of STAND_MGS) if (Math.hypot(m.x - spieler.x, m.z - spieler.z) < 1.7 && mgFrei(m)) return {text: `MG 42 übernehmen – ${m.name}`, art: "mg", mg: m};
  for (const a of AUFNAHMEN) if (a.m.visible && Math.hypot(a.x - spieler.x, a.z - spieler.z) < (a.art === "springfield" ? 2.4 : 1.8)) {
    if (a.art === "bangalore" && !vorrat.bangalore) return {text: "Bangalore-Torpedo aufnehmen", a};
    if (a.art === "springfield" && !hatSpringfield) return {text: "Scharfschützengewehr mit Zielfernrohr aufnehmen", a};
    if (a.art === "gurt" && ablage.garand.reserve + (waffe === "garand" ? vorrat.reserve - ablage.garand.reserve : 0) < 120) return {text: "Patronengurt eines Gefallenen nehmen (+24 Schuss)", a};
    if (a.art === "granaten" && vorrat.granaten < 6) return {text: "Handgranaten aufnehmen (+2)", a};
    if (a.art === "ladung" && vorrat.ladung < 3) return {text: "Sprengladung eines Gefallenen nehmen", a};
    if (a.art === "munition" && (vorrat.reserve < 64 || vorrat.granaten < 4 || ablage.springfield.reserve < 25)) return {text: "Munition und Granaten auffüllen", a};
  }
  if (vorrat.bangalore && Math.abs(spieler.z - DRAHT_Z) < 2.2 && spieler.z > DRAHT_Z) return {text: "Bangalore-Torpedo unter den Draht schieben", art: "draht"};
  for (const B of BUNKER_LISTE) if (vorrat.ladung && !B.gesprengt && !B.ladungGesetzt && Math.hypot(spieler.x - B.tuer.x, spieler.z - B.tuer.z) < 2.4) return {text: "Sprengladung in den Eingang legen", art: "ladung", bunker: B};
  return null;
}
function aktion() {
  const a = aktionHier(); if (!a || arbeit) return;
  if (a.art === "klappe") { BOOT.klappeOffen = !BOOT.klappeOffen; BOOT.meldeZeit = 1.5; BOOT.klappeZu = 0; klick(); if (BOOT.klappeOffen) melde("Der Vordermann öffnet die Klappe und schaut hinaus.", 2); return; }
  if (a.art === "netz") { steigeInsNetz(); return; }
  if (a.art === "loslassen") { lasseNetzLos(); return; }
  if (a.art === "bord") { springeUeberBord(); return; }
  if (a.art === "mg") { nimmMG(a.mg); return; }
  if (a.art === "mgweg") { verlasseMG(); return; }
  if (a.art === "schleppen") { packeVerwundeten(a.v); return; }
  if (a.art === "loslassenV") { lasseVerwundetenLos(); return; }
  if (a.a && a.a.art === "bangalore") { vorrat.bangalore = 1; a.a.m.visible = false; melde("Bangalore-Torpedo – ab an den Draht!"); }
  else if (a.a && a.a.art === "springfield") { hatSpringfield = true; a.a.m.visible = false; wechsleWaffe("springfield"); melde("Springfield M1903A4 – Q wechselt zurück zum Garand", 3); }
  else if (a.a && a.a.art === "gurt") { if (waffe === "garand") vorrat.reserve += 24; else ablage.garand.reserve += 24; a.a.m.visible = false; klick(); melde("Patronengurt: 24 Schuss für das Garand."); }
  else if (a.a && a.a.art === "ladung") { vorrat.ladung++; a.a.m.visible = false; klick(); melde("Sprengladung – für einen Bunkereingang."); }
  else if (a.a && a.a.art === "granaten") { vorrat.granaten = Math.min(6, vorrat.granaten + 2); a.a.m.visible = false; klick(); melde("Zwei Handgranaten."); }
  else if (a.a && a.a.art === "munition") { ablage.garand.reserve = Math.max(ablage.garand.reserve, 64); ablage.springfield.reserve = Math.max(ablage.springfield.reserve, 25); vorrat.reserve = Math.max(vorrat.reserve, waffe === "garand" ? 64 : 25); vorrat.granaten = Math.max(vorrat.granaten, 4); klick(); melde("Munition aufgefüllt."); }
  else if (a.art === "draht") arbeit = {zeit: 1.6, gesamt: 1.6, x: spieler.x, z: spieler.z, fertig: legeBangalore};
  else if (a.art === "ladung") arbeit = {zeit: 2.0, gesamt: 2.0, x: spieler.x, z: spieler.z, fertig: () => setzeLadung(a.bunker)};
  zeigeMunition();
}
function legeBangalore() {
  vorrat.bangalore = 0; zeigeMunition();
  const x = spieler.x, z = DRAHT_Z + 0.2, m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 8), new THREE.MeshLambertMaterial({color: 0x51562f}));
  m.rotation.x = Math.PI / 2; m.position.set(x, hoehe(x, z) + 0.08, z); scene.add(m);
  GRANATEN.push({m, v: null, zuender: 5, typ: "bangalore", x});
  melde("Feuer im Loch! Zurück und runter!", 3);
}
function setzeLadung(B) {
  vorrat.ladung--; B.ladungGesetzt = true; zeigeMunition();
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.3, 0.25), new THREE.MeshLambertMaterial({color: 0x6b5a3a}));
  m.position.set(B.tuer.x + B.s * 0.2, B.h + 0.9, B.tuer.z); scene.add(m);
  GRANATEN.push({m, v: null, zuender: 7, typ: "ladung", bunker: B});
  melde("Ladung sitzt – sieben Sekunden! Weg da!", 3);
}
// Fortschritt beim Anbringen; wer weggeht, bricht ab
function bewegeArbeit(dt) {
  if (!arbeit) { $("fortschritt").style.display = "none"; return; }
  arbeit.zeit -= dt;
  $("fortschritt").style.display = "block"; $("fortschritt").firstElementChild.style.width = (100 * (1 - arbeit.zeit / arbeit.gesamt)) + "%";
  if (Math.hypot(spieler.x - arbeit.x, spieler.z - arbeit.z) > 1.5) { arbeit = null; melde("Abgebrochen."); return; }
  if (arbeit.zeit <= 0) { const f = arbeit.fertig; arbeit = null; f(); }
}
function nachExplosion(g, p) {
  if (g.typ === "bangalore") {
    for (const d of DRAHT) if (d.z === DRAHT_Z && d.x1 > g.x - 7 && d.x0 < g.x + 7) { d.offen = true; d.k.aktiv = false; d.m.visible = false; }
    drahtOffen = true;
    for (let i = 0; i < 12; i++) teilchen(g.x + (zufall() - 0.5) * 12, hoehe(g.x, DRAHT_Z) + 0.3, DRAHT_Z, 0x3a3631, 0.2, 2, 0, 0.3, 0, 0.5, 0.9);
  }
  if (g.typ === "ladung") {
    const B = g.bunker;
    zerstoereBunker(B);
    if (B === BUNKER) bunkerGesprengt = true;
    for (const f of FEINDE) if (f.gruppe === (B === BUNKER ? "bunker" : "bunker2")) toete(f, "explosion");
  }
}

// ===================== Feuer der Verteidiger =====================

// Trefferchance eines Schusses auf den Spieler je nach Entfernung und Haltung
function trefferChance(d) {
  let p = 0.85 * Math.max(0.02, Math.min(0.22, 0.22 - d * 0.001));
  if (spieler.liegt) p *= 0.3; else if (spieler.hocke > 0.5) p *= 0.55;
  if (spieler.rennt) p *= 0.55; else if (spieler.laeuft) p *= 0.8;
  if (spieler.fuss < -0.6) p *= 0.7;
  return p * (0.55 + 0.45 * Math.min(1, umgebung.sicht)) * (spieler.veteran ? 0.8 : 1);
}
function bewegeFeinde(dt) {
  const ziel = new THREE.Vector3(spieler.x, Math.max(auge() - 0.35, spieler.fuss + 0.25), spieler.z);
  beurteileLage();
  for (const f of FEINDE) {
    const g = f.g;

    // Reserve im Unterstand: bei Alarm heraus und an eine freie Stelle im Graben
    if (f.versteckt && !f.lebt) f.versteckt = false;
    if (f.versteckt) {
      const u = f.unterstand, drin = Math.abs(spieler.x - u.x) < 2.2 && spieler.z < u.z + 1.2 && spieler.z > u.hinten - 0.5 && Math.abs(spieler.fuss - u.boden) < 1.2;

      // Ahnungslos: steht in der Kammer und wartet
      if (!grabenAlarm && !drin) { bewegeSoldat(g, 0, 0, "steh"); continue; }

      // Jemand kommt herein: er wehrt sich an Ort und Stelle
      if (drin) { f.versteckt = false; f.gruppe = "graben"; f.alarm = 15; f.sicht = 1; continue; }

      // Alarm: durch die Tür hinaus und an eine freie Stelle im Graben
      f.versteckt = false; f.gruppe = "graben";
      const luecke = FEINDE.filter(q => q.gruppe === "graben" && !q.lebt).sort(() => zufall() - 0.5)[0];
      const zx = luecke ? luecke.g.position.x + (zufall() - 0.5) * 4 : f.unterstand.x + (zufall() - 0.5) * 12;
      f.weg = [{x: u.x, z: u.z - 0.6}, {x: u.x, z: GRABEN_Z}, {x: zx, z: GRABEN_Z}, {x: zx, z: GRABEN_Z + 1}]; f.tempo = 3.8; f.alarm = 15;
      continue;
    }
    if (!f.lebt) { if (f.fall < 1) { f.fall = Math.min(1, f.fall + dt * 1.8); g.userData.fall = f.fall; bewegeSoldat(g, 0, 0, "steh"); } continue; }
    if (f.art === "crew") { g.rotation.y = f.blick + Math.sin(laufzeit * 0.5 + f.phase) * 0.4; bewegeSoldat(g, 0, 0, "steh"); continue; }

    // Vorgehen nach Plan: an jedem Punkt eine Weile halten und schießen, dann zum nächsten
    if (!f.weg && f.route && f.route.length) { f.haltZeit -= dt; if (f.haltZeit <= 0) { const n = f.route.shift(); f.weg = [n]; f.tempo = 3.9; f.haltZeit = n.halt; } }

    // Unterwegs: laufen, nicht schießen
    if (f.weg) { laufeFeind(f, dt); f.sicht = 0; continue; }

    // Hingeworfen: abwarten, dann vielleicht die Stellung wechseln
    if (f.geduckt > 0) {
      f.geduckt -= dt; bewegeSoldat(g, 0, 0, f.gruppe === "gegen" ? "liegt" : "hocke"); f.sicht = 0;
      if (f.geduckt <= 0 && f.wechsel) { f.wechsel = false; const fx = g.position.x + (zufall() < 0.5 ? -1 : 1) * (4 + zufall() * 5); f.weg = [{x: Math.max(-110, Math.min(120, fx)), z: GRABEN_Z + 1}]; f.tempo = 3.6; }
      continue;
    }
    f.alarm = Math.max(0, (f.alarm || 0) - dt);

    // Sichtprüfung reihum: Reichweite und freie Linie vom Auge zum Spieler
    const auge3 = new THREE.Vector3(g.position.x, g.position.y + 1.6, g.position.z), d = auge3.distanceTo(ziel);
    f.pruef -= dt;
    if (f.pruef <= 0) {
      f.pruef = f.alarm > 0 ? 0.15 : 0.3;
      const weit = (f.art === "mg" ? 270 : 220) * umgebung.sicht;
      f.sieht = !spieler.imBoot && !offenesPanel && d < weit && frei(auge3.x, auge3.y, auge3.z, ziel.x, ziel.y, ziel.z) && !rauchVerdeckt(auge3.x, auge3.y, auge3.z, ziel.x, ziel.y, ziel.z);
    }
    f.sicht = f.sieht ? f.sicht + dt : Math.max(0, f.sicht - dt);

    // Blick: auf den Spieler oder suchend über den Strand
    const soll = f.sieht ? Math.atan2(ziel.x - g.position.x, ziel.z - g.position.z) : Math.sin(laufzeit * 0.3 + f.phase) * 0.7;
    let df = soll - g.rotation.y; df = Math.atan2(Math.sin(df), Math.cos(df)); g.rotation.y += df * Math.min(1, dt * 3);
    bewegeSoldat(g, 0, 0, "zielen");

    // Stielhandgranate 24: Schützen mit Sicht auf dich unter 25 m werfen gelegentlich eine
    f.granatPause = (f.granatPause === undefined ? 4 + zufall() * 8 : f.granatPause) - dt;
    if (f.art === "gewehr" && f.sieht && d > 7 && d < 25 && f.granatPause <= 0 && (f.granaten === undefined ? 2 : f.granaten) > 0) { f.granaten = (f.granaten === undefined ? 2 : f.granaten) - 1; f.granatPause = 14 + zufall() * 10; werfeStielgranate(f); continue; }

    // Feuern: Gewehr einzeln, MG in Feuerstößen; ohne Sicht auf dich Sperrfeuer auf den Strand
    f.feuer -= dt;
    if (f.feuer > 0) continue;
    const mg = f.art === "mg", aufDich = f.sieht && f.sicht > (f.alarm > 0 ? 0.35 : 0.8);
    if (mg) {
      if (f.salve <= 0) { f.salve = (f.zaeh ? 12 : 7) + Math.floor(zufall() * 5); f.ziel = aufDich ? null : {x: spieler.x + (zufall() - 0.5) * 60, z: 10 + zufall() * 50}; f.neueSalve = true; }
      f.salve--; f.feuer = f.salve > 0 ? 0.075 : 1.3 + zufall() * 1.2;
    } else f.feuer = aufDich ? 2.2 + zufall() * 2 : 5 + zufall() * 5;
    const mund = new THREE.Vector3(g.position.x + Math.sin(g.rotation.y) * 0.8, g.position.y + 1.45, g.position.z + Math.cos(g.rotation.y) * 0.8);
    mg ? knallMG(mund.x, mund.z) : knallGewehr(mund.x, mund.z, false);
    teilchen(mund.x, mund.y, mund.z, 0xffd58a, 0.25, 0.06, 0, 0, 0, 0, 1);
    // Ohne Sicht auf dich: auf einen Kameraden, den er sieht (das MG hält auf einen Mann die ganze Salve)
    if (!aufDich) {
      if (!mg || f.neueSalve || (f.zielGI && f.zielGI.zustand === "gefallen")) f.zielGI = sucheZielGI(mund);
      f.neueSalve = false;
      const gi = f.zielGI;
      if (gi && gi.zustand !== "gefallen") {
        const p = gi.g.position, dd = Math.hypot(p.x - mund.x, p.z - mund.z);
        const chance = trefferChance(dd) * (mg ? 0.26 : 1) * (gi.flach && gi.zustand === "deckung" || gi.hinwerfen > 0 ? 0.2 : gi.zustand === "deckung" ? 0.35 : 1) * (gi.veteran ? 0.6 : 1) * (gi.g.userData.rolle === "flammenwerfer" ? 1.6 : 1);
        if (zufall() < chance) { toeteGI(gi, "feind"); if (mg) leuchtspur(mund, new THREE.Vector3(p.x, p.y + 1.2, p.z)); }
        else { gi.bedroht = 4; if (gi.zustand === "lauf" && !(gi.hinwerfen > 0) && zufall() < 0.5) gi.hinwerfen = 1.2 + zufall() * 2.5;
          const q = new THREE.Vector3(p.x + (zufall() - 0.5) * 3, 0, p.z + (zufall() - 0.5) * 3); q.y = Math.max(hoehe(q.x, q.z), 0.05); einschlag(q.x, q.y, q.z, q.y <= 0.1 && q.z > 35 ? "wasser" : "erde"); if (mg) leuchtspur(mund, q); }
        continue;
      }
    }
    if (aufDich || (mg && !f.ziel)) {
      if (zufall() < trefferChance(d) * (mg ? 0.26 : 1)) { schaden(mg ? 22 : 34, mg ? "Ein Feuerstoß aus dem MG hat dich erwischt." : ["gegen", "bocage"].includes(f.gruppe) ? "Ein deutscher Schütze hat dich getroffen." : "Ein Gewehrschütze oben am Hang hat dich getroffen."); if (mg) leuchtspur(mund, ziel); }
      else {
        // Vorbei: Einschlag neben dir, das MG mit Leuchtspur
        const p = new THREE.Vector3(spieler.x + (zufall() - 0.5) * 4, 0, spieler.z + (zufall() - 0.5) * 4); p.y = Math.max(hoehe(p.x, p.z), 0.05);
        const r = p.clone().sub(mund).normalize(), h = strahl(mund, r, mund.distanceTo(p) + 2);
        einschlag(h.x, h.y, h.z, h.art); if (mg) leuchtspur(mund, new THREE.Vector3(h.x, h.y, h.z));
      }
    } else if (f.ziel || !mg) {
      const z = f.ziel || {x: g.position.x + (zufall() - 0.5) * 80, z: 5 + zufall() * 50}, p = new THREE.Vector3(z.x + (zufall() - 0.5) * 3, 0, z.z + (zufall() - 0.5) * 3);
      p.y = Math.max(hoehe(p.x, p.z), 0.05); einschlag(p.x, p.y, p.z, p.y <= 0.1 && p.z > 35 ? "wasser" : "erde");
      if (mg) leuchtspur(mund, p);
    }
  }
}

// Artillerie und Granatwerfer auf den Strand, der Bunker schießt flankierend
let beschuss = 3, werferSchuss = 9, bootBeschuss = 4;
// Volltreffer im eigenen Boot: wer nah dran sitzt, fällt; etwas weiter weg trifft dich ein Splitter
function volltrefferImBoot() {
  const lx = (Math.random() - 0.5) * 2.2, lz = -4.2 + Math.random() * 5.4;
  BOOT.g.updateMatrixWorld(true);
  const p = new THREE.Vector3(lx, 0.8, lz).applyMatrix4(BOOT.g.matrixWorld);
  knallExplosion(p.x, p.z, 1.6); ruckel = 1;
  for (let k = 0; k < 30; k++) teilchen(p.x, p.y, p.z, k < 8 ? 0xffc070 : 0x3a3631, 0.5, k < 8 ? 0.3 : 1.2, (zufall() - 0.5) * 6, 3 + zufall() * 4, (zufall() - 0.5) * 6, 2, 0.8);
  let tote = 0;
  for (const gi of GIS) if (gi.zustand === "boot" && Math.hypot(gi.lx - lx, gi.lz - lz) < 1.5) { gi.zustand = "gefallen"; gi.g.userData.fall = 0.01; tote++; }
  melde("Volltreffer im Boot!" + (tote ? " " + tote + (tote === 1 ? " Mann ist tot." : " Männer sind tot.") : ""), 4);
  const d = Math.hypot(spieler.bx - lx, spieler.bz - lz);
  if (d < 1.2) schaden(200, "Eine Granate schlug mitten im Boot ein.");
  else if (d < 2.4) schaden(45, "Splitter einer Granate, die im Boot einschlug.");
}
function bewegeBeschuss(dt) {
  if (spieler.anBord || spieler.amNetz) return;
  if (spieler.imBoot && !rampeUnten) {
    // Auf der Anfahrt: Wassersäulen um die Boote, erst in Reichweite der Küstenartillerie
    if (bootZeit < FAHRT - 40) return;
    beschuss -= dt;
    if (beschuss <= 0) { beschuss = 1.8 + zufall() * 2.5; const x = BOOT.x + (zufall() - 0.5) * 120, z = BOOT.z + (zufall() - 0.6) * 90; explosion(x, 0, z, 1.2, "einschlag"); }

    // Unter Feuer: Einschläge dicht neben dem Boot, das Wasser schwappt über die Bordwand
    if (BOOT.lage !== "ruhig") {
      BOOT.nah = (BOOT.nah ?? 5) - dt;
      if (BOOT.nah <= 0) {
        BOOT.nah = (BOOT.lage === "schwer" ? 5 : 8) + zufall() * 6;
        const s = zufall() < 0.5 ? -1 : 1, x = BOOT.x + s * (5 + zufall() * 8), z = BOOT.z + (zufall() - 0.5) * 12;
        explosion(x, 0, z, 1.2, "einschlag"); ruckel = Math.max(ruckel, 0.25);
        for (let k = 0; k < 14; k++) teilchen(BOOT.x + s * 1.4, BOOT.g.position.y + 1.6, BOOT.z + (zufall() - 0.5) * 8, 0xe8eeee, 0.35, 0.9, -s * 2, 1.5, 0, 1.5, 0.7);
      }
    }
    if (BOOT.volltrefferVor > 0 && bootZeit >= FAHRT - BOOT.volltrefferVor) { BOOT.volltrefferVor = -1; volltrefferImBoot(); }
    return;
  }
  // Wer im Boot bleibt, sitzt in der Falle: Granatwerfer schießen sich auf das stehende Boot ein
  if (spieler.imBoot && rampeUnten) {
    bootBeschuss -= dt;
    if (bootBeschuss <= 0) { bootBeschuss = 2.5 + zufall() * 2; const x = BOOT.x + (zufall() - 0.5) * 9, z = BOOT.z + (zufall() - 0.5) * 12; pfiff(0.9); setTimeout(() => explosion(x, 0.1, z, 1.2, "einschlag"), 900); }
  }
  const oben = lebende("graben") > 0;
  beschuss -= dt;
  if (beschuss <= 0 && oben) {
    beschuss = (2.5 + zufall() * 4) * (FEINDE.some(f => f.beobachter && f.lebt) ? 1 : 2.5);
    const nah = zufall() < 0.18, w = zufall() * 6.3, r = nah ? 5 + zufall() * 5 : 12 + zufall() * 50;
    const x = spieler.x + Math.cos(w) * r, z = Math.min(70, Math.max(-60, spieler.z + Math.sin(w) * r));
    pfiff(); setTimeout(() => explosion(x, Math.max(hoehe(x, z), 0), z, 1.3, "einschlag"), 1100);
  }
  for (const [B, gruppe] of [[BUNKER, "bunker"], [BUNKER2, "bunker2"]]) {
    if (B.gesprengt || lebende(gruppe) === 0) continue;
    B.schussZeit -= dt;
    if (B.schussZeit > 0) continue;
    B.schussZeit = 11 + zufall() * 6;
    const s = B.scharte; knallExplosion(s.x, s.z, 1.2);
    for (let i = 0; i < 6; i++) teilchen(s.x + B.s, s.y, s.z, i < 2 ? 0xffc070 : 0x8a8478, 0.8, i < 2 ? 0.15 : 1.5, 3 * B.s, 0.5, 0, 3, 0.8);
    const near = zufall() < 0.22 && spieler.z > -60 && spieler.z < 40;
    const x = near ? spieler.x + (zufall() - 0.5) * 14 : B.x + B.s * (30 + zufall() * 160), z = near ? spieler.z + (zufall() - 0.5) * 14 : -50 + zufall() * 85;
    setTimeout(() => explosion(x, Math.max(hoehe(x, z), 0), z, 1.6, "einschlag"), 400);
  }
  for (const [B, gruppe] of [[BUNKER, "bunker"], [BUNKER2, "bunker2"]]) {
    if (B.gesprengt || !FEINDE.some(q => q.gruppe === gruppe && q.lebt && q.art === "crew")) continue;
    const n = B.nahScharte, d = Math.hypot(spieler.x - n.x, spieler.z - n.z);
    B.nahZeit -= dt;
    if (d > 25 || B.nahZeit > 0) continue;

    // Die Scharte zeigt vom Bunker weg; schräg von der Seite kommt man in ihren toten Winkel
    const vorn = (spieler.x - n.x) * -B.s;
    if (vorn < d * 0.45 || !frei(n.x, n.y, n.z, spieler.x, auge() - 0.3, spieler.z)) continue;
    B.nahZeit = 1.4 + zufall() * 1.2;
    knallGewehr(n.x, n.z, false); teilchen(n.x, n.y, n.z, 0xffd58a, 0.25, 0.06, 0, 0, 0, 0, 1);
    if (zufall() < trefferChance(d) * 1.3) schaden(34, "Aus der Scharte neben dem Bunkereingang wurde auf dich geschossen.");
    else einschlag(spieler.x + (zufall() - 0.5) * 2, hoehe(spieler.x, spieler.z) + 0.1, spieler.z + (zufall() - 0.5) * 2, "erde");
  }
  if (lebende("werfer") > 0) {
    werferSchuss -= dt;
    if (werferSchuss <= 0) {
      werferSchuss = 6 + zufall() * 5;
      const w = zufall() * 6.3, r = 4 + zufall() * 18, x = spieler.x + Math.cos(w) * r, z = Math.min(60, spieler.z + Math.sin(w) * r);
      const RW = RINGSTAENDE.werfer; knallMG(RW.x, RW.z);
      setTimeout(() => { pfiff(); setTimeout(() => explosion(x, Math.max(hoehe(x, z), 0), z, 0.9, "einschlag"), 900); }, 1200);
    }
  }
}

// ===================== Kameraden bewegen =====================

function bewegeGIs(dt) {
  for (const gi of GIS) {
    const g = gi.g;
    // Was ein Gefallener trug (Bangalore, Sprengladung), liegt bei ihm zum Aufnehmen
    if (gi.zustand === "gefallen" && !gi.abgelegt && g.parent === scene && g.visible) { gi.abgelegt = true; legeAusruestungAb(gi); }
    // Am Strand reißen die Männer die Plastikhülle vom Gewehr
    if (g.userData.huelle && g.userData.huelle.visible && gi.zustand !== "boot" && gi.z < 30) g.userData.huelle.visible = false;
    if (gi.zustand === "gefallen") { if (g.userData.fall < 1) { g.userData.fall = Math.min(1, g.userData.fall + dt * 1.6); bewegeSoldat(g, 0, 0, "steh"); } continue; }
    if (gi.zustand === "boot") {
      const vorne = BOOT.klappeOffen && gi === BOOT.vorne;
      bewegeSoldat(g, 0, 0, vorne ? "hocke" : "geduckt");
      g.position.x = gi.lx + (vorne ? 0.45 : 0); g.rotation.y = Math.PI;
      gi.x = BOOT.g.position.x + gi.lx; gi.z = BOOT.g.position.z + gi.lz;

      // Seekrank: alle paar Sekunden über die Bordwand beugen und sich übergeben
      if (gi.seekrank && !rampeUnten && !spieler.anBord && !spieler.amNetz) {
        gi.uebel = (gi.uebel === undefined ? 8 + zufall() * 25 : gi.uebel) - dt;
        if (gi.uebel < 3) {
          const seite = Math.sign(gi.lx); g.rotation.y = seite * Math.PI / 2; g.position.x = seite * 1.08; bewegeSoldat(g, 0, 0, "bordwand");
          if (zufall() < dt * 6) { const p = new THREE.Vector3(seite * 1.72, 1.5, gi.lz).applyMatrix4(BOOT.g.matrixWorld); teilchen(p.x, p.y, p.z, 0x9b8c52, 0.12, 0.6, seite * 0.8, -0.5, 0, 1.5, 0.85); }
          if (!BOOT.seekrankGemeldet && gi.name && spieler.imBoot) { BOOT.seekrankGemeldet = true; melde(gi.name.replace(/^\S+ /, "") + " hängt über der Bordwand und übergibt sich.", 3); }
          if (gi.uebel < 0) gi.uebel = 12 + zufall() * 25;
        }
      }
      if (rampeUnten && bootZeit > FAHRT + (gi.sitz ?? gi.i) * 0.55) {
        // Raus aus dem Boot: in Weltkoordinaten weiter
        BOOT.g.remove(g); scene.add(g);
        gi.x = BOOT.x + gi.lx; gi.z = BOOT.g.position.z - 6; gi.zustand = "lauf"; gi.ziele = giWeg(gi);
        g.position.set(gi.x, hoehe(gi.x, gi.z), gi.z);
      }
      continue;
    }
    if (gi.faellt > 0) {
      gi.faellt -= dt;
      if (gi.faellt <= 0) {
        const mg = FEINDE.filter(f => f.lebt && f.art === "mg").sort((a, b) => Math.hypot(a.g.position.x - gi.x, a.g.position.z - gi.z) - Math.hypot(b.g.position.x - gi.x, b.g.position.z - gi.z))[0];
        if (!mg) gi.faellt = -1;
        else { leuchtspur(new THREE.Vector3(mg.g.position.x, mg.g.position.y + 1.45, mg.g.position.z), new THREE.Vector3(gi.x, g.position.y + 1.2, gi.z)); knallMG(mg.g.position.x, mg.g.position.z); toeteGI(gi, "feind"); continue; }
      }
    }

    // Drahtsperre offen: die Männer am Damm rücken bis an den Hangfuß nach
    if (drahtOffen && gi.zustand === "deckung" && gi.z > -60 && !gi.vor && zufall() < dt * 0.15) { gi.vor = true; const gasse = GASSEN.slice().sort((a, b) => Math.abs(a - gi.x) - Math.abs(b - gi.x))[0], gx = gasse + (zufall() - 0.5) * 1.6; gi.ziele = [{x: gx, z: -60.3}, {x: gx, z: -73}, {x: gasse + (zufall() - 0.5) * 6, z: -86 - zufall() * 4, deckung: true, bleib: true}]; gi.zustand = "lauf"; gi.fest = false; }
    if (gi.zustand === "deckung") {
      // Kurz hochkommen, zielen, schiessen, wieder abtauchen
      gi.zielt = Math.max(0, (gi.zielt || 0) - dt);
      // Lage beurteilen (knapp jede Sekunde): kein Gegner mehr – aufstehen; Deckung reicht kniend – knien;
      // sonst flach hinlegen. Unter Beschuss sofort flach, wenn die Deckung kniend nicht reicht. Im Wasser nicht hinlegen.
      if (gi.bedroht > 0) gi.bedroht -= dt;
      gi.lageZeit = (gi.lageZeit || 0) - dt;
      const nass = pegelBei(gi.x, gi.z) - hoehe(gi.x, gi.z) > 0.2;
      if (gi.lageZeit <= 0) {
        gi.lageZeit = 0.8 + zufall() * 0.6;
        const f = naechsterFeind(gi.x, gi.z, 220 * umgebung.sicht);
        if (!f) gi.lage = gi.bedroht > 0 ? "hocke" : "steh";
        else { const fp = f.g.position, hy = g.position.y; gi.lage = frei(gi.x, hy + 1.0, gi.z, fp.x, fp.y + 1.4, fp.z) ? "liegt" : "hocke"; }
      }
      if (gi.lage === "steh" && gi.bedroht > 0) gi.lage = "liegt";
      if (nass && gi.lage === "liegt") gi.lage = "hocke";
      gi.flach = gi.lage === "liegt";
      bewegeSoldat(g, gi.phase, 0, gi.flach ? "liegt" : gi.zielt > 0 ? "zielen" : gi.lage === "steh" ? "steh" : "hocke");
      gi.schuss -= dt;
      if (gi.schuss <= 0 && gi.z < 30 && !gi.ohneGewehr) {
        gi.schuss = 2.5 + zufall() * 3.5;
        const auge3 = new THREE.Vector3(gi.x, g.position.y + (gi.flach ? 0.45 : 1.5), gi.z);
        const ziel = FEINDE.filter(f => f.lebt && f.art !== "crew" && Math.hypot(f.g.position.x - gi.x, f.g.position.z - gi.z) < 170).sort(() => zufall() - 0.5).find(f => frei(auge3.x, auge3.y, auge3.z, f.g.position.x, f.g.position.y + 1.5, f.g.position.z));
        if (ziel) {
          const fp = ziel.g.position, d = Math.hypot(fp.x - gi.x, fp.z - gi.z);
          g.rotation.y = Math.atan2(fp.x - gi.x, fp.z - gi.z); gi.zielt = 0.9;
          knallGewehr(gi.x, gi.z, false); teilchen(gi.x, g.position.y + 1.4, gi.z, 0xffd58a, 0.2, 0.06, 0, 0, 0, 0, 1);

          // Treffer selten auf Distanz, oefter aus der Naehe
          if (zufall() < (d < 30 ? 0.12 : d < 70 ? 0.04 : 0) * (gi.veteran ? 1.6 : 1)) { toete(ziel, "kamerad"); blutTreffer(ziel.g, fp.x, fp.y + 1.3, fp.z); }
          else einschlag(fp.x + (zufall() - 0.5) * 2, Math.max(hoehe(fp.x, fp.z), fp.y) + 0.6 + zufall(), fp.z + (zufall() - 0.5) * 2, "erde");
        }
      }

      // Vorruecken hinter dir her: Hangfuss, Rinne, Graben
      const stufe = zielNr >= 6 ? 3 : zielNr >= 5 ? 2 : 0;
      if (stufe > (gi.stufe || 0) && gi.z < -60 && zufall() < dt * 0.25) {
        gi.stufe = stufe; gi.fest = false; gi.zustand = "lauf";
        gi.ziele = stufe === 2 ? [{x: 28 + (zufall() - 0.5) * 16, z: -100 - zufall() * 4}, {x: 20 + zufall() * 22, z: -118 - zufall() * 8, deckung: true, bleib: true}]
                               : [{x: 30 + (zufall() - 0.5) * 16, z: -120 - zufall() * 6}, {x: spieler.x + (zufall() - 0.5) * 24, z: -144 - zufall() * 2, deckung: true, bleib: true}];
      }
      if (!gi.fest) { gi.warte -= dt; if (gi.warte <= 0 && gi.ziele.length) gi.zustand = "lauf"; }
      continue;
    }
    const z = gi.ziele[0];
    if (!z) { gi.zustand = "deckung"; gi.fest = true; continue; }
    const dx = z.x - gi.x, dz = z.z - gi.z, d = Math.hypot(dx, dz);
    if (d < 0.5 && z.durch) { gi.ziele.shift(); continue; }
    if (d < 0.5) { gi.ziele.shift(); gi.zustand = "deckung"; gi.warte = z.bleib ? 999 : 1.5 + zufall() * 2.5; gi.fest = !!z.bleib; continue; }
    if (gi.z < -60) for (const m of MINEN) if (m.scharf && Math.hypot(m.x - gi.x, m.z - gi.z) < 0.7) { loeseMineAus(m, false); gi.zustand = "gefallen"; zerfetze(g, m.x, m.z); break; }
    if (gi.zustand === "gefallen") continue;
    const tiefe = gi.z > -55 ? pegelBei(gi.x, gi.z) - hoehe(gi.x, gi.z) : 0, unterFeuer = gi.z < 75 && !sieg;
    if (gi.hinwerfen > 0) gi.hinwerfen -= dt;
    const robbt = gi.hinwerfen > 0 && tiefe < 0.2;
    const tempo = robbt ? 0.9 : (unterFeuer ? 5.3 : 4.2) * (tiefe > 0.3 ? Math.max(0.35, 1 - tiefe * 0.45) : 1);
    // Kleine Haken statt schnurgerade: jeder läuft seine eigene Linie
    const quer = Math.sin(laufzeit * 1.7 + gi.phase * 0.3 + gi.i) * 0.45;
    const ax = gi.x, az = gi.z;
    [gi.x, gi.z] = kiSchieben(gi.x + (dx / d + (-dz / d) * quer * 0.35) * tempo * dt, gi.z + (dz / d + (dx / d) * quer * 0.35) * tempo * dt, g.position.y);
    umgehe(gi, gi.ziele, gi.x, gi.z, Math.hypot(gi.x - ax, gi.z - az), tempo * dt, dt);
    gi.phase += dt * tempo * 2.4;
    g.position.set(gi.x, Math.max(hoehe(gi.x, gi.z), PEGEL - 1.4), gi.z); g.rotation.y = Math.atan2(dx, dz);
    bewegeSoldat(g, gi.phase, tempo, robbt ? "liegt" : unterFeuer && tiefe < 0.7 ? "sprung" : "lauf");
  }
}

// ===================== Boot: Anfahrt, Rampe, Rückfahrt =====================

let bootSperren = [];
function bewegeBoot(dt) {
  // Am Transporter: das Boot liegt längsseits und hebt und senkt sich; die Fahrt beginnt, wenn du drin bist
  if (spieler.anBord || spieler.amNetz) {
    BOOT.z = SCHIFF_Z; BOOT.g.position.set(BOOT.x, schiffsDuenung(), BOOT.z); BOOT.g.rotation.set(Math.sin(laufzeit * 0.9) * 0.05, 0, Math.sin(laufzeit * 0.7) * 0.05);
    BOOT.rampe.rotation.x = 0; wasserBoote.value[0].set(BOOT.x, BOOT.z);
    BOOTE.forEach((b, i) => { if (!b.tot) { b.z = SCHIFF_Z - 25 - i * 9; b.g.position.set(b.x, -0.35 + Math.sin(laufzeit * 1.3 + b.x) * 0.2, b.z); } if (i < 5) wasserBoote.value[i + 1].set(b.x, b.z); });
    return;
  }
  bootZeit += dt;
  // Fast gleichmäßig über die See, auf den letzten Metern langsamer
  const t = Math.min(1, bootZeit / FAHRT), e = t < 0.9 ? t * 0.95 / 0.9 : 0.95 + (1 - (1 - (t - 0.9) / 0.1) ** 2) * 0.05;
  if (BOOT.zurueck) BOOT.z += dt * 3;
  else BOOT.z = SCHIFF_Z + (BOOT.ankunftZ - SCHIFF_Z) * e;
  reiteWellen(BOOT, BOOT.x, BOOT.z, rampeUnten ? 0.35 : 1, dt);
  const um = (z) => !rampeUnten && bootZeit > z && bootZeit - dt <= z;
  // Durchsagen des Bootsführers: gesprochen und als Untertitel
  const sage = (en, de, n = 4) => { ruf([en], 2); melde(de, n); };
  if (um(4)) sage("Three hours to the beach. Keep your heads down!", "„Drei Stunden bis zum Strand. Köpfe unten lassen!“ – die See ist rau, viele werden seekrank.", 5);
  if (um(FAHRT / 3)) sage("Two hours!", "„Noch zwei Stunden!“");
  if (um(FAHRT * 2 / 3)) sage("One more hour! Check your weapons!", "„Noch eine Stunde! Waffen prüfen!“");
  if (um(FAHRT - 60)) sage("One minute! Heads down!", "„Noch eine Minute! Köpfe runter!“");
  if (um(FAHRT - 50)) melde("↑ oder W halten: über die Bordwand schauen – E: der Vordermann öffnet die Klappe", 4);
  if (um(FAHRT - 30)) sage("Thirty seconds!", "„Dreißig Sekunden!“");
  for (let i = 0; i < 3 && !rampeUnten; i++) if (zufall() < dt * 2) teilchen(BOOT.x + (zufall() - 0.5) * 3, 0.3, BOOT.z - 5.8, 0xe8eeee, 0.6, 0.8, (zufall() - 0.5) * 2, 1.5, -1, 1.5, 0.7);
  if (!rampeUnten && bootZeit >= FAHRT) {
    rampeUnten = true; BOOT.z = BOOT.ankunftZ;
    ruf(["Ramp going down! Out, out, out!"], 2); melde("„Rampe runter! Raus, raus, raus!“", 3.5);
    // Seitenwände halten auf, nach vorn ist der Weg frei
    bootSperren = [sperre(BOOT.x + 1.5, BOOT.x + 1.75, -3, 1.6, BOOT.z - 5.4, BOOT.z + 5.4), sperre(BOOT.x - 1.75, BOOT.x - 1.5, -3, 1.6, BOOT.z - 5.4, BOOT.z + 5.4), sperre(BOOT.x - 1.75, BOOT.x + 1.75, -3, 1.6, BOOT.z + 3.5, BOOT.z + 5.6)];
    for (const f of FEINDE) if (f.art === "mg") f.feuer = 0.5;
  }
  if (rampeUnten) BOOT.rampeWinkel = Math.min(1.35, BOOT.rampeWinkel + dt * 1.8);
  BOOT.rampe.rotation.x = -BOOT.rampeWinkel;
  if (rampeUnten || !spieler.imBoot) BOOT.klappeOffen = false; else steuereKlappe(dt);
  if (BOOT.klappe) BOOT.klappe.rotation.x += ((BOOT.klappeOffen ? 1.45 : 0) - BOOT.klappe.rotation.x) * Math.min(1, dt * 8);
  wasserBoote.value[0].set(BOOT.g.position.x, BOOT.g.position.z);
  BOOTE.forEach((b, i) => { if (i < 5) wasserBoote.value[i + 1].set(b.tot ? 9999 : b.x, b.tot ? 9999 : b.z); });

  // Leer und eine Weile später: zurück auf See
  if (rampeUnten && !spieler.imBoot && !BOOT.zurueck && bootZeit > FAHRT + 26 && GIS.every(g => g.zustand !== "boot")) { BOOT.zurueck = true; for (const s of bootSperren) s.aktiv = false; }
  for (const b of BOOTE) {
    if (b.tot) {
      // Getroffen: Bug voran voll Wasser, Schlagseite, langsam weg
      b.sinkt = Math.min(1, b.sinkt + dt * 0.12);
      b.g.position.set(b.x, -0.35 - b.sinkt * 1.6, b.z); b.g.rotation.set(-b.sinkt * 0.3, 0, b.sinkt * 0.45);
      continue;
    }
    if (!rampeUnten && !b.aus) b.z = Math.max(b.ziel, BOOT.z + b.versatz);
    else if (b.z > b.ziel) b.z -= b.tempo * dt * Math.min(1, (b.z - b.ziel) / 30 + 0.2);
    reiteWellen(b, b.x, b.z, 1, dt);

    // Angekommen: Rampe runter, vier Mann laufen geduckt an Land, einer fällt gleich im Wasser
    if (rampeUnten && !b.aus && zielNr < 9 && b.z <= b.ziel + 0.2) {
      b.aus = true; if (b.rampe) { b.rampe.geometry.translate(0, 0.78, 0); b.rampe.position.y = -0.0; b.rampe.rotation.x = -1.3; }
      for (const h of b.helme) h.visible = false;
      for (let i = 0; i < 4; i++) {
        const g = soldat("gi"), lx = (i % 2 ? 0.7 : -0.7), gi = {g, i: 200 + GIS.length, zustand: "lauf", x: b.x + lx, z: b.z - 6 - Math.floor(i / 2) * 1.2, ziele: [], warte: 0, phase: zufall() * 6, faellt: i === 1 || zufall() < 0.15 ? 2 + zufall() * 4 : -1, schuss: 2 + zufall() * 4};
        Object.assign(gi, KAMERAD_NAME(gi));
        g.position.set(gi.x, Math.max(hoehe(gi.x, gi.z), PEGEL - 1.4), gi.z); g.rotation.y = Math.PI; gi.ziele = giWeg(gi); GIS.push(gi);
      }
    }
  }
  for (const [zeit, x] of [[FAHRT - 13, 28], [FAHRT - 5.5, -30]]) if ((BOOT.welle || 1) === 1 && !rampeUnten && bootZeit > zeit && bootZeit - dt <= zeit) treffeBegleitboot(x);
}

// ===================== Verwundungen sichtbar (nur im Realismus-Modus) =====================

const blutMat = new THREE.MeshLambertMaterial({color: 0x2e0404, transparent: true, opacity: 0.8, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, depthWrite: false});
const BLUTFLECKEN = [];
function blutFleck(x, z, r) {
  if (!REAL) return;
  const h = hoehe(x, z);
  if (h < 0.02 && z > 20) return;
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 10).rotateX(-Math.PI / 2), blutMat);
  m.position.set(x, h + 0.03, z); m.scale.set(0.7 + zufall() * 0.6, 1, 0.7 + zufall() * 0.6); m.rotation.y = zufall() * 3; scene.add(m);
  BLUTFLECKEN.push(m);
  if (BLUTFLECKEN.length > 160) scene.remove(BLUTFLECKEN.shift());
}
function blutSpritzer(x, y, z, n = 6, wucht = 1) {
  if (!REAL) return;
  for (let i = 0; i < n; i++) teilchen(x, y, z, i % 2 ? 0x7a0909 : 0x5a0505, 0.12 + zufall() * 0.1, 0.5 + zufall() * 0.4, (zufall() - 0.5) * 3 * wucht, 0.5 + zufall() * 2 * wucht, (zufall() - 0.5) * 3 * wucht, 0.4, 0.95);
}
// Getroffen und umgefallen: Spritzer, später eine Lache unter dem Körper
function blutTreffer(g, hx, hy, hz) {
  if (!REAL || !g.visible) return;
  blutSpritzer(hx, hy, hz, 7);
  setTimeout(() => blutFleck(g.position.x + (zufall() - 0.5), g.position.z + (zufall() - 0.5), 0.5 + zufall() * 0.4), 900);
}
// Mine oder Explosion direkt daneben: ein Glied fehlt und fliegt weg, der Körper wird geschleudert
function zerfetze(g, ex, ez) {
  if (!REAL || !g.visible) return;
  const u = g.userData, glieder = [u.beine[0].huefte, u.beine[1].huefte, u.arme[0].schulter, u.arme[1].schulter].filter(q => q.visible);
  for (let k = 0; k < 1 + (zufall() < 0.4 ? 1 : 0) && glieder.length; k++) {
    const glied = glieder.splice(Math.floor(zufall() * glieder.length), 1)[0], wo = new THREE.Vector3(); glied.getWorldPosition(wo);
    glied.visible = false;
    const bein = u.beine.some(b => b.huefte === glied), mat = figurMat("gi")[bein ? "hose" : "jacke"];
    const stueck = new THREE.Mesh(new THREE.CapsuleGeometry(bein ? 0.075 : 0.055, bein ? 0.55 : 0.4, 3, 6), g.userData.istDeutsch ? figurMat("de")[bein ? "hose" : "jacke"] : mat);
    stueck.position.copy(wo); scene.add(stueck);
    const dx = wo.x - ex, dz = wo.z - ez, l = Math.hypot(dx, dz) || 1;
    FLUGTEILE.push({m: stueck, v: new THREE.Vector3(dx / l * (3 + zufall() * 4), 5 + zufall() * 4, dz / l * (3 + zufall() * 4)), dreh: new THREE.Vector3(zufall() * 10, zufall() * 10, zufall() * 10), zeit: 0, blut: true});
  }
  const dx = g.position.x - ex, dz = g.position.z - ez, l = Math.hypot(dx, dz) || 1;
  g.position.x += dx / l * 1.2; g.position.z += dz / l * 1.2;
  blutSpritzer(g.position.x, g.position.y + 0.9, g.position.z, 14, 1.8);
  for (let i = 0; i < 3; i++) blutFleck(g.position.x + (zufall() - 0.5) * 2.5, g.position.z + (zufall() - 0.5) * 2.5, 0.4 + zufall() * 0.5);
}

// Fliegende Teile: Schwerkraft, Drehung, Aufschlag im Wasser, dann versinken
const FLUGTEILE = [];
function bewegeFlugteile(dt) {
  for (let i = FLUGTEILE.length - 1; i >= 0; i--) {
    const f = FLUGTEILE[i], m = f.m;
    f.zeit += dt;
    if (!f.imWasser) {
      f.v.y -= 9.8 * dt; m.position.addScaledVector(f.v, dt);
      m.rotation.x += f.dreh.x * dt; m.rotation.y += f.dreh.y * dt; m.rotation.z += f.dreh.z * dt;
      const wasser = wellenHoehe(m.position.x, m.position.z, laufzeit), boden = hoehe(m.position.x, m.position.z);
      if (boden > wasser - 0.05 && m.position.y < boden + 0.06 && f.v.y < 0) {
        m.position.y = boden + 0.06; FLUGTEILE.splice(i, 1);
        if (f.blut) blutFleck(m.position.x, m.position.z, 0.35);
        continue;
      }
      if (m.position.y < wasser && f.v.y < 0) { f.imWasser = true; f.zeit = 0; for (let k = 0; k < 3; k++) teilchen(m.position.x, wasser + 0.1, m.position.z, 0xdfe6e6, 0.4, 0.7, (zufall() - 0.5), 2 + zufall() * 2, (zufall() - 0.5), 1.2, 0.85); }
    } else {
      // Treibt kurz, dann geht es unter
      m.position.y = wellenHoehe(m.position.x, m.position.z, laufzeit) - f.zeit * 0.15;
      if (f.zeit > 6) { scene.remove(m); FLUGTEILE.splice(i, 1); }
    }
  }
}

// Volltreffer auf ein Nachbarboot: Wassersäule, Feuer, Helme fliegen, das Boot läuft voll
function treffeBegleitboot(x) {
  const b = BOOTE.find(q => q.x === x && !q.tot);
  if (!b) return;
  b.tot = true;
  explosion(b.x, 0.6, b.z, 2.2, "einschlag");
  for (let i = 0; i < 14; i++) teilchen(b.x + (zufall() - 0.5) * 3, 1, b.z + (zufall() - 0.5) * 8, i < 5 ? 0xffa040 : 0x2a2825, 1.2, i < 5 ? 0.4 : 3, (zufall() - 0.5) * 6, 4 + zufall() * 6, (zufall() - 0.5) * 6, 2, 0.9);
  // Helme und Bordwandtrümmer fliegen wirklich durch die Luft und klatschen ins Wasser
  for (const h of b.helme) { scene.attach(h); FLUGTEILE.push({m: h, v: new THREE.Vector3((zufall() - 0.5) * 7, 8 + zufall() * 6, (zufall() - 0.5) * 7), dreh: new THREE.Vector3(zufall() * 9, zufall() * 9, zufall() * 9), zeit: 0}); }
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.6 + zufall() * 0.8, 0.1, 0.8 + zufall() * 1.2), M.boot); m.position.set(b.x + (zufall() - 0.5) * 2, 1.2, b.z + (zufall() - 0.5) * 6); m.castShadow = true; scene.add(m);
    FLUGTEILE.push({m, v: new THREE.Vector3((zufall() - 0.5) * 10, 6 + zufall() * 8, (zufall() - 0.5) * 10), dreh: new THREE.Vector3(zufall() * 6, zufall() * 6, zufall() * 6), zeit: 0});
  }
  feuer(b.x, 0.5, b.z, 1.0, 50);
  melde(x > 0 ? "Das Boot rechts von uns – Volltreffer!" : "Links! Das nächste Boot hat es erwischt!", 3);
}

// ===================== Spielerbewegung =====================

function bewegeSpieler(dt) {
  // Im Boot geduckt; Umschalt = aufstehen; am offenen Rampenfenster halb geduckt, die Augen auf Höhe des Fensters
  // Im Boot dicht gedrängt und geduckt; W/↑ = aufstehen und über die Bordwand schauen (wie vorher)
  const stehtImBoot = tasten.KeyW || tasten.ArrowUp;
  // Ist die Klappe offen, hebt man den Kopf nur bis auf Höhe des Rampenfensters
  const duckTaste = tasten.KeyC || spieler.duckFest, umschalt = tasten.ShiftLeft || tasten.ShiftRight;
  const bewegt = tasten.KeyW || tasten.ArrowUp || tasten.KeyS || tasten.ArrowDown || tasten.KeyA || tasten.ArrowLeft || tasten.KeyD || tasten.ArrowRight;
  // Im Wasser oder im Boot kann man nicht liegen
  if (spieler.liegt && (spieler.imBoot || spieler.amNetz || spieler.anBord || spieler.amMG || pegelBei(spieler.x, spieler.z) - hoehe(spieler.x, spieler.z) > 0.25)) { spieler.liegt = false; if (!spieler.imBoot) melde("Zu tief zum Liegen – hoch!", 1.5); }
  // Geduckt rennen: gebückt wie die Kameraden, schneller als in der Hocke
  spieler.geducktRennt = !spieler.liegt && duckTaste && umschalt && bewegt && !zielen && !(REAL && spieler.verwundet) && !spieler.imBoot;
  const hockeSoll = spieler.liegt ? 2.1 : duckTaste || spieler.kotzt > 0 ? (spieler.geducktRennt ? 0.6 : 1) : spieler.imBoot && !rampeUnten && !stehtImBoot ? (BOOT.klappeOffen ? 0.5 : 1) : 0;
  spieler.hocke += (hockeSoll - spieler.hocke) * Math.min(1, dt * 10);
  let vx = 0, vz = 0;
  if (tasten.KeyW || tasten.ArrowUp) { vx -= Math.sin(spieler.yaw); vz -= Math.cos(spieler.yaw); }
  if (tasten.KeyS || tasten.ArrowDown) { vx += Math.sin(spieler.yaw); vz += Math.cos(spieler.yaw); }
  if (tasten.KeyA || tasten.ArrowLeft) { vx -= Math.cos(spieler.yaw); vz += Math.sin(spieler.yaw); }
  if (tasten.KeyD || tasten.ArrowRight) { vx += Math.cos(spieler.yaw); vz -= Math.sin(spieler.yaw); }
  const l = Math.hypot(vx, vz);
  spieler.laeuft = l > 0; spieler.rennt = l > 0 && (tasten.ShiftLeft || tasten.ShiftRight) && spieler.hocke < 0.5 && !spieler.liegt && !zielen && !(REAL && spieler.verwundet);

  // Am Kletternetz: hinauf und hinunter
  if (spieler.amNetz) { netzBewegung(dt); return; }

  // Am übernommenen MG: der Schütze bleibt stehen, ducken geht
  if (spieler.amMG) { spieler.laeuft = false; spieler.rennt = false; spieler.x = spieler.amMG.x; spieler.z = spieler.amMG.z; spieler.fuss = hoehe(spieler.x, spieler.z); spieler.amBoden = true; spieler.vy = 0; return; }

  // Im Boot: festgehalten bis die Rampe fällt, dann nach vorn hinaus
  spieler.reckt = spieler.imBoot && !rampeUnten && stehtImBoot && spieler.hocke < 0.5;

  // Seekrank: im Seegang wird dir langsam übel, aufrecht stehend schneller; der Blick zum Horizont durch die Klappe hilft
  if (spieler.imBoot && !rampeUnten) {
    const see = seeGang(BOOT.z) / 4.6;
    spieler.uebel = Math.min(1, (spieler.uebel || 0) + dt * 0.009 * see * (spieler.reckt ? 1.8 : BOOT.klappeOffen ? 0.4 : 1));
    if (spieler.uebel > 0.55 && !spieler.uebelGemeldet) { spieler.uebelGemeldet = true; melde("Dir wird übel. Kopf runter, ruhig atmen – oder durch die Klappe zum Horizont schauen.", 4); }
    if (spieler.uebel >= 1) {
      spieler.uebel = 0.45; spieler.kotzt = 2.5; ruckel = 0.3;
      melde("Du übergibst dich in die Tüte. Es geht wieder – ein bisschen.", 3);
    }
  } else spieler.uebel = Math.max(0, (spieler.uebel || 0) - dt * 0.01);
  if (spieler.kotzt > 0) spieler.kotzt -= dt;

  // Durch das offene Rampenfenster: kurz vor dem Strand kommen selten Querschläger hindurch
  if (BOOT.klappeOffen && spieler.imBoot && !rampeUnten) schauVordermann(dt);
  if (spieler.reckt && bootZeit > FAHRT - 30 && zufall() < dt * ({ruhig: 0.03, feuer: 0.07, schwer: 0.1}[BOOT.lage] || 0.07)) schaden(34, "Ein Schuss traf dich, als du über die Bordwand geschaut hast.");

  // Rampe unten und noch im Boot: der Bootsführer will zurück, nach einer Weile wird man hinausgeschoben
  if (spieler.imBoot && rampeUnten) {
    if (bootZeit > FAHRT + 12 && !BOOT.draengt) { BOOT.draengt = true; melde("„Raus aus meinem Boot! Ich muss zurück!“", 3); }
    if (bootZeit > FAHRT + 18) { spieler.bz = -6.5; spieler.x = BOOT.g.position.x + spieler.bx; spieler.z = BOOT.g.position.z - 6.6; spieler.imBoot = false; spieler.fuss = Math.max(hoehe(spieler.x, spieler.z), PEGEL - 1.45); melde("Der Bootsführer schiebt dich über die Rampe ins Wasser.", 3); return; }
  }
  if (spieler.imBoot) {
    // Im Boot geduckt bewegen; vor dem Fallen der Rampe nur bis an die Rampe heran
    if (l > 0) {
      // Bis die Rampe fällt, steht man dicht gedrängt auf seinem Platz
      if (rampeUnten) {
        spieler.bx = Math.max(-1.2, Math.min(1.2, spieler.bx + vx / l * 3 * dt));
        spieler.bz = Math.max(-6.5, Math.min(3.4, spieler.bz + vz / l * 3 * dt));
      }
    }
    spieler.x = BOOT.g.position.x + spieler.bx; spieler.z = BOOT.g.position.z + spieler.bz; spieler.fuss = BOOT.g.position.y - spieler.bz * Math.sin(BOOT.g.rotation.x) + spieler.bx * Math.sin(BOOT.g.rotation.z) + (spieler.bz < -5.3 ? -0.4 : 0);
    if (spieler.bz < -6.2) { spieler.imBoot = false; spieler.fuss = Math.max(hoehe(spieler.x, spieler.z), PEGEL - 1.45); }
    return;
  }

  // Tempo: Wasser bremst, ebenso steiles Gelände bergauf
  const tiefe = spieler.z > -55 && !spieler.anBord ? pegelBei(spieler.x, spieler.z) - hoehe(spieler.x, spieler.z) : 0;
  // Robben 0,9 m/s, in der Hocke 2,2, gebückt rennen 5,3 (wie die Kameraden), gehen 4,4, rennen 7,4
  let tempo = spieler.schleppt ? 1.6 : spieler.liegt ? 0.9 : spieler.geducktRennt ? 5.3 : spieler.hocke > 0.5 ? 2.2 : spieler.rennt ? 7.4 : 4.4;
  if (tiefe > 0.2) tempo *= Math.max(0.32, 1 - tiefe * 0.42);
  if (zielen) tempo *= 0.6;
  tempo *= 1 - 0.45 * verwundung();
  if (REAL && spieler.verwundet) tempo *= spieler.morphium ? 0.8 : 0.6;
  if (l > 0) {
    const nx = spieler.x + vx / l * tempo * dt, nz = spieler.z + vz / l * tempo * dt;
    const steig = (hoehe(nx, nz) - hoehe(spieler.x, spieler.z)) / (tempo * dt + 1e-6);
    const bremse = steig > 0.4 ? Math.max(0.45, 1 - (steig - 0.4)) : 1;
    spieler.x += vx / l * tempo * dt * bremse; spieler.z += vz / l * tempo * dt * bremse;
  }

  // Kästen: hinausschieben; auf niedrigen kann man stehen
  const r = 0.35, y0 = spieler.fuss + 0.4, y1 = spieler.fuss + 1.75 - spieler.hocke * 0.6;
  let boden = Math.max(hoehe(spieler.x, spieler.z), tiefe > 1.45 ? PEGEL - 1.45 : -99);
  for (let n = 0; n < 2; n++) for (const k of kaestenBei(spieler.x, spieler.z)) {
    if (!k.aktiv || k.begehbar) continue;
    if (spieler.x > k.x0 - r && spieler.x < k.x1 + r && spieler.z > k.z0 - r && spieler.z < k.z1 + r) {
      if (k.y1 <= spieler.fuss + 0.45) { boden = Math.max(boden, k.y1); continue; }
      if (y1 <= k.y0 || y0 >= k.y1) continue;
      const links = spieler.x - (k.x0 - r), rechts = k.x1 + r - spieler.x, vorn = spieler.z - (k.z0 - r), hinten = k.z1 + r - spieler.z, m = Math.min(links, rechts, vorn, hinten);
      if (m === links) spieler.x = k.x0 - r; else if (m === rechts) spieler.x = k.x1 + r; else if (m === vorn) spieler.z = k.z0 - r; else spieler.z = k.z1 + r;
    }
  }
  spieler.x = Math.max(-165, Math.min(165, spieler.x)); spieler.z = Math.max(-436, Math.min(spieler.anBord ? SCHIFF_Z + 60 : 150, spieler.z));

  // Schwerkraft
  if (spieler.amBoden && spieler.fuss - boden < 0.5 && spieler.vy <= 0) spieler.fuss = boden;
  else { spieler.vy -= 15 * dt; spieler.fuss += spieler.vy * dt; spieler.amBoden = false; if (spieler.fuss <= boden) { spieler.fuss = boden; spieler.vy = 0; spieler.amBoden = true; } }

  schiebeVomPanzer();

  // Minen: niemand warnt dich, nur Schilder, Pionierbänder und die Spuren der anderen
  for (const m of MINEN) if (m.scharf && Math.hypot(m.x - spieler.x, m.z - spieler.z) < 0.75) { loeseMineAus(m, true); break; }
}

// ===================== Spielschleife =====================

let letzteZeit = performance.now(), rauchZeit = 0;
const zielFov = () => fernglas ? 11 : zielen ? W().fov : 72;
function schritt(dt) {
  laufzeit += dt; wasserZeit.value = laufzeit;
  bewegeBoot(dt);
  if (!STERBEN) bewegeSpieler(dt);
  bewegeVerwundete(dt);
  bewegeRettung(dt);
  bewegeSanitaeter(dt);
  bewegeFlammenwerfer(dt);
  bewegeFeuer(dt);
  bewegeRaketen(dt);
  bewegeFlugteile(dt);
  bewegePanzer(dt);
  bewegeGegenangriff(dt);
  bewegeUmgebung(dt);
  pruefeCapa(dt);

  // Glanz des Zielfernrohrs blitzt alle paar Sekunden auf, bis das Gewehr aufgehoben ist
  if (springfieldGlanz) { const blink = Math.max(0, Math.sin(laufzeit * 2.2)) ** 6; springfieldGlanz.visible = !hatSpringfield; springfieldGlanz.material.opacity = 0.25 + blink * 0.75; springfieldGlanz.scale.setScalar(0.4 + blink * 1.1); }
  if (fernglas && tasten.Feuer) { fernglas = false; tasten.Feuer = false; feuerHalten = false; }
  if (!STERBEN && (tasten.Feuer || (waffe === "mg42" && feuerHalten))) { schiesse(); tasten.Feuer = false; }
  if (waffe === "mg42" || mgLauf.hitze > 0) { mgLauf.hitze = Math.max(0, mgLauf.hitze - dt * 0.22); if (mgLauf.ueberhitzt && mgLauf.hitze < 0.45) { mgLauf.ueberhitzt = false; melde("Der Lauf ist abgekühlt.", 1.2); } if (waffe === "mg42" && (laufzeit * 4 | 0) !== ((laufzeit - dt) * 4 | 0)) zeigeMunition(); }
  schussPause -= dt;
  if (nachladen > 0) { nachladen -= dt; if (nachladen <= 0) { const n = Math.min(W().magazin, vorrat.reserve + vorrat.schuss); vorrat.reserve -= n - vorrat.schuss; vorrat.schuss = n; klick(); zeigeMunition(); } }

  // Kamera, Rückstoß, Erschütterung
  ruckel = Math.max(0, ruckel - dt * 1.5);
  const schnell = spieler.rennt || spieler.geducktRennt;
  const wackel = spieler.laeuft && spieler.amBoden ? (spieler.liegt ? Math.sin(laufzeit * 4) * 0.04 : Math.sin(laufzeit * (schnell ? 12 : 8)) * (schnell ? 0.05 : 0.025)) : 0;
  camera.position.set(spieler.x + (zufall() - 0.5) * ruckel * 0.2, auge() + wackel + (zufall() - 0.5) * ruckel * 0.2, spieler.z);
  // Verwundet: der Lauf zittert, beim Gehen sackt man auf dem verletzten Bein ein
  const wv = verwundung() * (spieler.morphium ? 0.5 : 1);
  wackelYaw = wv * (Math.sin(laufzeit * 1.1) * 0.022 + Math.sin(laufzeit * 2.9) * 0.01);
  wackelPitch = wv * (Math.sin(laufzeit * 1.6) * 0.016 + Math.cos(laufzeit * 3.3) * 0.007);
  const ub = Math.max(0, (spieler.uebel || 0) - 0.3); wackelYaw += ub * Math.sin(laufzeit * 0.7) * 0.03; wackelPitch += ub * Math.sin(laufzeit * 0.9 + 1) * 0.025 + (spieler.kotzt > 0 ? 0.5 : 0);
  if (spieler.laeuft && spieler.amBoden && wv > 0.15) camera.position.y -= wv * 0.12 * Math.max(0, Math.sin(laufzeit * 4.5));
  // Seitlich neigen: Kopf ein Stück zur Seite, um an Igeln, Ecken und Deckung vorbeizuschauen; nicht durch Wände hindurch
  const neigSoll = (tasten.KeyX || tasten.Numpad3 ? 1 : 0) - (tasten.KeyZ || tasten.Numpad1 ? 1 : 0);
  spieler.neigung = (spieler.neigung || 0) + (neigSoll - (spieler.neigung || 0)) * Math.min(1, dt * 9);
  if (Math.abs(spieler.neigung) > 0.01) {
    const rx = Math.cos(spieler.yaw), rz = -Math.sin(spieler.yaw);
    let weg = spieler.neigung * 0.5;
    const c = camera.position;
    if (!frei(c.x, c.y, c.z, c.x + rx * (weg + Math.sign(weg) * 0.2), c.y, c.z + rz * (weg + Math.sign(weg) * 0.2), 0.1)) weg *= 0.15;
    c.x += rx * weg; c.z += rz * weg; c.y -= Math.abs(weg) * 0.12;
  }
  const bootRoll = spieler.imBoot ? BOOT.g.rotation.z * 0.9 : 0, bootStampf = spieler.imBoot ? BOOT.g.rotation.x * 0.7 : 0;
  camera.rotation.set(spieler.pitch + wackelPitch + bootStampf, spieler.yaw + wackelYaw, bootRoll - spieler.neigung * 0.16, "YXZ");
  if (Math.abs(camera.fov - zielFov()) > 0.1) { camera.fov += (zielFov() - camera.fov) * Math.min(1, dt * 12); camera.updateProjectionMatrix(); }
  const ziel = W().anschlag ? (zielen ? W().anschlag : W().huefte) : zielen ? new THREE.Vector3(0, -0.105, -0.32) : new THREE.Vector3(0.19, -0.2, -0.42);
  const modell = W().modell;
  modell.position.lerp(ziel, Math.min(1, dt * 14)); modell.position.z += schussPause > W().pause - 0.06 ? 0.03 : 0;
  modell.rotation.x = nachladen > 0 ? -0.6 * Math.sin(Math.min(1, nachladen / W().nachladeZeit) * Math.PI) : spieler.rennt ? -0.35 : 0;
  modell.rotation.y = spieler.rennt ? 0.5 : 0;

  // Im Anschlag: Lochkimme mit Korn beim Garand, Fadenkreuz im Zielfernrohr; das Gewehrmodell tritt dann zurueck
  const imAnschlag = zielen && nachladen <= 0 && camera.fov < zielFov() + (72 - zielFov()) * 0.25;
  $("visier").style.display = imAnschlag && waffe === "garand" ? "block" : "none";
  $("fernrohr").style.display = imAnschlag && waffe === "springfield" ? "block" : "none";
  modell.visible = !imAnschlag || waffe === "bazooka";
  $("fadenkreuz").style.display = zielen && (waffe === "garand" || waffe === "springfield") || fernglas || STERBEN ? "none" : "block";
  $("fernglas").style.display = fernglas && camera.fov < 30 ? "block" : "none";
  if (fernglas || STERBEN) modell.visible = false;
  if (STERBEN) bewegeSterben(dt);
  $("wasser").style.display = camera.position.y < wellenHoehe(camera.position.x, camera.position.z, laufzeit) - 0.05 && hoehe(spieler.x, spieler.z) < pegelBei(spieler.x, spieler.z) && spieler.z > -55 ? "block" : "none";

  // Erholen, wenn eine Weile nichts trifft
  spieler.letzterTreffer += dt;
  if (REAL) {
    if (spieler.verwundet && !spieler.verbunden && !sieg && !offenesPanel) { if (spieler.laeuft && zufall() < dt * 1.5) blutFleck(spieler.x, spieler.z, 0.12 + zufall() * 0.1); spieler.leben -= dt * 0.9; if (spieler.leben <= 0) gefallen("Du bist verblutet, bevor du dich verbinden konntest."); }
  } else if (spieler.letzterTreffer > 4.5) spieler.leben = Math.min(100, spieler.leben + dt * 14);
  $("blut").style.opacity = Math.max(0, (1 - spieler.leben / 100) * 1.1).toFixed(2);

  bewegeFeinde(dt);
  bewegeGIs(dt);
  bewegeBeschuss(dt);
  bewegeGranaten(dt);
  bewegeArbeit(dt);
  bewegeTeilchen(dt);
  bewegeSpuren(dt);

  // Rauch aus Wracks und Bunker
  rauchZeit -= dt;
  if (rauchZeit <= 0) { rauchZeit = 0.25; for (const q of RAUCHQUELLEN) if (zufall() < 0.6 * q.staerke) teilchen(q.x + (zufall() - 0.5), q.y, q.z + (zufall() - 0.5), 0x2e2d2a, 1.6 * q.staerke, 7, 0.8, 1.2, -0.3, 4, 0.5); }

  // Schatten folgen dem Spieler
  sonne.target.position.set(Math.round(spieler.x / 2) * 2, 0, Math.round(spieler.z / 2) * 2);
  sonne.position.copy(sonne.target.position).addScaledVector(sonnenRichtung, 250);

  pruefeZiele();
  const a = aktionHier();
  $("hinweis").hidden = !a || !!STERBEN; if (a) $("hinweis").textContent = "E: " + a.text;
  $("kompass").textContent = spieler.leben < 60 && !STERBEN ? "Du bist verwundet – such Deckung!" : "";
  if (meldungZeit > 0) { meldungZeit -= dt; if (meldungZeit <= 0) $("meldung").style.opacity = 0; }
}

function schleife(t) {
  const dt = Math.max(0, Math.min(0.05, (t - letzteZeit) / 1000)); letzteZeit = t;
  if (!pausiert) schritt(dt);
  else if (offenesPanel === "start") { laufzeit += dt; wasserZeit.value = laufzeit; bewegeBoot(0); bewegeRegen(dt); camera.position.set(60 + Math.sin(laufzeit * 0.05) * 30, 9, 150); camera.lookAt(0, 6, -60); bewegeTeilchen(dt); }
  renderer.render(scene, camera);
  if (!(TEST && param.has("standbild"))) requestAnimationFrame(schleife);
}

zeigeZiel(); zeigeMunition();
scene.traverse(o => { if (o.isMesh && !o.material.transparent) { o.castShadow = o.castShadow || false; o.receiveShadow = true; } });
