const game = {
  goal: 6,
  dropSpeed: 3,
  catchDistance: 18,
};

const dropPositions = [12, 28, 44, 60, 76, 88];
let caught = 0;
let dropX = 44;
let dropY = 0;
let bucketX = 50;
let running = false;
let timer;

const drop = document.querySelector("#drop");
const bucket = document.querySelector("#bucket");
const caughtValue = document.querySelector("#caught");
const goalValue = document.querySelector("#goal");
const message = document.querySelector("#message");
const startButton = document.querySelector("#start-rain");
const bucketControl = document.querySelector("#bucket-control");

function drawGame() {
  drop.style.setProperty("--drop-x", `${dropX}%`);
  drop.style.setProperty("--drop-y", dropY);
  bucket.style.setProperty("--bucket-x", `${bucketX}%`);
  caughtValue.textContent = caught;
  goalValue.textContent = game.goal;
}

function chooseDropX() {
  const index = Math.floor(Math.random() * dropPositions.length);
  return dropPositions[index];
}

function resetDrop(nextMessage) {
  dropX = chooseDropX();
  dropY = 0;
  message.textContent = nextMessage;
  drawGame();
}

function finishGame() {
  clearInterval(timer);
  running = false;
  drop.hidden = true;
  startButton.disabled = false;
  startButton.textContent = "再玩一次";
  message.textContent = `云上花园开放了！你一共接住了 ${caught} 滴雨。`;
}

function updateRain() {
  if (!running) return;

  dropY = dropY + game.dropSpeed;

  if (dropY >= 80) {
    const closeEnough = Math.abs(dropX - bucketX) <= game.catchDistance;

    if (closeEnough) {
      caught = caught + 1;
      if (caught === game.goal) {
        drawGame();
        finishGame();
        return;
      }
      resetDrop(`接住了！现在有 ${caught} 滴，继续对准下一滴。`);
    } else {
      resetDrop("这滴落空了，数量不变。看看下一滴在哪里。");
    }
    return;
  }

  drawGame();
}

bucketControl.addEventListener("input", (event) => {
  bucketX = Number(event.target.value);
  drawGame();
});

startButton.addEventListener("click", () => {
  clearInterval(timer);
  caught = 0;
  dropX = chooseDropX();
  dropY = 0;
  running = true;
  drop.hidden = false;
  startButton.disabled = true;
  startButton.textContent = "下雨中";
  message.textContent = "雨来了！拖动滑块，让小桶对准雨滴。";
  drawGame();
  timer = setInterval(updateRain, 120);
});

drawGame();
