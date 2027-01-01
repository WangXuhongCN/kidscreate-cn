const travelRules = [
  { mode: "步行", pointsEach: 0 },
  { mode: "自行车", pointsEach: 0 },
  { mode: "公交车", pointsEach: 3 },
  { mode: "小汽车", pointsEach: 10 },
];

const weeklyTrips = [
  { mode: "步行", trips: 5 },
  { mode: "自行车", trips: 2 },
  { mode: "公交车", trips: 3 },
  { mode: "小汽车", trips: 0 },
];

const travelGoal = 10;

function buildTravelReport(rules, trips) {
  if (!Array.isArray(rules) || !Array.isArray(trips)) {
    throw new TypeError("出行规则和行程都必须放在数组中。");
  }
  for (const rule of rules) {
    if (!Number.isFinite(rule.pointsEach) || rule.pointsEach < 0) {
      throw new RangeError("每次点数必须是大于或等于 0 的数字。");
    }
  }
  for (const item of trips) {
    if (!Number.isInteger(item.trips) || item.trips < 0) {
      throw new RangeError("出行次数必须是大于或等于 0 的整数。");
    }
  }

  const rows = trips.map((item) => {
    const rule = rules.find((candidate) => candidate.mode === item.mode);
    if (!rule) {
      throw new Error(`找不到“${item.mode}”的点数规则。`);
    }
    return {
      mode: item.mode,
      trips: item.trips,
      pointsEach: rule.pointsEach,
      subtotal: item.trips * rule.pointsEach,
    };
  });

  return {
    rows,
    totalTrips: rows.reduce((sum, row) => sum + row.trips, 0),
    totalPoints: rows.reduce((sum, row) => sum + row.subtotal, 0),
    zeroPointTrips: rows.filter((row) => row.pointsEach === 0).reduce((sum, row) => sum + row.trips, 0),
    highestSubtotal: rows.length === 0 ? 0 : Math.max(...rows.map((row) => row.subtotal)),
  };
}

function getTravelTip(totalPoints, goal) {
  if (!Number.isFinite(totalPoints) || !Number.isFinite(goal) || totalPoints < 0 || goal < 0) {
    return "点数和目标都必须是大于或等于 0 的数字。";
  }
  if (totalPoints === goal) {
    return `合计 ${totalPoints} 点，正好等于目标 ${goal} 点。相等边界已经单独处理。`;
  }
  if (totalPoints === 0) {
    return "点数合计为 0。再看看表格：是出现了 0 次，还是每次 0 点？";
  }
  if (totalPoints < goal) {
    return `合计低于目标 ${goal} 点。可以修改一条虚构记录，让合计正好等于目标。`;
  }
  return `合计高于目标 ${goal} 点。先验算各行小计，再决定修改哪条规则或记录。`;
}

function getTravelBarWidth(points, highestSubtotal) {
  if (highestSubtotal <= 0) return 0;
  return (points / highestSubtotal) * 100;
}

function addTravelCell(row, text) {
  const cell = document.createElement("td");
  cell.textContent = text;
  row.append(cell);
}

function renderTravelDashboard() {
  const report = buildTravelReport(travelRules, weeklyTrips);
  const hasTrips = report.rows.length > 0;
  document.querySelector("#total-trips").textContent = `${report.totalTrips} 次`;
  document.querySelector("#total-points").textContent = `${report.totalPoints} 点`;
  document.querySelector("#zero-trips").textContent = `${report.zeroPointTrips} 次`;
  document.querySelector("#goal-label").textContent = `参考目标 ${travelGoal} 点`;
  document.querySelector("#travel-tip").textContent = hasTrips
    ? getTravelTip(report.totalPoints, travelGoal)
    : "还没有虚构行程，暂时不能比较。请先添加规则和记录。";
  document.querySelector("#travel-table").hidden = !hasTrips;
  document.querySelector("#empty-message").hidden = hasTrips;

  const tableRows = document.querySelector("#travel-rows");
  const chart = document.querySelector("#travel-chart");
  tableRows.replaceChildren();
  chart.replaceChildren();

  for (const rowData of report.rows) {
    const row = document.createElement("tr");
    addTravelCell(row, rowData.mode);
    addTravelCell(row, `${rowData.trips} 次`);
    addTravelCell(row, `${rowData.pointsEach} 点`);
    addTravelCell(row, `${rowData.subtotal} 点`);
    tableRows.append(row);

    const chartRow = document.createElement("div");
    chartRow.className = "chart-row";
    chartRow.setAttribute("aria-label", `${rowData.mode} 小计 ${rowData.subtotal} 点`);
    const label = document.createElement("span");
    label.className = "chart-label";
    label.textContent = rowData.mode;
    const track = document.createElement("div");
    track.className = "chart-track";
    track.setAttribute("aria-hidden", "true");
    const bar = document.createElement("div");
    bar.className = "chart-bar";
    bar.style.setProperty("--bar-width", `${getTravelBarWidth(rowData.subtotal, report.highestSubtotal)}%`);
    track.append(bar);
    const value = document.createElement("span");
    value.className = "chart-value";
    value.textContent = `${rowData.subtotal} 点`;
    chartRow.append(label, track, value);
    chart.append(chartRow);
  }
}

globalThis.TravelComparer = Object.freeze({
  travelRules,
  weeklyTrips,
  travelGoal,
  buildTravelReport,
  getTravelTip,
  getTravelBarWidth,
});

if (typeof document !== "undefined") {
  renderTravelDashboard();
}
