# Ocean Drive – Malibu Weekend

Drei Runden zu je 1.250 Segmenten führen vom warmen Nachmittag über einen
korallenroten Sonnenuntergang bis zur Mondnacht. Die 2,5D-Projektion der
Straße, die Fahrphysik und die Positionen von Blitzen und Hindernissen
bleiben erhalten.

## Küstenpanorama und Licht

`drawMalibuSky` verwendet den Rennfortschritt für den Farbwechsel und die
Position innerhalb der Runde für die Blickrichtung. Über der ersten Bucht
steht die gestreifte Sonne in Runde zwei knapp über dem Horizont. Nachts
streicht der Lichtkegel des Leuchtturms über die Bucht. Die Sternschnuppe
bleibt der letzten Zielgeraden vorbehalten.

Hinter dem Strand liegt eine gemeinsame Wasserfläche mit gebrochenen
Lichtreflexen. Zwei gegeneinander versetzte Schaumkanten folgen der im
Straßenraum verankerten Uferlinie. Am Pier wird das Ufer lokal schmaler.
Die Landzunge trägt einen Leuchtturm, ein Wärterhaus und Brandungsfelsen.

## Buchten und Fahrzeuge

Sieben größere Boote verteilen sich auf zwei Buchten und den Blick aufs
offene Meer bei Timi. Hinzu kommen das Beiboot der Jacht und zwei Boote
am Pier. `oceanBerthProjection` berechnet die Position aus der Entfernung
zum Ankerplatz und der Wassertiefe im Bild. Nahe Rümpfe ziehen schneller
vorbei als die Segel weiter draußen. Die Boote liegen in der Zeichenreihenfolge
zwischen der gegenüberliegenden Felswand und dem nahen Ufer. So bleiben die
Masten vor dem Felsen und der Strand verdeckt den unteren Teil des Boots
bei der Annäherung an die Kuppe.

Der rote Rettungswagen bei Segment 278 ist von schräg vorne zu sehen.
Zum gelben Strandwagen bei Segment 814 gehören das außen montierte Reserverad,
ein Surfbrett und eine Kühlbox. Beide haben einen offenen Innenraum mit
Überrollbügel. Zwischen dem Malibu-Kiosk und dem Eisstand bleibt der Blick
auf die große Jacht frei.

## Strand über drei Runden

Am Startstrand trifft man zunächst auf Urlauber mit Schirm und Handtüchern.
Beim zweiten Besuch werden Lautsprecher getragen und die ersten Lampen
leuchten. In der dritten Runde spielen DJ und Saxofonist neben dem Feuer.
Für die Auswahl zählt die Runde des sichtbaren Abschnitts. Die Nachtparty
ist dadurch schon vor dem Überqueren der Linie zu Runde drei sichtbar.

Bei Segment 1120 versorgen die Helfer in den ersten beiden Runden den
gestrandeten Wal. In der dritten schwimmt er mit bewegter Fluke und
sprühender Atemfontäne vor der Küste.

## Geschlossene Fahrbahn und Felsfüße

Ein durchgehender Bodenstreifen verbindet den Straßenrand mit den wechselnd
zurückgesetzten Felsfüßen. Der bisherige Felsboden endete an diesen Füßen,
sodass zwischen Felswand und Seitenstreifen der Hintergrund sichtbar blieb.

Ocean Drive schneidet die Nahgrenze von 64 Welteinheiten jetzt vor der
Perspektivprojektion ab. Die Höhe des abgeschnittenen Endpunkts, Kurvenversatz
und Felsquerschnitt werden interpoliert. Die projizierte Geländehöhe bleibt
auch unterhalb des Bildrands erhalten; zuvor wurde die Felsfläche aus einer
bereits auf den Bildrand begrenzten Straßenhöhe erneut skaliert. Fahrbahn,
Strand und Felsen verwenden dadurch zusammenpassende Endpunkte an Steigungen
und Kuppen. Die Projektion der anderen Level bleibt erhalten.

## Sandstein und Bewuchs

Die rotgoldenen Schichten werden in der Dämmerung violett. Eine niedrigere
Geländesilhouette auf der gegenüberliegenden Seite lässt die Abendsonne
sichtbar. Gräser, kleine Blüten und windgebeugte Bäume folgen denselben
Felsquerschnitten wie die Wand. Eine lokale Zufallsfolge erzeugt die
Pflanzen einmal pro Streckenaufbau.

## Rechtwinkliger Pier mit Haus und Bootsanlegern

Der Pier steht in den Segmenten 943–970 auf der bestehenden langen Geraden
nach der großen Linkskurve im hinteren Streckenteil. Der Bereich 900–979
verläuft gerade; die gesamte Marina liegt darin. Dieser Platz bietet eine
bessere Annäherung als die kurze mittlere Gerade an der Kuppe. Die andere
mittlere Gerade enthält bereits den Felsdurchbruch. Für die vorhandene
Strecke wurde die gut einsehbare lange Gerade gewählt.

Der Holzsteg verläuft bei Segment 957 rechtwinklig zur Straße vom Strand
aus ins Wasser. Eine größere Plattform trägt ein türkisfarbenes Bootshaus
mit Satteldach, warmer Fensterbeleuchtung und einer Tür zum Steg.
Hausboden und Plattform haben dieselbe Höhe. Eine sanfte Hafeneinbuchtung
zieht die Wassergrenze von Lane 3,8 bis auf 2,7 am Steg zurück. Der Pier reicht
weiterhin rechtwinklig ins Wasser; die Einbuchtung macht den langen Abschnitt
über Wasser und die verankerte Plattform deutlicher sichtbar. Holzpfähle unter Plattform
und Steg reichen bis unter die Wasserfläche. Bohlen, Geländer und zwei
Lampen ergänzen die Konstruktion.

Zwei schmale Anleger zweigen entlang der Küste ab. Motorboot und Segelboot
liegen neben ihnen im Wasser und sind mit kurzen Leinen verbunden. Die
Rümpfe reichen unter die Wasserlinie; die Boote stehen nicht auf dem Deck.
Der ehemalige diagonale Pier mit offener Aussichtsplattform entfällt.

Steg, Plattform, Haus, Dach, Pfähle und Boote bilden ein zusammenhängendes
räumliches Modell. Seine Flächen werden beim Aufbau in Tiefenabschnitte
geteilt und zusammen mit Strand, Wasser und davorliegendem Gelände
gezeichnet. Eine gemeinsame seitliche Projektion hält den Steg gerade.
Die Nahgrenze schneidet auch die Modellflächen in Weltkoordinaten ab.

## Sichtbarriere an der Küstenkuppe

Zwischen den Segmenten 595 und 686 rahmen 25 unregelmäßig verteilte
Findlingsgruppen mit dichtem Grün die Strandseite ein.
Die letzten Gruppen werden niedriger, sodass der Blick wieder aufgeht.
Die Pflanzen sitzen auf der Hecke und wachsen über die Felsen.
Fünf unterschiedliche Grundproportionen verändern Breite, Höhe und Neigung
der einzelnen Steine. Zwei Findlinge bei 595 und 623 tragen große, einfache
Moai-inspirierte Steinreliefs mit schwerem Brauenwulst, langen Nasen,
geschlossenen Lippen und breitem Kinn. Die beiden Kopfsteine sind schmaler
und höher. Steinfarbene Lichtflächen und dunkle Vertiefungen ersetzen die
aufgemalten Zähne und Ornamente; der Findling selbst bildet den Kopf.
Ein weiterer bei 642 trägt eine
kleine ockerfarbene Jagdszene mit Bogen und Hirsch. Die Malereien bleiben auf
diese drei Steine beschränkt und werden an ihre Oberflächen angepasst.

Der alte Küstenbaum steht vor der Barriere. Ein privater Zufallsgenerator
erzeugt die Formen einmal als wiederverwendbare Canvaspfade. Gruppen
außerhalb des Bildes werden vor dem Zeichnen verworfen.

## Zielgerade und Sternschnuppe

Der bisherige Streckenaufbau wurde bei Segment 1150 mitten in der letzten
Linkskurve abgeschnitten. Jetzt läuft diese Kurve bis 1180 aus. Es folgen
70 gerade Segmente vor der Start-/Ziellinie bei 1250: etwa 2,43 Sekunden bei
402 km/h und 2,92 Sekunden bei 335 km/h. Die ersten 1150 Straßenabschnitte
behalten ihre Kurven und Höhen. Die neue Gerade gleicht den kleinen restlichen
Höhenunterschied sanft aus und trifft die Startstraße ohne Höhensprung.

Die Sternschnuppe begleitet in Runde drei die letzten 60 bis sechs Segmente
vor der Linie, vollständig innerhalb dieser Geraden. Die Spielregeln für
Runden, Platzierung und Zieleinlauf verwenden die reguläre Streckenlänge;
der bisherige Kurvenpunkt zählt keine Runde mehr. Die übrigen Level behalten
ihre Streckenlängen und ihre Ziele. Der dekorative Ocean-Drive-Zielbogen
entfällt; die aufgemalte Ziellinie bleibt.

Beim Wechsel von Runde zwei in Runde drei erscheint „LAST LAP“ einmal für
1,5 Sekunden in der Mitte. Die Neon-Schrift hat eine cyanfarbene Kontur und
eine durchscheinende blaue Füllung. Sie besitzt keine Hintergrundfläche und
blinkt nicht. Die Anzeige folgt der Spielzeit und pausiert mit dem Rennen.
Neustart und Verlassen löschen sie. Die Rundkurse verwenden die Anzeige;
auf der linearen Strecke Dream Odyssey entfällt sie vollständig. Finishtore
entfallen in sämtlichen Maps; die aufgemalten Ziellinien bleiben erhalten.

## Alter Küstenbaum nach dem Felsdurchbruch

Der ehemalige Kugelbaum bei 115 und seine Grafik entfallen. Der einmalige
alte Küstenbaum steht fest bei 586, zwischen dem früheren Walplatz bei 577
und den ersten Findlingen bei 595. Die Auswahl einer zufälligen nächsten
Palme entfällt: Sie konnte den Baum hinter die Barriere setzen. Der Blick
aus dem Tunnel bleibt von Palmen frei. Ein breiter Wurzelfuß, ein knorriger
Stamm, kräftige verzweigte Äste und eine breite, unregelmäßige Krone greifen die Fotovorlage auf.
Dunkles Olivgrün, gedecktes Küstengrün und warme braune Rinde unterscheiden
ihn leicht von den türkisfarbenen Palmen. Fünf Möwen heben bei Annäherung aus
der Krone ab, jetzt bereits 58 statt 38 Segmente vor dem Baum. Die Geometrie
wird einmal mit einer privaten Zufallsfolge in
Canvaspfade gebaut und wiederverwendet. Der Baum verwendet die bestehende
Objektprojektion und das vorhandene Clipping.

## Miami-Palmen

Die Küstenpalmen besitzen jetzt geschlossene dunkle Silhouetten mit dünneren,
gebogenen Stämmen und hängenden, gefiederten Wedeln. Schmale, gekrümmte
Blattfiedern lassen kleine Zwischenräume frei; die alten neonfarbenen
Drahtspeichen entfallen. Dunkles Türkisgrün, einzelne cyanfarbene Lichtkanten
und pinke Akzente greifen den Miami-Synthwave-Stil auf. Bei Nacht verdunkeln
sich die Blattflächen, während ausgewählte beleuchtete Kanten sichtbar bleiben.

Acht feste Kronen- und Stammvarianten werden anhand der Streckenposition
gewählt. Die Geometrie wird einmal als Canvaspfade angelegt und wiederverwendet.
Ein sanfter Wind bewegt nur die Krone um ihren Ansatz in einem ungefähr
14 Sekunden langen Zyklus; der Stammfuß bleibt fest auf dem Boden.
Sunset Hills verwendet dieselben organischen Formen in wärmeren Grün- und
Rosétönen. Die bestehende Platzierung und Perspektivskalierung bleiben erhalten.

Tag, Nacht, nahe und entfernte Ansichten wurden bei 390 und 480 Pixeln Breite
in Ocean Drive geprüft; Sunset Hills wurde ebenfalls in Fahransichten geprüft.

## Natürlicher Felsdurchbruch

Die Straße führt in den Segmenten 506–541 durch einen kurzen Felsvorsprung
auf der mittleren Geraden. Die 36 Segmente entsprechen 1,25 Sekunden bei
402 km/h. Eine unregelmäßige Öffnung in einem größeren Felskörper, ein grob
behauenes Gewölbe, Steinrisse und Pflanzen greifen die Fotoreferenz auf.
Die vollständige Geometrie ist vor der Einfahrt sichtbar.
„I ❤️ BIBI“ steht als kleine, leicht schräg gemalte, zweizeilige Graffitischrift
mit pinkem Herz auf der rechten inneren Felswand. Breite und Höhe sind jeweils
um 75 Prozent reduziert: ein verstecktes Detail im mittleren Tunnelbereich.
Die transparente Schriftfläche wird abschnittsweise
auf die vorhandene Wand projiziert, ohne Schild oder zusätzliche Tunnelgeometrie.

Im Durchbruch liegt die Fahrbahnbegrenzung auf beiden Seiten bei 1,05.
Außerhalb bleibt die rechte Seite bis 1,45 offen. Links gilt die bestehende
Begrenzung an der Felswand. Die normale Durchfahrt verursacht keinen
zusätzlichen Tempoverlust.

## Validierung

`node scripts/assess-game.cjs coast` prüft unter anderem die projizierte
Breite und sichtbare Fläche beider Hauptboote bei 390 und 480 Pixeln,
den freien Blick auf das Bootshaus und die Nachtparty, die Tunneldurchfahrt,
die Felspflanzen, den Zieleinlauf und die Trennung von anderen Strecken.
Die Zeitnahme richtet sich nach dem Fahrzeugkontaktpunkt vor der Kamera.
