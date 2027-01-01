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
    contrastAdvice.textContent = "三项对比度检查都通过了。保留这组颜色，再试试键盘操作和窄屏阅读。";
  } else if (ratio >= largeTextMinimum) {
    contrastAdvice.textContent = "大标题可以使用这组颜色，正文还需要更明显的明暗差别。不要靠加粗所有文字来补救。";
  } else {
    contrastAdvice.textContent = "当前组合不够清楚。试着选择更深的前景或更亮的背景，让正文也达到 4.5:1。";
  }
}

for (const input of [foregroundInput, backgroundInput]) {
  input.addEventListener("input", updateColors);
}

for (const button of document.querySelectorAll("[data-foreground][data-background]")) {
  button.addEventListener("click", () => {
    foregroundInput.value = button.dataset.foreground;
    backgroundInput.value = button.dataset.background;
    presetStatus.textContent = `已切换到“${button.textContent.trim()}”，颜色值与检查结果已同步。`;
    updateColors();
  });
}

document.querySelector("#swap-colors").addEventListener("click", () => {
  const previousForeground = foregroundInput.value;
  foregroundInput.value = backgroundInput.value;
  backgroundInput.value = previousForeground;
  presetStatus.textContent = "前景与背景已经交换。数字不变，但页面气质和阅读感受可能改变。";
  updateColors();
});

disabledPreview.addEventListener("change", () => {
  demoButton.disabled = disabledPreview.checked;
  demoButton.textContent = disabledPreview.checked ? "任务已满（暂时不能加入）" : "加入这次阅读任务";
  actionMessage.textContent = disabledPreview.checked
    ? "按钮已禁用，并用“任务已满”说明原因。取消勾选后可以继续演示。"
    : "任务按钮恢复可用。可以用 Tab 找到它，再按 Enter。";
});

demoButton.addEventListener("click", () => {
  actionMessage.textContent = "演示状态：你按下了“加入阅读任务”。这里只展示交互，不会保存报名记录。";
});

updateColors();
