# Little Expedition

**English** · [Nederlands](https://github.com/williamvz/de-vakantie-reisapp/blob/main/little_expedition/DOCS.nl.md)

## Getting started

Open **Little Expedition** in the sidebar. The first time, you choose a language and a PIN for parents. Then add your family and create a trip: start with the example trip, start from scratch, or let Claude do it.

For each activity you choose a *destination with a story* (then its texts, quiz and timeline are already there), or just a type. You can add a photo, record a story yourself and wrap an activity as a *surprise* until the day itself.

Under **Claude & more → Look ahead** you can see what the app looks like on another day.

## Languages

The app is available in English and Dutch. Change the family language under **Claude & more**. You can choose a different language in each profile; buttons, stories, quizzes, dates and the reading voice follow. Whatever you or Claude write stays in the language it was written in.

## On the road, also without internet

The Raspberry Pi stays at home, the tablet comes along. Do this on every tablet before you leave:

1. Make sure Home Assistant can be reached over **https** (for example with Home Assistant Cloud or a tunnel).
2. Open Home Assistant in Safari or Chrome (not in the Home Assistant app) and log in.
3. Go to **Little Expedition → For parents → Claude & more → Open as separate page**.
4. Open every profile once and add the page to the home screen.
5. Test it in airplane mode.

After that the app works offline, as it was the last time there was a connection. Stickers, drawings and logbooks are kept on the tablet. They are sent home as soon as you open the app through Home Assistant again.

Reading aloud uses the voice of the device, in the language of the profile. The Home Assistant app for Android sometimes has no voice; use Chrome in that case, or record the stories yourself.

## Connect Claude

The app has a built-in MCP server. With it, Claude can add travel companions and trips, change days and write stories, quizzes and missions for every age. The server runs separately from the app on port 8098, so that is the only port you have to expose. Without a key it refuses everything.

**1. Create a key** under *For parents → Claude & more*. You will see it once.

**2a. Claude on web, desktop and phone.** Claude connects from the internet, so it needs an https address. With the *Cloudflared* app, add this to its configuration:

```yaml
additional_hosts:
  - hostname: expedition-mcp.yourdomain.com
    service: http://HOSTNAME:8098
```

You can find `HOSTNAME` on the info page of this app in Home Assistant; it ends in `-little-expedition`. Then add a custom connector in Claude under **Connectors**:

- Address: `https://expedition-mcp.yourdomain.com/mcp`
- Sign in: **API key**, with `Authorization: Bearer` and your key

**2b. Claude Code on your home network.** Open port 8098 under *Network* and run:

```bash
claude mcp add --transport http expedition http://homeassistant.local:8098/mcp --header "Authorization: Bearer YOUR_KEY"
```

**3. Just ask:** *"Add our family: … Put this trip in the holiday app and write something for the children for every day."* Read new texts yourself before your children do.

Whoever has the key can read and change names, ages and travel dates. Lost or leaked? Create a new one; the old one stops working immediately.

## Settings

| Option | Meaning |
|---|---|
| `weather` | Fetches the weather from Open-Meteo. Only coordinates are sent. If you as a parent search for a place, its name is sent there too. |
| `direct_access` | Allows devices on your network without Home Assistant login. Also open port 8099 for this. Never expose this port to the internet. |
| `reset_pin` | Clears the PIN when starting. Turn it off again afterwards. |

## Data

Everything is stored in the data folder of this app and is included in Home Assistant backups.
