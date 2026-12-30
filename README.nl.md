# Little Expedition

[English](README.md) · **Nederlands**

Een vakantie-app voor het hele gezin, als app (add-on) voor Home Assistant. Elk kind beleeft dezelfde reis op een eigen manier.

| Ervaring | Voor wie | Wat ze zien |
|---|---|---|
| **Kijker** | Leest nog niet | Levende landschappen, alles aantikbaar, voorgelezen zinnen, nachtjes slapen als maantjes, stickers |
| **Ontdekker** | Leest net | Korte hoofdstukken per dag, weetjes, missies, een quizvraag, woorden in de landstaal |
| **Avonturier** | Leest goed, vanaf ongeveer 9 jaar | Expeditiekaart, tijdmachine, quiz, runen kraken, logboek, rangen |

De app kiest zelf op leeftijd en lezen. Interesses (geschiedenis, dieren, techniek…) bepalen welke weetjes voorop staan.

Verder: verrassingen die pas op de dag zelf opengaan, autobingo, memory, zoek de trol, een tekendagboek, foto's, door ouders ingesproken verhalen, en een hemel die de echte zonnestand op de bestemming volgt. Ingebouwd: verhalen bij 28 plekken in Scandinavië en een voorbeeldreis van 16 dagen.

De app is er in het Nederlands en het Engels. Je kiest een gezinstaal, en elk profiel kan een eigen taal hebben.

## Installeren

1. Ga in Home Assistant naar **Instellingen → Apps → App-winkel → ⋮ → Repositories**.
2. Voeg `https://github.com/williamvz/de-vakantie-reisapp` toe.
3. Installeer **Little Expedition**, start hem en zet *Toon in zijbalk* aan.
4. Open **Little Expedition**, kies je taal en een pincode voor ouders en voeg je gezin toe.

De rest staat in de [documentatie](little_expedition/DOCS.nl.md), ook hoe je [Claude koppelt](little_expedition/DOCS.nl.md#claude-koppelen).

## Ontwikkelen

Geen buildstap en geen afhankelijkheden: Python-standaardbibliotheek en gewone JavaScript-modules.

```bash
DATA_DIR=.data python3 little_expedition/server/app.py   # app op :8099, MCP op :8098
```

```bash
python3 -m unittest discover tests
```

Een taal toevoegen? Dat zijn drie bestanden: zie [`web/i18n`](little_expedition/web/i18n/README.md) (Engels).

Gezinsgegevens staan alleen in `/data` op je eigen apparaat, nooit in deze repository.

Kaartgegevens: Natural Earth (publiek domein). Lettertypes: SIL Open Font License, zie `little_expedition/web/fonts/LICENSE.txt`. Weer: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0).
