(function (root) {
  "use strict";

  const stations = [
    { id: "home", name: "云朵小区", links: ["library"] },
    { id: "library", name: "绘本图书馆", links: ["home", "museum"] },
    { id: "museum", name: "星星科技馆", links: ["library"] }
  ];

  const people = [
    { id: "p1", name: "阿禾", from: "home", to: "library" },
    { id: "p2", name: "小满", from: "home", to: "museum" },
    { id: "p3", name: "乐乐", from: "library", to: "museum" },
    { id: "p4", name: "天天", from: "museum", to: "home" },
    { id: "p5", name: "晶晶", from: "library", to: "home" },
    { id: "p6", name: "阳阳", from: "library", to: "museum" },
    { id: "p7", name: "可可", from: "museum", to: "library" },
    { id: "p8", name: "林林", from: "home", to: "museum" },
    { id: "p9", name: "西西", from: "home", to: "library" },
    { id: "p10", name: "东东", from: "library", to: "home" },
    { id: "p11", name: "果果", from: "museum", to: "home" }
  ];

  const arrivalPlan = [
    ["p5", "p6"],
    ["p7"],
    ["p8", "p9"],
    ["p10"],
    ["p11"],
    []
  ];

  const stationDistances = {
    home: { home: 0, library: 1, museum: 2 },
    library: { home: 1, library: 0, museum: 1 },
    museum: { home: 2, library: 1, museum: 0 }
  };

  function personById(id) {
    return people.find((person) => person.id === id);
  }

  function stationById(id) {
    return stations.find((station) => station.id === id);
  }

  function createInitialState() {
    return {
      round: 0,
      totalRounds: arrivalPlan.length,
      bus: { at: "home", capacity: 4, passengers: [] },
      waiting: { home: ["p1", "p2"], library: ["p3"], museum: ["p4"] },
      served: [],
      route: ["home"],
      log: []
    };
  }

  function nextStops(stationId) {
    const station = stationById(stationId);
    return station ? [...station.links] : [];
  }

  function distance(from, to) {
    const distancesFromStation = stationDistances[from];
    return distancesFromStation && Number.isFinite(distancesFromStation[to])
      ? distancesFromStation[to]
      : Number.POSITIVE_INFINITY;
  }

  function boardingOrder(waitingIds, stationId, rule) {
    const ordered = [...waitingIds];
    if (rule === "nearest") {
      ordered.sort((firstId, secondId) => {
        const distanceDifference = distance(stationId, personById(firstId).to) - distance(stationId, personById(secondId).to);
        if (distanceDifference !== 0) return distanceDifference;
        return waitingIds.indexOf(firstId) - waitingIds.indexOf(secondId);
      });
    }
    return ordered;
  }

  function advanceState(state, nextStopId, rule) {
    const selectedRule = rule || "fifo";
    if (state.round >= state.totalRounds) throw new Error("六轮调度已经结束，请重新开始。");
    if (!nextStops(state.bus.at).includes(nextStopId)) throw new Error("下一站必须与当前站相邻。");
    if (!["fifo", "nearest"].includes(selectedRule)) throw new Error("未知上客规则。");

    const next = structuredClone(state);
    const currentStop = next.bus.at;
    const order = boardingOrder(next.waiting[currentStop], currentStop, selectedRule);
    const availableSeats = next.bus.capacity - next.bus.passengers.length;
    const boarded = order.slice(0, availableSeats);
    const boardedSet = new Set(boarded);
    next.bus.passengers.push(...boarded);
    next.waiting[currentStop] = next.waiting[currentStop].filter((id) => !boardedSet.has(id));

    next.bus.at = nextStopId;
    next.route.push(nextStopId);
    const arrived = next.bus.passengers.filter((id) => personById(id).to === nextStopId);
    const arrivedSet = new Set(arrived);
    next.bus.passengers = next.bus.passengers.filter((id) => !arrivedSet.has(id));
    next.served.push(...arrived);

    const arrivals = arrivalPlan[next.round] || [];
    arrivals.forEach((id) => {
      const person = personById(id);
      next.waiting[person.from].push(id);
    });
    next.round += 1;
    const event = formatRoundEvent(next.round, currentStop, nextStopId, boarded, arrived, arrivals);
    next.log.push(event);
    next.lastEvent = { boarded, arrived, arrivals: [...arrivals], from: currentStop, to: nextStopId };
    return next;
  }

  function waitingTotal(state) {
    return Object.values(state.waiting).reduce((sum, ids) => sum + ids.length, 0);
  }

  function recommendNextStop(state) {
    const candidates = nextStops(state.bus.at);
    return candidates.reduce((best, candidate) => {
      const score = state.waiting[candidate].length + state.bus.passengers.filter((id) => personById(id).to === candidate).length * 2;
      if (!best || score > best.score) return { id: candidate, score };
      return best;
    }, null).id;
  }

  function formatRoundEvent(round, from, to, boarded, arrived, arrivals) {
    const fromName = stationById(from).name;
    const toName = stationById(to).name;
    const boardedNames = boarded.map((id) => personById(id).name).join("、");
    const arrivedNames = arrived.map((id) => personById(id).name).join("、");
    const boardingText = boarded.length ? `${boardedNames}在${fromName}上车` : `无人在${fromName}上车`;
    const arrivedText = arrived.length ? `${arrivedNames}在${toName}下车` : `无人在${toName}下车`;
    const arrivalDetails = stations.map((station) => {
      const names = arrivals.filter((id) => personById(id).from === station.id).map((id) => personById(id).name).join("、");
      return names ? `${names}在${station.name}开始等候` : "";
    }).filter(Boolean).join("；");
    const arrivalText = arrivals.length ? `${arrivalDetails}（新增${arrivals.length}人）` : "没有新增等候";
    return `第${round}轮：${boardingText}（${boarded.length}人）；巴士从${fromName}开往${toName}；${arrivedText}（${arrived.length}人）；${arrivalText}。`;
  }

  function startCity() {
    const map = document.getElementById("city-map");
    if (!map) return;
    let state = createInitialState();
    let selectedNext = nextStops(state.bus.at)[0];

    function passengerChip(id) {
      const person = personById(id);
      const chip = document.createElement("span");
      chip.className = "passenger-chip";
      chip.textContent = `${person.name}→${stationById(person.to).name}`;
      return chip;
    }

    function render() {
      const finished = state.round >= state.totalRounds;
      document.getElementById("round-status").textContent = finished ? "6 轮已完成" : `第 ${state.round + 1} / ${state.totalRounds} 轮`;
      document.getElementById("served-count").textContent = `${state.served.length} 人`;
      document.getElementById("waiting-count").textContent = `${waitingTotal(state)} 人`;
      document.getElementById("seat-status").textContent = `${state.bus.passengers.length} / ${state.bus.capacity}`;
      document.getElementById("bus-location").textContent = `当前位置：${stationById(state.bus.at).name}`;
      document.getElementById("bus-passengers").textContent = state.bus.passengers.length
        ? `车上：${state.bus.passengers.map((id) => `${personById(id).name}→${stationById(personById(id).to).name}`).join("、")}`
        : "车上现在没有乘客";

      stations.forEach((station) => {
        const card = document.querySelector(`[data-station-card="${station.id}"]`);
        const atStation = station.id === state.bus.at;
        card.classList.toggle("has-bus", atStation);
        card.querySelector(".bus-badge").hidden = !atStation;
        const list = document.querySelector(`[data-waiting="${station.id}"]`);
        list.replaceChildren();
        if (state.waiting[station.id].length === 0) {
          const empty = document.createElement("span");
          empty.className = "empty-state";
          empty.textContent = "暂时无人等候";
          list.appendChild(empty);
        } else {
          state.waiting[station.id].forEach((id) => list.appendChild(passengerChip(id)));
        }
      });

      const choices = nextStops(state.bus.at);
      if (!choices.includes(selectedNext)) selectedNext = choices[0];
      document.querySelectorAll("[data-destination]").forEach((button) => {
        const id = button.dataset.destination;
        button.disabled = finished || !choices.includes(id);
        button.setAttribute("aria-pressed", String(id === selectedNext && !finished));
      });
      document.getElementById("route-hint").textContent = finished
        ? "本轮任务已结束，可以重新开始比较另一种安排。"
        : `当前选择：${stationById(selectedNext).name}。不相邻的站点和当前站不能选择。`;
      document.getElementById("run-round").disabled = finished;
      document.getElementById("suggest-route").disabled = finished;
      document.getElementById("boarding-rule").disabled = finished;

      const log = document.getElementById("journey-log");
      log.replaceChildren();
      state.log.forEach((entry) => {
        const item = document.createElement("li");
        item.textContent = entry;
        log.appendChild(item);
      });
      const summary = document.getElementById("final-summary");
      summary.classList.toggle("visible", finished);
      summary.textContent = finished
        ? `六轮结束：送达${state.served.length}人，车上还有${state.bus.passengers.length}人，站点还有${waitingTotal(state)}人等候。换一种路线或上客规则，再比较一次吧！`
        : "";
    }

    document.querySelectorAll("[data-destination]").forEach((button) => {
      button.addEventListener("click", () => {
        selectedNext = button.dataset.destination;
        render();
      });
    });

    document.getElementById("run-round").addEventListener("click", () => {
      state = advanceState(state, selectedNext, document.getElementById("boarding-rule").value);
      document.getElementById("round-result").textContent = state.log[state.log.length - 1];
      selectedNext = recommendNextStop(state);
      render();
    });

    document.getElementById("suggest-route").addEventListener("click", () => {
      selectedNext = recommendNextStop(state);
      document.getElementById("round-result").textContent = `建议先去${stationById(selectedNext).name}：这里综合了等候人数和车上乘客的目的地。你仍可以自己改选。`;
      render();
    });

    document.getElementById("reset-city").addEventListener("click", () => {
      state = createInitialState();
      selectedNext = nextStops(state.bus.at)[0];
      document.getElementById("round-result").textContent = "新的六轮任务开始了。";
      render();
    });

    render();
  }

  const api = { stations, people, arrivalPlan, stationDistances, createInitialState, nextStops, distance, boardingOrder, advanceState, waitingTotal, recommendNextStop, formatRoundEvent };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.CityDispatcher = api;
  if (typeof document !== "undefined") startCity();
}(typeof globalThis !== "undefined" ? globalThis : this));
