import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { zipSync } from "fflate";

const starterDirectory = "public/projects/forest-letter/starter";
const outputPath = "public/projects/forest-letter/downloads/forest-letter-starter.zip";
const files = ["index.html", "style.css", "story.js"];
const archiveFiles = Object.fromEntries(files.map((file) => [
  `starter/${file}`,
  [readFileSync(path.join(starterDirectory, file)), { mtime: new Date("2027-01-01T00:00:00Z") }],
]));

mkdirSync(path.dirname(outputPath), { recursive: true });
writeFileSync(outputPath, zipSync(archiveFiles, { level: 9 }));
console.log(`已生成 ${outputPath}，包含 ${files.length} 个起始文件。`);
