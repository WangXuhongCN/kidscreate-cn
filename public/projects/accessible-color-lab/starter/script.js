const foregroundInput = document.querySelector("#foreground");
const backgroundInput = document.querySelector("#background");
const foregroundValue = document.querySelector("#foreground-value");
const backgroundValue = document.querySelector("#background-value");
const preview = document.querySelector("#preview");
const ratioOutput = document.querySelector("#contrast-ratio");
const contrastAdvice = document.querySelector("#contrast-advice");
const presetStatus = document.querySelector("#preset-status");
const demoButton = document.querySelector("#demo-action");
const disabledPreview = document.querySelector("#disabled-preview");
const actionMessage = document.querySelector("#action-message");

const normalTextMinimum = 4.5;
const largeTextMinimum = 3;
const controlMinimum = 3;

function relativeLuminance(hexColor) {
  const channels = [1, 3, 5].map((start) => {
    const value = parseInt(hexColor.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });

  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

function contrastRatio(firstColor, secondColor) {
  const firstLuminance = relativeLuminance(firstColor);
  const secondLuminance = relativeLuminance(secondColor);
  const lighter = Math.max(firstLuminance, secondLuminance);
  const darker = Math.min(firstLuminance, secondLuminance);
  return (lighter + 0.05) / (darker + 0.05);
}

function updateResult(id, passed, minimum) {
  const item = document.querySelector(`#${id}-result`);
  const text = document.querySelector(`#${id}-result-text`);
  item.dataset.state = passed ? "pass" : "fail";
  text.textContent = `${passed ? "达标" : "未达标"} · 至少 ${minimum}:1`;
}

function updateColors() {
  const foreground = foregroundInput.value;
  const background = backgroundInput.value;
  const ratio = contrastRatio(foreground, background);

  preview.style.setProperty("--preview-text", foreground);
  preview.style.setProperty("--preview-bg", background);
  foregroundValue.textContent = foreground.toUpperCase();
  backgroundValue.textContent = background.toUpperCase();
  ratioOutput.textContent = ratio.toFixed(2);

  updateResult("normal", ratio >= normalTextMinimum, normalTextMinimum);
  updateResult("large", ratio >= largeTextMinimum, largeTextMinimum);
  updateResult("control", ratio >= controlMinimum, controlMinimum);

  if (ratio >= normalTextMinimum) {
    contrastAdvice.textContent = "正文、大字号和控件边界都通过了这项对比度检查。接着检查文字是否具体、状态是否清楚。";
  } else if (ratio >= largeTextMinimum) {
    contrastAdvice.textContent = "这组颜色可以用于大字号和控件边界，但正文还不够清楚。让文字更深或更浅，再检查一次。";
  } else {
    contrastAdvice.textContent = "文字和背景太接近了。先拉开明暗差别，直到正文也达到至少 4.5:1。";
  }
}

for (const input of [foregroundInput, backgroundInput]) {
  input.addEventListener("input", updateColors);
}

for (const button of document.querySelectorAll("[data-foreground][data-background]")) {
  button.addEventListener("click", () => {
    foregroundInput.value = button.dataset.foreground;
    backgroundInput.value = button.dataset.background;
    presetStatus.textContent = `已使用“${button.textContent.trim()}”，预览和结果已更新。`;
    updateColors();
  });
}

document.querySelector("#swap-colors").addEventListener("click", () => {
  const previousForeground = foregroundInput.value;
  foregroundInput.value = backgroundInput.value;
  backgroundInput.value = previousForeground;
  presetStatus.textContent = "两种颜色已交换，对比度不变，阅读感受可能不同。";
  updateColors();
});

disabledPreview.addEventListener("change", () => {
  demoButton.disabled = disabledPreview.checked;
  demoButton.textContent = disabledPreview.checked ? "暂时不能领取（禁用）" : "领取一张任务卡";
  actionMessage.textContent = disabledPreview.checked
    ? "按钮已禁用，文字也说明了当前状态。取消勾选可以恢复。"
    : "按钮恢复可用。试试鼠标悬停和键盘聚焦。";
});

demoButton.addEventListener("click", () => {
  actionMessage.textContent = "演示状态：你按下了“领取任务卡”。这个作品不会真的报名或保存信息。";
});

updateColors();
