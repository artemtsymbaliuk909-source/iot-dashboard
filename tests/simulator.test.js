const test = require("node:test");
const assert = require("node:assert/strict");
const { GreenhouseSimulator, LIMITS } = require("../data/simulator");

test("1. Zmena stavu akčného člena (zapnutie a vypnutie zavlažovania)", () => {
  const sim = new GreenhouseSimulator();

  const onResult = sim.setActuator("irrigation", true);
  assert.equal(onResult.ok, true);
  assert.equal(sim.getState().actuators.irrigation, true);

  const offResult = sim.setActuator("irrigation", false);
  assert.equal(offResult.ok, true);
  assert.equal(sim.getState().actuators.irrigation, false);
});

test("2. Nastavenie platnej cieľovej teploty vrátane desatinnej čiarky", () => {
  const sim = new GreenhouseSimulator();

  const res1 = sim.setTargetTemperature(26.5);
  assert.equal(res1.ok, true);
  assert.equal(sim.getState().settings.targetTemperature, 26.5);

  const res2 = sim.setTargetTemperature("22,5");
  assert.equal(res2.ok, true);
  assert.equal(sim.getState().settings.targetTemperature, 22.5);
});

test("3. Odmietnutie neplatného vstupu pre cieľovú teplotu a neznáme zariadenie", () => {
  const sim = new GreenhouseSimulator();
  const initialTarget = sim.getState().settings.targetTemperature;

  assert.equal(sim.setTargetTemperature("abc").ok, false);
  assert.equal(sim.setTargetTemperature("").ok, false);
  assert.equal(sim.setTargetTemperature(null).ok, false);
  assert.equal(sim.getState().settings.targetTemperature, initialTarget);

  const unknownActuator = sim.setActuator("heater", true);
  assert.equal(unknownActuator.ok, false);
});

test("4. Dodržanie povoleného rozsahu cieľovej teploty (15 – 35 °C)", () => {
  const sim = new GreenhouseSimulator();

  assert.equal(sim.setTargetTemperature(LIMITS.targetTemperature.min - 0.5).ok, false);
  assert.equal(sim.setTargetTemperature(LIMITS.targetTemperature.max + 1).ok, false);
  assert.equal(sim.setTargetTemperature(LIMITS.targetTemperature.min).ok, true);
  assert.equal(sim.setTargetTemperature(LIMITS.targetTemperature.max).ok, true);
});

test("5. Simulácia senzorov reaguje na zavlažovanie a vetranie", () => {
  const sim = new GreenhouseSimulator();
  sim.setAutoMode(false);
  const before = sim.getState().sensors;

  sim.setActuator("irrigation", true);
  sim.setActuator("ventilation", true);
  const stepRes = sim.step(() => 0);

  assert.equal(stepRes.ok, true);
  assert.ok(stepRes.state.sensors.soilMoisture > before.soilMoisture);
  assert.ok(stepRes.state.sensors.temperature < before.temperature);
});

test("6. Automatická regulácia zapne vetranie pri prekročení cieľovej teploty", () => {
  const sim = new GreenhouseSimulator();
  sim.setAutoMode(true);
  sim.setTargetTemperature(20.0);

  const stepRes = sim.step(() => 0);
  assert.equal(stepRes.ok, true);
  assert.equal(stepRes.state.actuators.ventilation, true);
});

test("7. Serializácia a načítanie stavu zariadenia vo formáte JSON", () => {
  const sim = new GreenhouseSimulator();
  sim.setActuator("lighting", true);
  sim.setTargetTemperature(27.0);

  const json = sim.toJSON();
  const parsed = JSON.parse(json);
  assert.equal(parsed.actuators.lighting, true);
  assert.equal(parsed.settings.targetTemperature, 27.0);

  const restored = new GreenhouseSimulator();
  assert.equal(restored.loadFromJSON(json).ok, true);
  assert.equal(restored.getState().actuators.lighting, true);
  assert.equal(restored.loadFromJSON("{neplatny_json").ok, false);
});

test("8. Reakcia na nedostupnosť zariadenia (offline stav)", () => {
  const sim = new GreenhouseSimulator();
  sim.setOnline(false);

  assert.equal(sim.setActuator("irrigation", true).ok, false);
  assert.equal(sim.setTargetTemperature(25).ok, false);
  assert.equal(sim.step(() => 0).ok, false);
});