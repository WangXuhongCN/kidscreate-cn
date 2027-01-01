const testCases = [
  { value: 0, expected: false },
  { value: 1, expected: false },
  { value: 2, expected: true },
  { value: 9, expected: false },
  { value: 13, expected: true },
];

const numberForm = document.querySelector("#number-form");
const numberInput = document.querySelector("#number-input");
const detectiveResult = document.querySelector("#detective-result");
const evidence = document.querySelector("#evidence");
const testList = document.querySelector("#test-list");
const testSummary = document.querySelector("#test-summary");

function isPrime(number) {
  if (!Number.isInteger(number) || number < 2) {
    return false;
  }

  for (let divisor = 2; divisor < number; divisor += 1) {
    if (number % divisor === 0) {
      return false;
    }
  }
  return true;
}

function findFactor(number) {
  for (let divisor = 2; divisor < number; divisor += 1) {
    if (number % divisor === 0) {
      return divisor;
    }
  }
  return null;
}

function showInvestigation() {
  const number = Number(numberInput.value);
  if (numberInput.value.trim() === "" || !Number.isInteger(number) || number < 0 || number > 100) {
    detectiveResult.textContent = "这个案件暂时无法登记";
    detectiveResult.dataset.kind = "invalid";
    evidence.textContent = "请输入 0 到 100 之间的整数，再开始搜查。";
    return;
  }

  if (number === 0 || number === 1) {
    detectiveResult.textContent = `${number} 不是质数`;
    detectiveResult.dataset.kind = "special";
    evidence.textContent = "质数从 2 开始。1 只有一个因数，0 也要单独记住。";
    return;
  }

  if (isPrime(number)) {
    detectiveResult.textContent = `${number} 是质数`;
    detectiveResult.dataset.kind = "prime";
    evidence.textContent = `从 2 开始逐个检查，没有发现能整除 ${number} 的其他数。`;
    return;
  }

  const factor = findFactor(number);
  detectiveResult.textContent = `${number} 不是质数`;
  detectiveResult.dataset.kind = "composite";
  evidence.textContent = `找到线索：${factor} × ${number / factor} = ${number}，它还有其他因数。`;
}

function runDetectiveTests() {
  let passed = 0;
  testList.replaceChildren();

  for (const testCase of testCases) {
    const actual = isPrime(testCase.value);
    const success = actual === testCase.expected;
    if (success) {
      passed += 1;
    }

    const item = document.createElement("li");
    item.textContent = `${testCase.value}：期待 ${testCase.expected}，实际 ${actual}，${success ? "通过" : "需修理"}`;
    testList.append(item);
  }

  testSummary.textContent = `${passed} / ${testCases.length} 个测试通过。`;
  testSummary.dataset.status = passed === testCases.length ? "passed" : "failed";
}

numberForm.addEventListener("submit", (event) => {
  event.preventDefault();
  showInvestigation();
});

document.querySelector("#run-tests").addEventListener("click", runDetectiveTests);
