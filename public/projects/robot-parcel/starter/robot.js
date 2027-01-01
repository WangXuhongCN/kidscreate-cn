const deliveryConfig = {
  rows: 5,
  columns: 5,
  start: { x: 0, y: 4 },
  target: { x: 4, y: 0 },
  obstacles: [
    { x: 2, y: 3 },
    { x: 3, y: 2 },
  ],
  commands: ["向右", "向右", "向上", "向右", "向上", "向上", "向上", "向上"],
};

const deliveryDirections = {
  向上: { x: 0, y: -1 },
  向下: { x: 0, y: 1 },
  向左: { x: -1, y: 0 },
  向右: { x: 1, y: 0 },
};

function samePosition(first, second) {
  return first.x === second.x && first.y === second.y;
}

function isOutside(position, config) {
  return position.x < 0 || position.x >= config.columns || position.y < 0 || position.y >= config.rows;
}

function createDeliveryState(config = deliveryConfig) {
  return {
    position: { ...config.start },
    path: [{ ...config.start }],
    commandIndex: 0,
    lastCommandIndex: null,
    status: "ready",
    message: "准备好了。先执行一步，看看机器人走到哪里。",
  };
}

function applyDeliveryCommand(state, command, config = deliveryConfig) {
  const direction = typeof command === "string" && Object.hasOwn(deliveryDirections, command)
    ? deliveryDirections[command]
    : null;
  const base = {
    ...state,
    lastCommandIndex: state.commandIndex,
    commandIndex: state.commandIndex + 1,
  };

  if (!direction) {
    return { ...base, status: "invalid", message: `“${command}”不是认识的命令，请检查文字。` };
  }

  const next = { x: state.position.x + direction.x, y: state.position.y + direction.y };
  if (isOutside(next, config)) {
    return { ...base, status: "outside", message: `执行“${command}”会走出网格，机器人停下了。` };
  }
  if (config.obstacles.some((obstacle) => samePosition(obstacle, next))) {
    return { ...base, status: "blocked", message: `执行“${command}”会撞上路障，机器人停下了。` };
  }

  const arrived = samePosition(next, config.target);
  return {
    ...base,
    position: next,
    path: [...state.path, next],
    status: arrived ? "arrived" : "running",
    message: arrived ? "包裹送达！每一条命令都完成了任务。" : `已执行“${command}”，继续观察下一条。`,
  };
}

function runDelivery(commands, config = deliveryConfig) {
  let state = createDeliveryState(config);
  for (const command of commands) {
    if (!["ready", "running"].includes(state.status)) break;
    state = applyDeliveryCommand(state, command, config);
  }
  if (["ready", "running"].includes(state.status)) {
    state = { ...state, status: "unfinished", message: "命令执行完了，但还没到收货点。请检查路线。" };
  }
  return state;
}

function setupDeliveryPage() {
  const grid = document.querySelector("#grid");
  const commandList = document.querySelector("#command-list");
  const status = document.querySelector("#status");
  const stepButton = document.querySelector("#step-button");
  const runButton = document.querySelector("#run-button");
  const resetButton = document.querySelector("#reset-button");
  let state = createDeliveryState();

  function render() {
    grid.replaceChildren();
    for (let y = 0; y < deliveryConfig.rows; y += 1) {
      for (let x = 0; x < deliveryConfig.columns; x += 1) {
        const position = { x, y };
        const cell = document.createElement("div");
        cell.className = "cell";
        if (state.path.some((point) => samePosition(point, position))) cell.classList.add("path");
        if (deliveryConfig.obstacles.some((obstacle) => samePosition(obstacle, position))) {
          cell.classList.add("obstacle");
          const rock = document.createElement("span");
          rock.className = "rock";
          cell.append(rock);
        }
        if (samePosition(position, deliveryConfig.target)) {
          const target = document.createElement("span");
          target.className = "target";
          target.textContent = "收货点";
          cell.append(target);
        }
        if (samePosition(position, state.position)) {
          const robot = document.createElement("span");
          robot.className = "robot";
          robot.textContent = "机";
          cell.append(robot);
        }
        grid.append(cell);
      }
    }

    commandList.replaceChildren();
    deliveryConfig.commands.forEach((command, index) => {
      const item = document.createElement("li");
      item.textContent = command;
      if (index === state.lastCommandIndex) item.classList.add("current");
      commandList.append(item);
    });

    status.textContent = `${state.message} 当前位置：第 ${state.position.x + 1} 列，第 ${deliveryConfig.rows - state.position.y} 行。`;
    const canRun = ["ready", "running"].includes(state.status) && state.commandIndex < deliveryConfig.commands.length;
    stepButton.disabled = !canRun;
    runButton.disabled = !canRun;
  }

  function finishIfNeeded() {
    if (["ready", "running"].includes(state.status) && state.commandIndex === deliveryConfig.commands.length) {
      state = { ...state, status: "unfinished", message: "命令执行完了，但还没到收货点。请检查路线。" };
    }
  }

  stepButton.addEventListener("click", () => {
    state = applyDeliveryCommand(state, deliveryConfig.commands[state.commandIndex]);
    finishIfNeeded();
    render();
  });

  runButton.addEventListener("click", () => {
    while (["ready", "running"].includes(state.status) && state.commandIndex < deliveryConfig.commands.length) {
      state = applyDeliveryCommand(state, deliveryConfig.commands[state.commandIndex]);
    }
    finishIfNeeded();
    render();
  });

  resetButton.addEventListener("click", () => {
    state = createDeliveryState();
    render();
  });

  render();
}

if (typeof document !== "undefined") setupDeliveryPage();
