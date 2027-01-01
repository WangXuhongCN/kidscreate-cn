(function (global) {
  function shouldSwap(left, right) {
    return left < right;
  }

  function createSortingState(numbers) {
    if (!Array.isArray(numbers) || numbers.length === 0) {
      throw new Error("请提供至少一个数字");
    }
    if (!numbers.every((number) => Number.isFinite(number))) {
      throw new Error("所有项目都必须是有限数字");
    }

    return {
      values: [...numbers],
      end: numbers.length - 1,
      cursor: 0,
      phase: numbers.length < 2 ? "done" : "compare",
      comparisons: 0,
      swaps: 0,
      message: numbers.length < 2 ? "只有一个数字，已经排好啦！" : "准备比较最左边的两个数字",
    };
  }

  function swapNeighbors(state) {
    const temporary = state.values[state.cursor];
    state.values[state.cursor] = state.values[state.cursor + 1];
    state.values[state.cursor + 1] = temporary;
  }

  function stepSorting(state) {
    if (state.phase === "done") return state;

    if (state.cursor >= state.end) {
      state.end -= 1;
      state.cursor = 0;
      if (state.end <= 0) {
        state.phase = "done";
        state.message = `排序完成！共比较 ${state.comparisons} 次，交换 ${state.swaps} 次。`;
      } else {
        state.message = "这一趟结束，一个数字已经到达右边的最终位置";
      }
      return state;
    }

    if (state.phase === "swap") {
      swapNeighbors(state);
      state.swaps += 1;
      state.cursor += 1;
      state.phase = "compare";
      state.message = "交换完成，接着比较下一对";
      return state;
    }

    const left = state.values[state.cursor];
    const right = state.values[state.cursor + 1];
    state.comparisons += 1;
    if (shouldSwap(left, right)) {
      state.phase = "swap";
      state.message = `${left} 和 ${right} 需要交换，再按一次看看`;
    } else {
      state.message = `${left} 和 ${right} 不用交换，继续向右`;
      state.cursor += 1;
    }
    return state;
  }

  global.SortingLab = { createSortingState, stepSorting };
})(globalThis);
