
// ===================== Tageszeit und Wetter =====================

// Licht je Tageszeit; die Richtung ist die, aus der die Sonne scheint
const ZEITEN = {
  frueh: {name: "früh", uhr: 6.5, himmel: 0x8e99a1, oben: 0xc9d3dc, unten: 0x57503f, hemi: 1.35, sonne: 0xfff0dc, staerke: 1.5, richtung: [-120, 160, 140]},
  mittag: {name: "mittags", uhr: 12.5, himmel: 0xa6b6c2, oben: 0xdde6ee, unten: 0x5f5846, hemi: 1.5, sonne: 0xfff8ec, staerke: 1.9, richtung: [-30, 280, 60]},
  nachmittag: {name: "nachmittags", uhr: 16, himmel: 0x9eacb6, oben: 0xd2dce4, unten: 0x5a5341, hemi: 1.45, sonne: 0xfff0d8, staerke: 1.7, richtung: [150, 170, 50]},
  abend: {name: "abends", uhr: 20.5, himmel: 0xb79d84, oben: 0xe3c7a6, unten: 0x4a3f30, hemi: 1.05, sonne: 0xffae6e, staerke: 1.3, richtung: [230, 55, -40]}
};
// Wetter: Nebelweite, Sonne, Grauschleier, Regen und wie weit die Verteidiger sehen
// Nach „Omaha Beachhead“ (US Army, 1945): Sicht rund 10 Meilen, teils bedeckt, starker Nordwestwind; Dunst und Rauch
// von Grasbränden verdeckten die Steilküste bis gegen 7:30 Uhr. Die Verteidiger schossen auf eingeschossene Linien –
// Dunst trifft sie deshalb weniger als die Angreifer; Rauch dagegen verdeckt in beide Richtungen.
// wind: 1 = kräftiger Nordwest (Stärke 4–5, wie am 6. Juni), kleiner = schwächer; treibt Rauch und Regen.
// Dunst und Nebel halten sich nur bei schwachem Wind.
const WETTER = {
  morgen: {name: "teils bedeckt, früh dunstig, kräftiger Nordwestwind", nah: 45, fern: 420, sonne: 0.85, grau: 0.12, regen: false, sicht: 1, wind: 1},
  bedeckt: {name: "bedeckt, gute Sicht", nah: 70, fern: 560, sonne: 1, grau: 0, regen: false, sicht: 1, wind: 1},
  dunst: {name: "Dunst über dem Wasser", nah: 14, fern: 170, sonne: 0.6, grau: 0.3, regen: false, sicht: 0.85, wind: 0.3},
  klar: {name: "aufgeklart", nah: 120, fern: 900, sonne: 1.2, grau: -0.12, regen: false, sicht: 1.05, wind: 0.6},
  schauer: {name: "Regenschauer", nah: 60, fern: 500, sonne: 0.8, grau: 0.14, regen: false, sicht: 0.95, schauer: true, wind: 1.2},
  regen: {name: "Regen", nah: 25, fern: 280, sonne: 0.45, grau: 0.35, regen: true, sicht: 0.7, wind: 1},
  nebel: {name: "Nebel", nah: 4, fern: 95, sonne: 0.3, grau: 0.45, regen: false, sicht: 0.38, wind: 0.2}
};
// Wie es war: am 6. Juni früh bedeckt und windig mit rauer See, nachmittags weiter bedeckt;
// Mitte Juni im Bocage schönes Wetter bis zum großen Sturm ab dem 19. Juni
const HISTORISCH = [{zeit: "frueh", wetter: "morgen", uhr: 7}, {zeit: "nachmittag", wetter: "bedeckt", uhr: 15.5}, {zeit: "abend", wetter: "klar", uhr: 20.5}];
// Szenarien zur Auswahl: Lagen, die es an diesem Tag wirklich gab – gewählt gelten sie für das ganze Spiel
const SZENARIEN = ["bedeckt", "dunst", "schauer"];
const umgebung = {zeitWahl: "historisch", wetterWahl: "historisch", zeit: "frueh", wetter: "bedeckt", sicht: 1, uhr: 6.67, drinnen: false};
const levelJetzt = () => Math.max(0, LEVEL.indexOf(levelVon(+param.get("abschnitt") || 0)));

/// Licht, Himmel, Nebel und Regen setzen
function setzeUmgebung(zeitWahl, wetterWahl) {
  const hist = HISTORISCH[levelJetzt()];
  // Jedes Level hat seine historische Tageszeit; beim Wetter gibt es nur „wie es war“ oder „Zufall“ (einzelne Wetter nur für Tests)
  zeitWahl = "historisch";
  if (wetterWahl !== "zufall" && !SZENARIEN.includes(wetterWahl) && !(TEST && WETTER[wetterWahl])) wetterWahl = "historisch";
  const zufallsWetter = () => SZENARIEN[Math.floor(Math.random() * SZENARIEN.length)];
  const zk = zeitWahl === "historisch" ? hist.zeit : zeitWahl, wk = wetterWahl === "historisch" ? hist.wetter : wetterWahl === "zufall" ? zufallsWetter() : wetterWahl;
  const Z = ZEITEN[zk], Wt = WETTER[wk];
  Object.assign(umgebung, {zeitWahl, wetterWahl, zeit: zk, wetter: wk, sicht: Wt.sicht, wind: Wt.wind, uhr: zeitWahl === "historisch" ? hist.uhr : Z.uhr});

  // Himmel und Nebel: bei Regen und Nebel grauer, bei klarem Wetter etwas kräftiger
  const himmel = new THREE.Color(Z.himmel);
  if (Wt.grau > 0) himmel.lerp(new THREE.Color(0x868b90), Wt.grau); else himmel.offsetHSL(0, 0.06, -Wt.grau * 0.25);
  scene.background.copy(himmel); scene.fog.color.copy(himmel); scene.fog.near = Wt.nah; scene.fog.far = Wt.fern;

  // Licht
  himmelLicht.color.set(Z.oben); himmelLicht.groundColor.set(Z.unten); himmelLicht.intensity = Z.hemi * (0.75 + 0.25 * Wt.sonne);
  sonne.color.set(Z.sonne); sonne.intensity = Z.staerke * Wt.sonne;
  sonnenRichtung.set(...Z.richtung).normalize();
  umgebung.basis = {himmel: scene.background.clone(), hemi: himmelLicht.intensity, sonne: sonne.intensity};
  umgebung.schauer = Wt.schauer ? {an: false, s: 0, rest: 20 + Math.random() * 40} : null;
  regenAn(regnetEs(), regenStaerke());
  // Grasbrände am Hang: vom Beschuss am Morgen, deshalb immer im ersten Level, gleich welches Wetter
  baueRauch(levelJetzt() === 0 ? "abklingend" : "aus");

  // Auswahlfelder nachziehen
  for (const s of document.querySelectorAll("[data-wetter]")) s.value = wetterWahl;
}

// Regen: Linien, die um die Kamera herum fallen; drinnen (Haus, Bunker) nicht
let regen = null, regenTon = null;
const REGEN_ANZAHL = 2200;
function baueRegen() {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(REGEN_ANZAHL * 6), 3));
  regen = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({color: 0xb4bec6, transparent: true, opacity: 0.42, depthWrite: false}));
  regen.frustumCulled = false; regen.visible = false; scene.add(regen);
  regen.userData.tropfen = Array.from({length: REGEN_ANZAHL}, () => [(Math.random() - 0.5) * 50, Math.random() * 26 - 6, (Math.random() - 0.5) * 50]);
}
// Regnet es gerade? Beim Szenario „Regenschauer“ nur während eines Schauers, mit an- und abschwellender Stärke
const regnetEs = () => WETTER[umgebung.wetter].regen || !!(umgebung.schauer && umgebung.schauer.s > 0.02);
const regenStaerke = () => umgebung.schauer ? umgebung.schauer.s : 1;
function regenAn(an, staerke = 1) {
  if (!regen) baueRegen();
  regen.userData.an = an;
  regen.visible = an && !umgebung.drinnen;
  regen.material.opacity = 0.42 * staerke;
  if (regenTon) regenTon.gain.value = an ? (umgebung.drinnen ? 0.03 : 0.07) * staerke : 0;
}
function bewegeRegen(dt) {
  if (!regen || !regen.visible) return;
  const p = regen.geometry.attributes.position.array, c = camera.position, w = umgebung.wind ?? 1, sx = 0.05 + 0.4 * w;
  regen.userData.tropfen.forEach((d, i) => {
    d[1] -= 17 * dt; d[0] += (1 + 5 * w) * dt; d[2] -= 2.5 * w * dt;
    if (d[1] < -6) { d[1] += 26; d[0] = (Math.random() - 0.5) * 50; d[2] = (Math.random() - 0.5) * 50; }
    if (d[0] > 25) d[0] -= 50;
    if (d[2] < -25) d[2] += 50;
    const x = c.x + d[0], y = c.y + d[1], z = c.z + d[2], j = i * 6;
    p[j] = x; p[j + 1] = y; p[j + 2] = z; p[j + 3] = x - sx; p[j + 4] = y + 0.75; p[j + 5] = z + sx * 0.5;
  });
  regen.geometry.attributes.position.needsUpdate = true;
}
// Rauschen des Regens, leiser drinnen
function starteRegenTon() {
  const a = ton(); if (!a || regenTon) return;
  const n = a.sampleRate * 2, puffer = a.createBuffer(1, n, a.sampleRate), d = puffer.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const q = a.createBufferSource(), f = a.createBiquadFilter(), v = a.createGain();
  q.buffer = puffer; q.loop = true; f.type = "bandpass"; f.frequency.value = 2600; f.Q.value = 0.4; v.gain.value = 0;
  q.connect(f); f.connect(v); v.connect(a.destination); q.start();
  regenTon = v;
  regenAn(regnetEs(), regenStaerke());
}

// ===================== Feuer ist gefährlich =====================

// Halbmesser eines Brandes: so weit reichen die Flammenzungen
const brandRadius = (f) => 0.5 + 1.2 * f.staerke;
let imFeuerZeit = 0, feuerGemeldet = false;
function bewegeFeuerGefahr(dt) {
  if (!FEUER.length) { imFeuerZeit = 0; return; }

  // Du: wer im Feuer steht, verbrennt – im Realismus-Modus schon nach Sekunden
  const drin = !spieler.imBoot && FEUER.some(f => Math.hypot(f.x - spieler.x, f.z - spieler.z) < brandRadius(f) && Math.abs(spieler.fuss - f.y) < 1.6);
  if (drin) {
    if (!feuerGemeldet) { feuerGemeldet = true; melde("Feuer! Raus da!", 1.5); }
    imFeuerZeit += dt;
    if (imFeuerZeit > 0.7) { imFeuerZeit = 0; schaden(REAL ? 50 : 14, "Du bist ins Feuer geraten."); }
  } else { imFeuerZeit = Math.max(0, imFeuerZeit - dt); feuerGemeldet = false; }

  // Kameraden und Gegner: wer mitten in den Flammen steckt, verbrennt; wer am Rand ist, weicht aus
  for (const f of FEUER) {
    const r = brandRadius(f);

    for (const gi of GIS) {
      if (gi.zustand === "gefallen" || gi.zustand === "boot" || !gi.g.visible) continue;
      const dx = gi.x - f.x, dz = gi.z - f.z, d = Math.hypot(dx, dz) || 0.01;
      if (d > r + 0.8 || Math.abs(gi.g.position.y - f.y) > 1.6) continue;
      if (d < r * 0.6) { toeteGI(gi, "feuer"); continue; }
      gi.x = f.x + dx / d * (r + 0.8); gi.z = f.z + dz / d * (r + 0.8);
    }

    for (const e of FEINDE) {
      if (!e.lebt) continue;
      const p = e.g.position, dx = p.x - f.x, dz = p.z - f.z, d = Math.hypot(dx, dz) || 0.01;
      if (d > r + 0.8 || Math.abs(p.y - f.y) > 1.6) continue;
      if (d < r * 0.6) { toete(e, "feuer"); continue; }
      p.x = f.x + dx / d * (r + 0.8); p.z = f.z + dz / d * (r + 0.8);
    }
  }
}
// Plastikhülle am eigenen Gewehr: nur auf der Fahrt im ersten Level, am Strand reißt du sie ab
let huelleGemeldet = false;
function pruefeHuelle() {
  if (!spielerHuelle || !spielerHuelle.visible) return;
  if (levelJetzt() !== 0) { spielerHuelle.visible = false; return; }
  if (!spieler.imBoot && !spieler.anBord && !spieler.amNetz && spieler.z < 30) {
    spielerHuelle.visible = false;
    if (!huelleGemeldet) { huelleGemeldet = true; melde("Du reißt die Plastikhülle vom Gewehr.", 2); }
  }
}

// ===================== Rauch der Grasbrände =====================

// Schwaden ziehen mit dem Nordwestwind landeinwärts und nach Osten. Wer im Rauch steht oder dahinter, wird nicht gesehen.
// Am Morgen dicht, mit der Zeit lichter; kräftiger Wind reißt ihn schneller auf, bei schwachem hängt er länger.
const RAUCHWOLKEN = [], RAUCH_GEBIET = [{x0: -110, x1: 120, z0: -118, z1: -70}, {x0: -110, x1: 120, z0: -205, z1: -158}, {x0: -40, x1: 45, z0: -420, z1: -240}];
let rauchTex = null;
function baueRauch(modus) {
  for (const w of RAUCHWOLKEN) scene.remove(w.s);
  RAUCHWOLKEN.length = 0; umgebung.rauch = modus;
  if (modus === "aus") return;
  if (!rauchTex) {
    const cv = document.createElement("canvas"); cv.width = cv.height = 128;
    const g = cv.getContext("2d"), v = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    v.addColorStop(0, "rgba(255,255,255,0.9)"); v.addColorStop(0.5, "rgba(255,255,255,0.45)"); v.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = v; g.fillRect(0, 0, 128, 128); rauchTex = new THREE.CanvasTexture(cv);
  }
  const G = RAUCH_GEBIET[levelJetzt()], n = modus === "stark" ? 36 : 28;
  for (let i = 0; i < n; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({map: rauchTex, color: 0xa3a197, transparent: true, depthWrite: false, opacity: 0.5})), r = 8 + Math.random() * 7;
    s.scale.set(r * 2.6, r * 1.7, 1); scene.add(s);
    RAUCHWOLKEN.push({s, r, x: G.x0 + Math.random() * (G.x1 - G.x0), z: G.z0 + Math.random() * (G.z1 - G.z0), hub: 0.3 + Math.random() * 2.2});
  }
}
function rauchStaerke() {
  if (umgebung.rauch === "stark") return 1;
  if (umgebung.rauch !== "abklingend") return 0;
  const seit = rampeUnten ? Math.max(0, bootZeit - FAHRT) : 0;
  return Math.max(0.25, 1 - seit / (600 / (0.4 + 0.6 * (umgebung.wind ?? 1))));
}
function bewegeRauch(dt) {
  if (!RAUCHWOLKEN.length) return;
  const st = rauchStaerke(), G = RAUCH_GEBIET[levelJetzt()];
  for (const w of RAUCHWOLKEN) {
    const wind = umgebung.wind ?? 1; w.x += 0.7 * wind * dt; w.z -= 0.35 * wind * dt;
    if (w.x > G.x1) w.x = G.x0;
    if (w.z < G.z0) w.z = G.z1;
    w.s.position.set(w.x, hoehe(w.x, w.z) + w.hub + w.r * 0.3, w.z);
    w.s.material.opacity = 0.85 * st;
  }
}
// Liegt Rauch zwischen a und b? Dann sieht keiner den anderen
function rauchVerdeckt(ax, ay, az, bx, by, bz) {
  const st = rauchStaerke();
  if (st < 0.3) return false;
  const dx = bx - ax, dy = by - ay, dz = bz - az, l2 = dx * dx + dy * dy + dz * dz || 1;
  for (const w of RAUCHWOLKEN) {
    const p = w.s.position, k = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.y - ay) * dy + (p.z - az) * dz) / l2));
    if (Math.hypot(p.x - ax - dx * k, p.y - ay - dy * k, p.z - az - dz * k) < w.r * 0.75 * st) return true;
  }
  return false;
}

// ===================== Ein Fotograf am Strand =====================

// Ohne Namen: ein Mann der ersten Welle ohne Gewehr, mit der Kamera vor dem Gesicht, kauert hinter einem Igel.
// Nach gut anderthalb Minuten läuft er geduckt zurück ins Wasser zu einem Landungsschiff – mit den Filmen.
const FOTOGRAF = (() => {
  if (levelJetzt() !== 0 || (+param.get("abschnitt") || 0) > 2) return null;
  const ig = IGEL.filter(p => Math.abs(p.z - 18) < 4 && p.x > 10 && p.x < 26).sort((a, b) => a.x - b.x)[0];
  if (!ig) return null;
  const g = soldat("gi"); scene.add(g); g.userData.waffe.visible = false;
  const kamera = new THREE.Group(), schwarz = new THREE.MeshLambertMaterial({color: 0x141414}), chrom = new THREE.MeshLambertMaterial({color: 0x9a9a96});
  { const k = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.085, 0.05), schwarz); kamera.add(k);
    const o = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.06, 10), chrom); o.rotation.x = Math.PI / 2; o.position.z = 0.05; kamera.add(o); }
  kamera.position.set(0, 1.58, 0.2); g.userData.koerper.add(kamera);
  const x = ig.x + 0.5, z = ig.z + 1.3;
  g.position.set(x, hoehe(x, z), z); g.rotation.y = Math.PI;
  return {g, x, z, klick: 2, zurueck: false, weg: false, gemeldet: false};
})();
function bewegeFotograf(dt) {
  const F = FOTOGRAF;
  if (!F || F.weg) return;
  const g = F.g, u = g.userData, d = Math.hypot(spieler.x - F.x, spieler.z - F.z);

  // Zurück zum Wasser, wenn die Filme voll sind
  if (!F.zurueck && rampeUnten && (bootZeit > FAHRT + 95 || spieler.z < -50)) F.zurueck = true;
  if (F.zurueck) {
    F.z += 3.4 * dt; F.x += Math.sin(laufzeit * 1.3) * 0.6 * dt;
    g.position.set(F.x, Math.max(hoehe(F.x, F.z), PEGEL - 1.4), F.z); g.rotation.y = 0;
    bewegeSoldat(g, laufzeit * 8, 3.4, "sprung");
    if (F.z > 58) { F.weg = true; g.visible = false; }
    return;
  }

  // Kauern, Kamera vor dem Gesicht, langsam über den Strand schwenken
  bewegeSoldat(g, 0, 0, "zielen");
  u.beine[0].huefte.rotation.x = -1.2; u.beine[1].huefte.rotation.x = -0.3; u.beine[0].knie.rotation.x = 1.9; u.beine[1].knie.rotation.x = 1.5; u.koerper.position.y = -0.5;
  g.rotation.y = Math.PI + Math.sin(laufzeit * 0.25) * 0.5;

  // Auslösen: man hört den Verschluss, wenn man nah genug ist
  F.klick -= dt;
  if (F.klick <= 0) { F.klick = 2 + zufall() * 4; if (d < 9) rauschen(0.03, "highpass", 4500, 0.18, 9); }
  if (!F.gemeldet && d < 7 && rampeUnten) { F.gemeldet = true; melde("Hinter dem Igel kauert ein Mann ohne Gewehr. Er fotografiert.", 3.5); }
}

let ersteLandung = null;
// Jedes Bild: drinnen oder draußen, Regen bewegen, Uhrzeit
function bewegeUmgebung(dt) {
  const x = spieler.x, z = spieler.z, y = auge();
  const drinnen = HAEUSER.some(H => x > H.x0 && x < H.x1 && z > H.z0 && z < H.z1 && y < H.oben + 0.5) || BUNKER_LISTE.some(B => B.innen && x > B.innen.x0 - 1.5 && x < B.innen.x1 + 1.5 && z > B.innen.z0 - 2 && z < B.innen.z1 + 2 && y < B.innen.y1 + 1);
  if (drinnen !== umgebung.drinnen) { umgebung.drinnen = drinnen; regenAn(regnetEs(), regenStaerke()); }

  // Regenschauer: 35–80 s Schauer, dann 60–150 s trocken; in 8 s schwillt er an und ab,
  // dabei rückt der Nebel heran und alle sehen schlechter (wie bei Dauerregen)
  const S = umgebung.schauer;
  if (S) {
    S.rest -= dt;
    if (S.rest <= 0) { S.an = !S.an; S.rest = S.an ? 35 + Math.random() * 45 : 60 + Math.random() * 90; }
    const vorher = S.s;
    S.s = Math.max(0, Math.min(1, S.s + (S.an ? dt : -dt) / 8));

    if (S.s !== vorher) {
      const W0 = WETTER.schauer, R = WETTER.regen;
      scene.fog.near = W0.nah + (R.nah - W0.nah) * S.s; scene.fog.far = W0.fern + (R.fern - W0.fern) * S.s;
      umgebung.sicht = W0.sicht + (R.sicht - W0.sicht) * S.s;
      regenAn(regnetEs(), S.s);
    }
  }
  bewegeRegen(dt);
  bewegeRauch(dt);
  bewegeFeuerGefahr(dt);
  pruefeHuelle();

  // Flut: gelandet wurde auf steigendem Wasser (Niedrigwasser gegen 5:30, Hochwasser gegen 11:30, Tidenhub rund 5,5 m).
  // Wie bei der Fahrt ist eine Spielminute eine Stunde: ab 7 Uhr steigt das Wasser nach der Gezeitenkurve, am schnellsten
  // um halb neun, und steht nach viereinhalb Minuten (11:30) am Fuß des Kiesdamms.
  const tide = (uhr) => (1 - Math.cos(Math.PI * Math.min(1, (uhr - 5.5) / 6))) / 2;
  // Am Nachmittag (Level 2, ab 15:30) läuft die Ebbe: Hochwasser 11:30, Niedrigwasser gegen 17:45. Im Bocage (Level 3) kein Meer in Sicht.
  const ebbe = (uhr) => (1 + Math.cos(Math.PI * Math.min(1, (uhr - 11.5) / 6.25))) / 2, ueberLandung = (h) => 0.8 * (h - tide(7)) / (1 - tide(7));
  if (rampeUnten && ersteLandung === null) ersteLandung = laufzeit - Math.max(0, bootZeit - FAHRT);
  const seitLandung = ersteLandung === null ? 0 : Math.max(bootZeit - FAHRT, laufzeit - ersteLandung, 0);
  const flut = levelJetzt() === 0 ? (ersteLandung !== null ? ueberLandung(tide(7 + seitLandung / 60)) : 0)
    : levelJetzt() === 1 ? ueberLandung(ebbe(15.5 + (statistik.start ? Math.max(0, laufzeit - statistik.start) / 60 : 0))) : 0;
  if (Math.abs(flut - PEGEL) > 0.002) { PEGEL = flut; if (wasserFlaeche) wasserFlaeche.position.y = 0.05 + PEGEL; }
  wasserPegel.value = PEGEL;
  bewegeFotograf(dt);

  // Gefallene Kameraden vermerken: im nächsten Level stehen sie nicht wieder auf
  for (const gi of GIS) if (gi.zustand === "gefallen" && gi.name && !gi.uebernommen && !gi.abwesend && !gi.vermerkt) { gi.vermerkt = true; vermerkeGefallen(gi.name); }

  // Der Oberst am Kiesdamm treibt die Männer vom Strand
  if (OBERST && !OBERST.rief && OBERST.zustand !== "gefallen" && !spieler.imBoot && Math.hypot(OBERST.x - spieler.x, OBERST.z - spieler.z) < 14) {
    OBERST.rief = true;
    ruf(["Anybody who stays on this beach is a dead man! Get off the beach – move, move!"], Math.hypot(OBERST.x - spieler.x, OBERST.z - spieler.z));
    melde("Col. Whitcomb: „Wer an diesem Strand liegen bleibt, ist ein toter Mann! Runter vom Strand – los, los!“", 6);
  }
  bewegeSchiff(dt);
  const grauen = morgengrauen();
  const t = grauen !== null ? grauen : umgebung.uhr + Math.max(0, laufzeit - statistik.start) / 3600, h = Math.floor(t) % 24, m = Math.floor((t % 1) * 60);
  // Die Uhr zeigt nur auf der Fahrt, wie die drei Stunden vergehen; mit „Noch eine Minute!“ verschwindet sie
  const zeigeUhr = levelJetzt() === 0 && (spieler.anBord || spieler.amNetz || (spieler.imBoot && !rampeUnten && bootZeit < FAHRT - 60));
  $("uhr").style.transition = "opacity 1.5s"; $("uhr").style.opacity = zeigeUhr ? 1 : 0;
  if (zeigeUhr) $("uhr").textContent = `${h}:${String(m).padStart(2, "0")} Uhr`;
}

// Auswahl in Start- und Pausenfeld; die Adresse merkt sich die Wahl für den nächsten Abschnitt
function merkeInAdresse(name, wert) {
  const url = new URL(location.href);
  if (wert && wert !== "historisch") url.searchParams.set(name, wert); else url.searchParams.delete(name);
  try { history.replaceState(null, "", url.toString()); } catch (e) {}
}
for (const s of document.querySelectorAll("[data-wetter]")) {
  s.innerHTML = `<option value="historisch">wie es war</option><option value="zufall">Zufall</option>` + SZENARIEN.map(k => `<option value="${k}">${WETTER[k].name}</option>`).join("");
  s.onchange = () => { setzeUmgebung(umgebung.zeitWahl, s.value); merkeInAdresse("wetter", s.value); };
}

// ===================== MG 42 übernehmen =====================

const mg42 = new THREE.Group();
{
  const metall = new THREE.MeshLambertMaterial({color: 0x222425}), holz = new THREE.MeshLambertMaterial({color: 0x3a2a1c}), messing = new THREE.MeshLambertMaterial({color: 0x9a7a3a});
  const teil = (bx, by, bz, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(bx, by, bz), m); b.position.set(x, y, z); mg42.add(b); return b; };
  const mantel = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 10), metall); mantel.rotation.x = Math.PI / 2; mantel.position.set(0, 0.02, -0.55); mg42.add(mantel);
  const lauf = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 8), metall); lauf.rotation.x = Math.PI / 2; lauf.position.set(0, 0.02, -0.86); mg42.add(lauf);
  teil(0.07, 0.09, 0.4, 0, 0.0, -0.12, metall);
  teil(0.05, 0.09, 0.24, 0, -0.02, 0.2, holz);
  teil(0.035, 0.1, 0.04, 0, -0.08, 0.02, holz);
  teil(0.03, 0.035, 0.24, -0.06, -0.025, -0.13, messing);
  for (const s of [-1, 1]) { const bein = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 6), metall); bein.position.set(s * 0.06, -0.12, -0.7); bein.rotation.z = s * 0.35; mg42.add(bein); }
  mg42.position.set(0.12, -0.2, -0.5); mg42.visible = false; camera.add(mg42);
}
WAFFEN.mg42 = {modell: mg42, magazin: 50, pause: 0.055, nachladeZeit: 4.5, streuZiel: 0.006, huefteStreu: 0.012, fov: 52, rueckstoss: 0.0045, kurz: "MG 42", anschlag: new THREE.Vector3(0, -0.15, -0.5), huefte: new THREE.Vector3(0.12, -0.2, -0.5)};
ablage.mg42 = {schuss: 50, reserve: 250};
const mgLauf = {hitze: 0, ueberhitzt: false, zaehler: 0};

// Stellungen mit MG; übernehmen kann man sie, wenn dort keiner der Verteidiger mehr lebt
const STAND_MGS = [
  {name: "MG-Nest in der Rinne", x: MGNEST.x, z: MGNEST.z},
  {name: "Ringstand", x: RINGSTAENDE.mg.x, z: RINGSTAENDE.mg.z},
  {name: "Laufgraben", x: -20, z: GRABEN_Z + 1}
].map(m => ({...m, schuss: 50, reserve: 250}));
const mgFrei = (m) => !FEINDE.some(f => f.lebt && !f.versteckt && Math.hypot(f.g.position.x - m.x, f.g.position.z - m.z) < 3.5);
let mgVorher = "garand";
function nimmMG(m) {
  if (nachladen > 0) return;
  ablage[waffe].schuss = vorrat.schuss; ablage[waffe].reserve = vorrat.reserve; W().modell.visible = false;
  mgVorher = waffe; waffe = "mg42"; spieler.amMG = m;
  vorrat.schuss = m.schuss; vorrat.reserve = m.reserve;
  mg42.visible = true; mg42.add(muendung); muendung.position.set(0, 0.02, -0.95);
  spieler.x = m.x; spieler.z = m.z; schussPause = 0.3; klick(); zeigeMunition();
  melde("MG 42 übernommen – Maustaste halten, R neuer Gurt, E verlassen. Kurze Feuerstöße, sonst glüht der Lauf!", 4.5);
}
function verlasseMG() {
  const m = spieler.amMG; if (!m) return;
  m.schuss = vorrat.schuss; m.reserve = vorrat.reserve;
  mg42.visible = false; waffe = mgVorher; vorrat.schuss = ablage[waffe].schuss; vorrat.reserve = ablage[waffe].reserve;
  W().modell.visible = true; W().modell.add(muendung); muendung.position.set(0, 0.03, -0.9);
  spieler.amMG = null; nachladen = 0; feuerHalten = false;
  spieler.x += Math.sin(spieler.yaw) * 0.9; spieler.z += Math.cos(spieler.yaw) * 0.9;
  zeigeMunition();
}

// Wer mit dem Scharfschützengewehr fällt oder abgelöst wird, lässt es liegen – der nächste kann es aufnehmen
function legeSpringfieldAb(x, z) {
  const m = springfield.clone(); m.visible = true;
  m.rotation.set(0, 0.6, Math.PI / 2); m.position.set(x, hoehe(x, z) + 0.06, z); m.scale.setScalar(1.6); scene.add(m);
  AUFNAHMEN.push({art: "springfield", x, z, m});
}

// ===================== Vordermann an der Rampenklappe =====================

// Der Mann ganz vorn im Boot öffnet auf Zuruf die Klappe und ruft, was er sieht; kurz vor dem Strand ist das gefährlich
const vordermann = () => GIS.filter(g => g.zustand === "boot").sort((a, b) => (a.lz + Math.abs(a.lx) * 0.5) - (b.lz + Math.abs(b.lx) * 0.5))[0];
const VORDERMANN_RUFE = [
  ["Nothing but water and smoke!", "„Nur Wasser und Rauch!“"],
  ["I can see the bluffs!", "„Ich sehe die Steilküste!“"],
  ["Obstacles everywhere – stakes and hedgehogs!", "„Überall Hindernisse – Pfähle und Igel!“"],
  ["Boats burning on the beach!", "„Am Strand brennen Boote!“"],
  ["Machine gun on the left – they're waiting for us!", "„MG links – die warten auf uns!“"]
];
// Auf See schaut er von sich aus zweimal hinaus; unter Beschuss macht er die Klappe nach ein paar Sekunden wieder zu
function steuereKlappe(dt) {
  const v = vordermann(); BOOT.vorne = v; if (!v) return;
  const kurz = v.name ? v.name.replace(/^\S+ /, "") : "Der Vordermann", beschuss = bootZeit > FAHRT - 40;
  for (const t of [FAHRT * 0.45, FAHRT - 75]) if (bootZeit > t && bootZeit - dt <= t && !BOOT.klappeOffen) { BOOT.klappeOffen = true; BOOT.klappeZu = 9; BOOT.meldeZeit = 1.5; klick(); melde(kurz + " öffnet die Klappe und schaut hinaus.", 2.5); }
  if (BOOT.klappeOffen && beschuss && !(BOOT.klappeZu > 0)) BOOT.klappeZu = 2.5 + zufall() * 1.5;
  if (BOOT.klappeOffen && BOOT.klappeZu > 0) {
    BOOT.klappeZu -= dt;
    if (BOOT.klappeZu <= 0) {
      BOOT.klappeOffen = false; klick();
      if (beschuss) { ruf(["Closing it, they are already shooting!"], 2); melde(kurz + ": „Klappe zu – die schießen schon!“", 2.5); } else melde(kurz + " macht die Klappe wieder zu.", 2);
    }
  }
}
function schauVordermann(dt) {
  const v = vordermann(); if (!v) { BOOT.klappeOffen = false; return; }
  BOOT.meldeZeit = (BOOT.meldeZeit || 0) - dt;
  if (BOOT.meldeZeit <= 0) {
    BOOT.meldeZeit = 6;
    const n = bootZeit < FAHRT * 0.5 ? 0 : bootZeit < FAHRT - 60 ? 1 : bootZeit < FAHRT - 35 ? 2 + (zufall() < 0.5 ? 1 : 0) : 4, [en, de] = VORDERMANN_RUFE[n];
    ruf([en], 3); melde(v.name ? v.name.replace(/^\S+ /, "") + ": " + de : de, 3.5);
  }
  // Querschläger durch das Fenster, selten und erst kurz vor dem Strand
  if (bootZeit > FAHRT - 45 && zufall() < dt * 0.03) {
    BOOT.klappeOffen = false; v.faellt = 0.05; v.zustand = "gefallen";
    BOOT.g.remove(v.g); scene.add(v.g); v.g.position.set(BOOT.g.position.x + v.lx, BOOT.g.position.y, BOOT.g.position.z + v.lz); v.x = v.g.position.x; v.z = v.g.position.z;
    melde("Ein Querschläger durch das Fenster – der Vordermann ist getroffen!", 3);
  }
}

// ===================== Stielhandgranate 24 =====================

const stielGeo = (() => { const kopf = new THREE.CylinderGeometry(0.035, 0.035, 0.1, 10); kopf.translate(0, 0.17, 0); const stiel = new THREE.CylinderGeometry(0.014, 0.014, 0.26, 6); return mergeGeometries([kopf, stiel]); })();
const stielMat = new THREE.MeshLambertMaterial({color: 0x5b5a4a});
function werfeStielgranate(f) {
  const g = f.g.position, ziel = new THREE.Vector3(spieler.x + (zufall() - 0.5) * 4, 0, spieler.z + (zufall() - 0.5) * 4);
  ziel.y = hoehe(ziel.x, ziel.z);
  const start = new THREE.Vector3(g.x, g.y + 1.8, g.z), weg = ziel.clone().sub(start), flug = 1.1 + weg.length() / 25;
  const v = new THREE.Vector3(weg.x / flug, (weg.y + 4.9 * flug * flug) / flug, weg.z / flug);
  const m = new THREE.Mesh(stielGeo, stielMat); m.position.copy(start); scene.add(m);
  GRANATEN.push({m, v, zuender: 4.5, typ: "stiel"});
  bewegeSoldat(f.g, 0, 0, "zielen");
  ruf(["Handgranate!", "Granate – hinlegen!"], Math.hypot(g.x - spieler.x, g.z - spieler.z), "de-DE");
  melde("Stielgranate! Weg oder hinwerfen!", 2);
}

// ===================== Fensterglas =====================

// Schnitt eines Strahls mit einem Kasten (Abstand oder null)
function strahlKasten(o, r, k) {
  let t0 = 0, t1 = 1e9;
  for (const [a, lo, hi] of [["x", k.x0, k.x1], ["y", k.y0, k.y1], ["z", k.z0, k.z1]]) {
    const d = r[a], p = o[a];
    if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) return null; continue; }
    let ta = (lo - p) / d, tb = (hi - p) / d;
    if (ta > tb) [ta, tb] = [tb, ta];
    t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
    if (t0 > t1) return null;
  }
  return t0;
}
function zerbrichGlas(k) {
  if (!k.aktiv) return;
  k.aktiv = false; k.mesh.visible = false;
  const cx = (k.x0 + k.x1) / 2, cy = (k.y0 + k.y1) / 2, cz = (k.z0 + k.z1) / 2;
  for (let i = 0; i < 10; i++) teilchen(cx + (zufall() - 0.5) * 0.8, cy + (zufall() - 0.5) * 0.9, cz + (zufall() - 0.5) * 0.8, 0xd8e6ea, 0.06 + zufall() * 0.06, 0.8, (zufall() - 0.5) * 3, -0.5 - zufall() * 2, (zufall() - 0.5) * 3, 0.1, 0.9);
  rauschen(0.5, "highpass", 5200, laut(cx, cz, 0.8), 5);
  rauschen(0.25, "bandpass", 3200, laut(cx, cz, 0.5), 7, 0.05);
}

// ===================== Fotos von Robert Capa =====================

// Capas Bilder: sechs der elf erhaltenen Aufnahmen vom Strand, dazu Einschiffung, Überfahrt und der Strand danach.
// Sie erscheinen wie ein Abzug an den Stellen, an denen sie entstanden sind. Eingebettet als Daten (siehe baue.js).
const CAPA_DATEN = {};
const CAPA = [
  {datei: "PAR35417_.jpg", titel: "Ins Boot", text: "Männer des 16. Infanterieregiments im Landungsboot an der Bordwand der USS Samuel Chase (PA 26); über das Netz klettern die nächsten herunter.", wann: () => !!spieler.amNetz},
  {datei: "par77856-teaser-story-big.jpg", titel: "Die Überfahrt", text: "An Bord auf dem Weg über den Kanal; vor der Küste fahren die Landungsschiffe der Flotte.", wann: () => spieler.anBord && laufzeit - statistik.start > 4},
  {datei: "capa_im_landungsboot.jpg", titel: "Im Landungsboot", text: "Dicht an dicht im Landungsboot, die Köpfe unter der Bordwand – drei Stunden Fahrt durch die raue See.", wann: () => spieler.imBoot && !rampeUnten && bootZeit > 50},
  {datei: "capa_durchs_wasser.jpg", titel: "Durchs Wasser", text: "Männer des 16. Infanterieregiments waten durch die Brandung auf Easy Red zu.", wann: () => draussen() && spieler.z > 40 && spieler.z < 70},
  {datei: "par121452-overlay.jpg", titel: "Hinter zwei Igeln", text: "Deckung hinter zwei Tschechenigeln im flachen Wasser, dahinter Landungsboote.", wann: () => draussen() && spieler.z > 25 && spieler.z < 37 && IGEL.some(p => Math.hypot(p.x - spieler.x, p.z - spieler.z) < 2.5)},
  {datei: "capa_gesicht_in_der_brandung.jpg", titel: "„The Face in the Surf“", text: "Ein Soldat kriecht durch die Brandung – das bekannteste der elf Bilder.", wann: () => draussen() && spieler.z < 30 && spieler.z > 0 && spieler.hocke > 0.5},
  {datei: "capa_hinter_den_sperren.jpg", titel: "Zwischen den Sperren", text: "Balken, Pfähle und Trümmer in der Brandung, dazwischen Männer in Deckung. Auch Capa lag eine Weile hinter einem Hindernis.", wann: () => draussen() && spieler.z < 24 && spieler.z > 2 && IGEL.some(p => Math.hypot(p.x - spieler.x, p.z - spieler.z) < 2.5)},
  {datei: "capa_vor_dem_hang.jpg", titel: "Vor dem Hang", text: "Im flachen Wasser vor dem Steilhang; am Strand stehen amerikanische Panzer.", wann: () => draussen() && spieler.z < 12 && spieler.z > -2 && Math.cos(spieler.yaw) > 0.6},
  {datei: "capa_ans_ufer.jpg", titel: "Ans Ufer", text: "„Amerikaner kriechen unter MG- und Artilleriefeuer an Land“ – so stand es unter dem Bild in „Life“ vom 19. Juni 1944.", wann: () => draussen() && spieler.z < -50},
  {datei: "par77902-teaser-story-big.jpg", titel: "Omaha Beach danach", text: "In den Tagen nach der Landung: Schiffe, Fahrzeuge und Sperrballone über dem Strand.", wann: () => false, nachSieg: true}
];
const draussen = () => !spieler.imBoot && !spieler.anBord && !spieler.amNetz;
const CAPA_SPEICHER = "dday-capa-gesehen";
const capaGesehen = new Set((() => { try { return JSON.parse(localStorage.getItem(CAPA_SPEICHER)) || []; } catch (e) { return []; } })());
const capaDiesmal = new Set();
let capaZeit = 0;
const capaPfad = (i) => CAPA_DATEN[CAPA[i].datei.replace(/.[^.]+$/, "")] || "bilder/capa/" + CAPA[i].datei;

// Prüft, ob der Spieler an einer Stelle steht, an der Capa fotografiert hat; zeigt das Bild wie einen Abzug
function pruefeCapa(dt) {
  if (capaZeit > 0) { capaZeit -= dt; if (capaZeit <= 0) $("capa").style.opacity = 0; return; }
  if (TEST || levelJetzt() !== 0 || sieg) return;
  for (let i = 0; i < CAPA.length; i++) {
    if (capaDiesmal.has(i) || !CAPA[i].wann()) continue;
    capaDiesmal.add(i); capaGesehen.add(i);
    try { localStorage.setItem(CAPA_SPEICHER, JSON.stringify([...capaGesehen])); } catch (e) {}
    $("capa").querySelector("img").src = capaPfad(i);
    $("capa").querySelector("div").innerHTML = `<b>${CAPA[i].titel}</b> – ${CAPA[i].text} <i>Foto: Robert Capa</i>`;
    $("capa").style.opacity = 1; capaZeit = 8;
    klick(); setTimeout(klick, 120);
    return;
  }
}
function zeigeFoto(figur, i) {
  if (i === null || i === undefined) { $(figur).hidden = true; return; }
  $(figur).hidden = false;
  $(figur).querySelector("img").src = capaPfad(i);
  $(figur).querySelector("figcaption").innerHTML = `<b>${CAPA[i].titel}.</b> ${CAPA[i].text} <i>Foto: Robert Capa.</i>`;
}

// Galerie: entdeckte Bilder klar, die anderen verschwommen
let galerieVorher = "start";
function oeffneGalerie() {
  galerieVorher = offenesPanel || "pause";
  $("galerieBilder").innerHTML = CAPA.map((c, i) => capaGesehen.has(i)
    ? `<figure><img src="${capaPfad(i)}" alt="${c.titel}"><figcaption><b>${c.titel}.</b> ${c.text}</figcaption></figure>`
    : `<figure class="zu"><img src="${capaPfad(i)}" alt=""><figcaption><b>Noch nicht entdeckt.</b> ${c.nachSieg ? "Das Bild gibt es nach dem ersten Level." : "Das Bild erscheint im ersten Level an der Stelle, an der Capa es aufgenommen hat."}</figcaption></figure>`).join("");
  oeffne("galerie");
}
for (const id of ["galerieStart", "galeriePause", "galerieSieg"]) $(id).onclick = oeffneGalerie;
$("galerieZu").onclick = () => oeffne(galerieVorher);
const capaKnopf = () => { for (const id of ["galerieStart", "galeriePause", "galerieSieg"]) $(id).textContent = `Capas Bilder (${capaGesehen.size}/${CAPA.length})`; };

// ===================== Levelvorspann und Hauptbildschirm =====================

const LEVELINFO = [
  {titel: "Omaha Beach", datum: "6. Juni 1944, gegen 7 Uhr – zweite Welle, Abschnitt Easy Red, Normandie", foto: 1, siegFoto: 9, knopf: "Rampe runter – los!"},
  {titel: "Gegenangriff", datum: "6. Juni 1944, am Nachmittag – oberhalb von Easy Red", foto: 7, siegFoto: 8, knopf: "In den Graben – los!",
    text: ["Das Widerstandsnest ist gefallen, doch der Brückenkopf ist an diesem Nachmittag nur wenige hundert Meter tief. Deutsche Reserven greifen über die Hecken an, um die Amerikaner zurück an den Strand zu werfen. Du liegst mit einem Dutzend Männern im eroberten Laufgraben.",
      "Dein Auftrag: Halte den Graben gegen drei Wellen. Im Graben und im Ringstand stehen noch die MG 42 der Verteidiger – geh hin und übernimm eines mit <kbd>E</kbd>. Schieß in kurzen Stößen, sonst glüht der Lauf. Die Höfe vor dem Graben stehen leer: Aus ihren oberen Fenstern siehst du weit über die Felder, aber dort bist du allein."]},
  {titel: "Bocage", datum: "Juni 1944, am Abend – im Heckenland hinter der Küste", foto: 6, siegFoto: 5, knopf: "Den Hohlweg hinauf – los!",
    text: ["Hinter der Küste beginnt der Bocage: kleine Felder, eingefasst von mannshohen Wallhecken, dazwischen tief eingeschnittene Hohlwege. Jede Hecke ist eine Stellung, jeder Hof eine kleine Festung.",
      "Dein Auftrag: Schalte den Panzer IV im Hohlweg mit der Bazooka aus – von der Seite oder von hinten – und nimm den Weiler. In den Häusern sitzen Schützen hinter den Fenstern. Du kannst hinein, die Treppe hinauf und von oben schießen; Scheiben zerspringen unter Beschuss."]}
];
// Abspann: rollt langsam von unten nach oben; Klick oder Esc beendet ihn
function zeigeAbspann() {
  const a = $("abspann"), r = a.querySelector(".rolle");
  a.hidden = false; a.classList.remove("laeuft"); void r.offsetWidth; a.classList.add("laeuft");
  const ende = () => { a.hidden = true; a.classList.remove("laeuft"); removeEventListener("keydown", taste); };
  const taste = (e) => { if (e.code === "Escape") ende(); };
  a.onclick = ende; r.onanimationend = () => setTimeout(() => { if (!a.hidden) ende(); }, 8000); addEventListener("keydown", taste);
}
// Startfeld je nach Level füllen, damit jedes Level seinen eigenen Vorspann hat
function fuelleStart() {
  const n = +param.get("abschnitt") || 0, L = LEVELINFO[levelJetzt()];
  $("startTitel").textContent = L.titel;
  $("startDatum").textContent = L.datum;
  if (L.text) $("startText").innerHTML = L.text.map(p => `<p>${p}</p>`).join("");
  $("los").textContent = L.knopf;
  zeigeFoto("startFoto", L.foto);
  capaKnopf();
}
function zeigeHauptbildschirm(bis, min, sek) {
  const lvl = bis >= 12 ? 2 : bis === 10 ? 1 : 0, naechstes = [9, 10, null][lvl], L = LEVELINFO[lvl];
  const texte = [
    `Der Bunker schweigt, das Widerstandsnest ist gefallen – der Weg durch die Rinne ins Hinterland ist frei. Zeit: ${min} min ${sek} s · Schüsse: ${statistik.schuesse} · Treffer: ${statistik.treffer} · Granaten: ${statistik.granaten} · gefallen und weitergemacht: ${statistik.gefallen}×. Am Abend des 6. Juni waren an Omaha Beach rund 34 000 Mann an Land – um einen Preis von etwa 2 400 Toten, Verwundeten und Vermissten.`,
    `Der Gegenangriff ist abgeschlagen, der Graben bleibt in amerikanischer Hand. Am Nachmittag des 6. Juni versuchten deutsche Reserven bei Colleville und Saint-Laurent, die Amerikaner wieder an den Strand zurückzudrängen – vergeblich, aber der Brückenkopf blieb bis zum Abend nur wenige hundert Meter tief. Zeit: ${min} min ${sek} s · Treffer: ${statistik.treffer}.`,
    `Der Panzer IV brennt im Hohlweg, der Weiler ist genommen. So ging es Hecke um Hecke weiter: Erst Ende Juli, mit dem Durchbruch bei Saint-Lô (Operation Cobra), kamen die Amerikaner aus dem Bocage heraus. Zeit: ${min} min ${sek} s · Treffer: ${statistik.treffer}.`
  ];
  $("siegTitel").textContent = ["Widerstandsnest genommen", "Stellung gehalten", "Der Weiler ist genommen"][lvl];
  $("siegText").textContent = texte[lvl] + (lvl === 0 && RETTUNG.gerettet ? ` Vor der Flut an den Kiesdamm gezogen: ${RETTUNG.gerettet} ${RETTUNG.gerettet === 1 ? "Verwundeter" : "Verwundete"}.` : "");
  zeigeFoto("siegFoto", L.siegFoto); capaGesehen.add(L.siegFoto); try { localStorage.setItem(CAPA_SPEICHER, JSON.stringify([...capaGesehen])); } catch (e) {}
  $("weiterLevel").hidden = naechstes === null;
  if (naechstes !== null) {
    const N = LEVELINFO[lvl + 1];
    $("weiterLevel").textContent = `Weiter: Level ${lvl + 2} · ${N.titel}`;
    $("weiterLevel").onclick = () => starteAbschnitt(naechstes);
    $("siegNaechstes").textContent = `Als Nächstes: ${N.titel} – ${N.datum}.`;
  } else $("siegNaechstes").textContent = "Damit hast du alle drei Level geschafft.";
  merkeFreigeschaltet(lvl + 1); sperreLevelKnoepfe();
  // Nach dem letzten Level: Abspann wie im Kino, danach wieder der Hauptbildschirm
  $("abspannKnopf").hidden = lvl !== 2; $("abspannKnopf").onclick = zeigeAbspann;
  if (lvl === 2 && !TEST) setTimeout(zeigeAbspann, 2500);
  if (naechstes !== null) speichereStand(naechstes); else loescheStand();
  capaKnopf();
  oeffne("sieg");
}

// ===================== Einstieg: vom Transporter übers Netz ins Landungsboot =====================

// Die USS Samuel Chase (APA 26) lag rund 18 km vor der Küste; die Männer kletterten an Netzen in die schaukelnden Boote
const SCHIFF = {x0: BOOT.x + 1.95, deck: 7.5, kletterer: []};
// Das Boot am Netz hebt und senkt sich mit den Wellen an der Bordwand
const schiffsDuenung = (t = laufzeit) => -0.35 + (wellenHoehe(BOOT.x, SCHIFF_Z, t) - 0.05) * 0.55;

// Ein Boot reitet die Wellen: Höhe aus dem Wasser unter der Mitte, Stampfen aus Bug und Heck, Rollen aus den Seiten;
// setzt der Bug in eine Welle ein, schlägt Gischt über den Bug
function reiteWellen(b, x, z, staerke, dt) {
  const t = laufzeit, mitte = wellenHoehe(x, z, t), bug = wellenHoehe(x, z - 4.5, t), heck = wellenHoehe(x, z + 4.5, t), links = wellenHoehe(x - 1.5, z, t), rechts = wellenHoehe(x + 1.5, z, t);
  const stampf = Math.atan2(bug - heck, 9) * staerke, roll = Math.atan2(rechts - links, 3) * staerke * 1.6;
  b.g.position.set(x, -0.35 + (mitte - 0.05) * staerke, z);
  b.g.rotation.set(stampf, 0, roll);
  const vorher = b.stampf || 0; b.stampf = stampf;
  if (dt > 0 && vorher > 0.05 && stampf - vorher < -0.004 && zufall() < 0.5) {
    for (let i = 0; i < 6; i++) teilchen(x + (zufall() - 0.5) * 2.6, b.g.position.y + 1.4, z - 5.2, 0xe4ecee, 0.35 + zufall() * 0.3, 0.9, (zufall() - 0.5) * 2, 2.5 + zufall() * 2, 3 + zufall() * 3, 1.4, 0.75);
    if (b === BOOT && spieler.imBoot && zufall() < 0.3) rauschen(0.5, "bandpass", 1200, 0.25, 3);
  }
}
{
  const z = SCHIFF_Z, x0 = SCHIFF.x0, D = SCHIFF.deck;
  const rumpf = new THREE.MeshLambertMaterial({color: 0x4b5157}), grau = new THREE.MeshLambertMaterial({color: 0x6d747a}), deckMat = weltMat(texHolz, 1.5, {color: 0x8a7a62});

  // Rumpf und Deck: ein großer Kasten, oben begehbar
  kasten(x0, x0 + 18, -7, D - 0.1, z - 60, z + 60, rumpf);
  kasten(x0 + 0.2, x0 + 17.8, D - 0.1, D, z - 59.8, z + 59.8, deckMat);
  kasten(x0 + 5, x0 + 14, D, D + 8, z + 12, z + 30, grau); kasten(x0 + 7, x0 + 12, D + 8, D + 11, z + 18, z + 26, grau);
  for (const mz of [z - 25, z + 40]) { const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 18, 8), grau); mast.position.set(x0 + 9, D + 9, mz); scene.add(mast); }
  for (const lz of [z - 40, z - 12, z + 48]) kasten(x0 + 1, x0 + 3.2, D + 0.6, D + 1.8, lz - 3.5, lz + 3.5, new THREE.MeshLambertMaterial({color: 0x56645c}), {kollision: false});

  // Kennung PA 26 an der Bordwand
  const schrift = leinwand(512, 160, (g) => { g.fillStyle = "#e9e6dc"; g.font = "bold 120px Georgia"; g.fillText("PA 26", 30, 128); });
  const tafel = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.8), new THREE.MeshLambertMaterial({map: schrift, transparent: true}));
  tafel.rotation.y = -Math.PI / 2; tafel.position.set(x0 - 0.02, D - 2.2, z - 14); scene.add(tafel);

  // Reling mit Lücke am Netz
  for (const [a, b] of [[z - 59, z - 1.4], [z + 1.4, z + 59]]) kasten(x0 + 0.1, x0 + 0.25, D, D + 1.05, a, b, grau, {durchsichtig: true});
  sperre(x0 + 0.1, x0 + 0.25, D, D + 1.05, z - 1.4, z + 1.4, {durchsichtig: true});   // in der Lücke hält eine unsichtbare Sperre: hinunter nur übers Netz

  // Kletternetze an der Bordwand
  const netzTex = leinwand(128, 128, (g, w, h) => { g.strokeStyle = "#5b4a32"; g.lineWidth = 7; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); } });
  netzTex.wrapS = netzTex.wrapT = THREE.RepeatWrapping; netzTex.repeat.set(4, 9);
  for (const nz of [z, z - 14, z + 10]) { const netz = new THREE.Mesh(new THREE.PlaneGeometry(3.2, D + 0.4), new THREE.MeshLambertMaterial({map: netzTex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide})); netz.rotation.y = -Math.PI / 2; netz.position.set(x0 - 0.06, D / 2 - 0.2, nz); scene.add(netz); }

  // Männer an Deck, die auf ihr Boot warten, und zwei, die an den anderen Netzen hinunterklettern
  for (let i = 0; i < 9; i++) { const g = soldat("gi"); g.position.set(x0 + 1.4 + (i % 3) * 0.9, D, z - 4 - Math.floor(i / 3) * 1.1 + (i > 5 ? 9 : 0)); g.rotation.y = -Math.PI / 2; bewegeSoldat(g, 0, 0, "steh"); SCHIFF.kletterer.push({g, steht: true}); }
  for (const nz of [z - 14, z + 10]) { const g = soldat("gi"); g.rotation.y = Math.PI / 2; SCHIFF.kletterer.push({g, nz, y: D - 1 - zufall() * 5}); }
}
// Kletterer an den anderen Netzen: langsam hinunter, unten verschwinden sie im Boot, oben kommt der nächste
function bewegeSchiff(dt) {
  const da = spieler.anBord || spieler.amNetz || (spieler.imBoot && bootZeit < 30);
  for (const k of SCHIFF.kletterer) {
    k.g.visible = da;
    if (!da || k.steht) continue;
    k.y -= dt * 0.7; if (k.y < 0.6) k.y = SCHIFF.deck - 0.8;
    k.g.position.set(SCHIFF.x0 - 0.45, k.y - 1.0, k.nz);
    const ph = laufzeit * 3 + k.nz; k.g.userData.arme[0].schulter.rotation.x = -2.6 + Math.sin(ph) * 0.3; k.g.userData.arme[1].schulter.rotation.x = -2.6 - Math.sin(ph) * 0.3;
    k.g.userData.beine[0].huefte.rotation.x = -0.4 + Math.sin(ph) * 0.4; k.g.userData.beine[1].huefte.rotation.x = -0.4 - Math.sin(ph) * 0.4;
  }
}
function starteAmSchiff() {
  spieler.imBoot = false; spieler.anBord = true; spieler.amNetz = null;
  spieler.x = SCHIFF.x0 + 3.5; spieler.z = SCHIFF_Z + 5; spieler.fuss = SCHIFF.deck; spieler.yaw = 0.55; spieler.pitch = -0.12;
  zeigeZiel();
}
function steigeInsNetz() {
  spieler.anBord = false; spieler.amNetz = {seit: laufzeit};
  spieler.x = SCHIFF.x0 - 0.45; spieler.z = SCHIFF_Z; spieler.fuss = SCHIFF.deck - 0.6; spieler.yaw = -Math.PI / 2; spieler.pitch = -0.5; spieler.hocke = 0;
  melde("W hinauf, S hinunter – unten loslassen (Leertaste), wenn das Boot gerade oben ist.", 5);
  zeigeZiel();
}
function netzBewegung(dt) {
  const hoch = (tasten.KeyW || tasten.ArrowUp ? 1 : 0) - (tasten.KeyS || tasten.ArrowDown ? 1 : 0);
  spieler.fuss = Math.max(schiffsDuenung() + 1.3, Math.min(SCHIFF.deck - 0.6, spieler.fuss + hoch * 1.1 * dt));
  spieler.laeuft = hoch !== 0; spieler.rennt = false; spieler.amBoden = true; spieler.vy = 0;
  spieler.x = SCHIFF.x0 - 0.45; spieler.z = SCHIFF_Z;
}
// Loslassen: zu hoch oder wenn das Boot gerade absackt, tut es weh
function lasseNetzLos() {
  if (!spieler.amNetz) return;
  const boden = schiffsDuenung(), fall = spieler.fuss - boden, sinkt = schiffsDuenung(laufzeit + 0.25) < boden - 0.05;
  if (fall > 3.4) { melde("Noch zu hoch – weiter hinunter (S)!", 1.5); return; }
  spieler.amNetz = null; spieler.imBoot = true; spieler.bx = 0; spieler.bz = -2.85; spieler.hocke = 1;
  if (fall > 2.2 || sinkt) { schaden(fall > 2.2 ? 22 : 12, "Hart ins Boot gestürzt."); melde(sinkt ? "Das Boot sackte gerade weg – hart aufgeschlagen, aber drin." : "Zu hoch losgelassen – hart aufgeschlagen, aber drin.", 3); }
  else melde("Im Boot. Gleich legt ihr ab.", 2.5);
  bootZeit = 0; zeigeZiel();
}
// Seitlich über die Bordwand ins Wasser – wie viele, die nicht durch das MG-Feuer an der Rampe wollten
function springeUeberBord() {
  if (!spieler.imBoot || !rampeUnten) return;
  const seite = Math.sign(spieler.bx) || 1;
  spieler.imBoot = false; spieler.x = BOOT.g.position.x + seite * 2.3; spieler.z = BOOT.g.position.z + spieler.bz;
  spieler.fuss = Math.max(hoehe(spieler.x, spieler.z), PEGEL - 1.45) + 0.4; spieler.vy = 1.5; spieler.amBoden = false;
  melde("Über die Bordwand ins Wasser – weg von der Rampe!", 2.5);
}

// Morgengrauen auf der Fahrt (nur „wie es war“ im ersten Level): von etwa 3:45 Uhr bis 7 Uhr
const NACHT = {himmel: new THREE.Color(0x36404c), hemi: 0.7, sonne: 0.14};
let rampeZeit = null;
function morgengrauen() {
  if (levelJetzt() !== 0 || umgebung.zeitWahl !== "historisch" || !umgebung.basis) return null;
  if (rampeUnten || rampeZeit !== null) { if (rampeZeit === null) { rampeZeit = laufzeit; mischeLicht(1); } return 7 + (laufzeit - rampeZeit) / 3600; }
  const a = spieler.anBord || spieler.amNetz ? 0 : Math.min(1, bootZeit / FAHRT);
  mischeLicht(Math.pow(a, 0.8));
  return 3.75 + a * 3.25;
}
function mischeLicht(k) {
  const B = umgebung.basis;
  scene.background.copy(NACHT.himmel).lerp(B.himmel, k); scene.fog.color.copy(scene.background);
  himmelLicht.intensity = NACHT.hemi + (B.hemi - NACHT.hemi) * k; sonne.intensity = NACHT.sonne + (B.sonne - NACHT.sonne) * k;
}

// ===================== Level freischalten =====================

// Ein Level öffnet sich, wenn das vorige geschafft ist; geschaffte Level und alle Abschnitte darin sind frei wählbar
const FREI_SPEICHER = "dday-freigeschaltet";
const freiBis = () => { if (TEST) return 9; try { return +(localStorage.getItem(FREI_SPEICHER) || 0); } catch (e) { return 9; } };
function merkeFreigeschaltet(lvl) { try { if (lvl > freiBis()) localStorage.setItem(FREI_SPEICHER, String(lvl)); } catch (e) {} }
function sperreLevelKnoepfe() {
  const frei = Math.max(freiBis(), levelJetzt());
  for (const feld of document.querySelectorAll("[data-wahl]")) [...feld.children].forEach((b, n) => {
    const lvl = LEVEL.indexOf(levelVon(n)), zu = lvl > frei;
    b.disabled = zu; b.style.opacity = zu ? 0.45 : ""; b.style.cursor = zu ? "not-allowed" : "";
    b.title = zu ? "Erst Level " + lvl + " schaffen" : "";
  });
}

// Gefallene am Strand: Bangalore-Rohre und Sprengladungen kann man von ihnen aufnehmen
function legeAusruestungAb(gi) {
  const u = gi.g.userData, p = gi.g.position;
  if (!u.mitnahme || levelJetzt() !== 0) return;
  if (u.rolle === "bangalore") AUFNAHMEN.push({art: "bangalore", x: p.x, z: p.z, m: u.mitnahme});
  if (u.rolle === "spreng") AUFNAHMEN.push({art: "ladung", x: p.x, z: p.z, m: u.mitnahme});
}

// ===================== Verwundete vor der Flut retten (freiwillig) =====================

// Am 6. Juni zogen viele Männer Verwundete aus dem steigenden Wasser an den Kiesdamm. Kein Auftrag hängt daran:
// Wer es tut, geht langsam und kann nicht schießen. Ein Mann aus dem eigenen Boot wird kurz nach der Landung im Wasser getroffen.
const RETTUNG = {getroffen: false, gerettet: 0};
const kannGeschlepptWerden = (v) => !v.ertrunken && !v.gerettet && v.art !== "sanitaeter" && v.art !== "sitzt" && v.z > -52;
function verwundeterInDerNaehe() {
  let best = null, bd = 1.7;
  for (const v of VERWUNDETE) {
    if (!kannGeschlepptWerden(v)) continue;
    const d = Math.hypot(v.x - spieler.x, v.z - spieler.z);
    if (d < bd) { bd = d; best = v; }
  }
  return best;
}
function packeVerwundeten(v) {
  spieler.schleppt = v; spieler.liegt = false; spieler.duckFest = false;
  v.art = "geschleppt";
  melde((v.name || "Der Verwundete") + " – an den Schulterriemen gepackt. Zieh ihn an den Kiesdamm! (E: loslassen)", 3.5);
}
function lasseVerwundetenLos() {
  const v = spieler.schleppt; spieler.schleppt = null;
  if (v && !v.gerettet) v.art = "liegt";
}
function bewegeRettung(dt) {

  // Ein Mann aus deinem Boot wird im flachen Wasser getroffen und kommt allein nicht weiter
  if (levelJetzt() === 0 && rampeUnten && !RETTUNG.getroffen && bootZeit > FAHRT + 25 && bootZeit < FAHRT + 120) {
    const gi = GIS.find(g => g.i < 100 && g.name && g.zustand === "lauf" && g.z > 4 && g.z < 34 && g !== OBERST && Math.hypot(g.x - spieler.x, g.z - spieler.z) < 30);
    if (gi) {
      RETTUNG.getroffen = true;
      gi.zustand = "gefallen"; gi.g.visible = false; gi.abwesend = true;
      const v = verwundeter("winkt", gi.x, gi.z, zufall() * 6.28); v.name = gi.name; v.rufZeit = 3;
      ruf(["I'm hit! Help me!"], Math.hypot(gi.x - spieler.x, gi.z - spieler.z));
      melde(gi.name + " ist getroffen und liegt im flachen Wasser. Die Flut kommt – mit E kannst du ihn an den Kiesdamm ziehen.", 5);
    }
  }

  // Der Verwundete schleift hinter dir her, den Kopf zu dir
  const v = spieler.schleppt;
  if (v) {
    if (v.ertrunken || STERBEN) lasseVerwundetenLos();
    else {
      const dx = v.x - spieler.x, dz = v.z - spieler.z, d = Math.hypot(dx, dz) || 1;
      if (d > 1.1) { v.x = spieler.x + dx / d * 1.1; v.z = spieler.z + dz / d * 1.1; }
      lege(v.g, v.x, v.z, Math.atan2(dx, dz), true);

      // Am Fuß des Kiesdamms in Deckung: gerettet, ein Sanitäter übernimmt
      if (v.z < -53) {
        v.gerettet = true; RETTUNG.gerettet++; spieler.schleppt = null; v.art = "liegt";
        melde((v.name || "Der Verwundete") + " liegt am Kiesdamm in Deckung – ein Sanitäter kümmert sich um ihn.", 4);
      }
    }
  }

  // Ertrunkene Kameraden mit Namen gelten als gefallen
  for (const w of VERWUNDETE) if (w.name && w.ertrunken && !w.vermerkt) {
    w.vermerkt = true; vermerkeGefallen(w.name);
    if (Math.hypot(w.x - spieler.x, w.z - spieler.z) < 40) melde(w.name + " ist in der Flut ertrunken.", 4);
  }
}

// ===================== Nachbarboot und nächste Welle =====================

// Neue Besatzung im eigenen Boot: Plätze wie beim Start, dein Platz im zweiten Glied bleibt frei
function besetzeBoot(n) {
  const plaetze = [];
  for (let reihe = 0; reihe < 5; reihe++) for (const lx of [-0.95, 0, 0.95]) if (!(reihe === 1 && lx === 0)) plaetze.push([lx, -4.0 + reihe * 1.15]);
  for (let k = 0; k < Math.min(n, plaetze.length); k++) {
    const [lx, lz] = plaetze[k], g = soldat("gi"); BOOT.g.add(g);
    g.position.set(lx, 0.15, lz); g.rotation.y = Math.PI;
    const gi = {g, i: 400 + GIS.length, sitz: k, zustand: "boot", lx, lz, x: 0, z: 0, ziele: [], warte: 0, phase: zufall() * 6, faellt: Math.random() < 0.15 ? 0.6 + Math.random() * 3 : -1, schuss: 2 + zufall() * 4, seekrank: false};
    Object.assign(gi, KAMERAD_NAME(gi));
    const rolle = BOOTSROLLEN[k] || null;
    ruesteAus(g, rolle); gi.ohneGewehr = !!g.userData.ohneGewehr;
    if (rolle === "offizier") { gi.name = gi.name.replace(/^\S+/, "2nd Lt."); helmStreifen(g, true); }
    else if (/^(Sgt|S\/Sgt|T\/Sgt)\./.test(gi.name || "")) helmStreifen(g, false);
    GIS.push(gi);
  }
}
// Tote und Leichen aus dem eigenen Boot nehmen (sie bleiben im Wrack zurück)
function raeumeBoot() {
  for (const gi of GIS) if (gi.g.parent === BOOT.g) { BOOT.g.remove(gi.g); gi.abwesend = true; if (gi.zustand !== "gefallen") gi.zustand = "gefallen"; }
  for (const k of BOOT.leichen || []) BOOT.g.remove(k);
  BOOT.leichen = [];
}
// Im eigenen Boot lebt keiner mehr: Du bist ein Mann im Boot nebenan. Dein altes Boot sinkt an seiner Stelle.
function wechsleInsNachbarboot(tot) {
  const b = BOOTE.filter(q => !q.tot && !q.aus).sort((p, q) => Math.abs(p.x - BOOT.x) - Math.abs(q.x - BOOT.x))[0];
  if (!b) return false;
  const alterName = spielerName, altX = BOOT.x;
  BOOT.x = b.x; b.x = altX; b.z = BOOT.z; b.tot = true; b.sinkt = 0;
  raeumeBoot();
  besetzeBoot(11);

  // Dein neuer Mann: sein Platz, seine Ausrüstung
  if (tot) vermerkeGefallen(alterName);
  const n = KAMERAD_NAME(); spielerName = n.name; spieler.veteran = !!n.veteran;
  spieler.bx = 0; spieler.bz = -2.85; spieler.vy = 0; spieler.liegt = false;
  spieler.leben = 100; spieler.verwundet = false; spieler.verbunden = false; spieler.morphium = false; spieler.letzterTreffer = 99; spieler.hocke = 1;
  nachladen = 0; arbeit = null; hatSpringfield = false; frischeAusruestung(true);
  speichereStand();
  melde(`Dein Boot ist verloren. Du bist jetzt ${spielerName} im Boot nebenan.`, 5);
  return true;
}
// Ein Boot der nächsten Welle: fährt die letzten Sekunden an, die Rampe fällt, es geht von vorn über den Strand
function neueWelleImBoot() {
  raeumeBoot();
  for (const s of bootSperren) s.aktiv = false;
  bootSperren = [];
  BOOT.welle = (BOOT.welle || 1) + 1; BOOT.zurueck = false; BOOT.klappeOffen = false; BOOT.rampeWinkel = 0;
  BOOT.lage = Math.random() < 0.5 ? "ruhig" : "feuer"; BOOT.volltrefferVor = -1;
  rampeUnten = false; bootZeit = FAHRT - 25;
  spieler.imBoot = true; spieler.bx = 0; spieler.bz = -2.85; spieler.liegt = false; spieler.hocke = 1; spieler.vy = 0;
  besetzeBoot(6);
}

// ===================== Flammenwerfer =====================

// Der Flammenwerfer-Trupp sollte Scharten und Bunker ausbrennen. Ist der Draht offen, arbeitet sich der Mann zu den Stellungen
// vor; auf 20 m schickt er einen Flammenstoß hinein. Der M2 hatte Brennstoff für rund zehn Sekunden – hier vier Stöße.
// Gesprengt werden muss ein ausgebrannter Bunker trotzdem.
function flammenZiele() {
  const ziele = [];
  for (const [B, gruppe] of [[BUNKER, "bunker"], [BUNKER2, "bunker2"]]) {
    if (!B.gesprengt && FEINDE.some(f => f.gruppe === gruppe && f.lebt)) ziele.push({x: B.scharte.x, y: B.scharte.y, z: B.scharte.z, gruppe, name: B.name, B});
  }
  for (const f of FEINDE) if (f.lebt && (f.art === "mg" || f.gruppe === "ring" || f.gruppe === "nest")) ziele.push({x: f.g.position.x, y: f.g.position.y + 1, z: f.g.position.z, f});
  return ziele;
}
function bewegeFlammenwerfer(dt) {
  if (levelJetzt() !== 0) return;
  for (const gi of GIS) {
    if (gi.g.userData.rolle !== "flammenwerfer" || gi.zustand === "gefallen" || gi.zustand === "boot" || !gi.g.visible) continue;
    if (gi.brennstoff === undefined) gi.brennstoff = 4;
    if (gi.brennstoff <= 0) continue;
    gi.flammPause = (gi.flammPause || 0) - dt;
    const ziele = flammenZiele();
    if (!ziele.length) continue;

    // Weg frei: einmal zur nächsten Stellung vorarbeiten, durch die nächste Gasse im Draht
    if (drahtOffen && !gi.flammAuftrag && gi.z < -50) {
      const ziel = ziele.filter(q => q.B).sort((a, b) => Math.hypot(a.x - gi.x, a.z - gi.z) - Math.hypot(b.x - gi.x, b.z - gi.z))[0] || ziele[0];
      const gasse = GASSEN.slice().sort((a, b) => Math.abs(a - gi.x) - Math.abs(b - gi.x))[0];
      gi.flammAuftrag = true; gi.stufe = 99; gi.vor = true; gi.fest = false; gi.zustand = "lauf";
      gi.ziele = [{x: gasse, z: -60.3}, {x: gasse, z: -73}, {x: ziel.x + (ziel.B ? ziel.B.s : 0) * 10, z: ziel.z + 12, deckung: true, bleib: true}];
    }

    // Auf 20 m: Flammenstoß in Scharte oder Nest
    if (gi.flammPause > 0) continue;
    const ziel = ziele.find(q => Math.hypot(q.x - gi.x, q.z - gi.z) < 20);
    if (!ziel) continue;
    gi.flammPause = 5; gi.brennstoff--;
    const p = gi.g.position, dx = ziel.x - p.x, dy = ziel.y - (p.y + 1.2), dz = ziel.z - p.z, d = Math.hypot(dx, dz) || 1;
    gi.g.rotation.y = Math.atan2(dx, dz);
    for (let k = 0; k < 26; k++) { const t = k / 26; teilchen(p.x + dx * t, p.y + 1.2 + dy * t + Math.sin(t * 3.1) * 0.6, p.z + dz * t, k % 3 ? 0xff7a1a : 0xffd36a, 0.35 + t * 0.5, 0.5, dx / d * 2, 0.6, dz / d * 2, 0.5, 0.8); }
    knallExplosion(ziel.x, ziel.z, 0.5);
    feuer(ziel.x, ziel.B ? ziel.y - 1.0 : Math.max(hoehe(ziel.x, ziel.z), ziel.y - 1) + 0.1, ziel.z, 0.7, 14);
    if (ziel.B) {
      for (const f of FEINDE) if (f.gruppe === ziel.gruppe && f.lebt) toete(f, "feuer");
      melde(`${gi.name || "Der Flammenwerfer"} brennt die ${ziel.name} aus.`, 4);
    } else {
      toete(ziel.f, "feuer");
      if (Math.hypot(gi.x - spieler.x, gi.z - spieler.z) < 60) melde(`${gi.name || "Der Flammenwerfer"} brennt ein MG-Nest aus.`, 3);
    }
  }
}

// ===================== Sanitäter auf Ruf =====================

// Verwundete riefen „Medic!“, und die Sanitäter kamen zu ihnen – oft mitten im Feuer, viele fielen dabei.
// H ruft einen Sanitäter in der Nähe (bis 90 m); ist keiner da, legst du selbst das Verbandspäckchen an.
let sanEinsatz = null;
function rufeSanitaeter() {
  if (sanEinsatz) { melde("Der Sanitäter ist unterwegs.", 1.5); return true; }
  if (spieler.imBoot || STERBEN || !(REAL ? spieler.verwundet && !spieler.morphium : spieler.leben < 100)) return false;

  // Der Sanitäter am Kiesdamm hilft, wer zu ihm kommt
  const amDamm = VERWUNDETE.find(v => v.art === "sanitaeter" && !v.ertrunken && Math.hypot(v.x - spieler.x, v.z - spieler.z) < 3);
  const san = GIS.filter(g => g.g.userData.rolle === "sanitaeter" && (g.zustand === "lauf" || g.zustand === "deckung") && g.g.visible && Math.hypot(g.x - spieler.x, g.z - spieler.z) < 90)
    .sort((a, b) => Math.hypot(a.x - spieler.x, a.z - spieler.z) - Math.hypot(b.x - spieler.x, b.z - spieler.z))[0];
  if (!amDamm && !san) return false;
  ruf(["Medic!", "Medic! Over here!"], 0);
  if (amDamm) { sanEinsatz = {statisch: amDamm, behandelt: 0}; return true; }

  sanEinsatz = {gi: san, zeit: 0, behandelt: 0, stufe: san.stufe, vor: san.vor};
  san.stufe = 99; san.vor = true; san.fest = false; san.zustand = "lauf"; san.ziele = [{x: spieler.x, z: spieler.z + 0.9, bleib: true}];
  melde("„Medic!“ – " + (san.name || "der Sanitäter") + " kommt zu dir. Bleib in Deckung.", 3);
  return true;
}
function bewegeSanitaeter(dt) {
  const E = sanEinsatz;
  if (!E) return;
  const gi = E.gi;

  // Fällt er unterwegs oder fällst du, ist der Einsatz vorbei
  if (STERBEN) { sanEinsatz = null; return; }
  if (gi && gi.zustand === "gefallen") { sanEinsatz = null; melde((gi.name || "Der Sanitäter") + " ist auf dem Weg zu dir gefallen.", 4); return; }
  const sx = gi ? gi.x : E.statisch.x, sz = gi ? gi.z : E.statisch.z, d = Math.hypot(sx - spieler.x, sz - spieler.z);

  // Unterwegs: das Ziel wandert mit dir; nach einer Minute gibt er auf
  if (gi && d > 1.6) {
    E.behandelt = 0; E.zeit += dt;
    if (E.zeit > 60) { sanEinsatz = null; gi.stufe = E.stufe; gi.vor = E.vor; melde("Der Sanitäter kommt nicht zu dir durch.", 3); return; }
    if (gi.zustand === "deckung") { gi.zustand = "lauf"; gi.fest = false; }
    gi.ziele = [{x: spieler.x, z: spieler.z + 0.9, bleib: true}];
    return;
  }
  if (!gi && d > 3) { sanEinsatz = null; return; }

  // Behandeln: knien, Sulfapulver, Verband, Morphium – fünf Sekunden
  if (gi) { gi.zustand = "deckung"; gi.fest = true; gi.ziele = []; gi.g.rotation.y = Math.atan2(spieler.x - gi.x, spieler.z - gi.z); }
  if (E.behandelt === 0) melde("Der Sanitäter verarztet dich …", 2.5);
  E.behandelt += dt;
  if (E.behandelt < 5) return;
  sanEinsatz = null;
  if (gi) { gi.stufe = E.stufe; gi.vor = E.vor; }
  if (REAL) { spieler.verbunden = true; spieler.morphium = true; melde("Sulfapulver, Verband, Morphium. Die Blutung steht, der Schmerz lässt nach – verwundet bist du trotzdem.", 4); }
  else { spieler.leben = 100; melde("Verarztet. Weiter geht's.", 3); }
  zeigeMunition();
}

// ===================== Spielstand =====================

// Gespeichert wird je erreichtem Abschnitt: Abschnitt, Tageszeit, Wetter, Realismus und der Mann, mit dem man spielt.
// Gegner, Draht und Bunker beginnen beim Fortsetzen wieder im Ausgangszustand des Abschnitts.
const STAND_SPEICHER = "dday-spielstand";
function ladeStand() { try { return JSON.parse(localStorage.getItem(STAND_SPEICHER)); } catch (e) { return null; } }
function speichereStand(abschnitt) {
  if (TEST) return;
  const alt = ladeStand() || {};
  const n = abschnitt === undefined ? alt.abschnitt : abschnitt;
  if (!(n > 0)) return;
  const url = new URL(location.href);
  url.searchParams.set("abschnitt", n);
  for (const k of ["fortsetzen", "melden"]) url.searchParams.delete(k);
  const stand = {abschnitt: n, suche: url.search, name: spielerName, veteran: !!spieler.veteran, springfield: hatSpringfield, wann: Date.now()};
  try { localStorage.setItem(STAND_SPEICHER, JSON.stringify(stand)); } catch (e) {}
}
function loescheStand() { try { localStorage.removeItem(STAND_SPEICHER); } catch (e) {} }
function zeigeFortsetzen() {
  const s = ladeStand(), knopf = $("fortsetzen");
  const hier = +param.get("abschnitt") || 0;
  knopf.hidden = TEST || !s || !(s.abschnitt > 0) || !ABSCHNITTE[s.abschnitt] || s.abschnitt === hier;
  if (knopf.hidden) return;
  const d = new Date(s.wann), wann = d.toLocaleDateString("de-DE", {day: "numeric", month: "numeric"}) + ", " + d.toLocaleTimeString("de-DE", {hour: "2-digit", minute: "2-digit"});
  knopf.textContent = "Fortsetzen – " + ABSCHNITTE[s.abschnitt];
  knopf.title = `Gespeichert am ${wann} · ${s.name}`;
  knopf.onclick = () => { const u = new URL(location.href); u.search = s.suche; u.searchParams.set("fortsetzen", "1"); location.href = u.toString(); };
}

setzeUmgebung("historisch", param.get("wetter") || "historisch");
fuelleStart();
sperreLevelKnoepfe();
zeigeFortsetzen();
// Wer direkt in einen Abschnitt springt, hat ihn damit auch erreicht
if (+param.get("abschnitt") > 0) speichereStand(+param.get("abschnitt"));
if (!TEST && levelJetzt() === 0 && !(+param.get("abschnitt"))) starteAmSchiff();
else if (TEST && param.has("schiff")) starteAmSchiff();
else if (TEST && !param.has("abschnitt")) bootZeit = FAHRT - 26;
