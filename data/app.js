/**
 * Ovládacia vrstva webového rozhrania pre Inteligentný skleník.
 * Prepája DOM prvky s triedou GreenhouseSimulator a aktualizuje stav bez načítania stránky.
 */

(function () {
  const simulator = new window.GreenhouseSimulator();
  const limits = window.GREENHOUSE_LIMITS;

  let simTimer = null;
  let isRunning = true;
  const SIM_INTERVAL_MS = 2500;
  const MAX_LOG_ITEMS = 15;

  const ui = {
    connectionBadge: document.getElementById("connection-badge"),
    connectionText: document.getElementById("connection-text"),
    lastUpdated: document.getElementById("last-updated"),
    btnToggleConnection: document.getElementById("btn-toggle-connection"),

    valTemp: document.getElementById("val-temp"),
    barTemp: document.getElementById("bar-temp"),
    statusTemp: document.getElementById("status-temp"),

    valHumidity: document.getElementById("val-humidity"),
    barHumidity: document.getElementById("bar-humidity"),
    statusHumidity: document.getElementById("status-humidity"),

    valSoil: document.getElementById("val-soil"),
    barSoil: document.getElementById("bar-soil"),
    statusSoil: document.getElementById("status-soil"),

    valLight: document.getElementById("val-light"),
    barLight: document.getElementById("bar-light"),
    statusLight: document.getElementById("status-light"),

    toggleIrrigation: document.getElementById("toggle-irrigation"),
    stateIrrigation: document.getElementById("state-irrigation"),
    toggleVentilation: document.getElementById("toggle-ventilation"),
    stateVentilation: document.getElementById("state-ventilation"),
    toggleLighting: document.getElementById("toggle-lighting"),
    stateLighting: document.getElementById("state-lighting"),

    targetSlider: document.getElementById("target-temp-slider"),
    targetDisplay: document.getElementById("target-temp-display"),
    targetForm: document.getElementById("target-temp-form"),
    targetInput: document.getElementById("target-temp-input"),
    btnApplyTemp: document.getElementById("btn-apply-temp"),
    tempError: document.getElementById("temp-error"),

    toggleAutoMode: document.getElementById("toggle-auto-mode"),
    stateAutoMode: document.getElementById("state-auto-mode"),

    btnToggleSim: document.getElementById("btn-toggle-sim"),
    btnStepSim: document.getElementById("btn-step-sim"),
    btnResetSim: document.getElementById("btn-reset-sim"),

    btnCopyJson: document.getElementById("btn-copy-json"),
    jsonOutput: document.getElementById("json-output"),
    eventLog: document.getElementById("event-log")
  };

  function formatTime(isoString) {
    const date = isoString ? new Date(isoString) : new Date();
    return date.toLocaleTimeString("sk-SK");
  }

  function addLog(message, type) {
    const li = document.createElement("li");
    if (type === "error") {
      li.className = "log-error";
    } else if (type === "warn") {
      li.className = "log-warn";
    }

    const textSpan = document.createElement("span");
    textSpan.textContent = message;

    const timeSpan = document.createElement("span");
    timeSpan.className = "log-time";
    timeSpan.textContent = formatTime();

    li.appendChild(textSpan);
    li.appendChild(timeSpan);
    ui.eventLog.prepend(li);

    while (ui.eventLog.children.length > MAX_LOG_ITEMS) {
      ui.eventLog.removeChild(ui.eventLog.lastChild);
    }
  }

  function setPill(element, text, level) {
    element.textContent = text;
    element.className = `pill pill-${level}`;
  }

  function setActuatorUI(checkbox, tag, isOn, disabled) {
    checkbox.checked = isOn;
    checkbox.disabled = disabled;
    tag.textContent = isOn ? "Zapnuté" : "Vypnuté";
    tag.className = isOn ? "state-tag state-on" : "state-tag state-off";
  }

  function showTempError(message) {
    ui.tempError.textContent = message || "";
    ui.targetInput.classList.toggle("input-invalid", Boolean(message));
  }

  function render() {
    const state = simulator.getState();
    const { sensors, actuators, settings, online, autoMode } = state;
    const isOffline = !online;

    // Stav pripojenia
    ui.connectionBadge.className = online ? "badge badge-online" : "badge badge-offline";
    ui.connectionText.textContent = online ? "Zariadenie online" : "Zariadenie offline";
    ui.btnToggleConnection.textContent = online ? "Simulovať výpadok" : "Obnoviť pripojenie";
    ui.lastUpdated.textContent = formatTime(state.timestamp);

    // Teplota vzduchu
    ui.valTemp.textContent = sensors.temperature.toFixed(1);
    ui.barTemp.style.width = `${(sensors.temperature / limits.temperature.max) * 100}%`;
    if (sensors.temperature < 18) {
      setPill(ui.statusTemp, "Nízka", "warn");
    } else if (sensors.temperature > 30) {
      setPill(ui.statusTemp, "Vysoká", "danger");
    } else {
      setPill(ui.statusTemp, "Optimálna", "ok");
    }

    // Vlhkosť vzduchu
    ui.valHumidity.textContent = String(sensors.airHumidity);
    ui.barHumidity.style.width = `${sensors.airHumidity}%`;
    if (sensors.airHumidity < 40) {
      setPill(ui.statusHumidity, "Suchý vzduch", "warn");
    } else if (sensors.airHumidity > 80) {
      setPill(ui.statusHumidity, "Príliš vlhký", "danger");
    } else {
      setPill(ui.statusHumidity, "Optimálna", "ok");
    }

    // Vlhkosť pôdy
    ui.valSoil.textContent = String(sensors.soilMoisture);
    ui.barSoil.style.width = `${sensors.soilMoisture}%`;
    if (sensors.soilMoisture < 35) {
      setPill(ui.statusSoil, "Treba poliať", "danger");
    } else if (sensors.soilMoisture > 80) {
      setPill(ui.statusSoil, "Premokrená", "warn");
    } else {
      setPill(ui.statusSoil, "Optimálna", "ok");
    }

    // Osvetlenie
    ui.valLight.textContent = String(sensors.light);
    ui.barLight.style.width = `${(sensors.light / limits.light.max) * 100}%`;
    if (sensors.light < 250) {
      setPill(ui.statusLight, "Málo svetla", "warn");
    } else {
      setPill(ui.statusLight, "Dostatok", "ok");
    }

    // Akčné členy
    setActuatorUI(ui.toggleIrrigation, ui.stateIrrigation, actuators.irrigation, isOffline);
    setActuatorUI(ui.toggleVentilation, ui.stateVentilation, actuators.ventilation, isOffline);
    setActuatorUI(ui.toggleLighting, ui.stateLighting, actuators.lighting, isOffline);
    setActuatorUI(ui.toggleAutoMode, ui.stateAutoMode, autoMode, isOffline);

    // Cieľová teplota
    ui.targetDisplay.textContent = settings.targetTemperature.toFixed(1);
    ui.targetSlider.value = String(settings.targetTemperature);
    ui.targetSlider.disabled = isOffline;
    ui.targetInput.disabled = isOffline;
    ui.btnApplyTemp.disabled = isOffline;
    ui.btnStepSim.disabled = isOffline;

    // JSON výstup
    ui.jsonOutput.textContent = simulator.toJSON();
  }

  function runSimulationTick() {
    const res = simulator.step();
    if (res.ok) {
      render();
    }
  }

  function startSimulation() {
    if (simTimer) {
      clearInterval(simTimer);
    }
    isRunning = true;
    ui.btnToggleSim.textContent = "Pozastaviť simuláciu";
    simTimer = setInterval(runSimulationTick, SIM_INTERVAL_MS);
  }

  function stopSimulation() {
    if (simTimer) {
      clearInterval(simTimer);
      simTimer = null;
    }
    isRunning = false;
    ui.btnToggleSim.textContent = "Spustiť simuláciu";
  }

  // Udalosti prepínačov zariadení
  function bindActuator(checkbox, name, label) {
    checkbox.addEventListener("change", () => {
      const res = simulator.setActuator(name, checkbox.checked);
      if (!res.ok) {
        addLog(res.error, "error");
      } else {
        addLog(`${label}: ${checkbox.checked ? "zapnuté" : "vypnuté"}.`);
      }
      render();
    });
  }

  bindActuator(ui.toggleIrrigation, "irrigation", "Zavlažovanie");
  bindActuator(ui.toggleVentilation, "ventilation", "Vetranie");
  bindActuator(ui.toggleLighting, "lighting", "Osvetlenie");

  // Automatický režim
  ui.toggleAutoMode.addEventListener("change", () => {
    const res = simulator.setAutoMode(ui.toggleAutoMode.checked);
    if (!res.ok) {
      addLog(res.error, "error");
    } else {
      addLog(`Automatická regulácia: ${res.autoMode ? "zapnutá" : "vypnutá"}.`);
    }
    render();
  });

  // Posuvník cieľovej teploty
  ui.targetSlider.addEventListener("input", () => {
    const res = simulator.setTargetTemperature(ui.targetSlider.value);
    if (res.ok) {
      showTempError("");
      ui.targetInput.value = String(res.value);
      render();
    } else {
      showTempError(res.error);
    }
  });

  ui.targetSlider.addEventListener("change", () => {
    addLog(`Cieľová teplota nastavená na ${simulator.getState().settings.targetTemperature.toFixed(1)} °C.`);
  });

  // Ručné zadanie cieľovej teploty s validáciou
  ui.targetForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const res = simulator.setTargetTemperature(ui.targetInput.value);
    if (!res.ok) {
      showTempError(res.error);
      addLog(`Neplatný vstup cieľovej teploty: ${res.error}`, "error");
      return;
    }
    showTempError("");
    ui.targetInput.value = String(res.value);
    addLog(`Cieľová teplota nastavená na ${res.value.toFixed(1)} °C.`);
    render();
  });

  // Simulácia výpadku pripojenia
  ui.btnToggleConnection.addEventListener("click", () => {
    const nextOnline = !simulator.getState().online;
    simulator.setOnline(nextOnline);
    addLog(
      nextOnline ? "Spojenie s ESP8266 obnovené." : "Výpadok spojenia s ESP8266 (offline).",
      nextOnline ? "info" : "warn"
    );
    render();
  });

  // Ovládanie simulácie
  ui.btnToggleSim.addEventListener("click", () => {
    if (isRunning) {
      stopSimulation();
      addLog("Automatická simulácia pozastavená.", "warn");
    } else {
      startSimulation();
      addLog("Automatická simulácia spustená.");
    }
  });

  ui.btnStepSim.addEventListener("click", () => {
    const res = simulator.step();
    if (!res.ok) {
      addLog(res.error, "error");
    } else {
      addLog("Vykonaný manuálny krok simulácie.");
      render();
    }
  });

  ui.btnResetSim.addEventListener("click", () => {
    simulator.reset();
    showTempError("");
    ui.targetInput.value = String(simulator.getState().settings.targetTemperature);
    addLog("Stav zariadenia bol resetovaný na predvolené hodnoty.", "warn");
    render();
  });

  // Kopírovanie JSON stavu
  ui.btnCopyJson.addEventListener("click", async () => {
    const jsonText = simulator.toJSON();
    try {
      await navigator.clipboard.writeText(jsonText);
      ui.btnCopyJson.textContent = "Skopírované!";
      setTimeout(() => {
        ui.btnCopyJson.textContent = "Kopírovať JSON";
      }, 1500);
    } catch (err) {
      addLog("Kopírovanie do schránky nie je v tomto prehliadači povolené.", "warn");
    }
  });

  // Inicializácia po načítaní stránky
  ui.targetInput.value = String(simulator.getState().settings.targetTemperature);
  render();
  addLog("Webové rozhranie inicializované. Simulátor je aktívny.");
  startSimulation();
})();