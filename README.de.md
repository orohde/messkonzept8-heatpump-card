# Messkonzept-8-Wärmepumpenkarte

Eine Dashboard-Karte für Home Assistant, die die **Wärmepumpe auf einen Blick** zeigt: was sie gerade tut, ihre Temperaturen – und je Tag, Monat oder Jahr, wie viel Strom sie gebraucht hat, wie viel davon eigener war, wann sie lief und wie oft sie gestartet ist.

*English: [README.md](README.md)* · Schwesterkarte für den Leistungsfluss: [messkonzept8-card](https://github.com/orohde/messkonzept8-card) · Website: [worldgate.de](https://worldgate.de/home-assistant/)

![Wärmepumpe auf einen Blick: Zustand, Temperaturen, Verbrauch und Tagesverlauf](docs/card-de.png)

## Wozu?

Die Integration einer Wärmepumpe liefert Dutzende Sensoren, aber kein Bild. Diese Karte fügt die wichtigen zusammen und beantwortet die Fragen, die man im Winter wirklich hat: Heizt sie gerade oder macht sie Warmwasser? Taktet sie? Wie viel vom Strom kam vom eigenen Dach?

Der Name kommt von der Zählerkaskade „Messkonzept 8“, in der die Wärmepumpe zwischen zwei Zählern hängt und den PV-Überschuss abbekommt, bevor er ins Netz geht. Die Karte funktioniert aber mit jeder Wärmepumpe, die einen Stromzähler hat; der eigene Strom ist freiwillig.

## Was sie zeigt

**Gerade**

- Ein Ring mit der elektrischen Leistung und groß daneben der Zustand: **Heizen**, **Warmwasser** oder **Pause**. Farbe und Rahmen folgen dem Zustand.
- Darunter Modulation, Außentemperatur und Leistungszahl, soweit vorhanden.
- **Marken**, die leuchten, wenn etwas an ist: die Überschuss-Steuerung und beliebige eigene – Zirkulation, Heizstab, Abtauen.
- **Temperaturen** als Kacheln, frei wählbar, auf Wunsch mit Sollwert.

**Verbrauch**

- Stromverbrauch des Zeitraums, aufgeteilt in **Netz** und **eigenen Strom**, mit Kosten und Ersparnis.
- **Balken** je Stunde, Tag oder Monat, gestapelt nach Netz und eigenem Strom.
- **Tagesverlauf** als Band: wann der Verdichter lief, eingefärbt nach Heizen und Warmwasser, darüber die Zeiten, in denen die Überschuss-Steuerung eingegriffen hat.
- **Kennzahlen:** Laufzeit des Verdichters, Starts, Laufzeit je Start, Laufzeit des Heizstabs.
- Umschalter Tag / Monat / Jahr und Pfeile zum Blättern in frühere Zeiträume.

Dazu: Ein Tipp auf Ring, Marke, Temperatur oder Kennzahl öffnet den Verlauf des Sensors. Deutsch und Englisch, je nach Sprache in Home Assistant. Ein Einstellungsdialog – YAML ist nicht nötig.

## Voraussetzungen

Alles ist freiwillig; die Karte zeigt, wofür sie Sensoren bekommt.

| Wofür | Sensor |
|---|---|
| Zustand | Verdichter an/aus; ohne ihn entscheidet die Leistung |
| Heizen oder Warmwasser | „Warmwasser wird geladen“ an/aus |
| Verbrauch und Balken | Stromzähler in kWh mit `state_class: total` oder `total_increasing` – dieselbe Bedingung wie im Energie-Dashboard |
| Eigener Strom | ein zweiter Zähler für den Anteil, der nicht aus dem Netz kam |
| Laufzeit, Starts | die Zähler der Wärmepumpe (Betriebsstunden, Starts), ebenfalls mit Langzeitstatistik |
| Tagesverlauf | der normale Verlauf von Home Assistant (Recorder) |

## Einbau

### Marketplace (Home Assistant ab 2026.11) oder HACS

[![Im Marketplace öffnen](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=orohde&repository=messkonzept8-heatpump-card&category=plugin)

1. **Einstellungen → Marketplace** öffnen (ältere Versionen: HACS).
2. Das Hinzufügen per Link wählen („Add from link“, in HACS: *Benutzerdefinierte Repositories*) und `orohde/messkonzept8-heatpump-card` eintragen, Typ *Dashboard*.
3. **Messkonzept 8 Heat Pump Card** installieren und den Browser neu laden.

### Von Hand

1. `messkonzept8-heatpump-card.js` nach `/config/www/` legen.
2. Unter **Einstellungen → Dashboards → Ressourcen** `/local/messkonzept8-heatpump-card.js?v=1` als *JavaScript-Modul* eintragen.
3. Nach jeder Aktualisierung die Zahl hinter `?v=` erhöhen, sonst behält der Browser die alte Datei bis zu einem Monat.

Danach die Karte **Messkonzept 8 – Wärmepumpe** in ein Dashboard setzen. In einer Abschnitte-Ansicht wirkt sie am besten in einem Abschnitt mit doppelter Breite; ab etwa 640 px stehen „Gerade“ und „Verbrauch“ nebeneinander.

## Einstellungen

Alles lässt sich im Einstellungsdialog setzen. Als YAML:

```yaml
type: custom:messkonzept8-heatpump-card
period: day                                # day, month oder year beim Öffnen
power: sensor.wp_leistung                  # elektrische Leistung, W oder kW
compressor: binary_sensor.wp_verdichter
modulation: sensor.wp_modulation
outdoor: sensor.aussentemperatur
cop: sensor.wp_leistungszahl
dhw_active: binary_sensor.wp_warmwasser_ladung
boost: input_boolean.pv_ueberschuss_aktiv  # Überschuss-Steuerung greift ein
energy:
  grid: sensor.wp_strom_netz               # Zählerstand in kWh
  own: sensor.wp_strom_eigen               # freiwillig
price_entity: input_number.strompreis_wp   # oder price: 0.2315
starts: sensor.wp_verdichterstarts
runtime: sensor.wp_betriebsstunden
heater_runtime:
  - sensor.wp_heizstab_stunden
temps:
  - name: Vorlauf
    entity: sensor.wp_vorlauf
  - name: Warmwasser
    entity: sensor.wp_warmwasser
    target: number.wp_warmwasser_soll      # Sensor, Helfer oder feste Zahl
flags:
  - name: Zirkulation
    entity: binary_sensor.zirkulationspumpe
    icon: mdi:pump
```

### Alle Schalter

| Schalter | Vorgabe | Bedeutung |
|---|---|---|
| `title` | – | Überschrift |
| `period` | `day` | Zeitraum beim Öffnen: `day`, `month`, `year` |
| `power` | – | Elektrische Leistung |
| `compressor` | – | Verdichter läuft (an/aus) |
| `modulation`, `outdoor`, `cop` | – | Zusatzwerte unter dem Zustand |
| `dhw_active` | – | Warmwasser wird geladen (an/aus) |
| `boost`, `boost_name` | –, `PV-Überschuss` | Überschuss-Steuerung und ihr Name |
| `energy.grid`, `energy.own` | – | Stromzähler: Netz und eigener Strom |
| `price` / `price_entity` | – | Strompreis je kWh; `ct/kWh` wird durch 100 geteilt |
| `starts`, `runtime` | – | Zähler für Verdichterstarts und Betriebsstunden |
| `heater_runtime` | `[]` | Betriebsstunden-Zähler des Heizstabs, auch mehrere Stufen |
| `temps` | `[]` | Liste aus `name`, `entity`, `target`, `icon` |
| `flags` | `[]` | Liste aus `name`, `entity`, `icon`, `color` |
| `show_period`, `show_chart`, `show_timeline`, `show_stats` | `true` | Teile ein- und ausblenden |
| `min_power` | `100` | Ohne Verdichter-Sensor: darunter gilt die Wärmepumpe als aus (W) |
| `kilo_threshold` | `1000` | Ab wie viel Watt in kW angezeigt wird |
| `currency` | wie in Home Assistant | Währung, z. B. `EUR` |
| `colors` | | `heating`, `dhw`, `boost`, `grid`, `own` als Hex-Werte |

## So wird gerechnet

**Zustand**

- Verdichter aus → Pause. Verdichter an und „Warmwasser wird geladen“ an → Warmwasser. Sonst → Heizen.
- Eine Marke leuchtet, wenn ihr Sensor `on` ist oder eine Zahl über null zeigt.

**Verbrauch**

- Netz und eigener Strom = Zunahme des jeweiligen Zählers im Zeitraum, aus der Langzeitstatistik (dieselbe Quelle wie das Energie-Dashboard).
- Verbrauch = Netz + eigener Strom. Anteil eigener Strom = eigener Strom ÷ Verbrauch.
- Kosten = Netz × Strompreis. Erspart = eigener Strom × Strompreis.

**Laufzeit und Starts**

- Unterschied der Zählerstände zwischen Anfang und Ende des Zeitraums. Diese Zähler laufen nur vorwärts, deshalb zählt hier der Stand und nicht die aufsummierte Statistik – das übersteht auch einen Knick in der Statistik, wie er nach einem Gerätewechsel vorkommt. Nur wenn der Zähler wirklich zurückgesetzt wurde, zählt die Karte stattdessen die Zunahmen.
- Laufzeit je Start = Laufzeit ÷ Starts. Wenige lange Läufe sind gut, viele kurze heißen Takten.
- Heizstab = Summe der angegebenen Zähler.

**Tagesverlauf**

- Aus dem Verlauf der An/Aus-Sensoren. Warmwasser wird nur dort eingefärbt, wo auch der Verdichter lief.

Ein paar ehrliche Anmerkungen:

- Die Kosten rechnen mit dem **heutigen** Preis; über einen Preiswechsel hinweg stimmt das nicht mehr ganz. Grundpreise sind nicht enthalten.
- Die Ersparnis ist eine Rechnung, keine Messung: Sie unterstellt, dass der eigene Strom sonst zum selben Preis aus dem Netz gekommen wäre.
- Hat der Stromzähler erst ab der Mitte des Zeitraums Statistik, schreibt die Karte das dazu. Laufzeit und Starts können dann einen längeren Zeitraum abdecken als der Verbrauch.
- Hat der Heizstab mehrere Stufen mit eigenen Zählern und laufen sie gleichzeitig, zählt die Summe die Stunden doppelt.
- Die Leistungszahl ist der Wert, den die Wärmepumpe selbst meldet, nicht aus dem Zeitraum berechnet.
- Den Tagesverlauf gibt es nur so weit zurück, wie Home Assistant den Verlauf aufbewahrt (üblich: zehn Tage).

## Hinweise

- Zustand und Temperaturen folgen den Sensoren sofort; Verbrauch und Verlauf lädt die Karte beim Öffnen und danach alle fünf Minuten neu.
- Sie hat keine Abhängigkeiten und braucht keinen Build: eine einzige JavaScript-Datei.

## Lizenz

MIT – siehe [LICENSE](LICENSE).
