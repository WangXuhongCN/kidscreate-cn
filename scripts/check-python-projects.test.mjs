import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test, { before } from "node:test";
import { runPython } from "./python-runtime.mjs";

const projects = [
  {
    slug: "magic-name-generator",
    sourceId: "original-pr5c-magic-name-code",
    variants: {
      starter: { input: ["小星", "风筝"], output: ["你好，小星", "风筝", "个字符"] },
      solution: { input: ["小星", "风筝"], output: ["小星", "风筝", "个字符"] },
    },
  },
  {
    slug: "number-explorer",
    sourceId: "original-pr5c-number-explorer-code",
    variants: {
      starter: { input: ["1", "2", "3", "4", "5"], output: ["第 1 次", "秘密数字"] },
      solution: { input: ["1", "2", "3", "4", "5", "6", "7", "8"], output: ["第 1 次", "星光数字"] },
    },
  },
];

const zipPath = (slug, variant) => `public/projects/${slug}/${slug}-${variant}.zip`;

function digest(content) {
  return createHash("sha256").update(content).digest("hex");
}

function inspectZip(archive) {
  const script = `
import hashlib
import json
import sys
import zipfile

with zipfile.ZipFile(sys.argv[1]) as archive:
    result = {
        "bad": archive.testzip(),
        "files": [
            {
                "name": info.filename,
                "date": info.date_time,
                "sha256": hashlib.sha256(archive.read(info)).hexdigest(),
            }
            for info in archive.infolist()
        ],
    }
print(json.dumps(result))
`;
  const result = runPython(["-c", script, archive]);
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

before(() => {
  const result = runPython(["scripts/package_python_projects.py"]);
  assert.equal(result.status, 0, result.stderr);
});

test("两个 Python 项目声明本地运行环境、下载地址和发布状态", async () => {
  for (const project of projects) {
    const content = await readFile(`src/content/projects/${project.slug}.mdx`, "utf8");
    assert.match(content, /^ {2}runtime: python-local$/m);
    assert.match(content, /^ {2}entryFile: main\.py$/m);
    assert.match(content, /^ {2}supportFiles: \[\]$/m);
    assert.match(content, /^status: published$/m);
    for (const variant of ["starter", "solution"]) {
      assert.ok(
        content.includes(`${variant}Download: projects/${project.slug}/${project.slug}-${variant}.zip`),
        `${project.slug} 缺少 ${variant} 下载地址`,
      );
    }
    assert.doesNotMatch(content, /在线运行器|不提供在线运行/);
  }
});

test("Python 3.9+ 启动版本检查与文档要求一致", async () => {
  const versionedFiles = [
    "README.md",
    "docs/PYTHON_STORIES.md",
    "docs/ARCHITECTURE.md",
    "scripts/python-runtime.mjs",
    "src/pages/projects/[...slug].astro",
    ...projects.map((project) => `src/content/projects/${project.slug}.mdx`),
  ];
  for (const file of versionedFiles) {
    assert.match(await readFile(file, "utf8"), /Python 3\.9\+/, `${file} 未明确 Python 3.9+`);
  }

  const packager = await readFile("scripts/package_python_projects.py", "utf8");
  assert.match(packager, /MIN_PYTHON = \(3, 9\)/);
  assert.match(packager, /def main\(\) -> None:\n    ensure_supported_python\(\)/);
  const versionCheck = runPython(["-c", `
import runpy

module = runpy.run_path("scripts/package_python_projects.py")
assert module["MIN_PYTHON"] == (3, 9)
module["ensure_supported_python"]((3, 9))
try:
    module["ensure_supported_python"]((3, 8))
except SystemExit as error:
    assert "3.9" in str(error)
else:
    raise AssertionError("Python 3.8 未被拒绝")
print("Python 3.9+ 版本守卫通过")
`]);
  assert.equal(versionCheck.status, 0, versionCheck.stderr);
  assert.match(versionCheck.stdout, /版本守卫通过/);
});

test("四个生成 ZIP 均登记原创来源与 Apache-2.0 许可", async () => {
  const sources = JSON.parse(await readFile("content/sources.json", "utf8"));
  const expectedArchives = [];
  for (const project of projects) {
    const source = sources.find((entry) => entry.id === project.sourceId);
    assert.ok(source, `${project.slug} 缺少代码来源条目`);
    assert.equal(source.kind, "original");
    assert.equal(source.license, "Apache-2.0");
    for (const variant of ["starter", "solution"]) {
      const archive = zipPath(project.slug, variant);
      expectedArchives.push(archive);
      assert.ok(source.assets.includes(archive), `${archive} 未登记到 ${project.sourceId}`);
    }
  }

  const registeredArchives = sources.flatMap((source) => source.assets)
    .filter((asset) => asset.endsWith(".zip"))
    .sort();
  assert.deepEqual(registeredArchives, expectedArchives.sort());
});

test("Python 文件语法有效，zip 内容完整且可重复生成", async () => {
  const firstDigests = {};
  for (const project of projects) {
    for (const variant of ["starter", "solution"]) {
      const source = `public/projects/${project.slug}/${variant}/main.py`;
      const archive = zipPath(project.slug, variant);
      const syntax = runPython([
        "-c",
        "import pathlib, sys; path = pathlib.Path(sys.argv[1]); compile(path.read_text(encoding='utf-8'), str(path), 'exec')",
        source,
      ]);
      assert.equal(syntax.status, 0, syntax.stderr);

      const inspected = inspectZip(archive);
      assert.equal(inspected.bad, null, `${archive} 的 CRC 检查失败`);
      assert.deepEqual(inspected.files.map((file) => file.name), [
        `${project.slug}-${variant}/main.py`,
      ]);
      assert.deepEqual(inspected.files[0].date, [1980, 1, 1, 0, 0, 0]);
      assert.equal(inspected.files[0].sha256, digest(await readFile(source)), `${archive} 与源文件不一致`);
      firstDigests[archive] = digest(await readFile(archive));
    }
  }

  const repack = runPython(["scripts/package_python_projects.py"]);
  assert.equal(repack.status, 0, repack.stderr);
  for (const [archive, previousDigest] of Object.entries(firstDigests)) {
    assert.equal(digest(await readFile(archive)), previousDigest, `${archive} 重复打包结果不同`);
  }
});

test("四个下载包解压后都能通过自动输入完整运行", async () => {
  for (const project of projects) {
    for (const [variant, behavior] of Object.entries(project.variants)) {
      const archive = zipPath(project.slug, variant);
      const temporary = await mkdtemp(path.join(tmpdir(), "kidscreate-python-"));
      try {
        const extract = runPython([
          "-c",
          "import sys, zipfile; archive = zipfile.ZipFile(sys.argv[1]); archive.extractall(sys.argv[2])",
          archive,
          temporary,
        ]);
        assert.equal(extract.status, 0, extract.stderr);

        const run = runPython(["main.py"], {
          cwd: path.join(temporary, `${project.slug}-${variant}`),
          input: `${behavior.input.join("\n")}\n`,
          timeout: 5000,
          env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1" },
        });
        assert.equal(run.status, 0, `${archive} 解压运行失败：${run.stderr}`);
        assert.equal(run.stderr, "", `${archive} 不应输出运行错误`);
        for (const expected of behavior.output) {
          assert.ok(run.stdout.includes(expected), `${archive} 输出缺少“${expected}”：${run.stdout}`);
        }
      } finally {
        await rm(temporary, { recursive: true, force: true });
      }
    }
  }
});
