// Spiel zusammensetzen: die Teile in quelle\ werden mit Zeilenumbruch aneinandergehängt -> index.html
// Die Fotos aus bilder\capa\web (verkleinert, JPEG) werden als Daten eingebettet, damit das Spiel eine einzige Datei bleibt.
// Aufruf: node baue.js
const fs = require("fs"), path = require("path");
const teile = ["teil1_kopf.html", "teil2_grundlagen.js", "teil3_welt.js", "teil3b_strand.js", "teil4_spiel.js", "teil4c_ausbau.js", "teil5_start.js"];
let inhalt = teile.map(t => fs.readFileSync(path.join(__dirname, "quelle", t), "utf8")).join("\n");

// Fotos einbetten: Schlüssel = Dateiname ohne Endung
const web = path.join(__dirname, "bilder", "capa", "web"), daten = {};
if (fs.existsSync(web)) for (const f of fs.readdirSync(web).filter(f => /\.jpe?g$/i.test(f))) daten[f.replace(/\.[^.]+$/, "")] = "data:image/jpeg;base64," + fs.readFileSync(path.join(web, f)).toString("base64");
const platzhalter = "const CAPA_DATEN = {};";
if (!inhalt.includes(platzhalter)) throw new Error("Platzhalter für die Fotos fehlt");
inhalt = inhalt.replace(platzhalter, "const CAPA_DATEN = " + JSON.stringify(daten) + ";");

fs.writeFileSync(path.join(__dirname, "index.html"), inhalt);
console.log("index.html gebaut: " + teile.length + " Teile, " + Object.keys(daten).length + " Fotos eingebettet, " + Math.round(inhalt.length / 1024) + " KB");
