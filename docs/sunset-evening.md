# Sunset Hills: Golden Hour bis Blue Hour

Der Sonnenuntergang läuft über die gesamte Renndistanz von drei Runden. Die
Sonne sinkt hinter die Hügel; der Himmel geht von Apricot über Rosa/Lavendel
in Dunkelblau über. An der Rundengrenze gibt es keinen Neustart des Lichts.
Himmel und helle Grundstückskanten bekommen Abendfarben; die statischen
Gebäudegrafiken werden aus Leistungsgründen nur einmal gezeichnet.
Straße, Fahrzeuge und HUD erhalten keinen vollflächigen Farbfilter.

## Szenen

| Ort | Szene |
| --- | --- |
| 135, Pink Palace | Hochzeit mit Blumenbogen, Paar, Gästen und weißem Cabrio in der vorhandenen Vorfahrt |
| 424, 435 und 446, rechte Hangseite | Erst Liegen unter gestreiften Schirmen, dann ein türkis leuchtender Pool mit Flamingo und Tänzern, zuletzt ein DJ mit Tanzfläche |
| 790–905, linke Aussichtspassage | Ein Paar am Geländer neben seinem Cabrio, dahinter die bewohnten Hänge mit beleuchteten Straßen und die Skyline |
| 930, rechter Hang | Kleine Sonnenuhr am Gehweg; direkt gezeichnet, ohne eigene Grafikfläche |
| 1060, rechte Villenzufahrt | Filmset mit Kamerakran, Stativen, Crew, Cabrio und langsam über die Fassade wanderndem Licht |

Die drei Terrassen folgen dem Gefälle der Linkskurve. So bleibt die Party
länger sichtbar und die Sicht auf die Umleitung frei. Bei reduzierter
Bewegung ruhen die Tänzer, der Flamingo und die Wellen. Die Villen haben
je nach Baustil Ziegeldächer, Fensterläden, Glasbalkone und Blumenkästen.
Mit der Dämmerung leuchten einzelne Fenster auf.

An den Kuppen kommt die Stadt über dem Hügelkamm zum Vorschein. Die Höhe
der Skyline folgt der interpolierten Höhe des Fahrzeugs auf der Strecke.
Der Schriftzug SUNSET HILLS hat eine dunkle Kontur vor der Sonne und
leuchtet abends auf.

Die künstlichen Taleinschnitte wurden nach Rückmeldung zu ihrer steilen,
unnatürlichen Form vollständig entfernt. Der Hintergrund verwendet wieder
die ursprüngliche, periodische Hügelkontur. Häuser und Schriftzug bleiben an
diesem Gelände verankert. Fenster- und Straßenlichter liegen in einem kleinen,
einmal vorbereiteten Bild an den passenden Positionen auf dem Hang.

## Prüfung der neuen Terrassen und der Skyline

`hills-neighborhood` prüft die Sicht auf alle drei Terrassen einzeln.
`hills-evening` vergleicht das Bild auf der Kuppe mit und ohne Stadt und
prüft den transparenten Abstand zwischen den Grafiken für Tag und Nacht.
Dieser Abstand verhindert eine feine horizontale Linie am Nachthimmel.

Beim Vergleich mit Version `4507f1d` dauerten die drei Runden mit denselben
Lenkeingaben und fünf Gegnern in beiden Versionen 2:10,824 Minuten.
In Chromium mit zweifacher CPU-Drosselung lag der Median der Bildabstände
in allen vier Stichproben bei 16,7 ms. Die rechnerische Größe der
Grafikflächen stieg von 21,1 auf 23,0 MiB. In den 480 Fahrbildern gab es
keine Schreibzugriffe auf Hilfsflächen. Der Test simuliert kein konkretes
Handymodell.

| Zeichenzeit im 95. Perzentil | Vorher | Jetzt |
| --- | ---: | ---: |
| Party in Runde 1 | 11,7 ms | 9,8 ms |
| Party in Runde 3 | 12,2 ms | 10,4 ms |
| Umleitung in Runde 3 | 9,7 ms | 12,9 ms |
| Aussicht in Runde 3 | 9,9 ms | 10,0 ms |

## Frühere Korrektur des Abendlichts

Die erste Abendlicht-Version verursachte auf dem Gerät des Nutzers starkes
Ruckeln. Die vielen Farbvarianten, doppelte Zeichnung der Gebäude und laufende
Neuzusammensetzung großer Hintergrundflächen wurden deshalb entfernt.

Gebäude und Hintergrund bleiben während der Fahrt unveränderte Grafikflächen
und werden jeweils einmal gezeichnet. Nur die Deckkraft einer vorbereiteten
Lichtebene ändert sich. Sonnenuntergang, Szenen und ihre kleinen lokalen
Animationen bleiben erhalten. Die Farben der Grundstückskanten werden nur
bei einem neuen kleinen Zeitabschnitt berechnet, nicht in jedem Bild.

`hills-evening` prüft zusätzlich, dass die Fahrt keine Canvas-Flächen anlegt
oder beschreibt: Eine bloß wiederverwendete, aber ständig neu bemalte Fläche
kann weiterhin teure Texturübertragungen auslösen. Die vollständige Kontur
wird auf den ursprünglichen Verlauf und ihre maximale Steigung geprüft.
`hills-neighborhood` fährt eine ganze Runde und prüft Tragflächen und Sicht.

Ein Vergleich im Browser mit zweifacher CPU-Drosselung ergab:

| Messgröße | Gemeldete Ruckelversion | Korrektur |
| --- | ---: | ---: |
| Erzeugte Canvas-Flächen | 109 | 35 |
| Rechnerische RGBA-Flächengröße | 74,4 MiB | 21,0 MiB |
| Schreibzugriffe auf Hilfsflächen in 240 Fahrbildern | 112 | 0 |
| 95. Perzentil der Zeichenzeit, Runde 1 / 3 | 18,1 / 18,4 ms | 14,0 / 9,2 ms |

Die Bildabstände lagen in diesem Cloud-Vergleich überwiegend bei 16,7 ms,
im 95. Perzentil bei 33,4 ms. Das starke Ruckeln des echten Geräts wurde hier
nicht identisch reproduziert; die strukturellen Mehrkosten sind beseitigt.
Die Flächengröße ist eine Berechnung aus Pixelmaßen, keine VRAM-Messung.
Die alte Version vor dem Abendlicht wurde als zusätzliche Referenz erfasst;
ihre Bildabstände sind wegen eines gleichzeitig laufenden Tests nicht direkt
vergleichbar. Handy-FPS bleiben vom konkreten Gerät abhängig.

Belege: [Vergleich und Prüfungen](evidence/hills-stutter-fix.json).

Die kaum sichtbare Glasvilla wurde auf Wunsch entfernt. Ihre Grafikfläche
von 500 × 400 Pixeln (rechnerisch 0,76 MiB RGBA) wird nicht mehr angelegt.
Die Sonnenuhr wird aus wenigen Formen direkt gezeichnet.
