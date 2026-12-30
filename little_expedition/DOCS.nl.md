# Little Expedition

[English](DOCS.md) · **Nederlands**

## Beginnen

Open **Little Expedition** in de zijbalk. De eerste keer kies je een taal en een pincode voor ouders. Voeg daarna je gezin toe en maak een reis: begin met de voorbeeldreis, begin leeg, of laat Claude het doen.

Per activiteit kies je een *bestemming met verhaal* (dan zijn teksten, quiz en tijdlijn er al), of alleen een soort. Je kunt een foto toevoegen, zelf een verhaal inspreken en een activiteit als *verrassing* inpakken tot de dag zelf.

Onder **Claude & meer → Vooruitkijken** zie je hoe de app er op een andere dag uitziet.

## Talen

De app is er in het Nederlands en het Engels. De gezinstaal verander je onder **Claude & meer**. In elk profiel kun je een andere taal kiezen; knoppen, verhalen, quizzen, datums en de voorleesstem gaan dan mee. Wat jij of Claude zelf schrijft, blijft in de taal waarin het geschreven is.

## Onderweg, ook zonder internet

De Pi blijft thuis, de tablet gaat mee. Doe dit vóór vertrek op elke tablet:

1. Zorg dat Home Assistant via **https** bereikbaar is (bijvoorbeeld Home Assistant Cloud of een tunnel).
2. Open Home Assistant in Safari of Chrome (niet in de Home Assistant-app) en log in.
3. Ga naar **Little Expedition → Voor ouders → Claude & meer → Open als losse pagina**.
4. Open elk profiel even en zet de pagina op het beginscherm.
5. Test het met de vliegtuigstand aan.

De app werkt daarna offline, met de stand van de laatste keer dat er verbinding was. Stickers, tekeningen en logboeken worden op de tablet bewaard. Ze gaan naar huis zodra je de app weer via Home Assistant opent.

Voorlezen gebruikt de stem van het apparaat, in de taal van het profiel. In de Home Assistant-app voor Android ontbreekt die soms; gebruik dan Chrome, of spreek de verhalen zelf in.

## Claude koppelen

De app heeft een ingebouwde MCP-server. Claude kan daarmee reisgenoten en reizen toevoegen, dagen aanpassen en verhalen, quizzen en missies schrijven voor elke leeftijd. De server draait apart van de app op poort 8098, dus je hoeft alleen die poort open te zetten. Zonder sleutel weigert hij alles.

**1. Maak een sleutel** onder *Voor ouders → Claude & meer*. Je ziet hem één keer.

**2a. Claude op web, desktop en telefoon.** Claude belt vanaf internet, dus er is een https-adres nodig. Met de app *Cloudflared* voeg je dit toe aan de configuratie:

```yaml
additional_hosts:
  - hostname: expedition-mcp.jouwdomein.nl
    service: http://HOSTNAAM:8098
```

`HOSTNAAM` staat op de infopagina van deze app in Home Assistant en eindigt op `-little-expedition`. Voeg daarna in Claude onder **Connectors** een eigen connector toe:

- Adres: `https://expedition-mcp.jouwdomein.nl/mcp`
- Aanmelden: **API key**, met `Authorization: Bearer` en je sleutel

**2b. Claude Code op je thuisnetwerk.** Geef onder *Netwerk* poort 8098 vrij en voer uit:

```bash
claude mcp add --transport http expedition http://homeassistant.local:8098/mcp --header "Authorization: Bearer JOUW_SLEUTEL"
```

**3. Vraag maar:** *"Voeg ons gezin toe: … Zet deze reis in de vakantie-app en schrijf bij elke dag iets voor de kinderen."* Lees nieuwe teksten even na voor je kinderen dat doen.

Wie de sleutel heeft, kan namen, leeftijden en reisdata lezen en wijzigen. Kwijt of gelekt? Maak een nieuwe; de oude werkt dan meteen niet meer.

## Instellingen

| Optie | Betekenis |
|---|---|
| `weather` | Haalt het weer op bij Open-Meteo. Alleen coördinaten worden verstuurd. Zoek je als ouder een plaats, dan gaat ook die plaatsnaam erheen. |
| `direct_access` | Laat apparaten op je netwerk toe zonder Home Assistant-login. Geef dan ook poort 8099 vrij. Zet deze poort nooit open naar internet. |
| `reset_pin` | Wist de pincode bij het starten. Zet hem daarna weer uit. |

## Gegevens

Alles staat in de datamap van deze app en gaat mee in de back-ups van Home Assistant.
