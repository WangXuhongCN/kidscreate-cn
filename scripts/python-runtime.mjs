import { spawnSync } from "node:child_process";

const candidates = process.env.PYTHON
  ? [{ command: process.env.PYTHON, prefixArgs: [] }]
  : [
      { command: "python3", prefixArgs: [] },
      { command: "python", prefixArgs: [] },
      { command: "py", prefixArgs: ["-3"] },
    ];

export function runPython(args, options = {}) {
  for (const candidate of candidates) {
    const result = spawnSync(candidate.command, [...candidate.prefixArgs, ...args], {
      encoding: "utf8",
      ...options,
    });
    if (result.error?.code === "ENOENT") continue;
    if (result.error) throw result.error;
    return result;
  }

  throw new Error("未找到 Python 3。请安装 Python 3.9+，或用 PYTHON 环境变量指定解释器路径。");
}
