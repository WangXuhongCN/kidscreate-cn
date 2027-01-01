(function (root) {
  "use strict";

  const exhibits = [
    {
      id: "light", shortName: "豆苗与光照", title: "光照位置与豆苗高度",
      question: "在这次虚构实验中，哪一组豆苗的平均高度最高？",
      variable: "摆放位置", unit: "厘米", best: "highest", bestText: "平均高度最高",
      categories: [
        { name: "窗边", trials: [12, 14, 13] },
        { name: "室内亮处", trials: [9, 10, 11] },
        { name: "遮光柜", trials: [5, 6, 4] }
      ],
      note: "三组数据只描述这个虚构实验。你还能想到哪些条件应该保持相同？"
    },
    {
      id: "sugar", shortName: "水温与溶解", title: "水温与方糖溶解时间",
      question: "在这次虚构实验中，哪一组方糖的平均溶解时间最短？",
      variable: "水的温度", unit: "秒", best: "lowest", bestText: "平均溶解时间最短",
      categories: [
        { name: "10 ℃", trials: [96, 90, 93] },
        { name: "30 ℃", trials: [64, 60, 62] },
        { name: "50 ℃", trials: [38, 42, 40] }
      ],
      note: "溶解时间的数值越短，柱形也越短。读图时要同时看名称、数值和单位。"
    },
    {
      id: "bridge", shortName: "纸桥与承重", title: "纸桥形状与承重表现",
      question: "在这次虚构实验中，哪一种纸桥平均承托的螺母最多？",
      variable: "纸桥折叠形状", unit: "枚螺母", best: "highest", bestText: "平均承重最多",
      categories: [
        { name: "平铺", trials: [2, 3, 1] },
        { name: "单层折", trials: [5, 6, 5] },
        { name: "瓦楞折", trials: [9, 10, 8] }
      ],
      note: "每次测试都使用新的纸桥。换一个折叠方法，就可能得到不同的结果。"
    }
  ];

  function getExhibit(id) {
    return exhibits.find((exhibit) => exhibit.id === id) || exhibits[0];
  }

  function average(values) {
    if (!Array.isArray(values) || values.length === 0) return null;
    return Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10;
  }

  function chartRows(exhibit) {
    return exhibit.categories.map((category) => ({
      label: category.name,
      value: average(category.trials),
      group: category.name
    }));
  }

  function scaleMaximum(rows) {
    if (!Array.isArray(rows) || rows.length === 0) return 1;
    const values = rows.map((row) => row.value).filter((value) => Number.isFinite(value));
    return values.length === 0 ? 1 : Math.max(1, ...values);
  }

  function bestCategory(exhibit) {
    const candidates = exhibit.categories.filter((category) => Number.isFinite(average(category.trials)));
    if (candidates.length === 0) return null;
    return candidates.reduce((best, category) => {
      if (!best) return category;
      const candidateAverage = average(category.trials);
      const bestAverage = average(best.trials);
      if (exhibit.best === "lowest") return candidateAverage < bestAverage ? category : best;
      return candidateAverage > bestAverage ? category : best;
    }, null);
  }

  function checkObservation(exhibit, categoryName) {
    const best = bestCategory(exhibit);
    if (!best) return { hasData: false, correctCategory: false, message: "暂时没有可用记录，无法判断最佳组。请先补充实验数据。" };
    if (!categoryName) return { hasData: true, correctCategory: false, message: "请先选择组别。" };
    const correctCategory = best.name === categoryName;
    return {
      hasData: true,
      correctCategory,
      message: correctCategory
        ? `找对了！${categoryName}的${exhibit.bestText}。`
        : `再核对平均值，找出${exhibit.bestText}的组别。`
    };
  }

  function appendCell(row, tagName, text) {
    const cell = document.createElement(tagName);
    cell.textContent = text;
    row.appendChild(cell);
  }

  function startExhibit() {
    const chart = document.getElementById("bar-chart");
    if (!chart) return;
    let activeExhibit = exhibits[0];

    function renderTable() {
      const head = document.getElementById("table-head");
      const body = document.getElementById("table-body");
      head.replaceChildren();
      body.replaceChildren();
      ["组别", "第1轮", "第2轮", "第3轮", `平均（${activeExhibit.unit}）`].forEach((text) => appendCell(head, "th", text));
      activeExhibit.categories.forEach((category) => {
        const row = document.createElement("tr");
        appendCell(row, "th", category.name);
        category.trials.forEach((value) => appendCell(row, "td", value));
        appendCell(row, "td", average(category.trials) ?? "暂无数据");
        body.appendChild(row);
      });
      document.getElementById("table-caption").textContent = `${activeExhibit.title}：全部数据均为虚构`;
    }

    function renderChart() {
      const rows = chartRows(activeExhibit);
      const maximum = scaleMaximum(rows);
      chart.replaceChildren();
      rows.forEach((row) => {
        const wrapper = document.createElement("div");
        wrapper.className = "bar-row";
        const label = document.createElement("span");
        label.className = "bar-label";
        label.textContent = row.label;
        const track = document.createElement("div");
        track.className = "bar-track";
        const fill = document.createElement("div");
        fill.className = "bar-fill";
        fill.style.width = Number.isFinite(row.value) ? `${(row.value / maximum) * 100}%` : "0%";
        track.appendChild(fill);
        const value = document.createElement("span");
        value.className = "bar-value";
        value.textContent = Number.isFinite(row.value) ? `${row.value} ${activeExhibit.unit}` : "暂无数据";
        wrapper.append(label, track, value);
        chart.appendChild(wrapper);
      });
      document.getElementById("chart-caption").textContent = `柱形表示每组3轮记录的平均值，单位：${activeExhibit.unit}。`;
    }

    function renderExhibit() {
      document.getElementById("exhibit-kicker").textContent = activeExhibit.shortName;
      document.getElementById("exhibit-title").textContent = activeExhibit.title;
      document.getElementById("exhibit-question").textContent = activeExhibit.question;
      document.getElementById("experiment-variable").textContent = activeExhibit.variable;
      document.getElementById("experiment-unit").textContent = activeExhibit.unit;
      document.getElementById("observation-prompt").textContent = `哪一组${activeExhibit.bestText}？`;
      document.getElementById("reading-note").textContent = activeExhibit.note;
      const select = document.getElementById("best-choice");
      select.replaceChildren();
      const placeholder = document.createElement("option");
      placeholder.value = "";
      placeholder.textContent = "请选择组别";
      select.appendChild(placeholder);
      activeExhibit.categories.forEach((category) => {
        const option = document.createElement("option");
        option.value = category.name;
        option.textContent = category.name;
        select.appendChild(option);
      });
      document.getElementById("explanation-feedback").textContent = "";
      document.querySelectorAll("[data-exhibit]").forEach((button) => {
        button.setAttribute("aria-pressed", String(button.dataset.exhibit === activeExhibit.id));
      });
      renderChart();
      renderTable();
    }

    document.querySelectorAll("[data-exhibit]").forEach((button) => {
      button.addEventListener("click", () => {
        activeExhibit = getExhibit(button.dataset.exhibit);
        renderExhibit();
      });
    });

    document.getElementById("check-explanation").addEventListener("click", () => {
      const selected = document.getElementById("best-choice").value;
      const result = checkObservation(activeExhibit, selected);
      const feedback = document.getElementById("explanation-feedback");
      feedback.textContent = result.message;
      feedback.className = `feedback ${result.correctCategory ? "success" : "try-again"}`;
    });

    renderExhibit();
  }

  const api = { exhibits, average, chartRows, scaleMaximum, bestCategory, checkObservation };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.ScienceFair = api;
  if (typeof document !== "undefined") startExhibit();
}(typeof globalThis !== "undefined" ? globalThis : this));
