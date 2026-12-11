# Victron VRM koppelen aan Boot paspoort

Waarom een tussenstap? De VRM API laat browsers sinds 2024 niet rechtstreeks meekijken (CORS).
Een gratis Cloudflare Worker haalt de waarden op en geeft ze door aan de app. Je token blijft geheim.

## 1. VRM-token maken
VRM-portal → je naam rechtsboven → Preferences → Integrations → Access tokens → Add.
Naam: "Boot paspoort". Kopieer het token (je ziet het maar één keer).

## 2. Worker maken (gratis)
1. Maak een account op dash.cloudflare.com.
2. Workers & Pages → Create → Worker → naam `vrm-bootpaspoort` → Deploy.
3. Edit code → vervang alles door de inhoud van worker.js → Deploy.
4. Settings → Variables and Secrets → Add:
   - `VRM_TOKEN` (type Secret) = je token
   - `VRM_SITE` (optioneel) = je installatie-ID uit de VRM-url
5. Kopieer het adres, bijv. `https://vrm-bootpaspoort.<naam>.workers.dev`.

## 3. In de app
Overzicht → Aan boord nu → Koppeling instellen → plak het Worker-adres.
De waarden verversen elke minuut.

Werkt alleen in de app op https://jaapwent.github.io/bootpaspoort/ (niet in de Claude-weergave).
