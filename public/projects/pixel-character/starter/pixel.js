const gridSize = 12;
const exportScale = 24;

const colors = {
  D: { name: "夜空蓝", value: "#29354a" },
  B: { name: "湖水蓝", value: "#58b9d6" },
  Y: { name: "阳光黄", value: "#ffd166" },
  P: { name: "莓果红", value: "#ef476f" },
  W: { name: "云朵白", value: "#fff8e7" },
  G: { name: "薄荷绿", value: "#70c1b3" },
};

const initialRows = [
  "............",
  "....DDDD....",
  "...DDDDDD...",
  "..DWWWWWWD..",
  "..DWDWWDWD..",
  "..DWWWWWWD..",
  "...DDDDDD...",
  "....BBBB....",
  "..BBBBBBBB..",
  ".BBBBBBBBBB.",
  "..B.B..B.B..",
  "...B....B...",
];

const grid = document.querySelector("#pixel-grid");
const palette = document.querySelector("#palette");
const mirrorInput = document.querySelector("#mirror-mode");
const clearButton = document.querySelector("#clear-grid");
const downloadButton = document.querySelector("#download-image");
const pixelCount = document.querySelector("#pixel-count");
const exportStatus = document.querySelector("#export-status");

let pixels = [];
const cells = [];
let selectedColor = colors.D.value;
let selectedName = colors.D.name;
let isDrawing = false;

function colorName(value) {
  const match = Object.values(colors).find((color) => color.value === value);
  return match ? match.name : "空白";
}

function updateCount() {
  const count = pixels.filter(Boolean).length;
  pixelCount.textContent = `角色用了 ${count} 个彩色像素，还有 ${gridSize * gridSize - count} 个透明像素。`;
}

function updateCell(index) {
  const cell = cells[index];
  const row = Math.floor(index / gridSize) + 1;
  const column = index % gridSize + 1;
  cell.style.backgroundColor = pixels[index] || "transparent";
  cell.dataset.color = pixels[index];
  cell.setAttribute("aria-label", `第 ${row} 行，第 ${column} 列，${colorName(pixels[index])}`);
}

function paintCell(index) {
  const row = Math.floor(index / gridSize);
  const column = index % gridSize;
  const targets = [index];

  if (mirrorInput.checked) {
    targets.push(row * gridSize + (gridSize - 1 - column));
  }

  for (const target of new Set(targets)) {
    pixels[target] = selectedColor;
    updateCell(target);
  }
  updateCount();
}

function moveFocus(index, key) {
  const row = Math.floor(index / gridSize);
  const column = index % gridSize;
  let nextRow = row;
  let nextColumn = column;

  if (key === "ArrowUp") nextRow = Math.max(0, row - 1);
  if (key === "ArrowDown") nextRow = Math.min(gridSize - 1, row + 1);
  if (key === "ArrowLeft") nextColumn = Math.max(0, column - 1);
  if (key === "ArrowRight") nextColumn = Math.min(gridSize - 1, column + 1);

  cells[nextRow * gridSize + nextColumn].focus();
}

function buildGrid() {
  for (let rowIndex = 0; rowIndex < gridSize; rowIndex += 1) {
    const row = document.createElement("div");
    row.className = "pixel-row";
    row.setAttribute("role", "row");
    row.setAttribute("aria-rowindex", String(rowIndex + 1));

    for (let columnIndex = 0; columnIndex < gridSize; columnIndex += 1) {
      const index = rowIndex * gridSize + columnIndex;
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "pixel";
      cell.dataset.index = String(index);
      cell.setAttribute("role", "gridcell");
      cell.setAttribute("aria-colindex", String(columnIndex + 1));
      cell.tabIndex = index === 0 ? 0 : -1;

      cell.addEventListener("focus", () => {
        for (const otherCell of cells) otherCell.tabIndex = -1;
        cell.tabIndex = 0;
      });
      cell.addEventListener("pointerdown", (event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        isDrawing = true;
        cell.focus({ preventScroll: true });
        paintCell(index);
      });
      cell.addEventListener("click", (event) => {
        if (event.detail === 0) paintCell(index);
      });
      cell.addEventListener("keydown", (event) => {
        if (event.key.startsWith("Arrow")) {
          event.preventDefault();
          moveFocus(index, event.key);
        }
      });
      cells.push(cell);
      row.append(cell);
    }
    grid.append(row);
  }
}

function selectColor(value, name) {
  selectedColor = value;
  selectedName = name;
  for (const button of palette.querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(button.dataset.value === value && button.dataset.name === name));
  }
  exportStatus.textContent = value
    ? `已选择${name}。点击或拖动格子来涂色。`
    : "已选择橡皮擦。点击或拖动彩色格子，可以让它恢复透明。";
}

function addPaletteButton(value, name, isEraser = false) {
  const button = document.createElement("button");
  const swatch = document.createElement("span");
  button.type = "button";
  button.dataset.value = value;
  button.dataset.name = name;
  button.setAttribute("aria-pressed", "false");
  swatch.className = isEraser ? "swatch eraser-swatch" : "swatch";
  swatch.style.setProperty("--swatch", value);
  swatch.setAttribute("aria-hidden", "true");
  button.append(swatch, document.createTextNode(name));
  button.addEventListener("click", () => selectColor(value, name));
  palette.append(button);
}

function loadInitialDesign() {
  if (initialRows.length !== gridSize || initialRows.some((row) => row.length !== gridSize)) {
    throw new Error(`initialRows 必须有 ${gridSize} 行，每行正好 ${gridSize} 个字符。`);
  }

  pixels = initialRows.flatMap((row) => [...row].map((symbol) => {
    if (symbol === ".") return "";
    if (!colors[symbol]) throw new Error(`initialRows 中有未知符号：${symbol}`);
    return colors[symbol].value;
  }));

  for (let index = 0; index < pixels.length; index += 1) updateCell(index);
  updateCount();
}

clearButton.addEventListener("click", () => {
  pixels = Array(gridSize * gridSize).fill("");
  for (let index = 0; index < pixels.length; index += 1) updateCell(index);
  updateCount();
  exportStatus.textContent = "画布已清空。选择颜色，设计一个全新角色吧！";
});

downloadButton.addEventListener("click", () => {
  const canvas = document.createElement("canvas");
  canvas.width = gridSize * exportScale;
  canvas.height = gridSize * exportScale;
  const context = canvas.getContext("2d");

  if (!context) {
    exportStatus.textContent = "这个浏览器暂时不能导出图片，请换一个现代浏览器再试。";
    return;
  }

  context.clearRect(0, 0, canvas.width, canvas.height);
  pixels.forEach((color, index) => {
    if (!color) return;
    const x = index % gridSize;
    const y = Math.floor(index / gridSize);
    context.fillStyle = color;
    context.fillRect(x * exportScale, y * exportScale, exportScale, exportScale);
  });

  canvas.toBlob((blob) => {
    if (!blob) {
      exportStatus.textContent = "图片没有生成，请再按一次导出按钮。";
      return;
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "my-pixel-character.png";
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    exportStatus.textContent = `已导出 ${canvas.width} × ${canvas.height} 的 PNG 图片，使用了${selectedName}等颜色。`;
  }, "image/png");
});

window.addEventListener("pointerup", () => {
  isDrawing = false;
});
window.addEventListener("pointercancel", () => {
  isDrawing = false;
});
window.addEventListener("pointermove", (event) => {
  if (!isDrawing) return;
  const hit = document.elementFromPoint(event.clientX, event.clientY);
  const cell = hit ? hit.closest(".pixel") : null;
  if (!cell || !grid.contains(cell)) return;
  paintCell(Number(cell.dataset.index));
});

buildGrid();
for (const color of Object.values(colors)) addPaletteButton(color.value, color.name);
addPaletteButton("", "橡皮擦", true);
loadInitialDesign();
selectColor(colors.D.value, colors.D.name);
