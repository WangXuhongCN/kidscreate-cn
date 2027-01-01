const testCases = [
  { value: 0, expected: false },
  { value: 1, expected: false },
  { value: 2, expected: true },
  { value: 4, expected: false },
  { value: 17, expected: true },
  { value: 25, expected: false },
  { value: 97, expected: true },
  { value: 100, expected: false },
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
    detectiveResult.textContent = "这个星号超出扫描范围";
    detectiveResult.dataset.kind = "invalid";
    evidence.textContent = "请换成 0 到 100 之间的整数，小数和空输入也不能登记。";
    return;
  }

  if (number === 0 || number === 1) {
    detectiveResult.textContent = `${number} 不属于质数星`;
    detectiveResult.dataset.kind = "special";
    evidence.textContent = "边界线索：质数必须大于 1，所以 0 和 1 都不是质数。";
    return;
  }

  if (isPrime(number)) {
    detectiveResult.textContent = `${number} 是质数星`;
    detectiveResult.dataset.kind = "prime";
    evidence.textContent = `扫描完成：从 2 开始检查，没有找到 ${number} 的其他因数。`;
    return;
  }

  const factor = findFactor(number);
  detectiveResult.textContent = `${number} 是普通星号`;
  detectiveResult.dataset.kind = "composite";
  evidence.textContent = `探测到 ${factor} × ${number / factor} = ${number}，这就是一条新证据。`;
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
    item.textContent = `星号 ${testCase.value}：期待 ${testCase.expected}，实际 ${actual}，${success ? "校准成功" : "需要修理"}`;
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
