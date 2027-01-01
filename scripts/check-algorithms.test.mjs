import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import vm from "node:vm";
import { unzipSync } from "fflate";

const variants = ["starter", "solution"];
const projects = [
  {
    slug: "sorting-animator",
    algorithmFile: "sorter.js",
    requiredFiles: ["index.html", "style.css", "sorter.js", "app.js"],
    courseSource: "original-pr5q-sorting-animator-course",
    codeSource: "original-pr5q-sorting-animator-code",
  },
  {
    slug: "maze-pathfinder",
    algorithmFile: "maze.js",
    requiredFiles: ["index.html", "style.css", "maze.js", "app.js"],
    courseSource: "original-pr5q-maze-pathfinder-course",
    codeSource: "original-pr5q-maze-pathfinder-code",
  },
];

async function loadApi(file, exportName) {
  const context = vm.createContext({});
  vm.runInContext(await readFile(file, "utf8"), context);
  return context[exportName];
}

function pointKey(point) {
  return `${point.row},${point.column}`;
}

function independentShortestDistance(grid, start, goal) {
  const queue = [{ ...start, distance: 1 }];
  const seen = new Set([pointKey(start)]);
  for (let index = 0; index < queue.length; index += 1) {
    const current = queue[index];
    if (pointKey(current) === pointKey(goal)) return current.distance;
    for (const [rowOffset, columnOffset] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
      const next = { row: current.row + rowOffset, column: current.column + columnOffset };
      if (next.row < 0 || next.row >= grid.length || next.column < 0 || next.column >= grid[0].length) continue;
      if (grid[next.row][next.column] === "#" || seen.has(pointKey(next))) continue;
      seen.add(pointKey(next));
      queue.push({ ...next, distance: current.distance + 1 });
    }
  }
  return null;
}

async function readMazeConfig(variant) {
  const script = await readFile(`public/projects/maze-pathfinder/${variant}/app.js`, "utf8");
  const gridSource = script.match(/const mazeGrid = (\[[\s\S]*?\]);/)?.[1];
  const startSource = script.match(/const start = (\{[^;]+\});/)?.[1];
  const goalSource = script.match(/const goal = (\{[^;]+\});/)?.[1];
  assert.ok(gridSource && startSource && goalSource, "必须能读取实际页面使用的地图配置");
  return {
    grid: vm.runInNewContext(gridSource),
    start: vm.runInNewContext(`(${startSource})`),
    goal: vm.runInNewContext(`(${goalSource})`),
  };
}

for (const [variantIndex, variant] of variants.entries()) {
  test(`排序 ${variant}：真实比较与交换，在有限步内得到正确顺序`, async () => {
    const { createSortingState, stepSorting } = await loadApi(`public/projects/sorting-animator/${variant}/sorter.js`, "SortingLab");
    const original = [5, 2, 8, 3, 8, 1];
    const state = createSortingState(original);
    assert.deepEqual(original, [5, 2, 8, 3, 8, 1], "创建状态不能修改调用者的数组");
    assert.equal(state.phase, "compare");

    let steps = 0;
    while (state.phase !== "done" && steps <= original.length ** 2 * 2) {
      stepSorting(state);
      steps += 1;
      assert.equal(state.values.length, original.length);
      assert.deepEqual([...state.values].sort((a, b) => a - b), [...original].sort((a, b) => a - b), "交换不能丢失或创造数字");
    }
    assert.equal(state.phase, "done", "排序必须在状态上限内结束");
    const expected = variantIndex === 0 ? [1, 2, 3, 5, 8, 8] : [8, 8, 5, 3, 2, 1];
    assert.deepEqual([...state.values], expected);
    assert.equal(state.comparisons, 15, "六个数字应完成五趟真实比较");
    const snapshot = JSON.stringify(state);
    stepSorting(state);
    assert.equal(JSON.stringify(state), snapshot, "完成后的额外点击不能继续改状态");
  });

  test(`排序 ${variant}：交换不是预设动画，边界输入有确定行为`, async () => {
    const { createSortingState, stepSorting } = await loadApi(`public/projects/sorting-animator/${variant}/sorter.js`, "SortingLab");
    const state = createSortingState(variantIndex === 0 ? [2, 1] : [1, 2]);
    stepSorting(state);
    assert.equal(state.phase, "swap");
    const beforeSwap = variantIndex === 0 ? [2, 1] : [1, 2];
    const afterSwap = variantIndex === 0 ? [1, 2] : [2, 1];
    assert.deepEqual([...state.values], beforeSwap, "比较阶段不能提前交换");
    stepSorting(state);
    assert.deepEqual([...state.values], afterSwap, "交换阶段必须改变真实数组");

    const single = createSortingState([7]);
    assert.equal(single.phase, "done");
    assert.equal(single.comparisons, 0);
    for (const invalid of [[], [Number.NaN], [1, Infinity], "not-an-array"]) {
      assert.throws(() => createSortingState(invalid));
    }
    for (const values of [[1, 2], [2, 2], [0, -3, 0, 9]]) {
      const boundaryState = createSortingState(values);
      let guard = 0;
      while (boundaryState.phase !== "done" && guard < 100) {
        stepSorting(boundaryState);
        guard += 1;
      }
      assert.equal(boundaryState.phase, "done");
      const sorted = [...boundaryState.values];
      for (let index = 1; index < sorted.length; index += 1) {
        assert.ok(variantIndex === 0 ? sorted[index - 1] <= sorted[index] : sorted[index - 1] >= sorted[index]);
      }
    }
  });

  test(`排序 ${variant}：趟末提示与当前规则一致`, async () => {
    const { createSortingState, stepSorting } = await loadApi(`public/projects/sorting-animator/${variant}/sorter.js`, "SortingLab");
    const state = createSortingState([5, 2, 8, 3, 8, 1]);
    const initialEnd = state.end;
    let guard = 0;
    while (state.end === initialEnd && guard < 100) {
      stepSorting(state);
      guard += 1;
    }
    assert.equal(state.end, initialEnd - 1);
    assert.equal(state.values.at(-1), variantIndex === 0 ? 8 : 1);
    assert.equal(state.message, "这一趟结束，一个数字已经到达右边的最终位置");
    assert.doesNotMatch(state.message, /最大的数字/, "降序参考版不能把最小值说成最大值");
  });

  test(`排序 ${variant}：穷举长度 1–5、值域 -1/0/1 的 363 组输入`, async () => {
    const { createSortingState, stepSorting } = await loadApi(`public/projects/sorting-animator/${variant}/sorter.js`, "SortingLab");
    let checked = 0;
    for (let length = 1; length <= 5; length += 1) {
      for (let code = 0; code < 3 ** length; code += 1) {
        const values = Array.from({ length }, (_, index) => [-1, 0, 1][Math.floor(code / 3 ** index) % 3]);
        const state = createSortingState(values);
        let guard = 0;
        while (state.phase !== "done" && guard <= length ** 2 * 2) {
          stepSorting(state);
          guard += 1;
        }
        assert.equal(state.phase, "done", `输入未在有限步内结束：${values}`);
        assert.deepEqual([...state.values].sort((left, right) => left - right), [...values].sort((left, right) => left - right));
        for (let index = 1; index < length; index += 1) {
          assert.ok(variantIndex === 0 ? state.values[index - 1] <= state.values[index] : state.values[index - 1] >= state.values[index], `顺序错误：${values}`);
        }
        assert.equal(state.comparisons, length * (length - 1) / 2);
        checked += 1;
      }
    }
    assert.equal(checked, 363);
  });

  test(`迷宫 ${variant}：实际地图得到最短可行路线且状态有上限`, async () => {
    const { createMazeState, stepMaze } = await loadApi(`public/projects/maze-pathfinder/${variant}/maze.js`, "MazeLab");
    const { grid, start, goal } = await readMazeConfig(variant);
    const state = createMazeState(grid, start, goal);
    const openCells = grid.join("").split("").filter((cell) => cell !== "#").length;
    let guard = 0;
    const inspected = new Set();
    while (state.status === "searching" && guard <= openCells + 1) {
      stepMaze(state);
      guard += 1;
      if (state.current) inspected.add(pointKey(state.current));
      if (state.status === "searching") {
        assert.ok(state.message.includes(`队伍里有 ${state.queue.length} 个格子`), "提示必须显示邻居入队后的实际队伍数量");
      }
      assert.equal(inspected.size, state.steps, "同一个格子不能重复取出检查");
      assert.ok(state.visited.size <= openCells);
      assert.ok(state.queue.length <= openCells);
    }
    assert.equal(state.status, "found");
    assert.equal(state.path.length, independentShortestDistance(grid, start, goal), "队列搜索应得到最短格子数");
    assert.equal(pointKey(state.path[0]), pointKey(start));
    assert.equal(pointKey(state.path.at(-1)), pointKey(goal));
    for (let index = 0; index < state.path.length; index += 1) {
      const point = state.path[index];
      assert.notEqual(grid[point.row][point.column], "#", "路线不能穿墙");
      if (index > 0) {
        const previous = state.path[index - 1];
        assert.equal(Math.abs(point.row - previous.row) + Math.abs(point.column - previous.column), 1, "路线只能走相邻格");
      }
    }
    const snapshot = JSON.stringify({ status: state.status, path: state.path, steps: state.steps });
    stepMaze(state);
    assert.equal(JSON.stringify({ status: state.status, path: state.path, steps: state.steps }), snapshot);
  });

  test(`迷宫 ${variant}：穷举 11,520 组三乘三地图与起终点`, async () => {
    const { createMazeState, stepMaze } = await loadApi(`public/projects/maze-pathfinder/${variant}/maze.js`, "MazeLab");
    let checked = 0;
    let found = 0;
    let noPath = 0;
    for (let mask = 0; mask < 512; mask += 1) {
      const grid = Array.from({ length: 3 }, (_, row) => Array.from({ length: 3 }, (_, column) => mask & 2 ** (row * 3 + column) ? "#" : ".").join(""));
      const openPoints = [];
      for (let row = 0; row < 3; row += 1) {
        for (let column = 0; column < 3; column += 1) {
          if (grid[row][column] === ".") openPoints.push({ row, column });
        }
      }
      for (const start of openPoints) {
        for (const goal of openPoints) {
          const state = createMazeState(grid, start, goal);
          const expectedDistance = independentShortestDistance(grid, start, goal);
          let guard = 0;
          while (state.status === "searching" && guard <= openPoints.length + 1) {
            stepMaze(state);
            guard += 1;
            if (state.status === "searching") {
              assert.ok(state.message.includes(`队伍里有 ${state.queue.length} 个格子`), "穷举状态中的队伍数量必须与提示一致");
            }
          }
          assert.notEqual(state.status, "searching", `搜索未结束：mask=${mask}, start=${pointKey(start)}, goal=${pointKey(goal)}`);
          if (expectedDistance === null) {
            assert.equal(state.status, "no-path");
            assert.equal(state.path.length, 0);
            noPath += 1;
          } else {
            assert.equal(state.status, "found");
            assert.equal(state.path.length, expectedDistance);
            assert.equal(pointKey(state.path[0]), pointKey(start));
            assert.equal(pointKey(state.path.at(-1)), pointKey(goal));
            for (let index = 1; index < state.path.length; index += 1) {
              const previous = state.path[index - 1];
              const current = state.path[index];
              assert.equal(Math.abs(current.row - previous.row) + Math.abs(current.column - previous.column), 1);
            }
            found += 1;
          }
          checked += 1;
        }
      }
    }
    assert.equal(checked, 11520);
    assert.equal(found, 9096);
    assert.equal(noPath, 2424);
  });
}

test("迷宫算法覆盖无路、同一起终点和非法地图", async () => {
  const { createMazeState, stepMaze } = await loadApi("public/projects/maze-pathfinder/starter/maze.js", "MazeLab");
  const blocked = createMazeState(["S#.", "##.", "..."], { row: 0, column: 0 }, { row: 0, column: 2 });
  for (let index = 0; index < 10 && blocked.status === "searching"; index += 1) stepMaze(blocked);
  assert.equal(blocked.status, "no-path");
  assert.equal(blocked.queue.length, 0);
  assert.equal(blocked.steps, 1);
  assert.equal(blocked.path.length, 0);

  const same = createMazeState(["..."], { row: 0, column: 1 }, { row: 0, column: 1 });
  stepMaze(same);
  assert.equal(same.status, "found");
  assert.equal(same.path.length, 1);
  assert.equal(same.steps, 1);

  for (const args of [
    [["..", "."], { row: 0, column: 0 }, { row: 0, column: 1 }],
    [["#."], { row: 0, column: 0 }, { row: 0, column: 1 }],
    [[".."], { row: -1, column: 0 }, { row: 0, column: 1 }],
    [[".."], { row: 0, column: 0 }, { row: 2, column: 1 }],
    [[], { row: 0, column: 0 }, { row: 0, column: 0 }],
  ]) {
    assert.throws(() => createMazeState(...args));
  }
});

for (const project of projects) {
  test(`${project.slug}：完整课程、双版本、ZIP 与许可登记一致`, async () => {
    const content = await readFile(`src/content/projects/${project.slug}.mdx`, "utf8");
    for (const field of ["ageMin: 10", "ageMax: 12", "durationMinutes", "learningGoals", "tools", "resources", `sourceId: ${project.courseSource}`]) {
      assert.ok(content.includes(field), `课程缺少 ${field}`);
    }
    for (const heading of ["最后会做出什么", "准备什么", "起始文件", "六个短步骤", "理解检查", "参考答案", "再创作挑战", "来源与许可"]) {
      assert.ok(content.includes(heading), `课程缺少 ${heading}`);
    }
    const steps = [...content.matchAll(/^### 步骤 ([1-6])：/gm)].map((match) => Number(match[1]));
    assert.deepEqual(steps, [1, 2, 3, 4, 5, 6]);
    assert.ok(content.includes(`[先打开起始作品](starter/)`));
    assert.ok(content.includes(`[打开参考答案](solution/)`));

    const archivePath = `public/projects/${project.slug}/downloads/${project.slug}-starter.zip`;
    assert.ok(existsSync(archivePath), "缺少 ZIP 起始包");
    const entries = unzipSync(await readFile(archivePath));
    assert.deepEqual(Object.keys(entries).sort(), project.requiredFiles.map((file) => `starter/${file}`).sort());
    for (const variant of variants) {
      for (const file of project.requiredFiles) {
        const filePath = `public/projects/${project.slug}/${variant}/${file}`;
        assert.ok(existsSync(filePath), `缺少 ${filePath}`);
        const source = await readFile(filePath, "utf8");
        assert.doesNotMatch(source, /(?:https?:)?\/\//, `${filePath} 不应依赖外部资源`);
        if (file.endsWith(".js")) {
          const syntax = spawnSync(process.execPath, ["--check", filePath], { encoding: "utf8" });
          assert.equal(syntax.status, 0, syntax.stderr);
        }
        if (variant === "starter") {
          assert.deepEqual(Buffer.from(entries[`starter/${file}`]), Buffer.from(source), `ZIP 中的 ${file} 已过期`);
        }
      }
      const html = await readFile(`public/projects/${project.slug}/${variant}/index.html`, "utf8");
      assert.match(html, /<html lang="zh-CN">/);
      assert.match(html, /<meta name="viewport"/);
      for (const id of ["step", "auto", "pause", "reset", "speed", "status"]) assert.ok(html.includes(`id="${id}"`));
    }
    assert.notEqual(
      await readFile(`public/projects/${project.slug}/starter/${project.algorithmFile}`, "utf8"),
      await readFile(`public/projects/${project.slug}/solution/${project.algorithmFile}`, "utf8"),
      "参考版必须体现课程中的规则修改",
    );
  });
}

test("本章四项原创许可及登记资源完整", async () => {
  const sources = JSON.parse(await readFile("content/sources.json", "utf8"));
  for (const project of projects) {
    for (const id of [project.courseSource, project.codeSource]) {
      const source = sources.find((item) => item.id === id);
      assert.ok(source, `缺少许可登记 ${id}`);
      assert.equal(source.kind, "original");
      assert.ok(source.license && source.licenseUrl);
      for (const asset of source.assets) assert.ok(existsSync(asset), `许可登记的资源不存在：${asset}`);
    }
  }
});
