(function (global) {
  const directions = [
    { row: 0, column: 1, name: "右" },
    { row: 1, column: 0, name: "下" },
    { row: 0, column: -1, name: "左" },
    { row: -1, column: 0, name: "上" },
  ];

  function keyOf(point) {
    return `${point.row},${point.column}`;
  }

  function createMazeState(grid, start, goal) {
    if (!Array.isArray(grid) || grid.length === 0 || !grid.every((row) => typeof row === "string" && row.length === grid[0].length)) {
      throw new Error("迷宫必须是每一行等长的文字网格");
    }
    const isInside = (point) => point.row >= 0 && point.row < grid.length && point.column >= 0 && point.column < grid[0].length;
    if (!isInside(start) || !isInside(goal) || grid[start.row][start.column] === "#" || grid[goal.row][goal.column] === "#") {
      throw new Error("起点和终点必须在可通行的格子里");
    }

    return {
      grid: [...grid],
      start: { ...start },
      goal: { ...goal },
      queue: [{ ...start }],
      visited: new Set([keyOf(start)]),
      cameFrom: new Map(),
      current: null,
      path: [],
      status: "searching",
      steps: 0,
      message: "起点已放进队伍，按“单步”看看先检查哪里",
    };
  }

  function buildPath(state) {
    const path = [{ ...state.goal }];
    let currentKey = keyOf(state.goal);
    while (currentKey !== keyOf(state.start)) {
      const previous = state.cameFrom.get(currentKey);
      if (!previous) throw new Error("路线记录不完整");
      path.push({ ...previous });
      currentKey = keyOf(previous);
    }
    return path.reverse();
  }

  function stepMaze(state) {
    if (state.status !== "searching") return state;
    if (state.queue.length === 0) {
      state.status = "no-path";
      state.message = "队伍空了，所有能到的地方都检查过了，终点不在这条迷宫里";
      return state;
    }

    state.current = state.queue.shift();
    state.steps += 1;

    if (keyOf(state.current) === keyOf(state.goal)) {
      state.path = buildPath(state);
      state.status = "found";
      state.message = `找到终点！路线经过 ${state.path.length} 个格子，一共检查 ${state.steps} 次`;
      return state;
    }

    for (const direction of directions) {
      const next = {
        row: state.current.row + direction.row,
        column: state.current.column + direction.column,
      };
      if (next.row < 0 || next.row >= state.grid.length || next.column < 0 || next.column >= state.grid[0].length) continue;
      if (state.grid[next.row][next.column] === "#" || state.visited.has(keyOf(next))) continue;
      state.visited.add(keyOf(next));
      state.cameFrom.set(keyOf(next), { ...state.current });
      state.queue.push(next);
    }
    state.message = `第 ${state.steps} 步：检查第 ${state.current.row + 1} 行、第 ${state.current.column + 1} 列，队伍里有 ${state.queue.length} 个格子`;
    return state;
  }

  global.MazeLab = { createMazeState, stepMaze };
})(globalThis);
