import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { zipSync } from "fflate";

const projects = [
  { slug: "sorting-animator", files: ["index.html", "style.css", "sorter.js", "app.js"] },
  { slug: "maze-pathfinder", files: ["index.html", "style.css", "maze.js", "app.js"] },
];

for (const project of projects) {
  const starterDirectory = `public/projects/${project.slug}/starter`;
  const outputPath = `public/projects/${project.slug}/downloads/${project.slug}-starter.zip`;
  const archiveFiles = Object.fromEntries(project.files.map((file) => [
    `starter/${file}`,
    [readFileSync(path.join(starterDirectory, file)), { mtime: new Date("2027-01-01T00:00:00Z") }],
  ]));
  mkdirSync(path.dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, zipSync(archiveFiles, { level: 9 }));
  console.log(`已生成 ${outputPath}，包含 ${project.files.length} 个起始文件。`);
}
