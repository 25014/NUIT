// Simulation SAHEL-1 (2046) — Navigation 3 pages + Jumeau numérique logiciel

const state = {
  autoDayNight: true,
  isDay: true,
  sandstorm: false,
  lowBattery: false,
  manualLowBat: false,
  battery: 75, // %
  humidity: 30, // %
  temperature: 34, // °C
  solar: 650, // W/m²
  litersPerDay: 14, // L/jour
  peopleCount: 56 // personnes (base 0.25 L)
};

function getClockIsDay() {
  const hour = new Date().getHours();
  // Jour de 06:00 à 19:59, Nuit de 20:00 à 05:59
  return hour >= 6 && hour < 20;
}

function syncDayNightWithClock() {
  if (state.autoDayNight) {
    state.isDay = getClockIsDay();
  }
}

function formatSystemClock() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const ss = String(now.getSeconds()).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

function updateClockLabel() {
  const clockEl = document.getElementById("clock-label");
  if (clockEl) {
    clockEl.textContent = formatSystemClock();
  }

  const modeEl = document.getElementById("mode-label");
  if (modeEl) {
    modeEl.textContent = state.autoDayNight ? "Auto (Heure)" : "Manuel";
  }

  if (state.autoDayNight) {
    const clockDay = getClockIsDay();
    if (clockDay !== state.isDay) {
      state.isDay = clockDay;
      stepSimulation();
    }
  }
}

function showPage(pageId) {
  document.querySelectorAll(".page").forEach((page) => {
    page.classList.toggle("active", page.id === pageId);
  });

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.page === pageId);
  });

  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => showPage(btn.dataset.page));
});

document.querySelectorAll("[data-go-page]").forEach((btn) => {
  btn.addEventListener("click", () => showPage(btn.dataset.goPage));
});

function randFloat(min, max) {
  return Math.random() * (max - min) + min;
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function stepSimulation() {
  syncDayNightWithClock();

  // 1. Plages de base selon Jour / Nuit
  let targetHumidity = state.isDay ? randFloat(20, 40) : randFloat(55, 80);
  let targetTemp = state.isDay ? randFloat(28, 40) : randFloat(16, 24);
  let targetSolar = state.isDay ? randFloat(400, 900) : 0;

  // 2. Effet "Tempête de sable" : baisse marquée du rayonnement solaire
  if (state.sandstorm && state.isDay) {
    targetSolar = randFloat(80, 190);
  }

  // 3. Évolution de la batterie selon le cycle et les anomalies
  if (state.isDay) {
    const chargeStep = state.sandstorm ? randFloat(1, 3) : randFloat(4, 9);
    state.battery = clamp(state.battery + chargeStep, 5, 100);
  } else {
    const dischargeStep = randFloat(4, 9);
    state.battery = clamp(state.battery - dischargeStep, 5, 100);
  }

  // Activation ou désactivation logique de "Batterie faible"
  if (state.battery < 20) {
    state.lowBattery = true;
  } else if (!state.manualLowBat) {
    state.lowBattery = false;
  }

  // 4. Légère fluctuation
  state.humidity = Math.round(clamp(targetHumidity + randFloat(-3, 3), 10, 95));
  state.temperature = Math.round(clamp(targetTemp + randFloat(-2, 2), 10, 46));
  state.solar = Math.round(clamp(targetSolar + randFloat(-5, 5), 0, 1000));

  // 5. Calcul de la production journalière (L/jour) et du nombre de personnes (0.25 L)
  const humidityFactor = (state.humidity - 15) / 80;
  const batteryFactor = clamp(state.battery / 100, 0.1, 1.0);
  let baseLiters = 5 + clamp(humidityFactor, 0, 1) * clamp(batteryFactor, 0.15, 1) * 20;

  if (state.sandstorm) {
    baseLiters *= 0.65;
  }
  if (state.lowBattery) {
    baseLiters *= 0.55;
  }

  state.litersPerDay = Number(clamp(baseLiters + randFloat(-1.5, 1.5), 2, 28).toFixed(1));
  state.peopleCount = Math.floor(state.litersPerDay / 0.25);

  renderUI();
}

function renderUI() {
  updateClockLabel();

  const phaseEl = document.getElementById("phase-label");
  if (phaseEl) {
    phaseEl.textContent = state.isDay ? "Jour" : "Nuit";
  }

  const activeStates = [];
  if (state.sandstorm) activeStates.push("Tempête de sable");
  if (state.lowBattery) activeStates.push("Batterie faible");

  const stateEl = document.getElementById("state-label");
  if (stateEl) {
    stateEl.textContent = activeStates.length > 0 ? activeStates.join(" + ") : "Normal";
  }

  document.getElementById("val-humidity").textContent = `${state.humidity} %`;
  document.getElementById("val-temp").textContent = `${state.temperature} °C`;
  document.getElementById("val-solar").textContent = `${state.solar} W/m²`;
  document.getElementById("val-battery").textContent = `${Math.round(state.battery)} %`;
  document.getElementById("val-liters").textContent = `${state.litersPerDay} L/jour`;
  document.getElementById("val-people").textContent = `${state.peopleCount} pers.`;

  const sandBtn = document.getElementById("btn-sandstorm");
  if (sandBtn) {
    sandBtn.textContent = `Tempête de sable : ${state.sandstorm ? "ON" : "OFF"}`;
    sandBtn.classList.toggle("active-alert", state.sandstorm);
  }

  const batBtn = document.getElementById("btn-lowbat");
  if (batBtn) {
    batBtn.textContent = `Batterie faible : ${state.lowBattery ? "ON" : "OFF"}`;
    batBtn.classList.toggle("active-alert", state.lowBattery);
  }

  // Bannière d'alerte avec symbole ⚠️ — Style télémétrie en direct
  const banner = document.getElementById("alert-banner");
  const iconEl = banner ? banner.querySelector(".alert-icon") : null;
  const textEl = document.getElementById("alert-text");

  if (banner && iconEl && textEl) {
    banner.classList.remove("alert-normal", "alert-sandstorm", "alert-lowbat", "alert-both");

    if (state.sandstorm && state.lowBattery) {
      banner.classList.add("alert-both");
      iconEl.textContent = "⚠️";
      textEl.textContent =
        "ALERTE CRITIQUE (TEMPÊTE DE SABLE + BATTERIE FAIBLE) : Rayonnement solaire et réserve énergétique en baisse — Production d'eau fortement réduite.";
    } else if (state.sandstorm) {
      banner.classList.add("alert-sandstorm");
      iconEl.textContent = "⚠️";
      textEl.textContent =
        "ALERTE TEMPÊTE DE SABLE : Poussières atmosphériques détectées — Chute du rayonnement solaire et ralentissement de la recharge.";
    } else if (state.lowBattery) {
      banner.classList.add("alert-lowbat");
      iconEl.textContent = "⚠️";
      textEl.textContent =
        "ALERTE BATTERIE FAIBLE : Niveau d'énergie inférieur au seuil nominal — Extraction nocturne et production temporairement limitées.";
    } else {
      banner.classList.add("alert-normal");
      iconEl.textContent = "ℹ️";
      textEl.textContent =
        "TÉLÉMÉTRIE ACTIVE : Fonctionnement nominal — Flux de mesures en temps réel selon le cycle jour/nuit.";
    }
  }

  // Mise en évidence visuelle des cartes affectées
  const solarCard = document.getElementById("val-solar").closest(".metric");
  const batteryCard = document.getElementById("val-battery").closest(".metric");
  const litersCard = document.getElementById("val-liters").closest(".metric");

  solarCard.classList.toggle("metric-warn", state.sandstorm);
  batteryCard.classList.toggle("metric-danger", state.lowBattery);
  litersCard.classList.toggle("metric-warn", state.sandstorm || state.lowBattery);
}

// Événements des boutons de cycle et d'heure
const btnCycle = document.getElementById("btn-cycle");
if (btnCycle) {
  btnCycle.addEventListener("click", () => {
    state.autoDayNight = false;
    state.isDay = !state.isDay;
    stepSimulation();
  });
}

const btnAutoTime = document.getElementById("btn-auto-time");
if (btnAutoTime) {
  btnAutoTime.addEventListener("click", () => {
    state.autoDayNight = true;
    syncDayNightWithClock();
    stepSimulation();
  });
}

const btnForceDay = document.getElementById("btn-force-day");
if (btnForceDay) {
  btnForceDay.addEventListener("click", () => {
    state.autoDayNight = false;
    state.isDay = true;
    stepSimulation();
  });
}

const btnForceNight = document.getElementById("btn-force-night");
if (btnForceNight) {
  btnForceNight.addEventListener("click", () => {
    state.autoDayNight = false;
    state.isDay = false;
    stepSimulation();
  });
}

// Événements des boutons batterie, tempête et actualisation
const btnFullBat = document.getElementById("btn-fullbat");
if (btnFullBat) {
  btnFullBat.addEventListener("click", () => {
    state.battery = 100;
    state.lowBattery = false;
    state.manualLowBat = false;
    stepSimulation();
  });
}

const btnSandstorm = document.getElementById("btn-sandstorm");
if (btnSandstorm) {
  btnSandstorm.addEventListener("click", () => {
    state.sandstorm = !state.sandstorm;
    stepSimulation();
  });
}

const btnLowBat = document.getElementById("btn-lowbat");
if (btnLowBat) {
  btnLowBat.addEventListener("click", () => {
    state.lowBattery = !state.lowBattery;
    state.manualLowBat = state.lowBattery;
    if (state.lowBattery && state.battery >= 20) {
      state.battery = 15;
    } else if (!state.lowBattery && state.battery < 20) {
      state.battery = 55;
    }
    stepSimulation();
  });
}

const btnStep = document.getElementById("btn-step");
if (btnStep) {
  btnStep.addEventListener("click", () => {
    stepSimulation();
  });
}

// Initialisation selon l'heure et mises à jour régulières
syncDayNightWithClock();
stepSimulation();
updateClockLabel();

setInterval(stepSimulation, 4000);
setInterval(updateClockLabel, 1000);