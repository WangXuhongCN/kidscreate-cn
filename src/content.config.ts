import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "zod";
import sources from "../content/sources.json";

const sourceIds = sources.map((source) => source.id);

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
    tags: z.array(z.string().min(1)).min(1).max(5),
    order: z.number().int().positive(),
    status: z.enum(["example", "draft", "published"]),
    sourceId: z.string().refine((value) => sourceIds.includes(value), {
      message: "来源编号必须在 content/sources.json 中登记",
    }),
  }).refine((project) => project.ageMin <= project.ageMax, {
    message: "起始年龄不能大于结束年龄",
    path: ["ageMax"],
  }),
});

export const collections = { projects };
