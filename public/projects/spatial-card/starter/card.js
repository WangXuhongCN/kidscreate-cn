const cardSettings = {
  initialDepth: 24,
  initialTilt: -10,
};

const scene = document.querySelector("#scene");
const card = document.querySelector("#greeting-card");
const cardFront = document.querySelector("#card-front");
const cardBack = document.querySelector("#card-back");
const flipButton = document.querySelector("#flip-card");
const tiltInput = document.querySelector("#tilt");
const depthInput = document.querySelector("#depth");
const depthOutput = document.querySelector("#depth-value");
const status = document.querySelector("#card-status");

let isOpen = false;

function updateAngle() {
  const tilt = Number(tiltInput.value);
  card.style.setProperty("--turn", isOpen ? "180deg" : "0deg");
  card.style.setProperty("--tilt", `${tilt}deg`);
}

function updateDepth() {
  const depth = Number(depthInput.value);
  scene.style.setProperty("--depth-near", `${depth}px`);
  scene.style.setProperty("--depth-middle", `${depth * 2}px`);
  scene.style.setProperty("--depth-far", `${depth * 3}px`);
  depthOutput.value = `${depth} 像素`;
}

flipButton.addEventListener("click", () => {
  isOpen = !isOpen;
  flipButton.setAttribute("aria-pressed", String(isOpen));
  flipButton.textContent = isOpen ? "合上看封面" : "打开贺卡";
  cardFront.setAttribute("aria-hidden", String(isOpen));
  cardBack.setAttribute("aria-hidden", String(!isOpen));
  status.textContent = isOpen
    ? "贺卡转到了内页，现在可以读祝福。"
    : "贺卡转回了封面。拖动“空间层次”，比较平面和立体。";
  updateAngle();
});

tiltInput.addEventListener("input", updateAngle);
depthInput.addEventListener("input", updateDepth);

tiltInput.value = String(cardSettings.initialTilt);
depthInput.value = String(cardSettings.initialDepth);
updateAngle();
updateDepth();
