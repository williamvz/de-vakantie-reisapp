# Little Expedition

**English** · [Nederlands](README.nl.md)

A holiday app for the whole family, as an app (add-on) for Home Assistant. Every child experiences the same trip in their own way.

| Experience | For whom | What they see |
|---|---|---|
| **Spotter** | Cannot read yet | Living landscapes, everything can be tapped, sentences read aloud, nights to sleep shown as moons, stickers |
| **Explorer** | Just learning to read | Short chapters per day, facts, missions, a quiz question, words in the local language |
| **Adventurer** | Reads well, from about age 9 | Expedition map, time machine, quiz, cracking runes, logbook, ranks |

The app chooses by age and reading. Interests (history, animals, technology…) decide which facts come first.

Also: surprises that only open on the day itself, car bingo, memory, find the troll, a drawing diary, photos, stories recorded by parents, and a sky that follows the real position of the sun at the destination. Built in: stories for 28 places in Scandinavia and an example trip of 16 days.

The app is available in English and Dutch. You choose a family language, and every profile can have its own.

## Install

1. In Home Assistant, go to **Settings → Apps → App store → ⋮ → Repositories**.
2. Add `https://github.com/williamvz/de-vakantie-reisapp`.
3. Install **Little Expedition**, start it and turn on *Show in sidebar*.
4. Open **Little Expedition**, choose your language and a PIN for parents, and add your family.

The rest is in the [documentation](little_expedition/DOCS.md), including how to [connect Claude](little_expedition/DOCS.md#connect-claude).

## Development

No build step and no dependencies: the Python standard library and plain JavaScript modules.

```bash
DATA_DIR=.data python3 little_expedition/server/app.py   # app on :8099, MCP on :8098
```

```bash
python3 -m unittest discover tests
```

Adding a language takes three files: see [`web/i18n`](little_expedition/web/i18n/README.md).

Family data is only stored in `/data` on your own device, never in this repository.

Map data: Natural Earth (public domain). Fonts: SIL Open Font License, see `little_expedition/web/fonts/LICENSE.txt`. Weather: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0).
