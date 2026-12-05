# Änderungsprotokoll

## 14.0.5
- **Konverter für das Horror-Kompendium.** Ist ***Arga's SWADE Horror Companion (German)*** aktiv, überträgt der Konverter auch die Inhalte ins Deutsche, die über den englischen ***Horror Companion*** in die Welt gelangt sind. Buchstaben-Token, deren Buchstabe nicht zum deutschen Namen passt, tauscht er gleich mit aus.
- **Gründlicherer Konverter.** Er übersetzt einige bisher übersehene Stellen, etwa Effekte direkt am Akteur und die Beschriftungen gewährter Items. Die Fertigkeit „Ungeübt" gilt nicht länger als fehlende Übersetzung.
- **Konverter-Oberfläche.** Während der Konverter arbeitet, sperrt ein Wartefenster mit Fortschrittszähler die Oberfläche; die Sperre lässt sich von Hand aufheben. Der Hinweis auf ein Backup fällt deutlicher aus, und der Abschlussbericht erinnert daran, dass Journale und Abenteuertexte nicht umgewandelt werden.
- **Gewichts-Umrechnung.** In großen Welten läuft sie deutlich schneller und zeigt ihren Fortschritt an.
- **Begrüßungsfenster.** Dieses schließt nun mit einer wechselnden Animation.
- **Neue Einstellung „Design der Bögen".** Sind weitere Module der ***Arga's Translation - Reihe*** aktiv, legt die Spielleitung in den Moduleinstellungen fest, welches Design Charakterbögen, Fahrzeuge und Gegenstände in der Welt verwenden – unabhängig von der Ladereihenfolge der Module. Auf Wunsch erhalten auch NSC den Charakterbogen des Designs, und der Token-Ring wird passend dazu umgestellt.
- **Englische Reste übersetzt** – darunter der Ladungsname „Charges", Reichweite und Dauer der Mächte im Bestiarium, Aktionskategorien, einige Waffen-Reichweiten und -Notizen sowie einzelne Beschriftungen im Item-Bogen.
- **Kursivschrift wie im deutschen Grundregelwerk.** Spielbegriffe wie *Wunde*, *Angeschlagen* oder *Erschöpfung* sind im Fließtext nun kursiv gesetzt.
- **Behoben: Kompendien von Hand sortierbar.** Die Ordnersortierung „manuell" funktioniert wie vorgesehen.
- **Behoben: Effekte anderer Module.** Sie zeigen ihre eigene Beschreibung und nicht mehr die eines gleichnamigen Effekts aus dem Grundregelwerk.
- **Fan-Lizenz.** Der Lizenzhinweis der Savage-Worlds-Fan-Lizenz steht nun auch im Impressum des Regelkompendiums; `NOTICE.md` und `LICENSE` liegen dem Modul bei.
- **Effekt-Beschreibungen.** Die Beschreibungen der Effekte entsprechen nun dem Text des jeweiligen Talents oder Handicaps.
- **Kleinigkeiten:** Die Makro-Symbole sind nun farbig. Der Waffenordner „clubs" im Bildbrowser wird nun nicht mehr fälschlich mit „Kreuz" übersetzt, sondern behält seinen englischen Namen bei. Die Module der ***Arga's Translation - Reihe*** spielen besser zusammen. Hinzu kommen kleinere Korrekturen an Texten, Links und Anführungszeichen.

## 14.0.4
- **Fanprodukt-Logo.** Bei Settings, die von der ***Arga's Translation - Reihe*** noch nicht übersetzt wurden (wie z.B. *Deadlands*), wird das SWADE Fanprodukt - Logo nun nicht mehr im Charakterbogen des Settings angezeigt. Im Standardbogen verbleibt es, sofern ***Arga’s SWADE Translation (German)*** aktiv ist. 
- **Behoben: Entschlossenheit**. Wenn mit der Setting-Regel „Entschlossenheit" gespielt wird, verdeckt das Fan-Logo im Charakterbogen nun nicht mehr die Darstellung der Entschlossenheitspunkte.
- **Behoben: Schild-Items.** Diese erhalten nun auch außerhalb der Kompendien ihre deutsche Beschreibung.

## 14.0.3
- **Konverter überarbeitet.** Er erfasst nun auch Inhalte, die sich der Umstellung bisher entzogen haben, wie bestimmte Token auf Szenen oder Akteure aus importierten Abenteuern. Der Konverter macht nun selbständig bis zu 3 Durchläufe, um keine Items auszulassen, und übersetzt künftig auch die Inhalte der übrigen Module der Arga's-Translation-Reihe.
- **Kein gegenseitiges Überschreiben mehr.** Dieses Modul und *Arga's SWADE SciFi Companion (German)* nehmen einander die Übersetzungen nicht mehr weg; die Ladereihenfolge spielt keine Rolle mehr.
- **Korrektur fehlerhafter Links im Regel-Kompendium** – falsche Ziele, tote Verweise und unsauber gesetzte Textanker.
- **Unterschiedliche Bezeichnungen angeglichen** – vor allem bei den Aktionsschaltflächen und bei einzelnen Begriffen wie „Abstammung" oder „Talent-Aktionen".
- **Übersetzung verbliebener englischer Reste** – Schaltflächen, die Spielkarten des Taktiker-Makros und einige Effektnamen.
- **Kleinigkeiten:** Das Kompendium „Regeln" steht in der Kompendienleiste jetzt ganz oben; das Impressum wurde überarbeitet.

## 14.0.2
- Konverter geändert: Er überschreibt Items jetzt immer mit dem hinterlegten Standardtext – eigene Texte zu erhalten war nicht verlässlich.

## 14.0.1 (Erstveröffentlichung)
- Deutsche Übersetzung des offiziellen Moduls **SWADE Core Rules** (swade-core-rules) über Babele – die Originaldateien bleiben dabei unverändert
- Übersetzt Regeltexte, Fertigkeiten, Talente, Handicaps, Mächte, Ausrüstung, Bestiarium und Tabellen
- Makro zum Umschalten der Sprache (Deutsch ⇄ Englisch) – offene Fenster und der Zustand der Seitenleiste bleiben erhalten
- Konverter-Makro: übersetzt nachträglich die bereits in einer Welt vorhandenen Akteure und Items (EN → DE)
- Automatische Gewichtsumrechnung lb → kg, sobald metrische Einheiten eingestellt sind (vollständig umkehrbar)
- Begrüßungsfenster mit Prüfung der Voraussetzungen (Originalmodul, Anzeigesprache, Gewichtseinheit)
- Übersetzte Aktionskartendecks, Aktionsschaltflächen und Kompendiumssuche
- Eigener Makro-Ordner „Makros (Arga)"
- Lauffähig mit Foundry VTT v13 und v14
- Setzt SWADE Core Rules (kostenpflichtig) und Babele voraus; empfohlen: German [Core] (lang-de)
