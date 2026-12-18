/**
 * Softvérová simulácia IoT zariadenia – Inteligentný skleník (ESP8266).
 * Logika je oddelená od DOM, aby bola priamo testovateľná v Node.js aj v prehliadači.
 */

const LIMITS = {
  temperature: { min: 0, max: 50 },
  airHumidity: { min: 0, max: 100 },
  soilMoisture: { min: 0, max: 100 },
  light: { min: 0, max: 1000 },
  targetTemperature: { min: 15, max: 35 }
};

const VALID_ACTUATORS = ["irrigation", "ventilation", "lighting"];

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function roundTo(value, decimals) {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

class GreenhouseSimulator {
  constructor() {
    this.reset();
  }

  /**
   * Obnoví počiatočný stav skleníka.
   */
  reset() {
    this.state = {
      device: "ESP8266-Greenhouse-01",
      online: true,
      autoMode: true,
      timestamp: new Date().toISOString(),
      sensors: {
        temperature: 23.5,
        airHumidity: 62,
        soilMoisture: 54,
        light: 420
      },
      actuators: {
        irrigation: false,
        ventilation: false,
        lighting: false
      },
      settings: {
        targetTemperature: 24.0
      }
    };
    return this.getState();
  }

  /**
   * Vráti hlbokú kópiu aktuálneho stavu zariadenia.
   */
  getState() {
    return JSON.parse(JSON.stringify(this.state));
  }

  /**
   * Serializuje aktuálny stav zariadenia do formátu JSON.
   */
  toJSON() {
    return JSON.stringify(this.getState(), null, 2);
  }

  /**
   * Načíta a overí stav zariadenia z JSON reťazca.
   */
  loadFromJSON(jsonString) {
    if (typeof jsonString !== "string" || jsonString.trim() === "") {
      return { ok: false, error: "JSON vstup nesmie byť prázdny." };
    }

    let parsed;
    try {
      parsed = JSON.parse(jsonString);
    } catch (err) {
      return { ok: false, error: "Neplatný formát JSON dát." };
    }

    if (!parsed || typeof parsed !== "object" || !parsed.sensors || !parsed.actuators || !parsed.settings) {
      return { ok: false, error: "JSON neobsahuje povinné sekcie (sensors, actuators, settings)." };
    }

    const tempCheck = this.validateTargetTemperature(parsed.settings.targetTemperature);
    if (!tempCheck.ok) {
      return tempCheck;
    }

    this.state = {
      device: typeof parsed.device === "string" ? parsed.device : "ESP8266-Greenhouse-01",
      online: Boolean(parsed.online),
      autoMode: Boolean(parsed.autoMode),
      timestamp: new Date().toISOString(),
      sensors: {
        temperature: roundTo(clamp(Number(parsed.sensors.temperature) || 0, LIMITS.temperature.min, LIMITS.temperature.max), 1),
        airHumidity: Math.round(clamp(Number(parsed.sensors.airHumidity) || 0, LIMITS.airHumidity.min, LIMITS.airHumidity.max)),
        soilMoisture: Math.round(clamp(Number(parsed.sensors.soilMoisture) || 0, LIMITS.soilMoisture.min, LIMITS.soilMoisture.max)),
        light: Math.round(clamp(Number(parsed.sensors.light) || 0, LIMITS.light.min, LIMITS.light.max))
      },
      actuators: {
        irrigation: Boolean(parsed.actuators.irrigation),
        ventilation: Boolean(parsed.actuators.ventilation),
        lighting: Boolean(parsed.actuators.lighting)
      },
      settings: {
        targetTemperature: tempCheck.value
      }
    };

    return { ok: true, state: this.getState() };
  }

  /**
   * Nastaví dostupnosť zariadenia (simulácia výpadku Wi-Fi / ESP8266).
   */
  setOnline(isOnline) {
    this.state.online = Boolean(isOnline);
    this.state.timestamp = new Date().toISOString();
    return { ok: true, online: this.state.online };
  }

  /**
   * Zapne alebo vypne automatickú reguláciu vetrania.
   */
  setAutoMode(enabled) {
    if (!this.state.online) {
      return { ok: false, error: "Zariadenie je offline. Zmena režimu nie je možná." };
    }
    this.state.autoMode = Boolean(enabled);
    this.state.timestamp = new Date().toISOString();
    return { ok: true, autoMode: this.state.autoMode };
  }

  /**
   * Zapne alebo vypne zvolený akčný člen (relé).
   */
  setActuator(name, isOn) {
    if (!this.state.online) {
      return { ok: false, error: "Zariadenie je offline. Ovládanie relé nie je dostupné." };
    }
    if (!VALID_ACTUATORS.includes(name)) {
      return { ok: false, error: `Neznáme zariadenie: ${name}.` };
    }
    if (typeof isOn !== "boolean") {
      return { ok: false, error: "Stav zariadenia musí byť typu boolean (true/false)." };
    }

    this.state.actuators[name] = isOn;
    this.state.timestamp = new Date().toISOString();
    return { ok: true, actuator: name, state: isOn };
  }

  /**
   * Overí platnosť cieľovej teploty bez zmeny stavu.
   */
  validateTargetTemperature(rawValue) {
    if (rawValue === null || rawValue === undefined || typeof rawValue === "boolean") {
      return { ok: false, error: "Zadajte platnú číselnú hodnotu teploty." };
    }

    const normalized = typeof rawValue === "string" ? rawValue.trim().replace(",", ".") : rawValue;
    if (normalized === "") {
      return { ok: false, error: "Pole pre cieľovú teplotu nesmie byť prázdne." };
    }

    const num = Number(normalized);
    if (!Number.isFinite(num)) {
      return { ok: false, error: "Neplatný vstup – zadajte číslo (napr. 23.5)." };
    }

    if (num < LIMITS.targetTemperature.min || num > LIMITS.targetTemperature.max) {
      return {
        ok: false,
        error: `Hodnota musí byť v rozsahu ${LIMITS.targetTemperature.min} °C až ${LIMITS.targetTemperature.max} °C.`
      };
    }

    return { ok: true, value: roundTo(num, 1) };
  }

  /**
   * Nastaví cieľovú teplotu po úspešnej validácii.
   */
  setTargetTemperature(rawValue) {
    if (!this.state.online) {
      return { ok: false, error: "Zariadenie je offline. Zmena cieľovej teploty nie je možná." };
    }

    const check = this.validateTargetTemperature(rawValue);
    if (!check.ok) {
      return check;
    }

    this.state.settings.targetTemperature = check.value;
    this.state.timestamp = new Date().toISOString();
    return { ok: true, value: check.value };
  }

  /**
   * Vykoná jeden krok simulácie senzorov a prípadnej automatickej regulácie.
   * @param {Function} [noiseFn] - Voliteľná funkcia šumu v rozsahu [-0.5, 0.5] pre deterministické testy.
   */
  step(noiseFn) {
    if (!this.state.online) {
      return { ok: false, error: "Zariadenie je nedostupné (offline)." };
    }

    const noise = typeof noiseFn === "function" ? noiseFn : () => Math.random() - 0.5;
    const { sensors, actuators, settings } = this.state;

    // 1. Simulácia teploty vzduchu
    let tempDelta = 0.25 + noise() * 0.6;
    if (actuators.lighting) {
      tempDelta += 0.35;
    }
    if (actuators.ventilation) {
      tempDelta -= 0.95;
    }
    sensors.temperature = roundTo(
      clamp(sensors.temperature + tempDelta, LIMITS.temperature.min, LIMITS.temperature.max),
      1
    );

    // 2. Simulácia vlhkosti vzduchu
    let humDelta = noise() * 2.4;
    if (actuators.irrigation) {
      humDelta += 1.4;
    }
    if (actuators.ventilation) {
      humDelta -= 2.6;
    }
    sensors.airHumidity = Math.round(
      clamp(sensors.airHumidity + humDelta, LIMITS.airHumidity.min, LIMITS.airHumidity.max)
    );

    // 3. Simulácia vlhkosti pôdy
    let soilDelta = actuators.irrigation ? 4.5 : -0.9;
    soilDelta += noise() * 1.2;
    sensors.soilMoisture = Math.round(
      clamp(sensors.soilMoisture + soilDelta, LIMITS.soilMoisture.min, LIMITS.soilMoisture.max)
    );

    // 4. Simulácia intenzity osvetlenia
    const targetLight = actuators.lighting ? 820 : 410;
    const lightStep = (targetLight - sensors.light) * 0.25 + noise() * 35;
    sensors.light = Math.round(
      clamp(sensors.light + lightStep, LIMITS.light.min, LIMITS.light.max)
    );

    // 5. Automatická regulácia vetrania s hysterézou ±0.5 °C
    if (this.state.autoMode) {
      if (sensors.temperature > settings.targetTemperature + 0.5) {
        actuators.ventilation = true;
      } else if (sensors.temperature < settings.targetTemperature - 0.5) {
        actuators.ventilation = false;
      }
    }

    this.state.timestamp = new Date().toISOString();
    return { ok: true, state: this.getState() };
  }
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { GreenhouseSimulator, LIMITS };
} else if (typeof window !== "undefined") {
  window.GreenhouseSimulator = GreenhouseSimulator;
  window.GREENHOUSE_LIMITS = LIMITS;
}