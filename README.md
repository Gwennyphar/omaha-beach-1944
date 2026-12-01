# Omaha Beach 1944 (Easy Red – WN 62)

Ein 3D-Ego-Shooter im Browser über die Landung der 1. US-Infanteriedivision am **6. Juni 1944** im Abschnitt **Easy Red** vor dem deutschen Widerstandsnest **WN 62** in der Normandie. Das ganze Spiel steckt in einer einzigen Datei (`index.html`). Es braucht keine Installation und läuft direkt über GitHub Pages:

**▶ [Jetzt spielen](https://gwennyphar.github.io/omaha-beach-1944/)**

## Die drei Level

1. **Omaha Beach** – 6. Juni 1944, zweite Welle gegen 7 Uhr. Kurz vor 4 Uhr an Deck des Truppentransporters, über die Netze hinunter ins schwankende Landungsboot, drei Stunden Fahrt durch raue See (im Spiel drei Minuten). Dann fällt die Rampe: Panzersperren im Wasser, offener Strand, Kiesdamm, Stacheldraht, Minen, der Steilhang und oben das Widerstandsnest mit Laufgräben, Ringständen und zwei Kasematten.
2. **Gegenangriff** – am Nachmittag. Den eroberten Laufgraben gegen drei Wellen deutscher Reserven halten.
3. **Bocage** – Juni 1944, am Abend. Hohlwege zwischen Wallhecken, ein Panzer IV und ein Weiler, in dem Schützen hinter den Fenstern sitzen.

Ein Level wird frei, sobald das vorige geschafft ist. Geschaffte Level und ihre Abschnitte lassen sich danach direkt anwählen.

## Was das Spiel ausmacht

- **Nahtloser Ablauf ohne Abkürzung:** Einstieg über die Netze, die Fahrt mit Uhr und Durchsagen des Bootsführers, „Noch eine Minute!“, „Dreißig Sekunden!“, Treffer auf die Nachbarboote, dann die Rampe. Nichts davon lässt sich überspringen.
- **Im Boot dicht gedrängt:** Man bleibt an seinem Platz, schaut mit ↑ oder W über die Bordwand, und der Vordermann öffnet auf Zuruf die Stahlklappe im Rampenfenster. Unter Beschuss macht er sie selbst wieder zu. Nach dem Fallen der Rampe kann man seitlich über die Bordwand springen.
- **Gefallene bleiben gefallen:** Stirbt man, übernimmt ein Kamerad in der Nähe. Ist keiner mehr da, kommt ein Mann der nächsten Welle. Wer gefallen ist, taucht auch in späteren Leveln nicht wieder auf, andere Kompanien rücken nach. Erfahrene Soldaten aus Nordafrika und Sizilien werden seltener getroffen.
- **Realismus-Modus:** Ein Treffer verwundet schwer, ein zweiter tötet. Es gibt keine Selbstheilung, man blutet, bis man sich verbindet. Verwundungen werden drastisch gezeigt.
- **Begehbare Stellungen:** Bunker, Unterstände und Häuser mit Treppen und Obergeschoss. Fensterscheiben zerspringen unter Beschuss. Verlassene MG 42 lassen sich übernehmen, mit Dauerfeuer und überhitzendem Lauf.
- **Waffen und Ausrüstung:** M1 Garand mit dem „Ping“ des leeren Ladestreifens, Springfield M1903A4 mit Weaver-Zielfernrohr, Bazooka, Handgranaten, Bangalore-Torpedos, Sprengladungen und das Fernglas M3. Die Verteidiger werfen Stielhandgranaten.
- **Wetter:** „wie es war“ (bedeckt, windig, raue See) oder „Zufall“. Die Tageszeit ist in jedem Level die historische.
- **Spielstand:** Der Browser merkt sich den zuletzt erreichten Abschnitt. Auf dem Startbildschirm geht es mit „Fortsetzen“ weiter.

Alle Namen im Spiel sind erfunden. Die Rollen dagegen hat es an diesem Tag gegeben.

## Steuerung

| Taste | Funktion |
|---|---|
| W A S D / Pfeiltasten | gehen · Umschalt rennen · Leertaste springen |
| C / 0 im Ziffernblock / Einfg | ducken |
| Y / X | zur Seite neigen, um an Deckung vorbeizuschauen |
| Maus | umsehen · links schießen · rechts über Kimme und Korn zielen (schießen auch mit Strg oder Eingabe) |
| Q / 1–3 | Waffe wechseln |
| R | nachladen |
| G | Handgranate werfen |
| E | aufheben und benutzen: Munition, Bangalore, Sprengladung, MG 42, Klappe im Boot |
| B | Fernglas |
| H | Verbandspäckchen anlegen |
| T | ein Kamerad übernimmt |
| Esc | Pause |

**Für Linkshänder** (Maus links, Pfeiltasten rechts) liegt alles auch auf dem Block über den Pfeiltasten und dem Ziffernblock:

| Taste | wie |
|---|---|
| Entf | E (Aktion, MG, Klappe) |
| Ende | R (nachladen) |
| Bild↓ | G (Granate) |
| Pos1 | Q (Waffe wechseln) |
| Bild↑ | H (verbinden) |
| Rück | T (Kamerad übernimmt) |
| 0 im Ziffernblock | ducken |
| , im Ziffernblock | B (Fernglas) |
| 1 / 3 im Ziffernblock | nach links / rechts neigen |

## Selbst bauen

`index.html` wird aus den Teilen im Ordner `quelle/` zusammengesetzt:

```
node baue.js
```

Das Spiel nutzt [three.js](https://threejs.org/) 0.160, geladen über ein CDN.
