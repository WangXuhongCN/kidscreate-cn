const observations = [
  { day: "第1天", weather: "晴天", temperature: 25 },
  { day: "第2天", weather: "雨天", temperature: 24 },
  { day: "第3天", weather: "多云", temperature: 21 },
  { day: "第4天", weather: "雨天", temperature: 17 },
  { day: "第5天", weather: "多云", temperature: 19 },
  { day: "第6天", weather: "雨天", temperature: 14 },
  { day: "第7天", weather: "晴天", temperature: 27 },
  { day: "第8天", weather: "多云", temperature: 19 },
  { day: "第9天", weather: "大风", temperature: 18 },
  { day: "第10天", weather: "大风", temperature: 15 },
];

const rules = {
  warmAt: 26,
  coolAt: 16,
};

const weatherTypes = ["晴天", "多云", "雨天", "大风"];
let selectedWeather = "全部";

const observationRows = document.querySelector("#observation-rows");
const weatherChart = document.querySelector("#weather-chart");
const recordSummary = document.querySelector("#record-summary");
const ruleDescription = document.querySelector("#rule-description");
const filterButtons = document.querySelectorAll("[data-weather]");

function getTemperatureGroup(temperature) {
  if (temperature === null) {
    return "未记录";
  }
  if (temperature >= rules.warmAt) {
    return "暖和";
  }
  if (temperature >= rules.coolAt) {
    return "舒适";
  }
  return "有点凉";
}

function getVisibleObservations() {
  if (selectedWeather === "全部") {
    return observations;
  }
  return observations.filter((observation) => observation.weather === selectedWeather);
}

function addCell(row, text) {
  const cell = document.createElement("td");
  cell.textContent = text;
  row.append(cell);
}

function renderTable(visibleObservations) {
  observationRows.replaceChildren();

  for (const observation of visibleObservations) {
    const row = document.createElement("tr");
    addCell(row, observation.day);
    addCell(row, observation.weather);
    addCell(row, observation.temperature === null ? "未记录" : `${observation.temperature}°`);
    addCell(row, getTemperatureGroup(observation.temperature));
    observationRows.append(row);
  }
}

function renderChart(visibleObservations) {
  weatherChart.replaceChildren();

  for (const weatherType of weatherTypes) {
    const count = visibleObservations.filter((observation) => observation.weather === weatherType).length;
    const width = visibleObservations.length === 0 ? 0 : (count / visibleObservations.length) * 100;
    const row = document.createElement("div");
    row.className = "chart-row";
    row.setAttribute("aria-label", `${weatherType} ${count} 天`);

    const label = document.createElement("span");
    label.className = "chart-label";
    label.textContent = weatherType;

    const track = document.createElement("div");
    track.className = "chart-track";
    track.setAttribute("aria-hidden", "true");
    const bar = document.createElement("div");
    bar.className = "chart-bar";
    bar.style.setProperty("--bar-width", `${width}%`);
    track.append(bar);

    const number = document.createElement("span");
    number.className = "chart-count";
    number.textContent = `${count} 天`;

    row.append(label, track, number);
    weatherChart.append(row);
  }
}

function render() {
  const visibleObservations = getVisibleObservations();
  const temperatureCount = visibleObservations.filter((observation) => observation.temperature !== null).length;
  recordSummary.textContent = `${visibleObservations.length} 天记录，${temperatureCount} 天有温度`;
  ruleDescription.textContent = `温度达到 ${rules.warmAt} 叫“暖和”，达到 ${rules.coolAt} 叫“舒适”，更低叫“有点凉”。没有记录的温度不会被当成 0。`;

  for (const button of filterButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.weather === selectedWeather));
  }

  renderTable(visibleObservations);
  renderChart(visibleObservations);
}

for (const button of filterButtons) {
  button.addEventListener("click", () => {
    selectedWeather = button.dataset.weather;
    render();
  });
}

render();
