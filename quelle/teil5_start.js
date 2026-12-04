
// ===================== Prüfhilfen (nur mit ?test) =====================

// Abschnitt direkt anspringen: Spieler absetzen, frühere Aufträge als erledigt werten
function springe(n) {
  spieler.anBord = false; spieler.amNetz = null; bootZeit = FAHRT + 16; rampeUnten = true; BOOT.rampeWinkel = 1.35; spieler.imBoot = false;
  for (const gi of GIS) if (gi.zustand === "boot") { BOOT.g.remove(gi.g); scene.add(gi.g); gi.x = BOOT.x + gi.lx; gi.z = 40; gi.zustand = "lauf"; gi.ziele = giWeg(gi); }
  const orte = [[BOOT.x, 66], [BOOT.x, 60], [BOOT.x, 20], [20, -60], [24, -80], [10, -132], [30, -126], [120, -128], [-50, -112], [12, -148], [0, -246]];
  [spieler.x, spieler.z] = orte[n];
  if (n >= 4) { drahtOffen = true; for (const d of DRAHT) if (Math.abs(d.x0 - 20) < 10) { d.offen = true; d.k.aktiv = false; d.m.visible = false; } }
  if (n >= 5) for (const f of FEINDE) if (f.gruppe === "nest") toete(f);
  if (n >= 6) for (const f of FEINDE) if (f.gruppe === "graben" || f.gruppe === "loch") toete(f);
  if (n >= 7) for (const f of FEINDE) if (f.gruppe === "ring" || f.gruppe === "werfer") toete(f);
  if (n >= 8) for (const f of FEINDE) if (f.gruppe === "bunker2") toete(f);

  // Level 2 und 3: das Widerstandsnest ist genommen
  if (n >= 9) {
    for (const f of FEINDE) if (f.lebt) toete(f);
    zerstoereBunker(BUNKER); zerstoereBunker(BUNKER2); bunkerGesprengt = true; grabenAlarm = true;
    const kameraden = GIS.filter(g => g.zustand !== "gefallen").slice(0, n === 9 ? 10 : 4);
    kameraden.forEach((gi, i) => {
      if (gi.g.parent !== scene) { gi.g.parent.remove(gi.g); scene.add(gi.g); }
      gi.x = n === 9 ? -40 + i * 11 + zufall() * 3 : -4 + (i % 2) * 8; gi.z = n === 9 ? GRABEN_Z + 1 : -246 - Math.floor(i / 2) * 3;
      gi.zustand = "deckung"; gi.fest = true; gi.stufe = 99; gi.vor = true; gi.faellt = -1; gi.ziele = [];
      gi.g.position.set(gi.x, hoehe(gi.x, gi.z), gi.z); gi.g.rotation.y = Math.PI;
    });
    for (const gi of GIS) if (!kameraden.includes(gi) && gi.zustand !== "gefallen") { gi.zustand = "gefallen"; gi.g.visible = false; gi.abwesend = true; }
    if (n === 9) starteGegenangriff(); else starteBocage();
  }
  spieler.fuss = Math.max(hoehe(spieler.x, spieler.z), PEGEL - 1.45);
  zielNr = Math.min(n, ZIELE.length - 1); rueckkehr = {x: spieler.x, z: spieler.z}; zeigeZiel();
}
function sim(sek, vorher) { for (let i = 0; i < sek * 60; i++) { if (vorher) vorher(i); schritt(1 / 60); } }
const zustand = () => `leben ${spieler.leben.toFixed(0)} ziel ${zielNr} pos ${spieler.x.toFixed(1)},${spieler.z.toFixed(1)},${spieler.fuss.toFixed(2)} boot ${spieler.imBoot} feinde ${FEINDE.filter(f => f.lebt).length} panel ${offenesPanel}`;
if (!TEST && +param.get("abschnitt") > 0) {
  springe(Math.min(+param.get("abschnitt"), ZIELE.length - 1));
  spieler.yaw = 0;
  if (zielNr < 9) $("los").textContent = "Los – " + ABSCHNITTE[zielNr].replace(/^\d+ · /, "");
}
if (TEST) {
  $("start").hidden = true; offenesPanel = null; pausiert = false;
  if (param.has("abschnitt")) springe(+param.get("abschnitt"));
  if (param.has("x")) { spieler.imBoot = false; spieler.x = +param.get("x"); spieler.z = +param.get("z"); spieler.fuss = param.has("y") ? +param.get("y") : Math.max(hoehe(spieler.x, spieler.z), PEGEL - 1.45); bootZeit = 40; rampeUnten = true; }
  if (param.has("bootzeit")) bootZeit = FAHRT + +param.get("bootzeit");
  if (param.has("yaw")) spieler.yaw = +param.get("yaw") * Math.PI / 180;
  if (param.has("pitch")) spieler.pitch = +param.get("pitch") * Math.PI / 180;
  if (param.has("springfield")) { hatSpringfield = true; wechsleWaffe("springfield"); schussPause = 0; }
  if (param.has("zielen")) zielen = true;

  // Scharfschuetzengewehr am Kiesdamm aufnehmen
  if (param.has("aufnehmen")) { springe(3); const b = AUFNAHMEN.find(a => a.art === "springfield"); spieler.x = b.x; spieler.z = b.z + 0.6; const h = (aktionHier() || {}).text; aktion(); setTimeout(() => document.title = "AUFNEHMEN " + h + " waffe " + waffe + " " + vorrat.schuss + "/" + vorrat.reserve + " | " + zustand(), 50); }
  if (param.has("ducken")) tasten.KeyC = true;
  if (param.has("unverwundbar")) unverwundbar = true;
  if (param.has("ohneMuendung")) garand.remove(muendung);

  // Ganze Anfahrt: Boot fährt, Rampe fällt, Spieler läuft nach vorn hinaus und weiter zum Strand
  if (param.has("landung")) { const a = []; sim(FAHRT - bootZeit + 2); a.push("Rampe " + rampeUnten + " " + zustand()); tasten.KeyW = true; spieler.yaw = 0; unverwundbar = true; sim(12); a.push(zustand()); sim(12); tasten.KeyW = false; a.push(zustand() + " GIs " + GIS.filter(g => g.i < 100).map(g => g.zustand).join(",")); a.push("kaesten " + kaestenBei(spieler.x, spieler.z - 1).filter(k => k.aktiv && Math.abs(k.z1 - spieler.z) < 3).map(k => [k.x0, k.x1, k.z0, k.z1, k.y0, k.y1].map(v => v.toFixed(1)).join("/") + (k.art || "")).join(" ; ")); setTimeout(() => document.title = "LANDUNG " + a.join(" | "), 50); }
  // Abschnitt eine Weile stehend aushalten: wie oft trifft der Gegner?
  if (param.has("aushalten")) { unverwundbar = true; sim(+param.get("aushalten")); const vorher = abgefangenerSchaden; spieler.leben = 0; setTimeout(() => document.title = "AUSHALTEN " + JSON.stringify(schadenNach) + " Schaden " + (vorher - spieler.leben).toFixed(0) + " in " + param.get("aushalten") + " s | " + zustand(), 50); }
  // Auf einen Gegner zielen und schießen
  if (param.has("schiess")) { const f = FEINDE.find(q => q.gruppe === param.get("schiess") && q.lebt); const z = new THREE.Vector3(f.g.position.x + (+param.get("versatz") || 0), f.g.position.y + 1.6, f.g.position.z); camera.position.set(spieler.x, auge(), spieler.z); const d = z.clone().sub(camera.position); spieler.yaw = Math.atan2(-d.x, -d.z); spieler.pitch = Math.asin(d.y / d.length()); zielen = true; camera.rotation.set(spieler.pitch, spieler.yaw, 0, "YXZ"); const frei1 = frei(camera.position.x, camera.position.y, camera.position.z, z.x, z.y, z.z); schussPause = 0; schiesse(); setTimeout(() => document.title = "SCHIESS frei " + frei1 + " Abstand " + d.length().toFixed(0) + " getroffen " + !f.lebt + " | " + zustand(), 50); }
  // Realismus: Treffer, Bluten, Verbinden, zweiter Treffer, Kamerad übernimmt
  if (param.has("realtest")) {
    springe(3); setzeRealismus(true); const a = []; for (const f of FEINDE) f.feuer = 1e9; beschuss = 1e9; werferSchuss = 1e9; BUNKER.schussZeit = BUNKER2.schussZeit = 1e9;
    schaden(34, "Test"); a.push("nach Treffer leben " + spieler.leben + " verwundet " + spieler.verwundet);
    sim(5); a.push("nach 5 s " + spieler.leben.toFixed(1));
    verbinde(); sim(4.5); a.push("verbunden " + spieler.verbunden);
    const l0 = spieler.leben; sim(5); a.push("blutet weiter " + (spieler.leben < l0));
    schaden(34, "Zweiter Treffer."); a.push("panel " + offenesPanel + " knopf " + !$("weiterSoldat").hidden + " " + $("weiterSoldat").textContent);
    const vorher = [spieler.x, spieler.z]; const ok = wechsleSoldat(true); schliesse();
    a.push("gewechselt " + ok + " jetzt " + spielerName + " bei " + spieler.x.toFixed(0) + "," + spieler.z.toFixed(0) + " von " + vorher.map(v => v.toFixed(0)) + " leben " + spieler.leben + " url " + location.search);
    setTimeout(() => document.title = "REALTEST " + a.join(" | "), 50);
  }
  // Anfahrt: Blickrichtung, Hinausschauen, getroffene Nachbarboote
  if (param.has("anfahrt")) { const a = ["yaw " + spieler.yaw.toFixed(2) + " auge " + (auge() - spieler.fuss).toFixed(2)]; tasten.ShiftLeft = true; sim(+param.get("anfahrt")); a.push("recken " + spieler.reckt + " auge " + (auge() - spieler.fuss).toFixed(2) + " boote " + BOOTE.map(b => b.x + "/" + b.z.toFixed(0) + (b.tot ? "x" : "")).join(" ") + " eigenes " + BOOT.z.toFixed(0) + " flugteile " + FLUGTEILE.length + " hoehen " + FLUGTEILE.map(f => f.m.position.y.toFixed(1)).join(",")); if (!param.has("halten")) tasten.KeyW = false; setTimeout(() => document.title = "ANFAHRT " + a.join(" | "), 50); }
  // Blut und Zerfetzen: Kamerad auf Mine, Schuss auf einen Deutschen
  if (param.has("blut")) {
    springe(3); setzeRealismus(param.get("blut") !== "aus"); unverwundbar = true; const a = [];
    const gi = GIS.find(g => g.zustand === "deckung" && g.g.visible); gi.x = spieler.x + 3; gi.z = spieler.z - 6; gi.g.position.set(gi.x, hoehe(gi.x, gi.z), gi.z);
    MINEN.push({x: gi.x, z: gi.z, scharf: true}); gi.zustand = "lauf"; gi.ziele = [{x: gi.x, z: gi.z - 2}]; gi.fest = false; sim(0.5);
    a.push("GI " + gi.zustand + " glieder weg " + [...gi.g.userData.beine.map(b => b.huefte), ...gi.g.userData.arme.map(q => q.schulter)].filter(q => !q.visible).length);
    sim(3); a.push("flecken " + BLUTFLECKEN.length + " flugteile " + FLUGTEILE.length);
    spieler.yaw = Math.atan2(-(gi.x - spieler.x), -(gi.z - spieler.z)); spieler.pitch = -0.35;
    setTimeout(() => document.title = "BLUT " + a.join(" | "), 50);
  }
  // Level 2: Gegenangriff zwei Minuten laufen lassen
  if (param.has("level2")) { springe(9); unverwundbar = true; const a = []; for (let i = 0; i < 4; i++) { sim(30); a.push((i + 1) * 30 + "s welle " + GEGEN.welle + " gegen " + lebende("gegen") + " z " + FEINDE.filter(q => q.gruppe === "gegen" && q.lebt).map(q => q.g.position.z.toFixed(0)).join(",")); } a.push("GIs " + GIS.filter(g => g.zustand === "deckung").length + " ziel " + zielNr + " sieg " + sieg + " " + JSON.stringify(schadenNach)); setTimeout(() => document.title = "LEVEL2 " + a.join(" | "), 50); }
  // Level 3: Panzer von vorn und von der Seite mit der Bazooka
  if (param.has("level3")) {
    springe(10); unverwundbar = true; wechsleWaffe("bazooka"); const a = ["waffe " + waffe + " " + vorrat.schuss + "/" + vorrat.reserve];
    const P = PANZER, zielAuf = () => { camera.position.set(spieler.x, auge(), spieler.z); const d = new THREE.Vector3(P.x, P.g.position.y + 1.9, P.z).sub(camera.position); spieler.yaw = Math.atan2(-d.x, -d.z); spieler.pitch = Math.asin(d.y / d.length()); camera.rotation.set(spieler.pitch, spieler.yaw, 0, "YXZ"); schussPause = 0; nachladen = 0; if (vorrat.schuss === 0) { vorrat.schuss = 1; vorrat.reserve--; } schiesse(); const rk = RAKETEN[RAKETEN.length - 1]; a.push("abschuss " + spieler.x.toFixed(1) + "," + spieler.z.toFixed(1) + " yaw " + spieler.yaw.toFixed(2) + " v " + (rk ? rk.v.toArray().map(v => v.toFixed(0)).join(",") : "keine")); sim(1.5); };
    P.x = -2; P.z = -318; P.dreh = 0; P.route = []; bewegePanzer(0.016);
    spieler.x = -1; spieler.z = -300; spieler.fuss = hoehe(spieler.x, spieler.z); zielAuf(); a.push("vorn hp " + P.hp);
    spieler.x = 14; spieler.z = -318; spieler.fuss = hoehe(spieler.x, spieler.z); zielAuf(); a.push("seite hp " + P.hp + " bei " + letzteExplosion + " meldung " + $("meldung").textContent); zielAuf(); a.push("seite hp " + P.hp + " bei " + letzteExplosion + " raketen " + RAKETEN.length + " schuss " + vorrat.schuss + " pause " + schussPause.toFixed(2) + " nachladen " + nachladen + " zerstoert " + P.zerstoert + " ziel " + zielNr);
    setTimeout(() => document.title = "LEVEL3 " + a.join(" | ") + " | " + JSON.stringify(schadenNach), 50);
  }
  // Granate werfen und abwarten
  if (param.has("granate")) { springe(4); unverwundbar = true; spieler.x = 25; spieler.z = -101; spieler.fuss = hoehe(25, -101); spieler.yaw = 0; spieler.pitch = 0.1; camera.position.set(spieler.x, auge(), spieler.z); camera.rotation.set(spieler.pitch, spieler.yaw, 0, "YXZ"); werfeGranate(); sim(5); setTimeout(() => document.title = "GRANATE " + zustand() + " nest " + lebende("nest") + " bunker " + lebende("bunker"), 50); }
  // Bangalore holen, an den Draht legen, sprengen, durchgehen
  if (param.has("bangalore")) { springe(3); unverwundbar = true; const b = AUFNAHMEN.find(a => a.art === "bangalore" && a.x === 25); spieler.x = b.x; spieler.z = b.z + 0.5; aktion(); const a = ["hat " + vorrat.bangalore]; spieler.z = DRAHT_Z + 1.2; spieler.fuss = hoehe(spieler.x, spieler.z); a.push("Hinweis " + (aktionHier() || {}).text); aktion(); sim(2); a.push("liegt " + GRANATEN.length); spieler.z = DRAHT_Z + 12; sim(6); a.push("offen " + drahtOffen + " ziel " + zielNr); spieler.z = DRAHT_Z + 3; spieler.yaw = 0; tasten.KeyW = true; sim(3); tasten.KeyW = false; a.push("hinter Draht " + (spieler.z < DRAHT_Z - 1) + " z " + spieler.z.toFixed(1)); setTimeout(() => document.title = "BANGALORE " + a.join(" | "), 50); }
  // Sprengladung an die Bunkertür
  if (param.has("ladung")) { springe(8); unverwundbar = true; spieler.x = BUNKER.tuer.x - 0.8; spieler.z = BUNKER.tuer.z; spieler.fuss = hoehe(spieler.x, spieler.z); const a = ["Hinweis " + (aktionHier() || {}).text]; aktion(); sim(2.5); spieler.x -= 20; sim(8); a.push("gesprengt " + bunkerGesprengt + " crew " + lebende("bunker") + " sieg " + sieg); setTimeout(() => document.title = "LADUNG " + a.join(" | "), 50); }
  // Sprengladung an die Kasematte im Osten
  if (param.has("ladung2")) { springe(7); unverwundbar = true; spieler.x = BUNKER2.tuer.x + 0.8; spieler.z = BUNKER2.tuer.z; spieler.fuss = hoehe(spieler.x, spieler.z); const a = ["Hinweis " + (aktionHier() || {}).text]; aktion(); sim(2.5); spieler.x += 20; sim(8); if (param.has("tuerblick")) { spieler.x = BUNKER2.tuer.x - BUNKER2.s * 6; spieler.z = BUNKER2.tuer.z + 3; spieler.fuss = hoehe(spieler.x, spieler.z); spieler.yaw = Math.atan2(-(BUNKER2.tuer.x - spieler.x), -(BUNKER2.tuer.z - spieler.z)); spieler.pitch = -0.25; sim(0.1); } else if (param.has("ansehen")) { spieler.x = BUNKER2.x - 16; spieler.z = BUNKER2.z + 9; spieler.fuss = hoehe(spieler.x, spieler.z); spieler.yaw = Math.atan2(-(BUNKER2.x - spieler.x), -(BUNKER2.z - spieler.z)); spieler.pitch = -0.1; sim(0.1); } a.push("gesprengt " + BUNKER2.gesprengt + " crew " + lebende("bunker2") + " ziel " + zielNr + " ladung " + vorrat.ladung + " feuer " + FEUER.length); setTimeout(() => document.title = "LADUNG2 " + a.join(" | "), 50); }
  // Reaktionen: Schuss knapp vorbei, Granate in den Graben, Annaeherung an die Kasematte
  if (param.has("reaktion")) {
    springe(5); unverwundbar = true; const a = [];
    const f = FEINDE.find(q => q.gruppe === "graben" && q.lebt && q.g.position.x === 28) || FEINDE.find(q => q.gruppe === "graben" && q.lebt);
    spieler.x = f.g.position.x + 6; spieler.z = -118; spieler.fuss = hoehe(spieler.x, spieler.z); camera.position.set(spieler.x, auge(), spieler.z);
    const z = new THREE.Vector3(f.g.position.x + 1.4, f.g.position.y + 1.6, f.g.position.z), d = z.clone().sub(camera.position);
    spieler.yaw = Math.atan2(-d.x, -d.z); spieler.pitch = Math.asin(d.y / d.length()); zielen = false; camera.rotation.set(spieler.pitch, spieler.yaw, 0, "YXZ"); schussPause = 0; nachladen = 0;
    const r0 = blick(); FEINDE.forEach(q => q.geduckt = 0); schiesse(); a.push("vorbei: getroffen " + !f.lebt + " geduckt " + (f.geduckt || 0).toFixed(1) + " alarm " + (f.alarm || 0).toFixed(0));
    const x0 = f.g.position.x; const gr = {m: new THREE.Mesh(granateGeo, granateMat), v: new THREE.Vector3(0, 0, 0), zuender: 3.6, typ: "granate"}; gr.m.position.set(x0 + 1, f.g.position.y + 0.3, f.g.position.z); scene.add(gr.m); GRANATEN.push(gr); f.geduckt = 0;
    sim(3); a.push("granate: lebt " + f.lebt + " lief " + (f.g.position.x - x0).toFixed(1) + " m");
    a.push("grabenAlarm " + grabenAlarm + " reserve sichtbar " + FEINDE.filter(q => q.unterstand && q.g.visible).length);
    spieler.x = BUNKER2.x - 25; spieler.z = BUNKER2.z + 10; sim(6); a.push("kasematte draussen " + FEINDE.filter(q => q.gruppe === "bunker2" && q.art === "gewehr").map(q => q.g.position.x.toFixed(0) + "/" + q.g.position.z.toFixed(0)).join(" "));
    setTimeout(() => document.title = "REAKTION " + a.join(" | "), 50);
  }
  // Vor der Bunkertür stehen (vorn bzw. seitlich): schießt die Nahkampfscharte?
  if (param.has("tuerscharte")) { springe(8); unverwundbar = true; const B = BUNKER, seitlich = param.get("tuerscharte") === "seite"; spieler.x = B.tuer.x - B.s * (seitlich ? 1.5 : 10); spieler.z = B.tuer.z + (seitlich ? 8 : 2.6); spieler.fuss = hoehe(spieler.x, spieler.z); sim(12); setTimeout(() => document.title = "TUERSCHARTE " + param.get("tuerscharte") + " " + JSON.stringify(schadenNach), 50); }
  // Granate in den Ringstand mit dem Granatwerfer
  if (param.has("ringgranate")) { springe(6); unverwundbar = true; const R = RINGSTAENDE.werfer; spieler.x = R.x; spieler.z = R.z + 8; spieler.fuss = hoehe(spieler.x, spieler.z); spieler.yaw = 0; spieler.pitch = +(param.get("ringgranate")) || 0.5; camera.position.set(spieler.x, auge(), spieler.z); camera.rotation.set(spieler.pitch, spieler.yaw, 0, "YXZ"); const sv = KAESTEN.filter(k => k.mesh && k.mesh.visible && k.mesh.material === M.sandsack).length; werfeGranate(); sim(5); const sn = KAESTEN.filter(k => k.mesh && k.mesh.visible && k.mesh.material === M.sandsack).length; setTimeout(() => document.title = "RINGGRANATE werfer " + lebende("werfer") + " sandsaecke " + sv + "->" + sn + " krater " + kraterZahl + " bei " + letzteExplosion + " ring " + R.x + "," + R.z + "," + R.h.toFixed(1) + " | " + zustand(), 50); }
  // Kameraden eine Minute kaempfen lassen: wie viele Gegner fallen durch sie, wo stehen sie?
  if (param.has("kameraden")) { springe(+param.get("kameraden")); unverwundbar = true; const vorher = FEINDE.filter(f => f.lebt).length; sim(60); const lebend = GIS.filter(g => g.zustand !== "gefallen"); setTimeout(() => document.title = "KAMERADEN gefallen durch GIs " + (vorher - FEINDE.filter(f => f.lebt).length) + " GIs lebend " + lebend.length + " z " + lebend.map(g => g.z.toFixed(0)).join(",") + " | " + zustand(), 50); }
  // Auf eine Mine im Streifen hinter dem Kiesdamm treten, stehend oder geduckt; Schaden nach der Detonation
  if (param.has("mine")) { springe(3); unverwundbar = true; const m = MINEN.find(q => q.z > -71 && q.z < -62); spieler.x = m.x; spieler.z = m.z; spieler.fuss = hoehe(m.x, m.z); if (param.get("mine") === "duck") tasten.KeyC = true; sim(0.3); setTimeout(() => document.title = "MINE " + param.get("mine") + " nahe " + MINEN.filter(q => Math.hypot(q.x - m.x, q.z - m.z) < 4).map(q => Math.hypot(q.x - m.x, q.z - m.z).toFixed(1) + (q.scharf ? "s" : "x")).join(",") + " Schaden " + abgefangenerSchaden.toFixed(0) + " minen " + MINEN.length + " scharf " + MINEN.filter(q => q.scharf).length + " pfahlminen " + PFAHLMINEN.length, 1800); }
  // Tellermine auf einem Pfahl anschiessen
  if (param.has("pfahlmine")) { springe(1); unverwundbar = true; const pm = PFAHLMINEN.slice().sort((a, b) => Math.hypot(a.x - spieler.x, a.z - spieler.z) - Math.hypot(b.x - spieler.x, b.z - spieler.z))[0]; spieler.z = pm.z + 18; spieler.x = pm.x; spieler.fuss = Math.max(hoehe(spieler.x, spieler.z), PEGEL - 1.45); camera.position.set(spieler.x, auge(), spieler.z); const d = new THREE.Vector3(pm.x, pm.y, pm.z).sub(camera.position); spieler.yaw = Math.atan2(-d.x, -d.z); spieler.pitch = Math.asin(d.y / d.length()); zielen = true; camera.rotation.set(spieler.pitch, spieler.yaw, 0, "YXZ"); schussPause = 0; nachladen = 0; schiesse(); setTimeout(() => document.title = "PFAHLMINE scharf " + pm.scharf + " sichtbar " + pm.m.visible + " explosion " + letzteExplosion, 800); }
  // Verwundet laufen: wie weit in 5 Sekunden mit 30 Leben gegenueber gesund?
  if (param.has("humpeln")) { springe(2); const a = []; for (const leben of [100, 30]) { spieler.x = 8; spieler.z = 20; spieler.leben = leben; spieler.letzterTreffer = 0; spieler.yaw = 0; tasten.KeyW = true; sim(3); a.push(leben + " Leben: " + (20 - spieler.z).toFixed(1) + " m wackel " + wackelYaw.toFixed(3)); } tasten.KeyW = false; setTimeout(() => document.title = "HUMPELN " + a.join(" | "), 50); }
  // Patronengurt aufnehmen
  if (param.has("gurt")) { springe(2); const g = AUFNAHMEN.find(a => a.art === "gurt"); spieler.x = g.x; spieler.z = g.z + 0.5; const h = (aktionHier() || {}).text; const r0 = vorrat.reserve; aktion(); setTimeout(() => document.title = "GURT " + h + " reserve " + r0 + "->" + vorrat.reserve, 50); }
  // An den Rand eines Trichters stellen und hineinschauen; mit "drin" in die Mitte
  if (param.has("trichter")) { springe(2); unverwundbar = true; const k = KRATER.slice().sort((a, b) => Math.hypot(a.x - 8, a.z) - Math.hypot(b.x - 8, b.z))[0]; const drin = param.get("trichter") === "drin"; spieler.x = k.x + (drin ? 0 : k.r * 2.2); spieler.z = k.z + (drin ? 0 : k.r * 1.2); spieler.fuss = hoehe(spieler.x, spieler.z); spieler.yaw = drin ? 0 : Math.atan2(-(k.x - spieler.x), -(k.z - spieler.z)); spieler.pitch = drin ? 0 : -0.35; if (drin) tasten.KeyC = true; sim(0.5); setTimeout(() => document.title = "TRICHTER r " + k.r.toFixed(1) + " tiefe " + k.tiefe.toFixed(2) + " boden " + hoehe(k.x, k.z).toFixed(2) + " rand " + hoehe(k.x + k.r, k.z).toFixed(2) + " anzahl " + KRATER.length, 50); }
  // Den Hang hinauf laufen
  if (param.has("hang")) { unverwundbar = true; springe(4); spieler.x = +param.get("hang") || 40; const spur = []; tasten.KeyW = true; spieler.yaw = 0; sim(30, (i) => { if (i % 300 === 0) spur.push(spieler.z.toFixed(0) + "/" + spieler.fuss.toFixed(1)); }); tasten.KeyW = false; setTimeout(() => document.title = "HANG " + spur.join(" ") + " | " + zustand(), 50); }
  // MG im Ringstand übernehmen und Dauerfeuer geben, bis der Lauf glüht
  if (param.has("mgtest")) {
    springe(9); unverwundbar = true; const R = STAND_MGS[1]; spieler.x = R.x; spieler.z = R.z + 1; spieler.fuss = hoehe(spieler.x, spieler.z);
    const a = ["Hinweis " + (aktionHier() || {}).text]; aktion(); a.push("waffe " + waffe + " " + vorrat.schuss + "/" + vorrat.reserve + " am " + !!spieler.amMG);
    spieler.yaw = 0; spieler.pitch = -0.05; feuerHalten = true; sim(3); a.push("nach 3 s " + vorrat.schuss + "/" + vorrat.reserve + " hitze " + mgLauf.hitze.toFixed(2) + " glueht " + mgLauf.ueberhitzt + " nachladen " + nachladen.toFixed(1));
    tasten.KeyW = true; sim(1); tasten.KeyW = false; a.push("bewegt " + Math.hypot(spieler.x - R.x, spieler.z - R.z).toFixed(2));
    feuerHalten = false; sim(4); a.push("abgekuehlt " + mgLauf.hitze.toFixed(2) + " glueht " + mgLauf.ueberhitzt);
    aktion(); a.push("verlassen waffe " + waffe + " " + vorrat.schuss + "/" + vorrat.reserve + " am " + !!spieler.amMG);
    setTimeout(() => document.title = "MGTEST " + a.join(" | "), 50);
  }
  // Haus im Weiler: durch die Tür hinein, Treppe hinauf, Scheibe einschießen
  if (param.has("haustest")) {
    springe(10); unverwundbar = true; for (const f of FEINDE) f.feuer = 1e9; PANZER.aktiv = false;
    const H = WEILER[0], a = ["haus " + H.x + "," + H.z + " boden " + H.boden.toFixed(2) + " oben " + (H.oberBoden || 0).toFixed(2) + " glas " + FENSTERGLAS.length];
    spieler.x = H.x - 1; spieler.z = H.z1 + 2.5; spieler.fuss = hoehe(spieler.x, spieler.z); spieler.yaw = 0; tasten.KeyW = true; sim(1.6); tasten.KeyW = false;
    a.push("drin " + (spieler.z < H.z1 - 0.3) + " z " + spieler.z.toFixed(1) + " fuss " + spieler.fuss.toFixed(2));
    spieler.x = H.x0 + H.d + 0.1; spieler.z = H.z0 + H.d + 0.5; spieler.fuss = H.boden; spieler.yaw = -Math.PI / 2; tasten.KeyW = true; sim(2.5); tasten.KeyW = false;
    a.push("treppe x " + spieler.x.toFixed(1) + " fuss " + spieler.fuss.toFixed(2) + " oben " + (Math.abs(spieler.fuss - H.oberBoden) < 0.1));
    spieler.yaw = 0; tasten.KeyW = true; sim(1.5); tasten.KeyW = false; a.push("oben weiter z " + spieler.z.toFixed(1) + " fuss " + spieler.fuss.toFixed(2));
    const k = FENSTERGLAS.find(q => q.aktiv && q.z0 > H.z1 - 0.5 && q.y0 > H.boden + 1.5);
    spieler.x = (k.x0 + k.x1) / 2; spieler.z = H.z1 - 1.5; spieler.fuss = H.oberBoden; camera.position.set(spieler.x, auge(), spieler.z);
    const ziel = new THREE.Vector3(spieler.x, (k.y0 + k.y1) / 2, k.z1 + 5), d = ziel.clone().sub(camera.position); spieler.yaw = Math.atan2(-d.x, -d.z); spieler.pitch = Math.asin(d.y / d.length()); camera.rotation.set(spieler.pitch, spieler.yaw, 0, "YXZ"); schussPause = 0; nachladen = 0; schiesse();
    a.push("scheibe kaputt " + !k.aktiv + " schuetzen " + lebende("haus"));
    setTimeout(() => document.title = "HAUSTEST " + a.join(" | "), 50);
  }
  // Einstieg: zur Reling, ins Netz, hinunter, loslassen, Fahrt bis zur Rampe, seitlich über Bord
  if (param.has("schifftest")) {
    unverwundbar = true; const a = ["anBord " + spieler.anBord + " fuss " + spieler.fuss.toFixed(1) + " ziel: " + ZIELE[0].text];
    spieler.yaw = Math.PI / 2; spieler.z = SCHIFF_Z; tasten.KeyW = true; sim(1.5); tasten.KeyW = false;
    a.push("an Reling x " + spieler.x.toFixed(2) + " fuss " + spieler.fuss.toFixed(2) + " hinweis " + (aktionHier() || {}).text); aktion();
    a.push("amNetz " + !!spieler.amNetz + " ziel: " + ZIELE[0].text); tasten.KeyS = true; sim(6); tasten.KeyS = false;
    a.push("unten fuss " + spieler.fuss.toFixed(2) + " boot " + schiffsDuenung().toFixed(2) + " hinweis " + (aktionHier() || {}).text);
    lasseNetzLos(); a.push("imBoot " + spieler.imBoot + " bootZeit " + bootZeit.toFixed(1));
    sim(60); a.push("nach 60 s boot z " + BOOT.z.toFixed(0) + " uhr " + $("uhr").textContent + " himmel " + scene.background.getHexString());
    sim(FAHRT - 60 + 1); a.push("rampe " + rampeUnten + " boot z " + BOOT.z.toFixed(0) + " uhr " + $("uhr").textContent);
    spieler.bx = 1.1; a.push("hinweis " + (aktionHier() || {}).text); springeUeberBord(); sim(1); a.push("draussen " + !spieler.imBoot + " x " + (spieler.x - BOOT.x).toFixed(1) + " fuss " + spieler.fuss.toFixed(2));
    setTimeout(() => document.title = "SCHIFFTEST " + a.join(" | "), 50);
  }
  // Rampenfenster: der Vordermann öffnet die Klappe und ruft
  if (param.has("klappe")) {
    unverwundbar = true; const a = ["hinweis " + (aktionHier() || {}).text]; aktion(); sim(1);
    a.push("offen " + !!BOOT.klappeOffen + " klappe " + BOOT.klappe.rotation.x.toFixed(2) + " auge " + (auge() - spieler.fuss).toFixed(2) + " platz bz " + spieler.bz.toFixed(1));
    sim(5); a.push("unter Beschuss offen " + !!BOOT.klappeOffen + " meldung " + $("meldung").textContent);
    tasten.KeyW = true; sim(2); tasten.KeyW = false; a.push("nach W noch bz " + spieler.bz.toFixed(1));
    setTimeout(() => document.title = "KLAPPE " + a.join(" | "), 50);
  }
  // Klappe auf See: der Vordermann öffnet sie selbst, Blick durch das Fenster
  if (param.has("klappeblick")) {
    unverwundbar = true; bootZeit = FAHRT * 0.45 - 0.5; if (param.has("kotzen")) for (const gi of GIS) if (gi.seekrank || gi.zustand === "boot" && gi.lx !== 0) { gi.seekrank = true; gi.uebel = 1.5; } sim(param.has("kotzen") ? 0.3 : 2); spieler.yaw = +(param.get("yaw") || 0); spieler.pitch = +(param.get("pitch") || 0);
    const gb = GIS.find(g => g.zustand === "boot"); BOOT.g.updateMatrixWorld(true); const inv = BOOT.g.matrixWorld.clone().invert(); const bb = new THREE.Box3().setFromObject(gb.g).applyMatrix4(inv);
    setTimeout(() => document.title = "KLAPPEBLICK fuesse " + bb.min.y.toFixed(2) + " offen " + !!BOOT.klappeOffen + " auge " + (auge() - spieler.fuss).toFixed(2) + " meldung " + $("meldung").textContent, 50);
  }
  // Fernglas: Komma im Ziffernblock
  if (param.has("fernglastest")) {
    springe(2); spieler.yaw = 0; spieler.pitch = 0.05; window.dispatchEvent(new KeyboardEvent("keydown", {code: "NumpadDecimal"})); sim(1);
    setTimeout(() => document.title = "FERNGLAS an " + fernglas + " fov " + camera.fov.toFixed(1) + " bild " + $("fernglas").style.display, 50);
  }
  // Tod durch S-Mine im Realismus-Modus: Außenansicht, Dialog erst nach der Sequenz
  if (param.has("minentod")) {
    springe(4); REAL = true; spieler.yaw = 0.4;
    explosion(spieler.x + 0.6, spieler.fuss + 1, spieler.z, 1, "smine");
    sim(+param.get("minentod") || 2);
    if (param.has("halt")) STERBEN.dauer = 999;
    setTimeout(() => document.title = "MINENTOD sterben " + !!STERBEN + " koerper " + !!(STERBEN && STERBEN.koerper) + " panel " + offenesPanel + " filter " + canvas.style.filter + " kamera " + camera.position.toArray().map(v => v.toFixed(1)) + " spieler " + [spieler.x, spieler.fuss, spieler.z].map(v => v.toFixed(1)) + (STERBEN && STERBEN.koerper ? " koerper " + STERBEN.koerper.g.position.toArray().map(v => v.toFixed(1)) + " liegt " + !!STERBEN.koerper.liegt + " zeit " + STERBEN.zeit.toFixed(1) : ""), 50);
  }
  // Neigen: Kamera seitlich versetzt und gekippt
  if (param.has("neigtest")) {
    springe(2); unverwundbar = true; spieler.yaw = 0; const x0 = spieler.x; tasten.Numpad1 = true; sim(0.6);
    setTimeout(() => document.title = "NEIGEN links versatz " + (camera.position.x - x0).toFixed(2) + " roll " + camera.rotation.z.toFixed(2), 50);
  }
  // Rauch: wie viele Verteidiger sehen dich am Strand?
  if (param.has("rauchtest")) {
    springe(2); unverwundbar = true; spieler.yaw = 0; let sahen = 0;
    sim(6, (i) => { if (i % 30 === 0) sahen += FEINDE.filter(f => f.lebt && f.sieht).length; });
    setTimeout(() => document.title = "RAUCH wetter " + umgebung.wetter + " wind " + umgebung.wind + " modus " + umgebung.rauch + " staerke " + rauchStaerke().toFixed(2) + " wolken " + RAUCHWOLKEN.length + " gesehen " + sahen + " schaden " + JSON.stringify(schadenNach), 50);
  }
  // Bresche: Bazooka-Rakete aufs Haus bei x = 40, danach ist die Wand an der Stelle offen
  if (param.has("breschetest")) {
    springe(5); unverwundbar = true; const H = HAEUSER.find(h => h.x === 40), vorher = H.bloecke.filter(b => !b.weg).length;
    const n = brecheHauswand(H.x + 3, H.boden + 1.2, H.z1 - 0.2, 1.7);
    const frei1 = frei(H.x + 3, H.boden + 1.2, H.z1 + 2, H.x + 3, H.boden + 1.2, H.z1 - 1.5, 0.1);
    spieler.x = H.x + 2; spieler.z = H.z1 + 7; spieler.fuss = hoehe(spieler.x, spieler.z); spieler.yaw = 0.15; spieler.pitch = 0.12;
    setTimeout(() => document.title = "BRESCHE bloecke " + vorher + " weg " + n + " durchsicht " + frei1, 50);
  }
  // Eigenbeschuss: Kamerad direkt vor dir, ein Schuss
  if (param.has("eigentest")) {
    springe(2); unverwundbar = true; const gi = GIS.find(g => g.zustand !== "gefallen" && g.zustand !== "boot" && !g.abwesend && g.g.visible);
    spieler.x = gi.g.position.x; spieler.z = gi.g.position.z + 4; spieler.fuss = Math.max(hoehe(spieler.x, spieler.z), PEGEL - 1.45); spieler.yaw = 0; spieler.pitch = -0.12;
    camera.position.set(spieler.x, auge(), spieler.z); camera.rotation.set(spieler.pitch, 0, 0, "YXZ"); gi.ziele = []; gi.zustand = "deckung"; gi.warte = 99;
    const vorher = gi.zustand; schiesse();
    const granate = GIS.find(g => g !== gi && g.zustand !== "gefallen" && g.zustand !== "boot" && !g.abwesend && g.g.visible);
    explosion(granate.g.position.x + 1, granate.g.position.y + 0.3, granate.g.position.z, 1, "granate");
    setTimeout(() => document.title = "EIGEN schuss " + vorher + " -> " + gi.zustand + " granate -> " + granate.zustand + " meldung " + $("meldung").textContent + " zaehler " + statistik.eigenbeschuss, 50);
  }
  // Seekrankheit: 70 s aufrecht in der Dünung
  if (param.has("seetest")) {
    unverwundbar = true; bootZeit = 10; const zeiten = []; let war = false;
    sim(param.has("geduckt") ? 150 : 70, (i) => { tasten.KeyW = !param.has("geduckt"); if (spieler.uebelGemeldet && !war) { war = true; zeiten.push("meldung " + (i / 60).toFixed(0) + "s"); } if (spieler.kotzt > 2.45) zeiten.push("kotzt " + (i / 60).toFixed(0) + "s"); }); tasten.KeyW = false;
    document.title = zeiten.join(" ");
    setTimeout(() => document.title = "SEE " + zeiten.join(" ") + " uebel " + (spieler.uebel || 0).toFixed(2) + " gekotzt " + (spieler.kotzt !== undefined) + " seekranke " + GIS.filter(g => g.seekrank).length + " im boot " + GIS.filter(g => g.zustand === "boot").length + " meldung " + $("meldung").textContent, 50);
  }
  // Letzter Mann fällt: mit dem Mann der nächsten Welle kommt ein Trupp
  if (param.has("trupptest")) {
    springe(+param.get("trupptest") || 9); unverwundbar = true;
    for (const gi of GIS) if (gi.zustand !== "gefallen" && gi.zustand !== "boot") gi.zustand = "gefallen";
    const vorher = kameradenFuerWechsel().length, alt = spielerName; $("nochmal").onclick(); sim(3);
    const neu = kameradenFuerWechsel();
    setTimeout(() => document.title = "TRUPP vorher " + vorher + " nachher " + neu.length + " " + alt + " -> " + spielerName + " | " + neu.map(g => g.name + "@" + g.x.toFixed(0) + "," + g.z.toFixed(0) + " " + g.zustand).join("; ") + " | " + $("meldung").textContent, 50);
  }
  // Fotograf: wo kauert er, wann geht er zurück?
  if (param.has("fototest")) {
    springe(1); unverwundbar = true; const F = FOTOGRAF, a = ["da " + !!F + (F ? " bei " + F.x.toFixed(1) + "," + F.z.toFixed(1) : "")];
    if (F) { spieler.x = F.x - 2; spieler.z = F.z + 3; spieler.fuss = Math.max(hoehe(spieler.x, spieler.z), PEGEL - 1.45); sim(2); a.push("meldung " + $("meldung").textContent); bootZeit = FAHRT + 96; sim(20); a.push("zurueck " + F.zurueck + " weg " + F.weg + " z " + F.z.toFixed(0)); }
    setTimeout(() => document.title = "FOTO " + a.join(" | ") + " | stimmen " + speechSynthesis.getVoices().map(v => v.name + " (" + v.lang + ")").join(", "), 50);
  }
  // Strandprofil: Höhe über dem Wasser entlang x = 8
  if (param.has("profil")) setTimeout(() => document.title = "PROFIL " + [80, 70, 60, 50, 40, 31, 25, 18, 12, 6, 0, -10, -20, -30, -40, -50, -57].map(z => z + ":" + hoehe(8, z).toFixed(2)).join(" "), 50);
  // Flut: Pegel nach der Landung
  if (param.has("fluttest")) {
    springe(1); unverwundbar = true; const a = ["start " + PEGEL.toFixed(2)];
    bootZeit = FAHRT + 120; sim(0.2); a.push("2 min (9 Uhr) " + PEGEL.toFixed(2) + " wasser " + wasserFlaeche.position.y.toFixed(2));
    bootZeit = FAHRT + 300; sim(0.2); a.push("5 min (12 Uhr) " + " ertrunken " + VERWUNDETE.filter(v => v.ertrunken).length + "/" + VERWUNDETE.length + " " + PEGEL.toFixed(2));
    setTimeout(() => document.title = "FLUT " + a.join(" | ") + " | rampenminen " + PFAHLMINEN.length, 50);
  }
  // Gangarten: je 2 s vorwärts, gemessen wird die Strecke und die Augenhöhe
  if (param.has("gangtest")) {
    springe(2); unverwundbar = true; spieler.yaw = 0; const a = [];
    const lauf = (name, setze) => { const z0 = spieler.z; tasten.KeyW = true; setze(true); sim(2); a.push(name + " " + ((z0 - spieler.z) / 2).toFixed(1) + " m/s auge " + (auge() - spieler.fuss).toFixed(2)); setze(false); tasten.KeyW = false; sim(0.5); };
    lauf("gehen", () => {}); lauf("rennen", (an) => { tasten.ShiftLeft = an; }); lauf("hocke", (an) => { tasten.KeyC = an; });
    lauf("gebueckt", (an) => { tasten.KeyC = an; tasten.ShiftLeft = an; });
    lauf("links gebueckt", (an) => { if (an) window.dispatchEvent(new KeyboardEvent("keydown", {code: "Numpad0"})); tasten.ShiftRight = an; if (!an) window.dispatchEvent(new KeyboardEvent("keydown", {code: "Numpad0"})); });
    window.dispatchEvent(new KeyboardEvent("keydown", {code: "Numpad2"})); lauf("robben", () => {});
    setTimeout(() => document.title = "GANG " + a.join(" | ") + " | liegt " + !!spieler.liegt, 50);
  }
  // Liegender Kamerad im Bild, von der Seite
  if (param.has("liegebild")) {
    springe(2); unverwundbar = true;
    const gi = GIS.find(g => g.zustand !== "gefallen" && g.zustand !== "boot" && !g.abwesend && g.g.visible);
    gi.x = 30; gi.z = -20; gi.zustand = "deckung"; gi.fest = true; gi.warte = 99; gi.ziele = []; gi.g.position.set(30, hoehe(30, -20), -20); gi.g.rotation.y = Math.PI;
    spieler.x = 33.5; spieler.z = -20.5; spieler.fuss = hoehe(33.5, -20.5); spieler.yaw = Math.PI / 2; spieler.pitch = -0.3;
  }
  // Lage der Kameraden: wie viele stehen, knien, liegen?
  if (param.has("lagetest")) {
    springe(+param.get("lagetest") || 3); unverwundbar = true; sim(8);
    const zaehl = () => { const z = {}; for (const gi of GIS) if (gi.zustand === "deckung") z[gi.lage || "?"] = (z[gi.lage || "?"] || 0) + 1; return JSON.stringify(z); };
    const a = ["mit Gegnern " + zaehl()];
    for (const f of FEINDE) if (f.lebt) { f.lebt = false; f.g.visible = false; }
    sim(3); a.push("ohne Gegner " + zaehl());
    setTimeout(() => document.title = "LAGE " + a.join(" | "), 50);
  }
  // Abspann zeigen (für ein Bild), nach param Sekunden
  if (param.has("abspanntest")) { zeigeAbspann(); const r = $("abspann").querySelector(".rolle"); r.style.animationDelay = "-" + (+param.get("abspanntest") || 20) + "s"; setTimeout(() => document.title = "ABSPANN sichtbar " + !$("abspann").hidden + " zeilen " + r.querySelectorAll("p").length, 300); }
  // Regenschauer: Schauer sofort beginnen lassen, nach 10 s und nach dem Ende messen
  if (param.has("schauertest")) {
    setzeUmgebung("historisch", "schauer"); umgebung.schauer.rest = 0; sim(10);
    const a = ["an " + umgebung.schauer.an + " s " + umgebung.schauer.s.toFixed(2) + " sicht " + umgebung.sicht.toFixed(2) + " nebel " + scene.fog.near.toFixed(0) + "/" + scene.fog.far.toFixed(0) + " regen " + regen.visible];
    umgebung.schauer.rest = 0; sim(10);
    a.push("an " + umgebung.schauer.an + " s " + umgebung.schauer.s.toFixed(2) + " sicht " + umgebung.sicht.toFixed(2) + " nebel " + scene.fog.near.toFixed(0) + "/" + scene.fog.far.toFixed(0) + " regen " + regen.visible);
    setTimeout(() => document.title = "SCHAUER " + a.join(" | ") + " | wahl " + [...document.querySelector("[data-wetter]").options].map(o => o.text).join(","), 50);
  }
  // Rettung: Kamerad wird im Wasser getroffen, packen und an den Kiesdamm ziehen
  if (param.has("rettungstest")) {
    springe(2); unverwundbar = true; const a = [];
    for (let i = 0; i < 40 * 60 && !RETTUNG.getroffen; i++) schritt(1 / 60);
    const v = VERWUNDETE.find(w => w.name);
    a.push("getroffen " + RETTUNG.getroffen + (v ? " " + v.name + " bei " + v.x.toFixed(0) + "," + v.z.toFixed(0) : "") + " meldung " + $("meldung").textContent);
    if (v) {
      spieler.x = v.x; spieler.z = v.z - 0.8; spieler.fuss = Math.max(hoehe(spieler.x, spieler.z), PEGEL - 1.45);
      a.push("angebot " + (aktionHier() || {}).text); aktion(); a.push("schleppt " + !!spieler.schleppt);
      spieler.yaw = 0; const z0 = spieler.z; sim(4, () => tasten.KeyW = true); a.push("bei " + spieler.x.toFixed(1) + "," + spieler.z.toFixed(1) + " igel " + Math.min(...IGEL.map(i => Math.hypot(i.x - spieler.x, i.z - spieler.z))).toFixed(1) + " kaesten " + kaestenBei(spieler.x, spieler.z).length); a.push("tempo " + ((z0 - spieler.z) / 4).toFixed(2) + " abstand " + Math.hypot(v.x - spieler.x, v.z - spieler.z).toFixed(2));
      if (param.has("bild")) { tasten.KeyW = false; spieler.yaw = Math.PI; spieler.pitch = -0.5; } else { sim(70, () => tasten.KeyW = true); tasten.KeyW = false; }
      a.push("gerettet " + !!v.gerettet + " zahl " + RETTUNG.gerettet + " ertrunken " + !!v.ertrunken + " z " + v.z.toFixed(0) + " meldung " + $("meldung").textContent);
    }
    setTimeout(() => document.title = "RETTUNG " + a.join(" | "), 50);
  }
  // Ausrüstung: Rollen im Boot, frische Munition nach Übernahme
  if (param.has("ausruestest")) {
    const a = ["rollen " + GIS.filter(g => g.i < 14).map(g => g.g.userData.rolle || "-").join(","), "offizier " + (GIS.find(g => g.g.userData.rolle === "offizier") || {}).name];
    springe(2); unverwundbar = true; vorrat.schuss = 0; vorrat.reserve = 0; vorrat.granaten = 0; sim(2);
    wechsleSoldat(true); a.push("nach uebernahme " + vorrat.schuss + "/" + vorrat.reserve + " gr " + vorrat.granaten);
    sim(20); a.push("huellen " + GIS.filter(g => g.g.userData.huelle && g.g.userData.huelle.visible).length + " aufnahmen " + AUFNAHMEN.filter(x => x.art === "bangalore" || x.art === "ladung").length);
    setTimeout(() => document.title = "AUSR " + a.join(" | "), 50);
  }
  if (param.has("ebbetest")) { sim(1); const p0 = PEGEL; statistik.start = laufzeit; sim(120); setTimeout(() => document.title = "EBBE lvl " + levelJetzt() + " start " + p0.toFixed(2) + " nach 2 min " + PEGEL.toFixed(2), 50); }
  // Feuer: Spieler steht im Brand, ein Kamerad läuft hinein, ein Gegner steht darin
  if (param.has("feuertest")) {
    springe(3); unverwundbar = true; const a = [];
    feuer(spieler.x, hoehe(spieler.x, spieler.z) + 0.1, spieler.z, 0.8, 30); sim(3); a.push("schaden " + JSON.stringify(schadenNach));
    const gi = GIS.find(g => g.zustand === "deckung" && g.g.visible); feuer(gi.x, hoehe(gi.x, gi.z) + 0.1, gi.z, 0.8, 30); sim(0.5); a.push("kamerad " + gi.zustand);
    const e = FEINDE.find(f => f.lebt); feuer(e.g.position.x, e.g.position.y + 0.1, e.g.position.z, 0.8, 30); sim(0.5); a.push("gegner lebt " + e.lebt);
    a.push("huelle " + spielerHuelle.visible);
    setTimeout(() => document.title = "FEUER " + a.join(" | "), 50);
  }
  // Boot: Lage, wer an der Rampe fällt, Volltreffer (bootlage=schwer), Übernahme im Boot
  if (param.has("boottest")) {
    unverwundbar = !param.has("verwundbar"); bootZeit = FAHRT - 30; const a = ["lage " + BOOT.lage + " faellt " + JSON.stringify(Object.keys(BOOT.faellt)) + " volltreffer " + BOOT.volltrefferVor.toFixed(1)];
    sim(30); a.push("vor rampe im boot " + GIS.filter(g => g.zustand === "boot").length + " tot im boot " + GIS.filter(g => g.i < 14 && g.zustand === "gefallen").length + " schaden " + JSON.stringify(schadenNach) + " meldung " + $("meldung").textContent);
    if (param.has("wechsel")) { const vorher = spielerName; const ok = wechsleSoldat(true); a.push("wechsel " + ok + " " + vorher + " -> " + spielerName + " imBoot " + spieler.imBoot + " platz " + spieler.bx.toFixed(2) + "," + spieler.bz.toFixed(2)); }
    sim(12); a.push("nach rampe gefallen " + GIS.filter(g => g.i < 14 && g.zustand === "gefallen").length);
    setTimeout(() => document.title = "BOOT " + a.join(" | "), 50);
  }
  // Sanitäter: verwundet, H ruft ihn, er kommt und verarztet
  if (param.has("santest")) {
    springe(3); unverwundbar = true; const a = []; spieler.leben = 50; if (REAL) { spieler.verwundet = true; spieler.verbunden = false; }
    const san = GIS.find(g => g.g.userData.rolle === "sanitaeter");
    if (san) { san.zustand = "deckung"; san.fest = true; if (san.g.parent !== scene) { san.g.parent.remove(san.g); scene.add(san.g); } san.g.visible = true; san.x = spieler.x + 14; san.z = spieler.z + 6; san.g.position.set(san.x, hoehe(san.x, san.z), san.z); }
    a.push("ruf " + rufeSanitaeter()); let t = 0; for (; t < 40 * 60 && sanEinsatz; t++) schritt(1 / 60);
    a.push("nach " + (t / 60).toFixed(1) + " s leben " + spieler.leben.toFixed(0) + " verbunden " + !!spieler.verbunden + " morphium " + !!spieler.morphium + " einsatz " + !!sanEinsatz + " meldung " + $("meldung").textContent);
    setTimeout(() => document.title = "SAN " + a.join(" | "), 50);
  }
  // Nachbarboot: alle im Boot tot, Übernahme im Boot nebenan; danach Rampe
  if (param.has("nachbartest")) {
    unverwundbar = true; bootZeit = FAHRT - 20; sim(1); const a = ["x vorher " + BOOT.x];
    for (const gi of GIS) if (gi.zustand === "boot") { gi.zustand = "gefallen"; gi.g.userData.fall = 0.01; }
    a.push("kameraden " + kameradenFuerWechsel().length + " nachbar " + nachbarbootFrei());
    const ok = wechsleSoldat(true); a.push("wechsel " + ok + " x nachher " + BOOT.x + " im boot " + GIS.filter(g => g.zustand === "boot").length + " name " + spielerName + " imBoot " + spieler.imBoot);
    sim(30); a.push("nach rampe draussen " + GIS.filter(g => g.i >= 400 && g.zustand !== "boot").length + " meldung " + $("meldung").textContent);
    setTimeout(() => document.title = "NACHBAR " + a.join(" | "), 50);
  }
  // Nächste Welle: keiner mehr da am Strand, neues Boot fährt an
  if (param.has("wellentest")) {
    try {
    springe(2); unverwundbar = true; sim(2); const p0 = PEGEL;
    for (const gi of GIS) if (gi.zustand !== "gefallen") { gi.zustand = "gefallen"; gi.g.visible = false; }
    $("nochmal").onclick(); const a = ["imBoot " + spieler.imBoot + " rampe " + rampeUnten + " im boot " + GIS.filter(g => g.zustand === "boot").length + " name " + spielerName];
    sim(40); a.push("nach 40 s rampe " + rampeUnten + " imBoot " + spieler.imBoot + " z " + spieler.z.toFixed(0) + " draussen " + GIS.filter(g => g.i >= 400 && g.zustand === "lauf" || g.i >= 400 && g.zustand === "deckung").length + " pegel " + p0.toFixed(2) + " -> " + PEGEL.toFixed(2) + " gelandete nachbarn " + BOOTE.filter(b => b.aus).map(b => b.z.toFixed(0)).join(","));
    setTimeout(() => document.title = "WELLE " + a.join(" | "), 50);
    } catch (err) { setTimeout(() => document.title = "WELLE FEHLER " + err.message + " " + (err.stack || "").split(String.fromCharCode(10)).slice(0, 3).join(" / "), 50); }
  }
  // Flammenwerfer: 15 m vor der Scharte der Kasematte im Osten
  if (param.has("flammtest")) {
    springe(4); unverwundbar = true; const B = BUNKER2, gi = GIS.find(g => g.g.userData.rolle === "flammenwerfer");
    if (gi.g.parent !== scene) { gi.g.parent.remove(gi.g); scene.add(gi.g); }
    gi.zustand = "deckung"; gi.fest = true; gi.flammAuftrag = true; gi.faellt = -1; gi.x = B.scharte.x + B.s * 12; gi.z = B.scharte.z + 8; gi.g.visible = true; gi.g.position.set(gi.x, hoehe(gi.x, gi.z), gi.z);
    const vorher = FEINDE.filter(f => f.gruppe === "bunker2" && f.lebt).length; sim(2);
    setTimeout(() => document.title = "FLAMME besatzung " + vorher + " -> " + FEINDE.filter(f => f.gruppe === "bunker2" && f.lebt).length + " brennstoff " + gi.brennstoff + " gesprengt " + B.gesprengt + " meldung " + $("meldung").textContent, 50);
  }
  // Stielgranaten: im Graben auf 15 m an einen Schützen heran
  if (param.has("stieltest")) {
    springe(5); unverwundbar = true; const f = FEINDE.find(q => q.gruppe === "graben" && q.lebt && q.art === "gewehr");
    spieler.x = f.g.position.x + 3; spieler.z = f.g.position.z + 15; spieler.fuss = hoehe(spieler.x, spieler.z);
    let geworfen = 0; sim(25, () => { geworfen = Math.max(geworfen, GRANATEN.filter(g => g.typ === "stiel").length); });
    setTimeout(() => document.title = "STIEL geworfen gleichzeitig " + geworfen + " schaden " + JSON.stringify(schadenNach), 50);
  }
  // Wetter und Tageszeit
  if (param.has("wettertest")) setTimeout(() => document.title = "WETTER " + JSON.stringify({zeit: umgebung.zeit, wetter: umgebung.wetter, sicht: umgebung.sicht, nebel: [scene.fog.near, scene.fog.far], sonne: sonne.intensity.toFixed(2), regen: !!(regen && regen.visible), uhr: $("uhr").textContent, titel: $("startTitel").textContent, knopf: $("los").textContent}), 50);
  schritt(0.016);
  if (param.has("zeige")) setTimeout(() => document.title = "ZEIGE pegel " + PEGEL.toFixed(2) + " bootzeit " + (bootZeit - FAHRT).toFixed(0) + " calls " + renderer.info.render.calls + " fov " + camera.fov.toFixed(1) + " fernrohr " + $("fernrohr").style.display + " visier " + $("visier").style.display + " nachladen " + nachladen.toFixed(2) + " muendung " + muendung.visible + " schuesse " + statistik.schuesse + " pause " + schussPause.toFixed(2) + " | " + zustand(), 3000);
}
requestAnimationFrame(schleife);
</script>
</body>
</html>
