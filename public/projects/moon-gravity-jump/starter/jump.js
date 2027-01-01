const jumpModel = Object.freeze({
  defaultGravity: 1.6,
  defaultSpeed: 4,
  minGravity: 0.5,
  maxGravity: 12,
  maxSpeed: 8,
  pixelsPerMeter: 8,
  stagePaddingPixels: 150,
  minimumStagePixels: 160,
  trajectoryPaddingPixels: 28,
  minimumTrajectoryPixels: 120,
  animationMilliseconds: 1200,
  trajectoryPoints: 21,
});

function clamp(value, minimum, maximum) {
  const number = Number(value);
  if (!Number.isFinite(number)) return minimum;
  return Math.min(maximum, Math.max(minimum, number));
}

function calculateJump(speed, gravity, settings = jumpModel) {
  const safeSpeed = clamp(speed, 0, settings.maxSpeed);
  const safeGravity = clamp(gravity, settings.minGravity, settings.maxGravity);
  const height = safeSpeed ** 2 / (2 * safeGravity);
  const airTime = (2 * safeSpeed) / safeGravity;
  const points = [];

  for (let index = 0; index < settings.trajectoryPoints; index += 1) {
    const progress = index / (settings.trajectoryPoints - 1);
    const time = airTime * progress;
    const pointHeight = Math.max(0, safeSpeed * time - 0.5 * safeGravity * time ** 2);
    points.push({ time, height: pointHeight });
  }

  return { speed: safeSpeed, gravity: safeGravity, height, airTime, points };
}

function describeGravity(gravity) {
  if (Math.abs(gravity - 1.6) < 0.001) return "月球数值";
  if (Math.abs(gravity - 9.8) < 0.001) return "地球数值";
  return "自定义数值";
}

function startJumpLab() {
  const byId = (id) => document.getElementById(id);
  const gravityInput = byId("gravity");
  const speedInput = byId("speed");
  const recordButton = byId("record");
  const recordList = byId("record-list");
  const emptyRecord = byId("empty-record");
  const jumper = byId("jumper");
  const presetButtons = [...document.querySelectorAll("[data-gravity]")];
  let latestResult;
  let recordNumber = 0;
  let currentAnimation;

  function updateConditionLabels() {
    const gravity = Number(gravityInput.value);
    byId("gravity-value").textContent = `${gravity.toFixed(1)} m/s²`;
    byId("speed-value").textContent = `${Number(speedInput.value).toFixed(1)} m/s`;
    presetButtons.forEach((button) => {
      const selected = Math.abs(Number(button.dataset.gravity) - gravity) < 0.001;
      button.setAttribute("aria-pressed", String(selected));
    });
  }

  function runModel() {
    const result = calculateJump(speedInput.value, gravityInput.value);
    latestResult = result;
    byId("jump-height").textContent = result.height.toFixed(2);
    byId("air-time").textContent = result.airTime.toFixed(2);
    byId("scene-name").textContent = describeGravity(result.gravity);
    byId("jump-stage").setAttribute(
      "aria-label",
      `模型最高高度 ${result.height.toFixed(2)} 米，空中时间 ${result.airTime.toFixed(2)} 秒`,
    );

    const jumpPixels = result.height * jumpModel.pixelsPerMeter;
    const stageHeight = Math.max(
      jumpModel.minimumStagePixels,
      jumpModel.stagePaddingPixels + jumpPixels,
    );
    const trajectoryHeight = Math.max(
      jumpModel.minimumTrajectoryPixels,
      jumpPixels + jumpModel.trajectoryPaddingPixels,
    );
    byId("jump-stage").style.height = `${stageHeight}px`;
    byId("trajectory").style.height = `${trajectoryHeight}px`;

    const points = result.points.map((point, index) => {
      const dot = document.createElement("span");
      dot.className = "trajectory-point";
      dot.style.left = `${(index / (result.points.length - 1)) * 100}%`;
      dot.style.bottom = `${point.height * jumpModel.pixelsPerMeter}px`;
      dot.title = `${point.time.toFixed(2)} 秒：${point.height.toFixed(2)} 米`;
      return dot;
    });
    byId("trajectory").replaceChildren(...points);

    if (currentAnimation) currentAnimation.cancel();
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (result.height > 0 && typeof jumper.animate === "function" && !reduceMotion) {
      const frames = result.points.map((point) => ({
        transform: `translateY(-${point.height * jumpModel.pixelsPerMeter}px)`,
        offset: point.time / result.airTime,
      }));
      currentAnimation = jumper.animate(frames, {
        duration: jumpModel.animationMilliseconds,
        easing: "linear",
      });
    }

    recordButton.disabled = false;
    byId("run").textContent = "再跳一次";
    byId("status").textContent = `已按起跳速度 ${result.speed.toFixed(1)}、重力数值 ${result.gravity.toFixed(1)} 计算。`;
  }

  function conditionChanged() {
    updateConditionLabels();
    recordButton.disabled = true;
    byId("status").textContent = "条件已经改变，请先运行，再记录新结果。";
  }

  gravityInput.addEventListener("input", conditionChanged);
  speedInput.addEventListener("input", conditionChanged);
  byId("run").addEventListener("click", runModel);

  presetButtons.forEach((button) => {
    button.addEventListener("click", () => {
      gravityInput.value = button.dataset.gravity;
      conditionChanged();
    });
  });

  recordButton.addEventListener("click", () => {
    if (!latestResult) return;
    recordNumber += 1;
    const row = document.createElement("tr");
    const values = [
      recordNumber,
      describeGravity(latestResult.gravity),
      `${latestResult.speed.toFixed(1)} m/s`,
      `${latestResult.gravity.toFixed(1)} m/s²`,
      `${latestResult.height.toFixed(2)} 米`,
      `${latestResult.airTime.toFixed(2)} 秒`,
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
    byId("status").textContent = `第 ${recordNumber} 次结果已记录。只改变一个变量，再运行一次来比较。`;
  });

  byId("clear").addEventListener("click", () => {
    recordNumber = 0;
    recordList.replaceChildren(emptyRecord);
    byId("status").textContent = "记录已清空，当前模型结果没有改变。";
  });

  gravityInput.value = jumpModel.defaultGravity;
  speedInput.value = jumpModel.defaultSpeed;
  updateConditionLabels();
  runModel();
}

document.addEventListener("DOMContentLoaded", startJumpLab);
