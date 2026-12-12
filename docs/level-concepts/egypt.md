# Egypt

Level 18 ist der fünfte Kurs in **World Wonders**. Das Rennen geht über drei
Runden und dauert ohne Turbo bei freier Fahrt rund 2 Minuten und 10 Sekunden.
Eine Runde hat 1.600 Segmente. Kamera, Lenkung und Grundtempo entsprechen
Venice Carnival.

## Eine Runde

1. Zwei Obelisken markieren die Start- und Ziellinie. Der Weg aus Sandsteinplatten
   führt zwischen den Felsgräbern im Tal der Könige hindurch.
2. Am Tor zu Kleopatras Palast begrüßen zwei Porträts die Fahrer. Hinter den
   Wasserbecken öffnet sich die Säulenhalle mit Blick auf die Sphinx.
3. Die Rechtskurve führt an den Tatzen vorbei. Auf dem Plateau wird der Weg
   breiter, sodass sich vor dem Aufstieg eine Gelegenheit zum Überholen bietet.
4. Eine Rampe steigt außen an der Pyramide gut 22 Meter an. Hinter der Öffnung
   führt ein Gang mit Hieroglyphen und Sternendecke in die Grabkammer.
   In Runde drei leuchten die Schriftzeichen nacheinander auf. Über
   Tutanchamuns Sarkophag erstrahlt das Auge des Horus.
5. Die Strecke fällt zum Nil ab. Auf der rechten Sandbank liegt ein Krokodil,
   das bei der Annäherung ins Wasser gleitet. Hinter den Segelbooten kommt die
   Zielgerade mit der gestreiften Sonne zwischen den Obelisken in Sicht.

## Browserprüfung

Bei laufendem Spiel und eingerichtetem Playwright prüft
`node scripts/assess-game.cjs egypt` die Streckenauswahl und das Rennen
mit fünf Gegnern in WebGL und Canvas 2D. Die Prüfung umfasst beide Linien
durch das Tor der Pyramide mit Turbo, die Effekte pro Runde, die gespeicherte
Bestzeit und den Neustart.
