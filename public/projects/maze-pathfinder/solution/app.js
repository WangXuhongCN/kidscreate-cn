const mazeGrid = [
  ".......",
  ".#.#.#.",
  ".#.#.#.",
  ".#...#.",
  ".###.#.",
  ".....#.",
  ".......",
];
const start = { row: 0, column: 0 };
const goal = { row: 6, column: 6 };
let state = MazeLab.createMazeState(mazeGrid, start, goal);
let timer = null;
let paused = false;

const board = document.querySelector("#board");
const status = document.querySelector("#status");
const counters = document.querySelector("#counters");
const stepButton = document.querySelector("#step");
const autoButton = document.querySelector("#auto");
const pauseButton = document.querySelector("#pause");
const resetButton = document.querySelector("#reset");
const speed = document.querySelector("#speed");

function keyOf(point) {
  return `${point.row},${point.column}`;
}

function stopAuto() {
  if (timer !== null) clearTimeout(timer);
  timer = null;
  autoButton.disabled = state.status !== "searching";
  pauseButton.disabled = true;
}

function render() {
  board.replaceChildren();
  board.style.gridTemplateColumns = `repeat(${state.grid[0].length}, 1fr)`;
  const pathKeys = new Set(state.path.map(keyOf));
  state.grid.forEach((row, rowIndex) => {
    [...row].forEach((cell, columnIndex) => {
      const point = { row: rowIndex, column: columnIndex };
      const key = keyOf(point);
      const square = document.createElement("div");
      const classes = ["cell"];
      if (cell === "#") classes.push("wall");
      if (state.visited.has(key)) classes.push("visited");
      if (state.queue.some((item) => keyOf(item) === key)) classes.push("queued");
      if (pathKeys.has(key)) classes.push("path");
      if (key === keyOf(start)) classes.push("start");
      if (key === keyOf(goal)) classes.push("goal");
      if (state.current && key === keyOf(state.current)) classes.push("current");
      square.className = classes.join(" ");
      square.textContent = key === keyOf(start) ? "起" : key === keyOf(goal) ? "终" : cell === "#" ? "" : pathKeys.has(key) ? "•" : "";
      square.setAttribute("aria-label", `第 ${rowIndex + 1} 行第 ${columnIndex + 1} 列，${cell === "#" ? "墙" : key === keyOf(start) ? "起点" : key === keyOf(goal) ? "终点" : "道路"}`);
      board.append(square);
    });
  });
  status.textContent = paused
    ? "已暂停。队伍和标记都保留着，可以继续搜索。"
    : timer !== null ? `自动运行中。${state.message}` : state.message;
  counters.textContent = `已检查 ${state.steps} 格 · 等待检查 ${state.queue.length} 格 · 已标记 ${state.visited.size} 格`;
  stepButton.disabled = state.status !== "searching" || timer !== null;
  autoButton.disabled = state.status !== "searching" || timer !== null;
  pauseButton.disabled = timer === null;
}

function moveOneStep() {
  paused = false;
  state = MazeLab.stepMaze(state);
  if (state.status !== "searching") stopAuto();
  render();
}

function runNext() {
  if (state.status !== "searching") {
    stopAuto();
    render();
    return;
  }
  moveOneStep();
  if (state.status === "searching" && timer !== null) {
    timer = setTimeout(runNext, Number(speed.value));
  }
}

stepButton.addEventListener("click", moveOneStep);
autoButton.addEventListener("click", () => {
  if (timer !== null || state.status !== "searching") return;
  paused = false;
  timer = setTimeout(runNext, Number(speed.value));
  render();
});
pauseButton.addEventListener("click", () => {
  stopAuto();
  paused = true;
  render();
});
resetButton.addEventListener("click", () => {
  stopAuto();
  paused = false;
  state = MazeLab.createMazeState(mazeGrid, start, goal);
  render();
});

render();
