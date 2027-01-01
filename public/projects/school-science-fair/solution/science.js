(function (root) {
  "use strict";

  const exhibits = [
    {
      id: "light",
      shortName: "豆苗与光照",
      title: "光照位置与豆苗高度",
      question: "在这次虚构实验中，哪一组豆苗的平均高度最高？",
      variable: "摆放位置",
      unit: "厘米",
      best: "highest",
      bestText: "平均高度最高",
      categories: [
        { name: "窗边", trials: [12, 14, 13] },
        { name: "室内亮处", trials: [9, 10, 11] },
        { name: "遮光柜", trials: [5, 6, 4] }
      ],
      note: "讲解时还要说明：豆苗品种、浇水量和观察天数是否相同。仅凭这组虚构数据，不能断定所有植物在所有光照下都会这样生长。"
    },
    {
      id: "sugar",
      shortName: "水温与溶解",
      title: "水温与方糖溶解时间",
      question: "在这次虚构实验中，哪一组方糖的平均溶解时间最短？",
      variable: "水的温度",
      unit: "秒",
      best: "lowest",
      bestText: "平均溶解时间最短",
      categories: [
        { name: "10 ℃", trials: [96, 90, 93] },
        { name: "30 ℃", trials: [64, 60, 62] },
        { name: "50 ℃", trials: [38, 42, 40] }
      ],
      note: "时间越短，柱形也应该越短。讲解时可以追问：方糖大小、水量和搅拌方式是否相同？不要只凭柱形长短猜测。"
    },
    {
      id: "bridge",
      shortName: "纸桥与承重",
      title: "纸桥形状与承重表现",
      question: "在这次虚构实验中，哪一种纸桥平均承托的螺母最多？",
      variable: "纸桥折叠形状",
      unit: "枚螺母",
      best: "highest",
      bestText: "平均承重最多",
      categories: [
        { name: "平铺", trials: [2, 3, 1] },
        { name: "单层折", trials: [5, 6, 5] },
        { name: "瓦楞折", trials: [9, 10, 8] }
      ],
      note: "每一轮用相同大小的新纸桥，螺母也相同。这个结果只描述作品里的三次测试；换纸张、桥墩距离或折叠方法，都值得重新实验。"
    }
  ];

  function getExhibit(id) {
    return exhibits.find((exhibit) => exhibit.id === id) || exhibits[0];
  }

  function average(values) {
    if (!Array.isArray(values) || values.length === 0) return null;
    const total = values.reduce((sum, value) => sum + value, 0);
    return Math.round((total / values.length) * 10) / 10;
  }

  function chartRows(exhibit, mode) {
    if (mode === "trials") {
      return exhibit.categories.flatMap((category) => category.trials.map((value, index) => ({
        label: `${category.name} · 第${index + 1}轮`,
        value,
        group: category.name
      })));
    }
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

  function checkExplanation(exhibit, categoryName, claimType) {
    const best = bestCategory(exhibit);
    if (!best) {
      return { hasData: false, correctCategory: false, carefulClaim: claimType === "careful", message: "暂时没有可用记录，无法判断最佳组。请先补充实验数据。" };
    }
    if (!categoryName) {
      return { hasData: true, correctCategory: false, carefulClaim: claimType === "careful", message: "请先选择组别。" };
    }
    if (!claimType) {
      return { hasData: true, correctCategory: false, carefulClaim: false, message: "请先选择结论范围，再检查讲解。" };
    }
    const correctCategory = best.name === categoryName;
    const carefulClaim = claimType === "careful";
    let message = "";
    if (correctCategory && carefulClaim) {
      message = `讲解完整！${categoryName}的${exhibit.bestText}，而且你把结论限定在这次虚构数据中。`;
    } else if (!correctCategory && carefulClaim) {
      message = `结论范围很谨慎。再核对平均值：请找出${exhibit.bestText}的组别。`;
    } else if (correctCategory) {
      message = "组别找对了。请把“一定如此”改成只描述这次数据，科学讲解要留出继续验证的空间。";
    } else {
      message = "再检查两处：先看每组的平均值，再把结论限定在这次虚构实验中。";
    }
    return { hasData: true, correctCategory, carefulClaim, message };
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
    let mode = "average";
    const feedback = document.getElementById("explanation-feedback");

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
      const rows = chartRows(activeExhibit, mode);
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
      if (rows.length === 0) {
        const empty = document.createElement("p");
        empty.className = "empty-chart";
        empty.textContent = "暂无逐轮记录，无法绘制图表。";
        chart.appendChild(empty);
      }
      document.getElementById("chart-caption").textContent = mode === "average"
        ? `柱形表示每组3轮记录的平均值，单位：${activeExhibit.unit}。`
        : `每根柱形表示一轮记录，可以比较同组三轮是否接近。单位：${activeExhibit.unit}。`;
    }

    function renderExhibit() {
      document.getElementById("exhibit-kicker").textContent = activeExhibit.shortName;
      document.getElementById("exhibit-title").textContent = activeExhibit.title;
      document.getElementById("exhibit-question").textContent = activeExhibit.question;
      document.getElementById("experiment-variable").textContent = activeExhibit.variable;
      document.getElementById("experiment-unit").textContent = activeExhibit.unit;
      document.getElementById("observation-prompt").textContent = `哪一组${activeExhibit.bestText}？再决定你的结论能说到哪里。`;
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
      document.getElementById("claim-choice").value = "";
      feedback.textContent = "";
      feedback.className = "feedback";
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

    document.querySelectorAll("[data-mode]").forEach((button) => {
      button.addEventListener("click", () => {
        mode = button.dataset.mode;
        document.querySelectorAll("[data-mode]").forEach((modeButton) => {
          modeButton.setAttribute("aria-pressed", String(modeButton.dataset.mode === mode));
        });
        renderChart();
      });
    });

    document.getElementById("check-explanation").addEventListener("click", () => {
      const result = checkExplanation(
        activeExhibit,
        document.getElementById("best-choice").value,
        document.getElementById("claim-choice").value
      );
      feedback.textContent = result.message;
      feedback.className = `feedback ${result.correctCategory && result.carefulClaim ? "success" : "try-again"}`;
    });

    renderExhibit();
  }

  const api = { exhibits, average, chartRows, scaleMaximum, bestCategory, checkExplanation };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.ScienceFair = api;
  if (typeof document !== "undefined") startExhibit();
}(typeof globalThis !== "undefined" ? globalThis : this));
