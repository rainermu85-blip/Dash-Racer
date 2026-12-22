# Paradise Circuit

Eine geschlossene 3D-Runde führt über fünf Inseln zum Ausgangspunkt in Havana Bay zurück.
Die 3.800 Segmente verteilen sich auf je 590 Segmente Land und 170 Segmente
Brücke. Eine saubere Fahrt ohne Turbo dauert rund 2 Minuten und 14 Sekunden.
Das Licht wechselt auf den Brücken vom Nachmittag bis zum Sonnenuntergang.

| Segmente | Insel | Fahrt |
| --- | --- | --- |
| 0–589 | Havana Bay | Zwischen Balkonen und Oldtimern zur Hafenmauer. Vor der Festung wartet die erste Baustelle. |
| 760–1349 | Monkey Island | Durch den Dschungel am Wasserfall vorbei und durch den Felsbogen. Hinter der Kuppe sieht man die Lagune, den Damm und das Wrack, bevor die Straße an der Felsküste abfällt. |
| 1520–2109 | Ghost Lagoon | Auf dem flachen Damm am rostigen Bug eines fiktiven Kreuzers vorbei. Am Ende der Lagune zieht die Straße wieder an. |
| 2280–2869 | Pelican Key | Die Super Constellation quert die Gerade von links und setzt auf der Landebahn rechts auf. Erst danach folgt der erste Blitz im Gegenverkehr. |
| 3040–3629 | Sunset Royale | Durch die überdachte Hotelvorfahrt an der Marina entlang und auf der letzten Brücke ins Ziel. |

## Berg und Kamera

Auf Monkey Island steigt die Fahrbahn von 3,2 auf 99,2 Meter über dem Meer.
Die Kuppe liegt bei Segment 1108. Ab der langgezogenen Kurve bei 1150 öffnet
sich der Blick über die rechte Brüstung. Bei 1320 sieht man bereits den Bug
des Kreuzers, den man später bei 1822 passiert. Das Wrack und der Damm behalten
während der ganzen Fahrt ihre Position in der Welt.

Die Fahrbahn folgt einer geschlossenen Mittellinie mit 1,27 Metern horizontalem
Abstand zwischen zwei Stationen. Die Kamera übernimmt die Straßenrichtung und
neigt sich mit der gemittelten Steigung. Drehpunkt ist der Reifenaufstandspunkt.
So bleibt das Auto beim Wechsel zwischen Steigung und Gefälle an seiner
üblichen Bildschirmposition. Der Meeresspiegel liegt auf Höhe null. Die
Wellen werden in Weltkoordinaten berechnet.

WebGL zeichnet das Gelände, die Bauwerke und die bewegliche Super Constellation
mit Tiefenprüfung. Die Fahrzeuge und kleine Figuren behalten die gezeichnete
Spielgrafik. Ohne WebGL projiziert Canvas dieselbe 3D-Geometrie und vereinfacht
die Wasseroberfläche.

## Linienwahl

Die Straße hat durchgehend zwei Spuren je Richtung. Ihre Breite ändert sich
stufenlos. Die gelbe Doppellinie darf überfahren werden. Die 24 Fahrzeuge im
Gegenverkehr bewegen sich ab dem Start unabhängig vom Spieler. Die Lücken
verschieben sich deshalb, wenn man Zeit verliert oder einen Turbo einsetzt.

- Vier Blitze liegen frei bei 106, 1251, 1639 und 3645.
- Bei 402, 946 und 2077 führt die äußere Spur zwischen Pylonen hindurch
  zum Blitz. Nach der Aufnahme bleiben 26 Segmente bis zur Absperrung.
  Auf der inneren rechten Spur kann man die Baustellen komplett umfahren.
- Bei 2682 und 3313 lohnt sich der Blick auf die innere Gegenspur. Nach dem
  Blitz wieder rechts einordnen.

Die Position der Super Constellation folgt dem Fortschritt auf der
Flughafengeraden. So bleibt die Landung auch beim Einsatz eines Turbos
im Blick. Die Propeller und die anderen beweglichen Details der Inseln
verwenden die Rennzeit.

## Prüfungen

Mit laufendem Spiel und gesetzter Umgebungsvariable `BASE_URL` prüfen
`node scripts/assess-game.cjs paradise` und
`node scripts/assess-game.cjs paradise-traffic` unter anderem die
Durchfahrten, die Fahrzeit, den Anflug, Sichtweiten und Kollisionen.
`paradise` prüft auch den Rundenschluss, die Kameraposition und die Projektion
des Schiffs vom Berg und vom Damm aus. `paradise-traffic` vergleicht auf beiden
rechten Spuren Bilder mit und ohne das jeweilige entgegenkommende Auto.
Damit zählen nur nach der Tiefenprüfung tatsächlich sichtbare Bildpunkte.
`node scripts/profile-paradise.cjs` misst separat die Darstellung im Browser.

## Archiv der früheren Streckenführung

Die folgenden Abschnitte sowie die Berichte über [Port Azure](port-azure.md)
und [den früheren Flughafen](paradise-island-life.md) dokumentieren den alten
Stand. Die Segmentangaben und Messwerte dort gelten für die frühere Fassung.

<details>
<summary>Frühere Inseln, Verteilung und Messungen</summary>

Seventh level under **Beyond the Neon**, one closed lap across five tropical
islands. The shortened route has 2,625 segments (393,750 world units): each
island keeps its 350 segments, each bridge now has 175 instead of 350. A clean,
normal-speed lap takes about **93 seconds**: 63 on islands and 30 on bridges.
This replaces the original 124-second, half-land/half-bridge layout following
feedback that the crossings dragged. Turbo and collisions change the time.

## Places

| Segments | Island | Principal scenes |
| --- | --- | --- |
| 0–349 | Lagoon Key | Verandah houses, fish dock, market, village, musicians and pedestrians |
| 525–874 | Emerald Isle | Dense forest corridor, waterfall with a clear sightline, trail hut and hikers |
| 1050–1399 | Sunset Airport | Open hangar with island-hopper, luggage tractor, terminal, jumbo landing, shuttle and travellers |
| 1575–1924 | Port Azure | Narrow quayside houses, fish market, boat works, working crane, fishing boats, clock tower and lighthouse |
| 2100–2449 | Coral Cay | Drive-through rock arch, beach resort, overwater huts, volleyball, parasailing and a music stage with dancers |

Each island is followed by a 175-segment bridge. Open lagoon rails, warm truss
ribs, the airport causeway and suspension towers distinguish the crossings.
Regatta boats, a paddle steamer, limestone stacks, fishing boats, a windsurfer and dolphin
groups remain along them. Bridge props and cable anchors follow the compressed
layout; player and rival collision boundaries stay aligned with the parapets.

Landmark sightlines are kept open through the more varied island bends.
Architecture and pedestrians sit near the road in groups rather than being
scattered across open fields. Waterfall trees were moved out of the sightline;
the old bar that obscured the music stage was removed. Scene dimensions use the
road as their common scale. Human and equipment proportions stay distinct from
large vessels and the 747.

## Route character and full-course traffic

All five islands and all five bridges now have four lanes: two each way, with
white dividers and a drivable double-yellow centre line. The full road is one
third wider than the original three-lane version. Vehicle size is preserved;
parapets, bridge towers, road limits, offroad drag and roadside clearance use
the same width. Player and rivals start on their own carriageway with clear
longitudinal spacing. A `TWO WAY / KEEP RIGHT` sign introduces the layout.

The islands have different bend sequences and low crests:

- Lagoon Key: a long left coastal bend into a broader right bend and gentle rise.
- Emerald Isle: a turning approach, a clear waterfall window and an S-shaped exit.
- Sunset Airport: a clear, flat landing approach followed by a rising right exit.
- Port Azure: a waterfront straight followed by two opposing bends.
- Coral Cay: left/right/left resort sweeps, followed by a gently turning bridge
  and 85 flat, straight segments before the finish (about three seconds).

All crossings now bend. The second bridge changes direction; the suspension
bridge follows a shallow arc. Heights return to zero at the island joins; the
last bridge settles before the finish. Static scenery remains attached to its
road plane. Water objects use the common sea level rather than following a
bridge crest, and shoreline widths preserve the water clearance of boats and
stilt huts when the road widens.

There are 23 oncoming vehicles across the full lap, with sparse singles and
occasional small groups. The same five cached front/colour combinations are
reused, retaining the art budget. Traffic starts moving with race simulation
and follows fixed physical trajectories; there are no player-relative respawns
or speed gifts. The encounter distribution was tuned for visibility through the
new bends, including from the outer right lane. Departed vehicles are removed
only behind all unfinished racers. Player and AI use the same swept contacts,
impact costs and severity rules. A frontal opposing-traffic collision with at
least 20% body overlap now caps the racer at 60 HUD km/h (without speeding up
an already slower car). It cancels boost/recovery, resets the normal-speed
trajectory to the reduced speed and clears earned headroom. Pure edge scrapes
keep their milder proportional penalty. A scrape can escalate to a frontal hit
while the vehicles are still approaching; it cannot shield the racer via the
per-pair contact latch. Each pair receives at most one hard frontal impact.
Player and rivals use the same cap and speed conversion.

The racing AI prefers the two right lanes and can select a clear opposing lane
for a pass. Its lookahead scores predicted opposing traffic before committing.
Far-away opposing cars are rejected by longitudinal bounds before doing the
more expensive contact calculation.

`paradise-traffic` now drives a whole lap in each right lane, checks traffic on
every island and bridge, measures clear oncoming visibility, tests frontal and
grazing impacts for player and AI, demonstrates passing two abreast and
returning, and checks the start grid, restart and other-level isolation. The
`paradise` suite also checks full-race results, Jumbo timing, landmark views,
road seams and immutable art caching. New evidence files begin with
`paradise-full` (older `paradise-traffic` files describe the harbour-only trial).

## Jumbo and rendering

The former side-on airplane was replaced with a cached, low-poly three-quarter
view. Fuselage sections, swept wings, four engines, raised forward cabin, windows,
tailplane and landing gear share a perspective transform and depth ordering.
The lowest visible point anchors at the runway, and landing height clamps to
zero. The previous negative landing height caused the gear to sink below the
ground and be clipped. A small local shadow reinforces touchdown.

The event starts 205 segments before the crossing. The jet crosses left to right
and touches down while still visibly ahead of the driver. A progress floor keeps
late boosts from outrunning the sequence. Simulation time controls the landing,
so pausing freezes it and restarting resets it. This is a choreographed event,
not an aircraft physics simulation.

Static scenery, including the aircraft mesh, is rasterized once at race setup.
New large buildings use a reduced raster resolution. The scenery cache is about
13.87 MiB of logical RGBA pixels, under a 14 MiB budget; this excludes shared game
assets and browser/GPU overhead. Static tiles crop their source image at the ground/crest rather than installing
a separate canvas clipping mask for each tree and facade. There are no per-frame
texture writes. Small
vector animations move people, water, birds and the volleyball. Draw distance
stays bounded to 210 road segments. Other levels and the camera are unchanged.

The route and all Paradise code are inline in `index.html` for both plain
repository-root hosting and the Vite build. The first release's separate public
script was missing under repository-root hosting; selecting Paradise threw and
froze the render loop. Keep this level self-contained to prevent that regression.

## Validation

Build: `npm run build -- --base=/Dash-Racer/`.

- `scripts/assess-game.cjs paradise`: actual full lap and six-car race, route
  lengths, loop seam, finish/results, parapet contacts, normal and late-boost
  aircraft landing, visible touchdown, landmark approach bounds, asphalt seams,
  paused animation, cache immutability and other levels' lap counts. Screenshots
  supplement checks; bounding-box checks alone do not prove unoccluded scenery.
- `scripts/assessment-level-loading.cjs`: real UI/RAF starts, driving, pause and
  exit through all seven levels for both source-root and production hosting.
- `scripts/profile-paradise.cjs`: native RAF at 390×844 with 2× CPU throttling in
  forest, airport, town and bridge sections. Run without other browser tests.
  These are short cloud Chromium samples, not physical Brave/phone measurements.

Evidence: `docs/evidence/paradise-rework.json`, `paradise-rework-loading.json`
and `paradise-rework-profile.json`. Previous evidence files describe earlier
layouts and are retained for comparison.

Before the traffic trial, the 2×-throttled samples measured median frame intervals near 16.7 ms in
six sections and 33.3 ms in the harbour; 95th-percentile intervals were about
33.4 ms, with no sampled intervals over 50 ms. Render work at the 95th percentile
ranged from 8.5 to 12.9 ms. The richer scenes have a measurable cost; these
results do not establish steady 60 fps on phones. Both the initial and optimized
profiles are retained in the evidence file.

The full-course version's native-CPU Chromium sample kept median frame intervals
near 16.7 ms and 95th-percentile intervals at 16.7–16.8 ms in all seven sampled
sections, with no intervals over 50 ms. 95th-percentile render work ranged from
2.8 to 8.5 ms. See `paradise-full-profile.json`; this is still a short cloud
sample rather than a guarantee for phones.

The 60-km/h change is covered by `paradise-head-on.json`: normal/turbo/offset
frontal hits, unchanged grazing cost, equal player/rival damage, scrape-to-front
escalation, no accidental acceleration below the cap, cleared recovery state,
and a driven encounter followed by normal acceleration from 60 km/h. A complete
six-racer regression is in `paradise-head-on-race.json`; an additional live-UI
start/countdown/visible-tachometer check is in `paradise-head-on-ui.json`.

## Island scenery polish

The passenger ferry is now the **Island Belle**, a pastel paddle steamer with
open galleries, railings, two capped funnels and a pilothouse. Its circular
side wheel rotates on simulation time, with twelve paddles, localized splashes,
ripples and a few small steam puffs. The hull and stationary galleries remain
cached; there is no animated texture upload.

Roadside and building palms reuse Ocean Drive's `drawMiamiPalm` model, including
curved trunks and feathered leaves. An optional painting context lets Paradise
bake the same model into its existing scenery cache. The normal drawing path
preserves its original appearance: 72 pixel comparisons cover all eight shapes,
coastal and hillside day/night palettes and all five Neon City palettes. Left
properties at segments 115, 245 and 1640 have more clearance; their embedded
palms previously approached or crossed the carriageway. Coral Cay's arch
approach also has a clear vegetation corridor.

The Coral Cay arch at segment **2150** spans all four lanes with a transparent
aperture and shaded inner stone. There is no route teleport or change to the
curves. Its supports constrain offroad movement only around the aperture;
normal driving in all four lanes keeps full speed. Airport approach signage
has a framed two-line destination, aircraft pictogram and arrow. The terminal's
name is mounted on an opaque fascia instead of floating above the roof.

The jumbo keeps its landing choreography, but its mesh now uses a stronger
three-quarter projection. Tapered wings have a rising tip, thickness, swept
flap panels and roots set lower into the fuselage; all four nacelles sit below
their wing attachments. Landing gear still determines the ground anchor.

The waterfall has moving ribbons that accelerate down its channel, an impact
pool with foam, expanding rings and short spray arcs. Foreground vegetation
leaves a window onto the pool. Its flow and the steamer wheel pause with race
simulation. The cache in that pass stayed below 13 MiB, with no per-frame writes.

Validation for this pass: `paradise-polish-race.json` includes a full six-car
race, visible touchdown, animated wheel and impact-pool pixels, pause behavior,
all four arch lanes and physical supports for player/rivals. Traffic and level
loading are recorded separately; the palette comparison is in
`paradise-polish-palms.json`. Native RAF samples include the waterfall and arch
in addition to the seven existing profile scenes.

`paradise-polish-profile.json` contains both native and 2×-CPU runs. All nine
sections have median frame intervals near 16.7 ms. Native 95th-percentile render
work ranges from 3.0 to 10.7 ms; waterfall, arch and steamer are 5.8, 4.7 and
3.2 ms respectively. The 2× run ranges from 6.9 to 14.7 ms, with 95th-percentile
frame intervals at 16.8–33.4 ms. Each run contains one interval above 50 ms
(native forest, throttled regatta). These remain short cloud Chromium samples,
not physical phone/Brave measurements.

The subsequent airport, activities and Thai-cove pass is described in
[Paradise island life](paradise-island-life.md), including online pictogram
references and the 14 MiB cache budget. New level concepts are indexed in
[level-concepts/README.md](level-concepts/README.md).

Port Azure now has a distinct small working-harbour identity; see
[Port Azure](port-azure.md) for the waterfront layout, cached artwork and
visibility/performance checks.

</details>
