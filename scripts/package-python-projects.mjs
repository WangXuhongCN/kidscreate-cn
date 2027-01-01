import { runPython } from "./python-runtime.mjs";

const result = runPython(["scripts/package_python_projects.py", ...process.argv.slice(2)], {
  stdio: "inherit",
});

if (result.status === null) {
  console.error(`Python 打包进程被信号终止：${result.signal ?? "未知信号"}`);
  process.exit(1);
}

process.exitCode = result.status;
