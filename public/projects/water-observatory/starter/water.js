const waterRecords = [
  { day: "周一", liters: 118 },
  { day: "周二", liters: 132 },
  { day: "周三", liters: 125 },
  { day: "周四", liters: 146 },
  { day: "周五", liters: 121 },
  { day: "周六", liters: 138 },
  { day: "周日", liters: 128 },
];

const waterRules = {
  dailyGoal: 130,
};

function getWaterSummary(records) {
  if (!Array.isArray(records)) {
    throw new TypeError("用水记录必须放在数组中。");
  }
  for (const record of records) {
    if (!Number.isFinite(record.liters) || record.liters < 0) {
      throw new RangeError("用水量必须是大于或等于 0 的数字。");
    }
  }
  if (records.length === 0) {
    return { total: 0, average: 0, highest: 0 };
  }

  const total = records.reduce((sum, record) => sum + record.liters, 0);
  return {
    total,
    average: total / records.length,
    highest: Math.max(...records.map((record) => record.liters)),
  };
}

function getDayStatus(liters, dailyGoal) {
  if (liters === dailyGoal) return "正好达到";
  return liters < dailyGoal ? "低于目标" : "高于目标";
}

function getWaterTip(average, dailyGoal) {
  if (!Number.isFinite(average) || !Number.isFinite(dailyGoal) || dailyGoal <= 0 || average < 0) {
    return "请把平均量和每日目标写成有效的非负数字，目标还要大于 0。";
  }
  if (average === dailyGoal) {
    return `平均每天正好达到 ${dailyGoal} 升的练习目标。可以改一天数据，再猜提示会怎样变化。`;
  }
  if (average < dailyGoal) {
    return `平均每天低于 ${dailyGoal} 升的练习目标。这里只比较虚构数据，不评价真实家庭。`;
  }
  return `平均每天高于 ${dailyGoal} 升的练习目标。找找哪根柱子较高，再修改一条虚构记录试试。`;
}

function getWaterBarWidth(liters, highest) {
  if (highest <= 0) return 0;
  return (liters / highest) * 100;
}

function addWaterCell(row, text) {
  const cell = document.createElement("td");
  cell.textContent = text;
  row.append(cell);
}

function renderWaterDashboard() {
  const summary = getWaterSummary(waterRecords);
  const hasRecords = waterRecords.length > 0;
  document.querySelector("#period-label").textContent = hasRecords ? `${waterRecords.length} 天合计` : "暂无记录";
  document.querySelector("#total-water").textContent = hasRecords ? `${summary.total} 升` : "—";
  document.querySelector("#average-water").textContent = hasRecords ? `${summary.average.toFixed(1)} 升` : "无法计算";
  document.querySelector("#highest-water").textContent = hasRecords ? `${summary.highest} 升` : "—";
  document.querySelector("#goal-label").textContent = `每日目标 ${waterRules.dailyGoal} 升`;
  document.querySelector("#water-tip").textContent = hasRecords
    ? getWaterTip(summary.average, waterRules.dailyGoal)
    : "还没有虚构记录，无法计算平均量。请先添加数据。";
  document.querySelector("#water-table").hidden = !hasRecords;
  document.querySelector("#empty-message").hidden = hasRecords;

  const tableRows = document.querySelector("#water-rows");
  const chart = document.querySelector("#water-chart");
  tableRows.replaceChildren();
  chart.replaceChildren();

  for (const record of waterRecords) {
    const row = document.createElement("tr");
    addWaterCell(row, record.day);
    addWaterCell(row, `${record.liters} 升`);
    addWaterCell(row, getDayStatus(record.liters, waterRules.dailyGoal));
    tableRows.append(row);

    const chartRow = document.createElement("div");
    chartRow.className = "chart-row";
    chartRow.setAttribute("aria-label", `${record.day} ${record.liters} 升`);

    const label = document.createElement("span");
    label.className = "chart-label";
    label.textContent = record.day;
    const track = document.createElement("div");
    track.className = "chart-track";
    track.setAttribute("aria-hidden", "true");
    const bar = document.createElement("div");
    bar.className = "chart-bar";
    bar.style.setProperty("--bar-width", `${getWaterBarWidth(record.liters, summary.highest)}%`);
    track.append(bar);
    const value = document.createElement("span");
    value.className = "chart-value";
    value.textContent = `${record.liters} 升`;
    chartRow.append(label, track, value);
    chart.append(chartRow);
  }
}

globalThis.WaterObserver = Object.freeze({
  waterRecords,
  waterRules,
  getWaterSummary,
  getDayStatus,
  getWaterTip,
  getWaterBarWidth,
});

if (typeof document !== "undefined") {
  renderWaterDashboard();
}
