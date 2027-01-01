let totalSlices = 6;
let pickedCount = 0;

const sliceBoard = document.querySelector("#slices");
const numerator = document.querySelector("#numerator");
const denominator = document.querySelector("#denominator");
const fractionWords = document.querySelector("#fraction-words");
const feedback = document.querySelector("#feedback");

function updateFraction() {
  numerator.textContent = pickedCount;
  denominator.textContent = totalSlices;
  fractionWords.textContent = `${totalSlices} 块中点亮了 ${pickedCount} 块`;

  if (pickedCount === 0) {
    feedback.textContent = "先点亮一块，看看分子会怎样变化。";
    feedback.dataset.rule = "zero";
  } else if (pickedCount === totalSlices) {
    feedback.textContent = "全部点亮了！分子和分母相同，这就是一整个。";
    feedback.dataset.rule = "whole";
  } else if (pickedCount * 2 === totalSlices) {
    feedback.textContent = "正好一半！块数变了，一半的关系仍然能找到。";
    feedback.dataset.rule = "half";
  } else {
    feedback.textContent = "分母记住总块数，分子记住点亮的块数。";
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
    slice.setAttribute("aria-label", `第 ${index + 1} 块，未点亮`);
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
      slice.textContent = isPicked ? "★" : index + 1;
      slice.setAttribute("aria-label", `第 ${index + 1} 块，${isPicked ? "已点亮" : "未点亮"}`);
      slice.setAttribute("aria-pressed", String(isPicked));
      updateFraction();
    });

    sliceBoard.append(slice);
  }

  sliceBoard.setAttribute("aria-label", `${totalSlices} 块等大的星光派`);
  updateFraction();
}

document.querySelector("#cut-2").addEventListener("click", () => cutPie(2));
document.querySelector("#cut-4").addEventListener("click", () => cutPie(4));
document.querySelector("#cut-6").addEventListener("click", () => cutPie(6));
document.querySelector("#cut-8").addEventListener("click", () => cutPie(8));
document.querySelector("#reset").addEventListener("click", () => cutPie(totalSlices));

cutPie(totalSlices);
