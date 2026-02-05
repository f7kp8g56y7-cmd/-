const state = {
  clock: new Date("2024-01-01T06:00:00"),
  weather: "晴れ",
  speed: 0,
  throttle: 0,
  brake: 2,
  gradient: 5,
  distance: 7.2,
  energy: 0,
  comfort: 100,
  punctuality: 0,
  signal: "進行",
  limit: 80,
  position: 0,
  activeStopIndex: 0,
  tips: [
    "停止目標 300m 前から減速を開始しましょう。",
    "勾配 +5‰ では惰行でも速度が上がります。",
    "信号が黄なら 45km/h 以下に抑えて進行。",
    "次駅は通勤客が多いので定時到着が重要です。",
  ],
};

const timetable = [
  { name: "西港", arrive: "06:00", depart: "06:02" },
  { name: "南橋", arrive: "06:06", depart: "06:06" },
  { name: "東町", arrive: "06:10", depart: "06:11" },
  { name: "学園前", arrive: "06:15", depart: "06:16" },
  { name: "新都心", arrive: "06:20", depart: "06:21" },
];

const stationPositions = [0.04, 0.26, 0.45, 0.68, 0.92];

const elements = {
  clock: document.getElementById("clock"),
  weather: document.getElementById("weather"),
  speed: document.getElementById("speed"),
  limit: document.getElementById("limit"),
  notch: document.getElementById("notch"),
  signal: document.getElementById("signal"),
  throttle: document.getElementById("throttle"),
  brake: document.getElementById("brake"),
  gradient: document.getElementById("gradient"),
  distance: document.getElementById("distance"),
  nextStop: document.getElementById("next-stop"),
  punctuality: document.getElementById("punctuality"),
  comfort: document.getElementById("comfort"),
  energy: document.getElementById("energy"),
  timetable: document.getElementById("timetable"),
  train: document.getElementById("train"),
  stations: document.getElementById("stations"),
  tip: document.getElementById("tip"),
};

function pad(num) {
  return String(num).padStart(2, "0");
}

function formatClock(date) {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function updateTimetable() {
  elements.timetable.innerHTML = "";
  timetable.forEach((stop, index) => {
    const row = document.createElement("div");
    row.className = "timetable-row";
    if (index === state.activeStopIndex) {
      row.classList.add("active");
    }
    row.innerHTML = `
      <div>${stop.name}</div>
      <div>着 ${stop.arrive}</div>
      <div>発 ${stop.depart}</div>
      <div>${index === state.activeStopIndex ? "接近中" : "-"}</div>
    `;
    elements.timetable.appendChild(row);
  });
}

function renderStations() {
  elements.stations.innerHTML = "";
  timetable.forEach((stop, index) => {
    const dot = document.createElement("div");
    dot.className = "station-dot";
    dot.style.left = `${stationPositions[index] * 100}%`;
    const label = document.createElement("div");
    label.className = "station-label";
    label.style.left = `${stationPositions[index] * 100}%`;
    label.textContent = stop.name;
    elements.stations.appendChild(dot);
    elements.stations.appendChild(label);
  });
}

function updateNotchLabel() {
  if (state.brake > 0) {
    elements.notch.textContent = `B${state.brake}`;
  } else if (state.throttle > 0) {
    elements.notch.textContent = `P${state.throttle}`;
  } else {
    elements.notch.textContent = "N";
  }
}

function updateSignal() {
  if (state.speed > state.limit + 5) {
    state.signal = "警戒";
  } else if (state.speed > state.limit - 5) {
    state.signal = "注意";
  } else {
    state.signal = "進行";
  }
  elements.signal.textContent = state.signal;
}

function applyPhysics(dtSeconds) {
  const throttleForce = state.throttle * 0.9;
  const brakeForce = state.brake * 1.4;
  const gradientForce = state.gradient * 0.08;
  const drag = state.speed * 0.02;

  let acceleration = throttleForce - brakeForce - drag + gradientForce;
  acceleration = Math.max(-6, Math.min(acceleration, 5));

  state.speed = Math.max(0, state.speed + acceleration * dtSeconds);
  state.position += (state.speed / 3600) * dtSeconds;
  state.distance = Math.max(0, 7.2 - state.position);

  state.energy += Math.max(0, throttleForce) * dtSeconds * 0.04;

  const comfortPenalty = Math.abs(acceleration) * 0.6 + (state.brake > 5 ? 0.8 : 0);
  state.comfort = Math.max(60, state.comfort - comfortPenalty * dtSeconds * 0.1);

  const targetSpeed = state.limit - state.brake * 2;
  const delta = Math.abs(state.speed - targetSpeed);
  state.punctuality += (delta / 80) * dtSeconds * 0.4;
}

function updateEnvironment() {
  if (state.position > 6.5) {
    state.limit = 45;
    state.gradient = -8;
  } else if (state.position > 4.2) {
    state.limit = 65;
    state.gradient = 2;
  } else if (state.position > 2.3) {
    state.limit = 80;
    state.gradient = 5;
  } else {
    state.limit = 90;
    state.gradient = 4;
  }

  const weatherOptions = ["晴れ", "薄曇り", "雨", "夕立"];
  if (state.clock.getSeconds() % 20 === 0) {
    state.weather = weatherOptions[Math.floor(Math.random() * weatherOptions.length)];
  }
}

function updateStops() {
  for (let i = 0; i < stationPositions.length; i += 1) {
    if (state.position / 7.2 >= stationPositions[i] - 0.02) {
      state.activeStopIndex = Math.min(i + 1, timetable.length - 1);
    }
  }

  const currentStop = timetable[state.activeStopIndex];
  elements.nextStop.textContent = currentStop.name;
}

function updateTip() {
  const index = Math.floor((state.clock.getMinutes() / 60) * state.tips.length);
  elements.tip.textContent = state.tips[index] ?? state.tips[0];
}

function render() {
  elements.clock.textContent = formatClock(state.clock);
  elements.weather.textContent = state.weather;
  elements.speed.textContent = state.speed.toFixed(0);
  elements.limit.textContent = state.limit;
  elements.gradient.textContent = `${state.gradient >= 0 ? "+" : ""}${state.gradient.toFixed(1)}‰`;
  elements.distance.textContent = `${state.distance.toFixed(1)} km`;
  elements.punctuality.textContent = `${state.punctuality >= 0 ? "+" : ""}${state.punctuality.toFixed(1)} s`;
  elements.comfort.textContent = state.comfort.toFixed(0);
  elements.energy.textContent = `${state.energy.toFixed(1)} kWh`;
  elements.train.style.left = `${Math.min(0.96, state.position / 7.2) * 100}%`;
  updateNotchLabel();
  updateSignal();
}

function tick() {
  state.clock = new Date(state.clock.getTime() + 1000);
  updateEnvironment();
  applyPhysics(1);
  updateStops();
  updateTip();
  updateTimetable();
  render();
}

function handleControlChange() {
  state.throttle = Number(elements.throttle.value);
  state.brake = Number(elements.brake.value);
  if (state.throttle > 0 && state.brake > 0) {
    state.brake = 0;
    elements.brake.value = 0;
  }
}

renderStations();
updateTimetable();
render();
updateTip();

setInterval(tick, 1000);

[elements.throttle, elements.brake].forEach((input) => {
  input.addEventListener("input", handleControlChange);
});
