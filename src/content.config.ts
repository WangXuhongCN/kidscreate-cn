import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "zod";
import sources from "../content/sources.json";

const sourceIds = sources.map((source) => source.id);

const starterPath = z.string().regex(/^projects\/[a-z0-9-]+\/starter\/$/);
const solutionPath = z.string().regex(/^projects\/[a-z0-9-]+\/solution\/$/);
const starterDownload = z.string().regex(/^projects\/[a-z0-9-]+\/[a-z0-9-]+-starter\.zip$/);
const solutionDownload = z.string().regex(/^projects\/[a-z0-9-]+\/[a-z0-9-]+-solution\.zip$/);
const pythonSupportFile = z.string().regex(/^[a-z0-9][a-z0-9_-]*(\/[a-z0-9][a-z0-9_-]*)*\.py$/);

const browserHtmlResources = z.object({
  runtime: z.literal("browser-html"),
  starterPath,
  solutionPath,
  entryFile: z.literal("index.html"),
}).strict();

const pythonLocalResources = z.object({
  runtime: z.literal("python-local"),
  starterPath,
  solutionPath,
  entryFile: z.literal("main.py"),
  supportFiles: z.array(pythonSupportFile)
    .max(20)
    .refine((files) => new Set(files).size === files.length, {
      message: "Python 辅助文件不能重复",
    })
    .refine((files) => !files.includes("main.py"), {
      message: "Python 入口文件不能重复列为辅助文件",
    }),
  starterDownload,
  solutionDownload,
}).strict();

const projects = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/projects" }),
  schema: z.object({
    title: z.string().min(1).max(40),
    summary: z.string().min(1).max(120),
    ageMin: z.number().int().min(6).max(12),
    ageMax: z.number().int().min(6).max(12),
    durationMinutes: z.number().int().positive().max(120),
    difficulty: z.enum(["入门", "进阶", "挑战"]),
    learningGoals: z.array(z.string().min(1)).min(1).max(4),
    tools: z.array(z.string().min(1)).min(1).max(5).optional(),
    resources: z.discriminatedUnion("runtime", [
      browserHtmlResources,
      pythonLocalResources,
    ]).optional(),
    tags: z.array(z.string().min(1)).min(1).max(5),
    order: z.number().int().positive(),
    status: z.enum(["example", "draft", "published"]),
    sourceId: z.string().refine((value) => sourceIds.includes(value), {
      message: "来源编号必须在 content/sources.json 中登记",
    }),
  }).refine((project) => project.ageMin <= project.ageMax, {
    message: "起始年龄不能大于结束年龄",
    path: ["ageMax"],
  }).superRefine((project, context) => {
    if (project.status !== "published") return;

    if (!project.tools) {
      context.addIssue({
        code: "custom",
        message: "完整项目必须列出所需工具",
        path: ["tools"],
      });
    }
    if (!project.resources) {
      context.addIssue({
        code: "custom",
        message: "完整项目必须登记起始文件和参考答案路径",
        path: ["resources"],
      });
    }
  }),
});

export const collections = { projects };
