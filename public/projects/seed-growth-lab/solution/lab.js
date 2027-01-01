const growthModel = Object.freeze({
  days: 12,
  maxWater: 16,
  maxLight: 12,
  fullWater: 8,
  fullLight: 8,
  dailyGrowth: 1.1,
  idealWaterMin: 4,
  idealWaterMax: 10,
  idealLightMin: 6,
});

function clamp(value, minimum, maximum) {
  const number = Number(value);
  if (!Number.isFinite(number)) return minimum;
  return Math.min(maximum, Math.max(minimum, number));
}

function calculateGrowth(water, light, settings = growthModel) {
  const safeWater = clamp(water, 0, settings.maxWater);
  const safeLight = clamp(light, 0, settings.maxLight);
  const waterFactor = safeWater <= settings.fullWater
    ? safeWater / settings.fullWater
    : Math.max(0, (settings.maxWater - safeWater) / (settings.maxWater - settings.fullWater));
  const lightFactor = Math.min(1, safeLight / settings.fullLight);
  const dailyGain = settings.dailyGrowth * waterFactor * lightFactor;
  const heights = [];
  let height = 0;

  for (let day = 0; day < settings.days; day += 1) {
    height += dailyGain;
    heights.push(Number(height.toFixed(2)));
  }

  return heights;
}

function describeConditions(water, light, settings = growthModel) {
  const safeWater = clamp(water, 0, settings.maxWater);
  const safeLight = clamp(light, 0, settings.maxLight);

  if (safeWater === 0 || safeLight === 0) return "缺少水分或光照，模型中不能生长";

  const waterDescription = safeWater < settings.idealWaterMin
    ? "水分偏少"
    : safeWater > settings.idealWaterMax ? "水分过多" : "水分适宜";
  const lightDescription = safeLight < settings.idealLightMin ? "光照偏少" : "光照充足";
  return `${waterDescription}，${lightDescription}`;
}

function startGrowthLab() {
  const byId = (id) => document.getElementById(id);
  const waterInput = byId("water");
  const lightInput = byId("light");
  const recordButton = byId("record");
  const recordList = byId("record-list");
  const emptyRecord = byId("empty-record");
  let latestResult;
  let recordNumber = 0;

  function updateConditionLabels() {
    byId("water-value").textContent = waterInput.value;
    byId("light-value").textContent = `${lightInput.value} 小时`;
  }

  function runModel() {
    const water = Number(waterInput.value);
    const light = Number(lightInput.value);
    const heights = calculateGrowth(water, light);
    const finalHeight = heights.at(-1);
    const maximumHeight = growthModel.dailyGrowth * growthModel.days;
    latestResult = { water, light, heights, finalHeight };

    byId("final-height").textContent = finalHeight.toFixed(1);
    byId("condition").textContent = describeConditions(water, light);
    byId("plant").setAttribute("aria-label", `模型植物最终高度为 ${finalHeight.toFixed(1)} 生长格`);
    byId("plant-stem").style.height = `${Math.min(190, (finalHeight / maximumHeight) * 190)}px`;
    byId("plant-leaves").style.opacity = finalHeight > 0 ? "1" : "0";
    byId("plant-leaves").style.bottom = `${Math.min(190, 24 + (finalHeight / maximumHeight) * 150)}px`;

    const chart = byId("growth-chart");
    const bars = heights.map((height, index) => {
      const bar = document.createElement("div");
      bar.className = "chart-bar";
      bar.style.height = `${(height / maximumHeight) * 100}%`;
      bar.title = `第 ${index + 1} 天：${height.toFixed(1)} 生长格`;
      return bar;
    });
    chart.replaceChildren(...bars);

    recordButton.disabled = false;
    byId("run").textContent = `再运行 ${growthModel.days} 天`;
    byId("status").textContent = `已按水分 ${water}、每天光照 ${light} 小时运行。现在可以记录结果。`;
  }

  function conditionChanged() {
    updateConditionLabels();
    recordButton.disabled = true;
    byId("status").textContent = "条件已经改变，请先运行，再记录新结果。";
  }

  waterInput.addEventListener("input", conditionChanged);
  lightInput.addEventListener("input", conditionChanged);
  byId("run").addEventListener("click", runModel);

  recordButton.addEventListener("click", () => {
    if (!latestResult) return;
    recordNumber += 1;
    const row = document.createElement("tr");
    const values = [
      recordNumber,
      latestResult.water,
      `${latestResult.light} 小时`,
      `${latestResult.finalHeight.toFixed(1)} 格`,
      describeConditions(latestResult.water, latestResult.light),
    ];
    const cells = values.map((value) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      return cell;
    });
    row.append(...cells);
    if (recordNumber === 1) recordList.replaceChildren(row);
    else recordList.append(row);
    recordButton.disabled = true;
    byId("status").textContent = `第 ${recordNumber} 次结果已记录。改变一个条件后再运行，就能比较。`;
  });

  byId("clear").addEventListener("click", () => {
    recordNumber = 0;
    recordList.replaceChildren(emptyRecord);
    byId("status").textContent = "记录已清空，当前模型画面没有改变。";
  });

  updateConditionLabels();
  runModel();
}

document.addEventListener("DOMContentLoaded", startGrowthLab);
