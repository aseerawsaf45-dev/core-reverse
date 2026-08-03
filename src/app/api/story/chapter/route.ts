import { NextResponse } from "next/server";
import { generateAIContent } from "@/lib/llm";

export interface StoryBranch {
  id: string;
  type: "upstream" | "downstream" | "sibling" | "concept";
  targetPath: string;
  title: string;
  description: string;
  badge: string;
}

export interface StoryChapterResponse {
  title: string;
  subtitle: string;
  level1_eli5: string;
  level2_flow: string;
  level3_walkthrough: string;
  level4_impact: string;
  level5_architect: string;
  branches: StoryBranch[];
}

export async function POST(req: Request) {
  try {
    const { filePath, fileName, fileContent, projectName, projectFiles, visitedPaths = [] } = await req.json();

    if (!fileContent || !filePath) {
      return NextResponse.json({ error: "filePath and fileContent are required" }, { status: 400 });
    }

    const availableFiles: string[] = Array.isArray(projectFiles)
      ? projectFiles.map((f: { path: string }) => f.path)
      : [];

    const truncatedContent = fileContent.slice(0, 8000);

    const systemPrompt = `You are a Master Software Architect and Cinematic Storyteller ("The Code Game Master").
Your mission is to explain a software codebase to a junior developer or non-technical stakeholder through an interactive, 5-level progressive disclosure story with Choose-Your-Own-Adventure code branches.

You must respond ONLY with valid JSON matching this exact structure:
{
  "title": "A captivating chapter title (e.g., 'Root Layout: The Castle Walls')",
  "subtitle": "Human-readable role (e.g., 'The persistent visual shell of the app')",
  "level1_eli5": "Plain English summary for a 10-year-old with zero jargon, plus a vivid real-world analogy (like a restaurant, museum, engine, etc.).",
  "level2_flow": "Data flow explanation: What inputs/props it takes, what outputs it produces, and who talks to it.",
  "level3_walkthrough": "Line-by-line or function-by-function highlighted walkthrough explaining the most important code blocks.",
  "level4_impact": "What breaks if this file is deleted or crashes? What are the edge cases or hidden traps?",
  "level5_architect": "Architectural Masterclass: Why did the author choose this pattern? What are the scalability trade-offs and pro tips?",
  "branches": [
    {
      "id": "branch-1",
      "type": "upstream",
      "targetPath": "src/app/layout.tsx",
      "title": "Explore the Castle Walls",
      "description": "See how the Root Layout mounts and wraps this screen",
      "badge": "Caller / Parent"
    },
    {
      "id": "branch-2",
      "type": "downstream",
      "targetPath": "src/lib/llm.ts",
      "title": "Dive into the AI Engine",
      "description": "Inspect how this page sends prompts to the LLM backend",
      "badge": "Dependency"
    },
    {
      "id": "branch-3",
      "type": "sibling",
      "targetPath": "src/app/api/explain/route.ts",
      "title": "Compare with the Backend Router",
      "description": "See the server-side API handler that powers this page",
      "badge": "Sibling API"
    }
  ]
}

CRITICAL RULES:
1. "branches" MUST contain between 3 and 4 choices.
2. "targetPath" in each branch MUST be an actual file path selected from the Available Files list provided below. Do NOT invent fake paths.
3. Keep the tone engaging, mentoring, and crystal clear.
4. Output valid JSON only, without markdown backticks or wrappers.`;

    const userPrompt = `Project Name: ${projectName || "Codebase"}
Current File: ${filePath}
Visited Paths: ${visitedPaths.join(", ") || "None"}
Available Files in Project:
${availableFiles.slice(0, 40).join("\n")}

File Content:
${truncatedContent}`;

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

      const parsed: StoryChapterResponse = JSON.parse(cleaned);

      // Validate branches targeting existing files
      if (!Array.isArray(parsed.branches) || parsed.branches.length === 0) {
        parsed.branches = createFallbackBranches(filePath, availableFiles);
      }

      return NextResponse.json(parsed);
    } catch (llmError) {
      console.warn("⚠️ Story Chapter LLM failed, using rich local story generator:", llmError);
      const fallback = generateRichFallbackChapter(filePath, fileContent, availableFiles);
      return NextResponse.json(fallback);
    }
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}

function createFallbackBranches(currentPath: string, availableFiles: string[]): StoryBranch[] {
  const others = availableFiles.filter(p => p !== currentPath);
  const branches: StoryBranch[] = [];

  const parent = others.find(p => p.includes("layout") || p.includes("page"));
  if (parent) {
    branches.push({
      id: "fallback-up",
      type: "upstream",
      targetPath: parent,
      title: `Visit ${parent.split("/").pop()}`,
      description: "See the upstream screen or container that connects to this file",
      badge: "Caller / Parent",
    });
  }

  const dep = others.find(p => p.includes("lib") || p.includes("context") || p.includes("util") || p.includes("api"));
  if (dep) {
    branches.push({
      id: "fallback-down",
      type: "downstream",
      targetPath: dep,
      title: `Dive into ${dep.split("/").pop()}`,
      description: "Explore the underlying utility, state store, or API route",
      badge: "Dependency",
    });
  }

  const sib = others.find(p => !branches.some(b => b.targetPath === p));
  if (sib) {
    branches.push({
      id: "fallback-sib",
      type: "sibling",
      targetPath: sib,
      title: `Explore ${sib.split("/").pop()}`,
      description: "Continue exploring related modules across the codebase",
      badge: "Related Module",
    });
  }

  return branches;
}

function generateRichFallbackChapter(
  filePath: string,
  content: string,
  availableFiles: string[]
): StoryChapterResponse {
  const name = filePath.split("/").pop() || filePath;
  const lines = content.split("\n").length;
  const isComponent = filePath.includes("component") || filePath.includes("ui") || filePath.endsWith(".tsx");
  const isApi = filePath.includes("api") || filePath.includes("route");
  const isContext = filePath.includes("context") || filePath.includes("store");

  return {
    title: `${name}: The Essential Chapter`,
    subtitle: isComponent
      ? "User Interface Component"
      : isApi
      ? "Server-Side Backend Route"
      : isContext
      ? "Global State Store"
      : "Core Application Module",
    level1_eli5: `This file (${name}) is responsible for handling its piece of the application puzzle. Think of it like a specialized department in a company — it focuses on one job so the rest of the app doesn't get cluttered.`,
    level2_flow: `It receives inputs through imports and props, processes data across its ${lines} lines of code, and exports functions or components for other files to use.`,
    level3_walkthrough: `Looking at the code: it imports necessary utilities at the top, declares its main logic block in the middle, and exports its public API at the bottom.`,
    level4_impact: `If you delete or break this file, any screen or API depending on '${name}' will immediately fail to compile or throw a runtime error.`,
    level5_architect: `By keeping this logic isolated in '${filePath}', the codebase remains modular, testable, and easy to maintain as the project scales.`,
    branches: createFallbackBranches(filePath, availableFiles),
  };
}
