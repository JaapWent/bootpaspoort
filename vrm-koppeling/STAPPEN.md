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

# Synchroniseren tussen je apparaten (dezelfde Worker)

Dezelfde Worker bewaart ook je Boot paspoort-gegevens, zodat telefoon, tablet en pc altijd gelijk zijn.
De app versleutelt alles met je koppelcode voordat het je apparaat verlaat. In Cloudflare staat alleen onleesbare data.

## 1. Opslag maken (eenmalig)
Cloudflare → Storage & databases → **Workers KV** → Create (namespace) → naam `bootpaspoort` → Create.

## 2. Opslag aan de Worker koppelen
Workers & Pages → je Worker → **Bindings** → Add binding → **KV namespace** →
Variable name `BP`, namespace `bootpaspoort` → Add binding / Deploy.

## 3. Nieuwe code in de Worker
Je Worker → Edit code → vervang alles door de inhoud van worker.js → Deploy.
Controle: `https://<je-worker>.workers.dev/sync/ping` geeft `{"ok":true}`.

## 4. In de app
- Op het apparaat met de **nieuwste** gegevens: Delen → Synchroniseren → Worker-adres → **Aanzetten**.
- Tik **Ander apparaat koppelen** en open die link op je telefoon (of typ daar de koppelcode).
- Klaar: daarna gaat alles vanzelf. Bewaar de koppelcode in je wachtwoordbeheer.

Gratis tegoed Workers KV: 1.000 keer opslaan en 100.000 keer lezen per dag, 1 GB opslag.
