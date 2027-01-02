# Coast to Coast

Das Finale von Road Trip führt von Manhattan zum Pacific Pier. Die Fahrt
mit fünf Gegnern dauert mit Turbo ungefähr **2:10 Minuten**. Das Rennen
umfasst 3.830 Segmente plus Auslauf. Es endet nach einer Fahrt nach Westen.

## Fahrlinie

Auf kurze Kurvenfolgen folgen Geraden zum Überholen. Gelbe Pfeiltafeln
markieren die Außenseite der engeren Kurven. Die Strecke nutzt die gemeinsame
Lenkung, Kamera und Geschwindigkeitsberechnung des Spiels. Zwei der fünf
Gegner starten mit 98,9 und 98,6 Prozent des Grundtempos des Spielers.
Diese Werte stehen vor dem Rennen fest und hängen nicht von der Platzierung ab.

Fünf freie Turbos liegen unter der Hochbahn, hinter Cedar Falls, am Pass,
beim Motel und an der Küste. Vier weitere belohnen eine präzise Linie.

| Abschnitt | Pylonengasse | Ausfahrt |
| --- | --- | --- |
| Mississippi-Brücke | rechts | vor dem Gitter nach links |
| Cedar Falls | rechts | vor dem Getreidelaster nach links |
| Canyon | links | vor dem Gitter nach rechts |
| Las Vegas | links | vor dem Gitter nach rechts |

Die Gassen stehen auf geraden Abschnitten. Je drei versetzte Pylonenpaare
lassen die Spur durch den Blitz offen. Bis zum Gitter bleiben 24 Segmente,
bis zum Getreidelaster 28. Wer den Blitz auslässt, kann auf der freien Seite
durchfahren. Die letzte Ladung lässt sich bis zur Zielgeraden aufsparen.

## Reise nach Westen

| Abschnitt | Was man beim Fahren sieht |
| --- | --- |
| New York | Die Morgensonne hinter der Skyline, Feuertreppen an den Häusern und das grüne West-Schild. Hinter der ersten Kurvenfolge kreuzt ein Zug auf der Hochbahn. |
| Mississippi | Eine rote Stahlfachwerkbrücke über dem Fluss. Hinter dem ersten Gitter öffnet sich die Kurve zur zweiten Durchfahrt und den Lastkähnen. |
| Great Plains | Ein gelbes Agrarflugzeug über den Feldern. Die Pfeile an der Main Street kündigen den Getreidelaster an. |
| Rocky Mountains | Ein gestaffelter Anstieg mit Schneegalerie, roten Seilbahngondeln, einem Felsbogen und einer Links-rechts-Kombination hinter der Kuppe. |
| Grand Canyon | Die Fahrt folgt der Felswand am Colorado. Nach der letzten Kuppe stehen sich das Schild der Route 66 und das Starlite Motel gegenüber. |
| Las Vegas | Die erste Kurve führt am Moon Palace mit seinen geschwungenen Dächern und am Riesenrad vorbei. Hinter dem Leuchtdach sieht man die Kuppeln des Oasis Club durch die Fontänen. Die roten Würfel von Lucky 7 stehen in der Kurve hinter der Sperre. Der Tunnel gibt den Blick auf den Pazifik frei. |
| Kalifornien | Zwischen den Palmen geht es bergab zur Küste. Die letzte Linkskurve endet auf dem Holzpier. Der beleuchtete Zielbogen steht genau über der Ziellinie neben dem Riesenrad. |

## Orientierung bei Renntempo

Über den letzten Feldern steigen die Rockies aus dem Horizont auf. Beim
Wechsel zum Canyon sinken die hohen Gipfel hinter die neue Landschaft.
`drawCoastBackdrop` verschiebt die beiden Panoramen abhängig von der
zurückgelegten Strecke. Die Kamera behält dabei ihre Höhe.

Die 18 Gebäude am Strip haben jeweils eine feste Adresse, einen eigenen
Umriss und einen eigenen Namen. Bei der Anfahrt zählt zuerst der Umriss.
Prüfe bei einer Änderung auch die Außenkurve im Hochformat. Schon wenige
Segmente Versatz können ein Gebäude hinter dem nächsten Schild verstecken.

## Prüfen

Der Browsertest `node scripts/assess-game.cjs coast-to-coast` prüft auf
Handy- und Desktopgröße die Beschriftungen und Hotelumrisse, die Sicht
auf die Boote, die freie Fahrbahn und jede Pylonengasse.
Er fährt jeweils außen vorbei, durch den Blitz und mit
aktivem Turbo durch den Blitz. Die Konfiguration steht in
[assessment.md](../assessment.md).
