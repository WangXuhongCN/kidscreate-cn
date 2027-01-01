const carEnvironment = {
  startX: 0,
  finishX: 8,
  obstacles: [
    { x: 3, lane: 1 },
    { x: 6, lane: 1 },
  ],
};

const carRules = {
  safeDistance: 1,
  maxSteps: 30,
};

function hasObstacle(environment, x, lane) {
  return environment.obstacles.some((obstacle) => obstacle.x === x && obstacle.lane === lane);
}

function senseObstacle(position, environment = carEnvironment) {
  const distances = environment.obstacles
    .filter((obstacle) => obstacle.lane === position.lane && obstacle.x > position.x)
    .map((obstacle) => obstacle.x - position.x);
  return distances.length > 0 ? Math.min(...distances) : Infinity;
}

function createCarState(environment = carEnvironment) {
  return {
    x: environment.startX,
    lane: 1,
    avoidUntil: null,
    steps: 0,
    status: "running",
    sensor: null,
    action: "准备",
    message: "准备好了。每循环一次，小车都会重新读取模拟传感器。",
  };
}

function decideCarAction(state, environment = carEnvironment, rules = carRules) {
  const sensor = senseObstacle(state, environment);
  if (state.lane === 1 && sensor <= rules.safeDistance) {
    if (hasObstacle(environment, state.x, 0)) {
      return { action: "停车等待", sensor, message: "上方车道也有路障，小车停车等待。", avoidUntil: state.avoidUntil };
    }
    return {
      action: "向上绕障",
      sensor,
      message: `前方 ${sensor} 格有路障，满足安全距离条件，向上换道。`,
      avoidUntil: state.x + sensor,
    };
  }

  if (state.lane === 0) {
    if (sensor <= rules.safeDistance) {
      return { action: "停车等待", sensor, message: "上方车道前方有路障，小车停车等待。", avoidUntil: state.avoidUntil };
    }
    const passedObstacle = state.avoidUntil !== null && state.x > state.avoidUntil;
    const lowerLaneClear = !hasObstacle(environment, state.x, 1) && !hasObstacle(environment, state.x + 1, 1);
    if (passedObstacle && lowerLaneClear) {
      return { action: "回到原车道", sensor, message: "已经经过路障，下方车道空出来了，回到原车道。", avoidUntil: null };
    }
  }

  return { action: "前进", sensor, message: "继续前进，下一次还会重新检查前方。", avoidUntil: state.avoidUntil };
}

function advanceCar(state, environment = carEnvironment, rules = carRules) {
  if (state.status !== "running") return state;
  const decision = decideCarAction(state, environment, rules);
  let x = state.x;
  let lane = state.lane;
  let status = "running";
  let message = decision.message;

  if (decision.action === "向上绕障") lane = 0;
  if (decision.action === "回到原车道") lane = 1;
  if (decision.action === "停车等待") status = "waiting";
  if (decision.action === "前进") {
    x += 1;
    if (hasObstacle(environment, x, lane)) {
      status = "collision";
      message = "小车进入了路障格。安全距离是不是太小了？请修改规则再试。";
    } else if (x >= environment.finishX) {
      status = "arrived";
      message = `到达终点，共循环 ${state.steps + 1} 次。`;
    }
  }

  const steps = state.steps + 1;
  if (status === "running" && steps >= rules.maxSteps) {
    status = "limit";
    message = `已到达 ${rules.maxSteps} 次循环上限，模拟停止。请检查规则是否让小车来回重复。`;
  }

  return { x, lane, avoidUntil: decision.avoidUntil, steps, status, sensor: decision.sensor, action: decision.action, message };
}

function runCarSimulation(environment = carEnvironment, rules = carRules) {
  let state = createCarState(environment);
  const history = [];
  while (state.status === "running") {
    state = advanceCar(state, environment, rules);
    history.push(state);
  }
  return { state, history };
}

function sensorText(sensor) {
  return sensor === null ? "尚未读取" : sensor === Infinity ? "前方没有路障" : `前方 ${sensor} 格有路障`;
}

function setupCarPage() {
  const road = document.querySelector("#road");
  const sensorValue = document.querySelector("#sensor-value");
  const ruleValue = document.querySelector("#rule-value");
  const historyList = document.querySelector("#history");
  const status = document.querySelector("#status");
  const stepButton = document.querySelector("#step-button");
  const runButton = document.querySelector("#run-button");
  const resetButton = document.querySelector("#reset-button");
  let state = createCarState();
  let history = [];

  function render() {
    road.replaceChildren();
    for (let lane = 0; lane <= 1; lane += 1) {
      for (let x = carEnvironment.startX; x <= carEnvironment.finishX; x += 1) {
        const cell = document.createElement("div");
        cell.className = lane === 1 ? "cell lower" : "cell";
        if (history.some((item) => item.x === x && item.lane === lane)) cell.classList.add("visited");
        if (hasObstacle(carEnvironment, x, lane)) {
          const block = document.createElement("span");
          block.className = "block";
          cell.append(block);
        }
        if (x === carEnvironment.finishX) {
          const finish = document.createElement("span");
          finish.className = "finish";
          cell.append(finish);
        }
        if (state.x === x && state.lane === lane) {
          const car = document.createElement("span");
          car.className = "car";
          car.textContent = "车";
          cell.append(car);
        }
        road.append(cell);
      }
    }

    sensorValue.textContent = sensorText(state.sensor);
    ruleValue.textContent = `距离不超过 ${carRules.safeDistance} 格就换道，最多循环 ${carRules.maxSteps} 次`;
    status.textContent = `${state.message} 当前位置：第 ${state.x + 1} 格，${state.lane === 0 ? "上方" : "下方"}车道。`;
    historyList.replaceChildren();
    history.forEach((item) => {
      const entry = document.createElement("li");
      entry.textContent = `${sensorText(item.sensor)}；${item.action}`;
      historyList.append(entry);
    });
    stepButton.disabled = state.status !== "running";
    runButton.disabled = state.status !== "running";
  }

  stepButton.addEventListener("click", () => {
    state = advanceCar(state);
    history.push(state);
    render();
  });

  runButton.addEventListener("click", () => {
    while (state.status === "running") {
      state = advanceCar(state);
      history.push(state);
    }
    render();
  });

  resetButton.addEventListener("click", () => {
    state = createCarState();
    history = [];
    render();
  });

  render();
}

if (typeof document !== "undefined") setupCarPage();
