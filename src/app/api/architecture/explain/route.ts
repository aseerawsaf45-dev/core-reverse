import { NextResponse } from "next/server";
import { generateAIContent } from "@/lib/llm";

export interface ArchitectureBranch {
  id: string;
  type: "upstream" | "downstream" | "sibling" | "detour";
  title: string;
  description: string;
  targetPath: string;
  badge: string;
}

export interface ArchitectureExplainResponse {
  filePath: string;
  category: string;
  level1_eli5: string;
  level2_blueprint: string;
  level3_walkthrough: string;
  level4_failure_modes: string;
  level5_masterclass: string;
  branches: ArchitectureBranch[];
}

export async function POST(req: Request) {
  try {
    const {
      filePath,
      fileName,
      fileContent = "",
      category = "Module",
      imports = [],
      projectFiles = [],
      projectName = "Codebase",
    } = await req.json();

    if (!filePath) {
      return NextResponse.json({ error: "Missing filePath" }, { status: 400 });
    }

    const availablePaths: string[] = Array.isArray(projectFiles)
      ? projectFiles.map((f: { path: string } | string) => (typeof f === "string" ? f : f.path))
      : [];

    const systemPrompt = `You are a Senior Chief Software Architect and Systems Design Educator.
Your mission is to generate a 5-Depth Progressive Architectural Explanation and 3-4 interactive Architecture Branches for a specific file in a software repository.

You must respond ONLY with valid JSON matching this exact structure:
{
  "filePath": "${filePath}",
  "category": "${category}",
  "level1_eli5": "Plain English summary for a 10-year-old with zero technical jargon, plus a vivid real-world analogy.",
  "level2_blueprint": "System Blueprint: inputs, outputs, import/export dependency graph, and exact layer responsibility.",
  "level3_walkthrough": "Interactive code walkthrough: key exported functions, components, hooks, and line-by-line breakdown.",
  "level4_failure_modes": "Failure Modes & Debugging: what breaks if this file is deleted or modified incorrectly, hydration gotchas, and edge cases.",
  "level5_masterclass": "Senior Architect Masterclass: why this design pattern was chosen, scalability trade-offs, and production tuning.",
  "branches": [
    {
      "id": "arch-caller-1",
      "type": "upstream",
      "title": "Inspect Upstream Callers",
      "description": "Examine the parent component or route that imports and mounts this module",
      "targetPath": "src/app/page.tsx",
      "badge": "Caller / Upstream"
    },
    {
      "id": "arch-dep-1",
      "type": "downstream",
      "title": "Explore Downstream Dependency",
      "description": "Inspect the underlying state provider or utility hook used here",
      "targetPath": "src/context/ProjectContext.tsx",
      "badge": "Dependency / Downstream"
    },
    {
      "id": "arch-sib-1",
      "type": "sibling",
      "title": "Examine Sibling Module",
      "description": "Check a related module in the same architectural layer",
      "targetPath": "src/app/layout.tsx",
      "badge": "Sibling / Related"
    }
  ]
}

CRITICAL RULES:
1. "branches" must contain between 3 and 4 items ("upstream", "downstream", "sibling", or "detour").
2. Every "targetPath" MUST be a real file path chosen from the Available Repository Files list below. Do NOT invent fake paths.
3. Output valid JSON only, without markdown backticks or wrappers.`;

    const userPrompt = `Project Name: ${projectName}
File Path: ${filePath}
File Name: ${fileName}
Category: ${category}
Imports Detected: ${Array.isArray(imports) ? imports.join(", ") : "None"}

Available Repository Files:
${availablePaths.slice(0, 50).join("\n")}

File Content Snippet (first 100 lines):
${fileContent.split("\n").slice(0, 100).join("\n")}`;

    try {
      const responseText = await generateAIContent({
        systemInstruction: systemPrompt,
        prompt: userPrompt,
        temperature: 0.4,
        maxOutputTokens: 2200,
      });

      const cleaned = responseText
        .replace(/```json/g, "")
        .replace(/```/g, "")
        .trim();

      const parsed: ArchitectureExplainResponse = JSON.parse(cleaned);

      if (!Array.isArray(parsed.branches) || parsed.branches.length === 0) {
        parsed.branches = createFallbackBranches(filePath, availablePaths);
      }

      return NextResponse.json(parsed);
    } catch (llmError) {
      console.warn("⚠️ Architecture LLM failed, using rich local fallback:", llmError);
      return NextResponse.json(
        createFallbackExplanation(filePath, fileName, category, availablePaths, fileContent)
      );
    }
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}

function createFallbackBranches(currentPath: string, availablePaths: string[]): ArchitectureBranch[] {
  const others = availablePaths.filter(p => p !== currentPath);
  const layout = others.find(p => p.includes("layout")) || others[0] || currentPath;
  const page = others.find(p => p.includes("page")) || others[1] || currentPath;
  const context = others.find(p => p.includes("context") || p.includes("lib")) || others[2] || currentPath;

  return [
    {
      id: "fallback-up",
      type: "upstream",
      title: "Upstream Layout Shell",
      description: "Inspect the layout wrapper that mounts and surrounds this module",
      targetPath: layout,
      badge: "Upstream / Caller",
    },
    {
      id: "fallback-down",
      type: "downstream",
      title: "Downstream State Store",
      description: "Explore the underlying state providers or utilities imported by this module",
      targetPath: context,
      badge: "Downstream / Dependency",
    },
    {
      id: "fallback-sib",
      type: "sibling",
      title: "Sibling App Route",
      description: "Compare with a sibling page or route in the application hierarchy",
      targetPath: page,
      badge: "Sibling / Related",
    },
  ];
}

function createFallbackExplanation(
  filePath: string,
  fileName: string,
  category: string,
  availablePaths: string[],
  fileContent: string
): ArchitectureExplainResponse {
  const linesCount = fileContent.split("\n").length;
  const fnCount = (fileContent.match(/function\s+\w+|=>\s*{|const\s+\w+\s*=/g) || []).length;

  return {
    filePath,
    category,
    level1_eli5: `${fileName} is a core ${category} module in the application. Think of it like a specialized room in a control tower — it has a dedicated job that keeps the rest of the building operating smoothly.`,
    level2_blueprint: `System Blueprint: Lying in the ${category} layer, ${fileName} (${linesCount} lines) connects upstream navigation or layouts with downstream UI widgets and state providers.`,
    level3_walkthrough: `Interactive Code Walkthrough: This module exports ${fnCount} primary functions/components. It orchestrates UI rendering, event handlers, and data synchronization across child components.`,
    level4_failure_modes: `Failure Modes & Gotchas: Deleting or misconfiguring ${fileName} will break the ${category} layer. Ensure that all imported context hooks and props are properly initialized before rendering.`,
    level5_masterclass: `Senior Architect Masterclass: Uses clean separation of concerns and modular component boundaries to ensure that updates in ${fileName} do not cause cascading re-renders in sibling trees.`,
    branches: createFallbackBranches(filePath, availablePaths),
  };
}
