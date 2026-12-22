# Dash Racer

Ein Arcade-Rennspiel im Retro-Neonstil mit 20 Strecken, fünf Gegnern und
Boosts. Es läuft im Browser mit WebGL und Canvas 2D. Vite dient zum
Entwickeln und Erstellen der statischen Ausgabe. Es gibt aktuell keinen
Anwendungsserver und keine Gemini-Integration.

## Lokal starten

Node.js und npm werden benötigt. Der Ausgangsstand wurde mit Node.js 24.19.0
und npm 11.9.0 geprüft; eine verbindliche Node-Version ist noch nicht festgelegt.

```sh
npm ci
npm run dev -- --strictPort
```

Der Entwicklungsserver verwendet Port 3000. Statische Ausgabe erstellen und prüfen:

```sh
npm run build
npm run preview -- --host 127.0.0.1
```

Keine API-Schlüssel oder `.env.local` sind für das aktuelle Spiel nötig. Die
Schriftart wird von Google Fonts geladen; ohne Zugriff erscheint eine
Ersatzschrift. `DISABLE_HMR=true` schaltet HMR und Dateibeobachtung aus.

## Strecken

Die ersten vier Strecken greifen das Synthwave-Motiv auf.

| Level | Strecke | Atmosphäre |
| --- | --- | --- |
| 1 | Neon City | Neonlichter, Innenstadt und Brücke |
| 2 | Ocean Drive | Küste, Palmen und wechselnder Abendhimmel |
| 3 | Sunset Hills | Beverly Hills der 80er, Villen, Pools und geschwungene Hügelstraßen |
| 4 | Midnight Highway | Violett-schwarze Nacht, Sci-Fi-Neonzeichen, Gegenverkehr und Überführungen |

Die bisherigen Sonderwelten sind weiterhin als Level 5 **Dream Odyssey**
(Tundra, Arktis, Dalí und Unterwasser) und Level 6 **Space Wave** spielbar.
Level 7 **Paradise Circuit** ergänzt eine Runde über fünf tropische Inseln.
Level 8 **Orbital Passage** führt als lineares Rennen durch eine Raumstation:
sechs Bereiche, eine Frachterlandung, ein Shuttle-Start und etwa 1:45 Minuten
mit Turbos.
[Strecke und Prüfung](docs/orbital-passage.md).
Level 9 **Coast to Coast** führt von New York über den Mississippi, Cedar Falls,
die Rockies, den Grand Canyon und Las Vegas bis zum Pazifik. Die Fahrt dauert
mit Turbo etwa 2:10 Minuten. [Strecke](docs/level-concepts/coast-to-coast.md).

**Mars Colony** ist die dritte Strecke in Deep Space. In Ares 07 fahren
sechs Autos heimlich drei Runden auf den Transportwegen der Mine. Hinter dem
Schaufelradbagger führt der breite Erztunnel links weiter. Rechts ist der
Wartungsstollen rund 34 Meter kürzer. Pro Runde gibt es einen freien Turbo,
einen zwischen Pylonen und einen vor einer Absperrung. Die Fahrt dauert
etwa 2:10 Minuten.

**Alien Paradise** schließt Deep Space ab. Die drei Runden führen von der
Lagune durch den lebenden Wald und über eine Schlucht in zwei Kristallhöhlen.
Links liegt die breite Halle mit dem Wasserfall. Die schmale Nadel rechts
spart bei freier Fahrt knapp eine Sekunde pro Runde. Pro Runde gibt es drei
Turbos. Beim letzten Höhlenausgang erreichen die Himmelsrochen die Sonnenkorona.

**Onyx Lake** ist die vierte Strecke in Night Run. Das Rennen führt vom
Sommerfestival 1989 über den Salzsee, durch einen blauen Rastertunnel und
zwischen Spiegelwänden zurück zur Hauptbühne. Die Ziellinie liegt direkt
unter dem DJ-Pult. Die Fahrt dauert rund 2:10 Minuten. Vier Turbos sind frei zugänglich,
sechs weitere liegen zwischen Pylonen vor einer Absperrung.

**Drive-In Dreams** schließt Dreamland mit einer rund 2:10 Minuten langen
Fahrt ab. Im Autokino von 1987 führen zwei Leinwanddurchfahrten in ein
Filmprogramm mit Dampflok, Schwarz-Weiß-Monster und fliegenden Untertassen
und wieder zurück. Die Rekorde für die frühere Strecke Blackout bleiben
getrennt im Browser gespeichert.

Auf **Redline Rush**, **Backyard Blast** und **Concrete River**
folgen die vier Strecken von **World Wonders**.
Die Auswahl umfasst Venice, Kyoto, Andes und
[Egypt](docs/level-concepts/egypt.md). In Egypt führen drei Runden vom Tal
der Könige durch die Pyramide bis ans Nilufer. Die Fahrt dauert rund 2:10 Minuten.

Alle 20 Strecken sind frei auswählbar. Medaillen, gespeicherter Fortschritt
und Freischaltschwellen sind noch nicht implementiert.

Der Highway hat eine getrennte Gegenfahrbahn und Leitplanken auf der Rennstrecke.
Autos fahren über zwei Hochstraßen, und Schnellzüge werden bei der Annäherung
an zwei Bahnüberführungen einmal je Runde ausgelöst. Dieser Umgebungsverkehr
fährt außerhalb der Rennspuren; die fünf Renngegner verwenden das gemeinsame
Kollisionsmodell. Sunset Hills und Midnight Highway sind Rundkurse mit drei Runden.

## Steuerung

| Aktion | Tastatur | Touch / Maus |
| --- | --- | --- |
| Lenken | Pfeile links/rechts oder A/D | Pfeilflächen unten halten |
| Boost | Leertaste, Pfeil hoch oder W | Boost-Anzeige rechts antippen |
| Pause | Escape | Noch keine Pause-Schaltfläche vorhanden |

Das Auto beschleunigt automatisch. Blitze geben Boost-Ladungen, maximal drei.
Im Space-Level geben fünf Energiekugeln eine Ladung; Pfeilfelder auf der Strecke
lösen einen zusätzlichen Turbo aus.

Beim ersten Start wird ein dreistelliger Fahrername aus Buchstaben und Zahlen
gespeichert; „Options“ in der Levelauswahl erlaubt Änderungen.
Nach dem Rennen zeigt das Scoreboard alle Fahrer mit Gesamtzeiten und kleinen
Pokalen für Platz 1–3. „Continue“ führt zur Levelauswahl zurück.
[Namenseingabe, Zeitmessung und Browserprüfung](docs/race-scoreboard.md).

Die fünf Gegner haben eigene Fahrerprofile, planen Überholmanöver gegen alle
Rennwagen und sammeln Turbo-Ladungen. Führende Gegner behalten ihr eigenes
Tempo. Turbo-Pickups kehren nach 1,5 Sekunden zurück; das neue Modell und seine
Browserprüfungen sind in [Gegner-KI](docs/racecraft.md) beschrieben.

## Im Browser über GitHub Pages spielen

Der Workflow `.github/workflows/pages.yml` baut das Spiel bei jedem Push auf
`main` und veröffentlicht ausschließlich die statische Ausgabe aus `dist`.
Er verwendet den von GitHub Pages gemeldeten Basis-Pfad. Zusätzliche
API-Schlüssel oder Deployment-Secrets sind dafür nicht nötig.

Einmalig im Repository **Settings → Pages → Build and deployment → Source**
auf **GitHub Actions** stellen. Falls der erste Lauf vorher fehlgeschlagen ist,
unter **Actions → Deploy game to GitHub Pages → Run workflow** erneut starten.
Die bestätigte Spieladresse erscheint nach erfolgreicher Veröffentlichung in
den Pages-Einstellungen und im Deployment des Workflows.

## Ausgangspunkt für die Weiterentwicklung

- [Reihenfolge der Streckenüberarbeitungen](docs/streckenplan.md)
- [Architektur und Spielregeln](docs/architecture.md)
- [NEON AFTERGLOW und die neuen Strecken](docs/neon-afterglow.md)
- [Bestandsaufnahme, Prüfungen und priorisierte Aufgaben](docs/assessment.md)
- [Messdaten des Ausgangsstands](docs/evidence/baseline-2026-10-08.json)

Die historischen Messdaten bleiben als Ausgangspunkt erhalten. Nachträge
beschreiben die inzwischen umgesetzten Änderungen und aktuelle Prüfungen.
Es gibt noch keinen CI-Testlauf. Die Browser-Prüfskripte und ihre zusätzlichen
Voraussetzungen sind in der Bestandsaufnahme beschrieben.
