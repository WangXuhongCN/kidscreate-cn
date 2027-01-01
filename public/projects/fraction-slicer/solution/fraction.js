let totalSlices = 8;
let pickedCount = 0;

const sliceBoard = document.querySelector("#slices");
const numerator = document.querySelector("#numerator");
const denominator = document.querySelector("#denominator");
const fractionWords = document.querySelector("#fraction-words");
const feedback = document.querySelector("#feedback");

function updateFraction() {
  numerator.textContent = pickedCount;
  denominator.textContent = totalSlices;
  fractionWords.textContent = `${totalSlices} 块中涂色了 ${pickedCount} 块`;

  if (pickedCount === 0) {
    feedback.textContent = "画板准备好了，选一块开始涂色吧！";
    feedback.dataset.rule = "zero";
  } else if (pickedCount === totalSlices) {
    feedback.textContent = "彩虹饼涂满啦！选中的部分正好是一整个。";
    feedback.dataset.rule = "whole";
  } else if (pickedCount * 2 === totalSlices) {
    feedback.textContent = "一半有颜色，一半留空白，两边一样多！";
    feedback.dataset.rule = "half";
  } else {
    feedback.textContent = "先看总块数，再数涂色块数，你就能读出这个分数。";
    feedback.dataset.rule = "part";
  }
}

function cutPie(count) {
  totalSlices = count;
  pickedCount = 0;
  sliceBoard.replaceChildren();

  for (let index = 0; index < totalSlices; index += 1) {
    const slice = document.createElement("button");
    slice.type = "button";
    slice.className = "slice";
    slice.textContent = index + 1;
    slice.dataset.picked = "false";
    slice.setAttribute("aria-label", `第 ${index + 1} 块，未涂色`);
    slice.setAttribute("aria-pressed", "false");

    slice.addEventListener("click", () => {
      if (slice.dataset.picked === "true") {
        slice.dataset.picked = "false";
        pickedCount -= 1;
      } else {
        slice.dataset.picked = "true";
        pickedCount += 1;
      }

      const isPicked = slice.dataset.picked === "true";
      slice.classList.toggle("is-picked", isPicked);
      slice.textContent = isPicked ? "●" : index + 1;
      slice.setAttribute("aria-label", `第 ${index + 1} 块，${isPicked ? "已涂色" : "未涂色"}`);
      slice.setAttribute("aria-pressed", String(isPicked));
      updateFraction();
    });

    sliceBoard.append(slice);
  }

  sliceBoard.setAttribute("aria-label", `${totalSlices} 块等大的彩虹饼`);
  updateFraction();
}

document.querySelector("#cut-2").addEventListener("click", () => cutPie(2));
document.querySelector("#cut-4").addEventListener("click", () => cutPie(4));
document.querySelector("#cut-6").addEventListener("click", () => cutPie(6));
document.querySelector("#cut-8").addEventListener("click", () => cutPie(8));
document.querySelector("#reset").addEventListener("click", () => cutPie(totalSlices));

cutPie(totalSlices);
