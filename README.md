# Inteligentný skleník – IoT Web Dashboard

**Autor:** Artem Tsymbaliuk

---

## 1. Opis témy a účel zariadenia

Projekt predstavuje responzívne webové používateľské rozhranie určené na monitorovanie a ovládanie **inteligentného skleníka** založeného na vývojovej doske **ESP8266**.

Rozhranie umožňuje v reálnom čase sledovať mikroklimatické parametre skleníka, manuálne aj automaticky ovládať pripojené akčné členy a upravovať cieľovú teplotu. Keďže zadanie nevyžaduje fyzický hardvér, správanie senzorov, akčných členov aj prípadný výpadok pripojenia je plne simulované softvérovo v JavaScripte so stavom reprezentovaným vo formáte **JSON**.

---

## 2. Snímka obrazovky webového rozhrania

![Inteligentný skleník – IoT Web Dashboard](docs/screenshot.png)

---

## 3. Implementované funkcie

- **Monitorovanie 4 veličín zo senzorov:**
  - Teplota vzduchu (°C) s vyhodnotením stavu (nízka / optimálna / vysoká)
  - Vlhkosť vzduchu (%)
  - Vlhkosť pôdy (%)
  - Intenzita osvetlenia (lx)
- **3 nezávislé ovládacie prvky (zapnutie / vypnutie):**
  - Zavlažovanie (čerpadlo) – zvyšuje vlhkosť pôdy a mierne vlhkosť vzduchu
  - Vetranie (ventilátor) – znižuje teplotu a vlhkosť vzduchu
  - Osvetlenie (LED rastové svetlo) – zvyšuje intenzitu osvetlenia a mierne teplotu
- **Nastavenie číselnej hodnoty v rozsahu:**
  - Cieľová teplota v rozsahu **15 °C – 35 °C** pomocou posuvníka aj presného číselného poľa
  - Validácia vstupov s ošetrením neplatných hodnôt (prázdny vstup, text, hodnota mimo rozsahu)
- **Automatická regulácia a simulácia:**
  - Automatická aktualizácia údajov bez opätovného načítania stránky každých 2,5 s
  - Automatické spínanie vetrania s hysterézou ±0,5 °C podľa cieľovej teploty
  - Možnosť pozastaviť simuláciu, vykonať manuálny krok, resetovať stav a simulovať výpadok zariadenia (offline režim)
- **Dátový formát JSON a záznam udalostí:**
  - Živý náhľad aktuálneho stavu zariadenia vo formáte JSON s tlačidlom na kopírovanie
  - Časovo označený záznam udalostí a chýb
- **Responzívny dizajn:**
  - Plná podpora pre počítače, tablety aj mobilné telefóny

---

## 4. Použité technológie

- **HTML5** – sémantická štruktúra webovej aplikácie
- **CSS3** – responzívny layout (CSS Grid, Flexbox, Media Queries) a moderný dizajn bez externých knižníc
- **JavaScript (ES6+)** – oddelená logika simulátora (`simulator.js`) a ovládacia vrstva DOM (`app.js`)
- **JSON** – jednotný formát reprezentácie a prenosu stavu zariadenia
- **Node.js** – lokálny HTTP server, kontrola syntaxe, zostavenie a vstavaný testovací runner (`node:test`)
- **GNU Make** – automatizácia vývojových úloh (`Makefile`)
- **Git & GitHub / GitHub Actions** – verzovanie zdrojového kódu a kontinuálna integrácia (CI)

---

## 5. Štruktúra projektu

```text
iot-dashboard/
├── .github/
│   └── workflows/
│       └── ci.yml           # Konfigurácia GitHub Actions CI
├── data/                    # Webové súbory určené pre ESP8266 LittleFS
│   ├── app.js               # Prepojenie UI, udalostí a validácie
│   ├── index.html           # Štruktúra používateľského rozhrania
│   ├── simulator.js         # Softvérová simulácia skleníka a JSON stav
│   └── style.css            # Vizuálny štýl a responzivita
├── docs/
│   └── screenshot.png       # Snímka obrazovky výsledného rozhrania
├── scripts/                 # Multiplatformové pomocné skripty pre Makefile
│   ├── build.js             # Príprava súborov na nasadenie do dist/
│   ├── check.js             # Kontrola syntaxe JS, HTML a CSS
│   ├── clean.js             # Odstránenie vygenerovaných súborov
│   └── server.js            # Lokálny statický webový server
├── tests/
│   └── simulator.test.js    # Automatizované unit testy (8 testov)
├── .gitignore               # Ignorované súbory a priečinky (napr. dist/)
├── Makefile                 # Automatizačné príkazy projektu
└── README.md                # Dokumentácia projektu
```

---

## 6. Inštalácia potrebných nástrojov

Na lokálne spustenie, testovanie a zostavenie projektu sú potrebné nasledujúce nástroje:

1. **Git** – [git-scm.com](https://git-scm.com/)
2. **Node.js (LTS verzia 20+)** – [nodejs.org](https://nodejs.org/)
3. **GNU Make**
   - **Windows (PowerShell):** `winget install ezwinports.make`
   - **Linux (Ubuntu/Debian):** `sudo apt install make`
   - **macOS:** súčasť Xcode Command Line Tools (`xcode-select --install`)

Overenie inštalácie v termináli:

```bash
git --version
node --version
make --version
```

---

## 7. Lokálne spustenie projektu

1. Naklonujte repozitár a prejdite do koreňového priečinka:

```bash
git clone https://github.com/artemtsymbaliuk909-source/iot-dashboard.git
cd iot-dashboard
```

2. Spustite lokálny webový server pomocou `Makefile`:

```bash
make run
```

3. Otvorte webový prehliadač na adrese:
   **http://localhost:8080**

Server ukončíte klávesovou skratkou `Ctrl + C`.

---

## 8. Opis príkazov Makefile

Všetky ciele v súbore `Makefile` sú označené ako `.PHONY` a fungujú rovnako na Windows aj Linuxe:

| Príkaz | Opis funkcie |
| :--- | :--- |
| `make help` | Zobrazí zoznam všetkých dostupných príkazov a ich opis. |
| `make run` | Spustí lokálny HTTP server nad priečinkom `data/` na porte `8080`. |
| `make check` | Skontroluje syntax všetkých JS súborov (`node --check`), povinnú štruktúru HTML a vyváženosť zátvoriek v CSS. |
| `make test` | Spustí všetky automatizované testy v priečinku `tests/` pomocou `node --test`. |
| `make build` | Skopíruje produkčné webové súbory z `data/` do priečinka `dist/` a vygeneruje `build-manifest.json`. |
| `make clean` | Odstráni vygenerovaný priečinok `dist/`. |

---

## 9. Automatizované testovanie a CI proces

### Automatizované testy
Testy sú umiestnené v súbore `tests/simulator.test.js` a bežia bez potreby pripojenia ESP8266 a bez manuálneho zásahu (`make test`). Overujú 8 kľúčových scenárov:

1. Zapnutie a vypnutie akčného člena (zavlažovanie).
2. Nastavenie platnej cieľovej teploty vrátane desatinnej čiarky.
3. Odmietnutie neplatného vstupu (`"abc"`, prázdny reťazec, `null`, neznáme relé).
4. Dodržanie povoleného rozsahu cieľovej teploty (15 – 35 °C).
5. Reakciu simulovaných senzorov na zapnuté zavlažovanie a vetranie.
6. Automatické zapnutie vetrania pri prekročení cieľovej teploty.
7. Serializáciu stavu do JSON a spätné načítanie vrátane odmietnutia poškodeného JSON.
8. Správnu reakciu na nedostupnosť zariadenia (offline stav).

### Kontinuálna integrácia (GitHub Actions)
Workflow v `.github/workflows/ci.yml` sa automaticky spúšťa pri každom `push` na vetvy `main` a `feature/**` a pri každom `pull_request` do vetvy `main`. Na prostredí `ubuntu-latest` postupne vykoná:

1. Stiahnutie zdrojového kódu (`actions/checkout@v4`).
2. Prípravu prostredia Node.js (`actions/setup-node@v4`).
3. Kontrolu syntaxe (`make check`).
4. Spustenie automatizovaných testov (`make test`).
5. Zostavenie výstupu na nasadenie (`make build`).

Ak ktorýkoľvek krok zlyhá, celý CI proces skončí neúspešne.

---

## 10. Návrh budúceho prepojenia s vývojovou doskou ESP8266

Architektúra projektu je od začiatku navrhnutá na jednoduchý prechod zo softvérovej simulácie na reálny hardvér **ESP8266** (napr. NodeMCU / Wemos D1 mini) v prostredí **PlatformIO**:

1. **Uloženie webových súborov do LittleFS:**
   - Všetky súbory rozhrania (`index.html`, `style.css`, `app.js`) sa už nachádzajú v priečinku `data/`. V PlatformIO sa nahrajú do flash pamäte príkazom `pio run --target uploadfs` (s nastavením `board_build.filesystem = littlefs` v `platformio.ini`).
2. **Webový server a REST API na ESP8266:**
   - Firmware s knižnicou `ESPAsyncWebServer` a `ArduinoJson` bude staticky servírovať súbory z `LittleFS` a poskytovať JSON endpointy kompatibilné s existujúcou štruktúrou stavu:
     - `GET /api/state` – vráti aktuálne hodnoty senzorov a stavy relé v JSON formáte.
     - `POST /api/actuator` – prepne vybrané relé (`{"actuator": "irrigation", "state": true}`).
     - `POST /api/settings` – nastaví cieľovú teplotu a automatický režim (`{"targetTemperature": 24.0, "autoMode": true}`).
3. **Pripojenie hardvérových senzorov a relé:**
   - **DHT22 / BME280** – meranie teploty a vlhkosti vzduchu (GPIO D4 / I2C D1–D2).
   - **Kapacitný senzor vlhkosti pôdy** – pripojený na analógový vstup `A0`.
   - **BH1750** – digitálny senzor intenzity osvetlenia cez zbernicu I2C (`D1`/`D2`).
   - **3-kanálový relé modul** – ovládanie čerpadla, ventilátora a LED osvetlenia cez výstupy `D5`, `D6`, `D7`.
4. **Minimálna zmena na strane frontendu:**
   - V súbore `data/app.js` postačí nahradiť lokálne volania `simulator.step()`, `simulator.setActuator()` a `simulator.setTargetTemperature()` asynchrónnymi HTTP požiadavkami `fetch()` na vyššie uvedené endpointy ESP8266.