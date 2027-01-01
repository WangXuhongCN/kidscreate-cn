const design = {
  petalCount: 8,
  petalLength: 62,
  petalWidth: 22,
  distance: 78,
  colors: ["#8c6bc4", "#f08bab"],
};

const canvas = document.querySelector("#artboard");
const drawButton = document.querySelector("#draw-ring");
const clearButton = document.querySelector("#clear-art");
const status = document.querySelector("#art-status");
const context = canvas.getContext("2d");
let layer = 0;

function clearArtboard() {
  context.fillStyle = "#fffdf8";
  context.fillRect(0, 0, canvas.width, canvas.height);
  layer = 0;
  drawButton.textContent = "画一层";
  status.textContent = "画布已经清空，可以重新设计。";
}

function drawRing() {
  const center = canvas.width / 2;
  const turn = layer * Math.PI / design.petalCount;

  for (let index = 0; index < design.petalCount; index += 1) {
    const angle = index * Math.PI * 2 / design.petalCount + turn;
    context.save();
    context.translate(center, center);
    context.rotate(angle);
    context.fillStyle = design.colors[(index + layer) % design.colors.length];
    context.beginPath();
    context.ellipse(0, -design.distance, design.petalWidth, design.petalLength, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  layer += 1;
  drawButton.textContent = "再画一层";
  status.textContent = `已经画好 ${layer} 层，每层有 ${design.petalCount} 片花瓣。`;
}

if (context) {
  clearArtboard();
  status.textContent = "画布准备好了，请按“画一层”。";
  drawButton.addEventListener("click", drawRing);
  clearButton.addEventListener("click", clearArtboard);
} else {
  drawButton.disabled = true;
  clearButton.disabled = true;
  status.textContent = "这个浏览器不能打开 Canvas，请换用现代浏览器。";
}
