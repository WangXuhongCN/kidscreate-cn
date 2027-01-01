const initialNumbers = [5, 2, 8, 3, 8, 1];
let state = SortingLab.createSortingState(initialNumbers);
let timer = null;
let paused = false;

const bars = document.querySelector("#bars");
const status = document.querySelector("#status");
const counters = document.querySelector("#counters");
const stepButton = document.querySelector("#step");
const autoButton = document.querySelector("#auto");
const pauseButton = document.querySelector("#pause");
const resetButton = document.querySelector("#reset");
const speed = document.querySelector("#speed");

function stopAuto() {
  if (timer !== null) clearTimeout(timer);
  timer = null;
  autoButton.disabled = state.phase === "done";
  pauseButton.disabled = true;
}

function render() {
  bars.replaceChildren();
  const highest = Math.max(...state.values.map(Math.abs), 1);
  state.values.forEach((value, index) => {
    const bar = document.createElement("div");
    const active = state.phase !== "done" && (index === state.cursor || index === state.cursor + 1);
    bar.className = `bar${active ? " active" : ""}${state.phase === "done" ? " done" : ""}`;
    bar.style.height = `${35 + (Math.abs(value) / highest) * 145}px`;
    bar.textContent = value;
    bar.setAttribute("aria-label", `第 ${index + 1} 个数字是 ${value}`);
    bars.append(bar);
  });
  status.textContent = paused
    ? "已暂停。可以单步观察，也可以继续自动排序。"
    : timer !== null ? `自动运行中。${state.message}` : state.message;
  counters.textContent = `比较 ${state.comparisons} 次 · 交换 ${state.swaps} 次`;
  stepButton.disabled = state.phase === "done" || timer !== null;
  autoButton.disabled = state.phase === "done" || timer !== null;
  pauseButton.disabled = timer === null;
}

function moveOneStep() {
  paused = false;
  state = SortingLab.stepSorting(state);
  if (state.phase === "done") stopAuto();
  render();
}

function runNext() {
  if (state.phase === "done") {
    stopAuto();
    render();
    return;
  }
  moveOneStep();
  if (state.phase !== "done" && timer !== null) {
    timer = setTimeout(runNext, Number(speed.value));
  }
}

stepButton.addEventListener("click", moveOneStep);
autoButton.addEventListener("click", () => {
  if (timer !== null || state.phase === "done") return;
  paused = false;
  autoButton.disabled = true;
  pauseButton.disabled = false;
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
  state = SortingLab.createSortingState(initialNumbers);
  render();
});

render();
