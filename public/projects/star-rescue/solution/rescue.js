const game = {
  friend: "团团",
  goal: 4,
};

let shipLane = 2;
let friendLane = 4;
let score = 0;
let finished = false;

const ship = document.querySelector("#ship");
const friend = document.querySelector("#friend");
const scoreValue = document.querySelector("#score");
const goalValue = document.querySelector("#goal");
const message = document.querySelector("#message");
const leftButton = document.querySelector("#move-left");
const rightButton = document.querySelector("#move-right");

function drawGame() {
  ship.style.setProperty("--lane", shipLane);
  friend.style.setProperty("--lane", friendLane);
  friend.querySelector("span").textContent = game.friend;
  scoreValue.textContent = score;
  goalValue.textContent = game.goal;
}

function moveShip(change) {
  if (finished) return;

  const nextLane = shipLane + change;
  if (nextLane < 0 || nextLane > 4) {
    message.textContent = "到星路边缘啦，换个方向试试。";
    return;
  }

  shipLane = nextLane;

  if (shipLane === friendLane) {
    score = score + 1;

    if (score === game.goal) {
      finished = true;
      message.textContent = `救援完成！${score} 位伙伴都安全了。`;
    } else {
      message.textContent = `${game.friend}安全了，得到 1 分！下一位伙伴出现了。`;
      friendLane = (friendLane + 2) % 5;
      if (friendLane === shipLane) friendLane = (friendLane + 1) % 5;
    }
  } else {
    message.textContent = "还没到伙伴的位置，继续移动。";
  }

  drawGame();
}

leftButton.addEventListener("click", () => moveShip(-1));
rightButton.addEventListener("click", () => moveShip(1));

document.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (event.key === "ArrowLeft" || key === "a") {
    event.preventDefault();
    moveShip(-1);
  }
  if (event.key === "ArrowRight" || key === "d") {
    event.preventDefault();
    moveShip(1);
  }
});

drawGame();
