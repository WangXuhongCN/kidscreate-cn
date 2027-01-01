import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { zipSync } from "fflate";

const projects = [
  {
    directory: "public/projects/personal-info-guard",
    archive: "personal-info-guard-starter.zip",
    files: ["index.html", "style.css", "guard.js"],
  },
  {
    directory: "public/projects/ai-answer-inspector",
    archive: "ai-answer-inspector-starter.zip",
    files: ["index.html", "style.css", "quality.js"],
  },
];

for (const project of projects) {
  const starterDirectory = path.join(project.directory, "starter");
  const outputPath = path.join(project.directory, "downloads", project.archive);
  const archiveFiles = Object.fromEntries(project.files.map((file) => [
    `starter/${file}`,
    [readFileSync(path.join(starterDirectory, file)), { mtime: new Date("2027-01-01T00:00:00Z") }],
  ]));

  mkdirSync(path.dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, zipSync(archiveFiles, { level: 9 }));
  console.log(`已生成 ${outputPath}，包含 ${project.files.length} 个起始文件。`);
}
