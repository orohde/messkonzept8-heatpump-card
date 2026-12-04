# Messkonzept 8 Heat Pump Card

A dashboard card for Home Assistant that shows the **heat pump at a glance**: what it is doing right now, its temperatures – and per day, month or year, how much electricity it used, how much of that was your own, when it ran and how often it started.

*Deutsch: [README.de.md](README.de.md)* · Sister card for the power flow: [messkonzept8-card](https://github.com/orohde/messkonzept8-card) · Website: [worldgate.de](https://worldgate.de/en/home-assistant-en/)

![Heat pump at a glance: state, temperatures, consumption and the course of the day](docs/card-en.png)

## Why?

A heat pump integration provides dozens of sensors, but no picture. This card puts the important ones together and answers the questions you really have in winter: is it heating or making hot water? Is it short-cycling? How much of the power came from your own roof?

The name comes from the German two-meter cascade "Messkonzept 8", where the heat pump sits between two meters and receives PV surplus before it reaches the grid. The card works with any heat pump that has an electricity meter; own power is optional.

## What it shows

**Right now**

- A ring with the electrical power and, large next to it, the state: **Heating**, **Hot water** or **Pause**. Colour and frame follow the state.
- Below that modulation, outside temperature and COP, as far as available.
- **Badges** that light up when something is on: the surplus control and any of your own – circulation, heating rod, defrost.
- **Temperatures** as tiles, freely selectable, with a target if you like.

**Consumption**

- Electricity used in the period, split into **grid** and **own power**, with costs and savings.
- **Bars** per hour, day or month, stacked by grid and own power.
- **Daily timeline** as a band: when the compressor ran, coloured by heating and hot water, and above it the times the surplus control was active.
- **Key figures:** compressor runtime, starts, runtime per start, heating rod runtime.
- A switch for day / month / year and arrows to browse earlier periods.

Also: tapping the ring, a badge, a temperature or a key figure opens the sensor's history. German and English, following the language set in Home Assistant. A visual editor – no YAML required.

## Requirements

Everything is optional; the card shows what it gets sensors for.

| For | Sensor |
|---|---|
| State | compressor on/off; without it the power decides |
| Heating or hot water | "hot water is being charged" on/off |
| Consumption and bars | electricity meter in kWh with `state_class: total` or `total_increasing` – the same condition as for the Energy dashboard |
| Own power | a second meter for the share that did not come from the grid |
| Runtime, starts | the heat pump's counters (operating hours, starts), also with long-term statistics |
| Daily timeline | Home Assistant's normal history (recorder) |

## Installation

### Marketplace (Home Assistant 2026.11 and later) or HACS

[![Open in Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=orohde&repository=messkonzept8-heatpump-card&category=plugin)

1. Open **Settings → Marketplace** (older versions: HACS).
2. Choose **Add from link** (HACS: *Custom repositories*) and enter `orohde/messkonzept8-heatpump-card`, type *Dashboard*.
3. Install **Messkonzept 8 Heat Pump Card** and reload the browser.

### By hand

1. Copy `messkonzept8-heatpump-card.js` to `/config/www/`.
2. Under **Settings → Dashboards → Resources** add `/local/messkonzept8-heatpump-card.js?v=1` as a *JavaScript module*.
3. Increase the number after `?v=` after every update, otherwise the browser keeps the old file for up to a month.

Then add the **Messkonzept 8 – Heat pump** card to a dashboard. In a sections view it looks best in a section spanning two columns; from about 640 px "Right now" and "Consumption" sit side by side.

## Configuration

Everything can be set in the visual editor. As YAML:

```yaml
type: custom:messkonzept8-heatpump-card
period: day                                # day, month or year when opened
power: sensor.hp_power                     # electrical power, W or kW
compressor: binary_sensor.hp_compressor
modulation: sensor.hp_modulation
outdoor: sensor.outside_temperature
cop: sensor.hp_cop
dhw_active: binary_sensor.hp_hot_water_charging
boost: input_boolean.pv_surplus_active     # surplus control is active
energy:
  grid: sensor.hp_energy_grid              # meter reading in kWh
  own: sensor.hp_energy_own                # optional
price_entity: input_number.hp_price        # or price: 0.2315
starts: sensor.hp_compressor_starts
runtime: sensor.hp_operating_hours
heater_runtime:
  - sensor.hp_heating_rod_hours
temps:
  - name: Flow
    entity: sensor.hp_flow
  - name: Hot water
    entity: sensor.hp_hot_water
    target: number.hp_hot_water_target     # sensor, helper or fixed number
flags:
  - name: Circulation
    entity: binary_sensor.circulation_pump
    icon: mdi:pump
```

### All options

| Option | Default | Meaning |
|---|---|---|
| `title` | – | Title |
| `period` | `day` | Period when opened: `day`, `month`, `year` |
| `power` | – | Electrical power |
| `compressor` | – | Compressor running (on/off) |
| `modulation`, `outdoor`, `cop` | – | Extra values below the state |
| `dhw_active` | – | Hot water is being charged (on/off) |
| `boost`, `boost_name` | –, `PV surplus` | Surplus control and its name |
| `energy.grid`, `energy.own` | – | Electricity meters: grid and own power |
| `price` / `price_entity` | – | Electricity price per kWh; `ct/kWh` is divided by 100 |
| `starts`, `runtime` | – | Counters for compressor starts and operating hours |
| `heater_runtime` | `[]` | Operating-hours counters of the heating rod, several stages possible |
| `temps` | `[]` | List of `name`, `entity`, `target`, `icon` |
| `flags` | `[]` | List of `name`, `entity`, `icon`, `color` |
| `show_period`, `show_chart`, `show_timeline`, `show_stats` | `true` | Show or hide parts |
| `min_power` | `100` | Without a compressor sensor: below this the heat pump counts as off (W) |
| `kilo_threshold` | `1000` | From how many watts kW is shown |
| `currency` | as in Home Assistant | Currency, e.g. `EUR` |
| `colors` | | `heating`, `dhw`, `boost`, `grid`, `own` as hex values |

## How it is calculated

**State**

- Compressor off → pause. Compressor on and "hot water is being charged" on → hot water. Otherwise → heating.
- A badge lights up when its sensor is `on` or shows a number above zero.

**Consumption**

- Grid and own power = increase of the respective meter in the period, from the long-term statistics (the same source as the Energy dashboard).
- Consumption = grid + own power. Share of own power = own power ÷ consumption.
- Costs = grid × electricity price. Saved = own power × electricity price.

**Runtime and starts**

- Difference between the counter readings at the start and the end of the period. These counters only run forwards, so the reading counts here and not the summed statistics – this also survives a kink in the statistics, as can happen after replacing a device. Only if the counter was really reset does the card count the increases instead.
- Runtime per start = runtime ÷ starts. A few long runs are good, many short ones mean short-cycling.
- Heating rod = sum of the given counters.

**Daily timeline**

- From the history of the on/off sensors. Hot water is only coloured where the compressor was running as well.

A few honest remarks:

- Costs use **today's** price; across a price change this is no longer exact. Standing charges are not included.
- The saving is a calculation, not a measurement: it assumes the own power would otherwise have come from the grid at the same price.
- If the electricity meter only has statistics from the middle of the period, the card says so. Runtime and starts may then cover a longer time than the consumption.
- If the heating rod has several stages with their own counters and they run at the same time, the sum counts those hours twice.
- The COP is the value the heat pump reports itself, not calculated from the period.
- The daily timeline only goes back as far as Home Assistant keeps its history (usually ten days).

## Notes

- State and temperatures follow the sensors immediately; consumption and timeline load when the card opens and then every five minutes.
- It has no dependencies and needs no build step: a single JavaScript file.

## License

MIT – see [LICENSE](LICENSE).
