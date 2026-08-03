import { NextResponse } from "next/server";
import { generateAIContent } from "@/lib/llm";

export interface RoadmapTrackBranch {
  id: string;
  type: "frontend" | "backend" | "devops" | "challenge";
  title: string;
  description: string;
  targetFiles: string[];
  badge: string;
}

export interface RoadmapMilestone {
  id: number;
  title: string;
  subtitle: string;
  level1_eli5: string;
  level2_checklist: string;
  level3_walkthrough: string;
  level4_debugging: string;
  level5_production: string;
  tasks: string[];
  files: string[];
  time: string;
  branches: RoadmapTrackBranch[];
}

export interface RoadmapGenerateResponse {
  projectTitle: string;
  totalHours: string;
  milestones: RoadmapMilestone[];
}

export async function POST(req: Request) {
  try {
    const { projectName, totalFiles = 0, frameworks = [], languages = [], files = [] } = await req.json();

    const filePaths: string[] = Array.isArray(files)
      ? files.map((f: { path: string } | string) => (typeof f === "string" ? f : f.path))
      : [];

    const systemPrompt = `You are a Senior Technical Mentor and Curriculum Architect.
Your mission is to generate a project-tailored 5-Milestone Codebase Mastery Roadmap with 5 progressive explanation depth layers and interactive Specialization Track Branches.

You must respond ONLY with valid JSON matching this exact structure:
{
  "projectTitle": "Project Roadmap Title",
  "totalHours": "4-6 hrs",
  "milestones": [
    {
      "id": 1,
      "title": "Milestone 1: The Core Application Shell",
      "subtitle": "Where the app boots and initializes",
      "level1_eli5": "Plain English summary for a 10-year-old with zero jargon, plus a vivid real-world analogy.",
      "level2_checklist": "Architectural purpose: why we need this phase and which core components/packages are involved.",
      "level3_walkthrough": "Interactive hands-on code walkthrough explaining which files to open and what lines to inspect.",
      "level4_debugging": "Verification & Debugging: How to test this milestone, common gotchas, and what breaks if configured wrong.",
      "level5_production": "Senior Engineer Production Readiness: performance tuning, security considerations, and scalability patterns.",
      "tasks": [
        "Open src/app/layout.tsx and check the providers",
        "Trace the initial theme or state setup"
      ],
      "files": [
        "src/app/layout.tsx"
      ],
      "time": "30 min",
      "branches": [
        {
          "id": "track-ui-1",
          "type": "frontend",
          "title": "Frontend & UI Track",
          "description": "Master the Tailwind styling and layout wrappers",
          "targetFiles": ["src/app/layout.tsx", "src/app/globals.css"],
          "badge": "UI Specialist"
        },
        {
          "id": "track-backend-1",
          "type": "backend",
          "title": "Backend & API Track",
          "description": "Focus on API endpoints and server routes",
          "targetFiles": ["src/app/api/explain/route.ts"],
          "badge": "Backend Specialist"
        },
        {
          "id": "track-devops-1",
          "type": "devops",
          "title": "DevOps & Config Track",
          "description": "Explore environment variables and build scripts",
          "targetFiles": ["package.json"],
          "badge": "DevOps Engineer"
        }
      ]
    }
  ]
}

CRITICAL RULES:
1. You MUST generate exactly 5 milestones (ids 1, 2, 3, 4, 5).
2. Each milestone MUST have between 3 and 4 "branches" (specialization tracks).
3. All "files" and "targetFiles" MUST be real paths selected from the Available Files list provided below. Do NOT invent fake paths.
4. Output valid JSON only, without markdown backticks or wrappers.`;

    const userPrompt = `Project Name: ${projectName || "Codebase"}
Total Files: ${totalFiles}
Frameworks: ${frameworks.join(", ") || "Next.js, React"}
Languages: ${languages.map((l: any) => typeof l === "string" ? l : l.name).join(", ") || "TypeScript"}

Available Files in Repository:
${filePaths.slice(0, 50).join("\n")}`;

    try {
      const responseText = await generateAIContent({
        systemInstruction: systemPrompt,
        prompt: userPrompt,
        temperature: 0.4,
        maxOutputTokens: 2500,
      });

      const cleaned = responseText
        .replace(/```json/g, "")
        .replace(/```/g, "")
        .trim();

      const parsed: RoadmapGenerateResponse = JSON.parse(cleaned);

      // Validate milestones structure
      if (!Array.isArray(parsed.milestones) || parsed.milestones.length === 0) {
        parsed.milestones = createFallbackMilestones(projectName, filePaths, frameworks);
      }

      return NextResponse.json(parsed);
    } catch (llmError) {
      console.warn("⚠️ Roadmap LLM failed, using rich local project-aware generator:", llmError);
      const fallback = {
        projectTitle: `${projectName || "Project"} Mastery Roadmap`,
        totalHours: totalFiles > 100 ? "6–8 hrs" : "3–5 hrs",
        milestones: createFallbackMilestones(projectName, filePaths, frameworks),
      };
      return NextResponse.json(fallback);
    }
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}

function createFallbackMilestones(
  projectName: string,
  filePaths: string[],
  frameworks: string[]
): RoadmapMilestone[] {
  const fw = frameworks[0] || "Next.js";
  const name = projectName || "this codebase";

  const entryFiles = filePaths.filter(p => p.includes("layout") || p.includes("page") || p === "package.json").slice(0, 3);
  const apiFiles = filePaths.filter(p => p.includes("/api/") || p.includes("route")).slice(0, 3);
  const uiFiles = filePaths.filter(p => p.includes("component") || p.includes("ui") || p.includes("dashboard")).slice(0, 3);
  const stateFiles = filePaths.filter(p => p.includes("context") || p.includes("store") || p.includes("lib")).slice(0, 3);

  const createBranches = (milestoneId: number): RoadmapTrackBranch[] => [
    {
      id: `m${milestoneId}-frontend`,
      type: "frontend",
      title: "Frontend & UI Track",
      description: "Focus on UI components, styling, and visual layouts",
      targetFiles: uiFiles.length > 0 ? uiFiles : filePaths.slice(0, 2),
      badge: "UI Specialist",
    },
    {
      id: `m${milestoneId}-backend`,
      type: "backend",
      title: "Backend & API Track",
      description: "Inspect API routes, data validation, and backend logic",
      targetFiles: apiFiles.length > 0 ? apiFiles : filePaths.slice(0, 2),
      badge: "Backend Specialist",
    },
    {
      id: `m${milestoneId}-devops`,
      type: "devops",
      title: "Architecture & Store Track",
      description: "Explore state management, context providers, and core libs",
      targetFiles: stateFiles.length > 0 ? stateFiles : filePaths.slice(0, 2),
      badge: "Architect",
    },
  ];

  return [
    {
      id: 1,
      title: "1. The Entry Point & Shell",
      subtitle: "Where everything begins and mounts",
      level1_eli5: `${name} starts at the root layout and main entry files. Think of this like the front door and lobby of a building — everyone walks through here before reaching their specific room.`,
      level2_checklist: `Architectural Purpose: Initializes the ${fw} runtime, loads global CSS, and sets up essential providers (theme, project state, toast alerts).`,
      level3_walkthrough: `Open the root layout file and inspect how {children} is wrapped inside the providers so that all pages have access to global state.`,
      level4_debugging: `If providers are nested in the wrong order or if SSR hydration mismatches occur in the root layout, the entire application will crash or display a blank screen.`,
      level5_production: `Ensure that client-side providers are cleanly isolated so server components can render efficiently without unnecessary client bundle bloat.`,
      tasks: ["Inspect the main layout provider hierarchy", "Check global style imports in globals.css"],
      files: entryFiles.length > 0 ? entryFiles : filePaths.slice(0, 2),
      time: "25 min",
      branches: createBranches(1),
    },
    {
      id: 2,
      title: "2. Core UI & Dashboard Pages",
      subtitle: "The primary user-facing screens",
      level1_eli5: `These files render what the user actually sees on their screen — buttons, panels, code editors, and cards. Like the furniture and decor in a house.`,
      level2_checklist: `Architectural Purpose: Houses page-level routing and interactive UI widgets using responsive Tailwind layouts and Framer Motion transitions.`,
      level3_walkthrough: `Open the main dashboard page and observe how it splits into the file explorer on the left, code viewer in the center, and analysis panel on the right.`,
      level4_debugging: `Verify that responsive layouts don't overflow on smaller screens and that interactive buttons always have clear feedback states.`,
      level5_production: `Optimize large lists (like file trees) and heavy components (like syntax highlighting) to maintain 60 FPS scrolling and rendering.`,
      tasks: ["Trace the layout split between sidebar and main panel", "Test interactive hover states on cards"],
      files: uiFiles.length > 0 ? uiFiles : filePaths.slice(0, 2),
      time: "45 min",
      branches: createBranches(2),
    },
    {
      id: 3,
      title: "3. Backend API & AI Routes",
      subtitle: "Server-side intelligence and data endpoints",
      level1_eli5: `These files live in the server kitchen. When the user asks a question or requests an explanation, these endpoints process the request and talk to AI providers.`,
      level2_checklist: `Architectural Purpose: Isolates API keys and LLM communication safely on the server using Next.js API routes (/api/*).`,
      level3_walkthrough: `Inspect how request bodies are validated and how system prompts are formatted before calling the LLM provider.`,
      level4_debugging: `Check for API timeouts or missing environment variables (like API keys) that could cause 500 server errors.`,
      level5_production: `Implement rate limiting, token budget trimming, and fallback generators so routes remain resilient under load.`,
      tasks: ["Inspect an API route schema", "Trace how prompts are constructed"],
      files: apiFiles.length > 0 ? apiFiles : filePaths.slice(0, 2),
      time: "50 min",
      branches: createBranches(3),
    },
    {
      id: 4,
      title: "4. State Management & Contexts",
      subtitle: "How data flows across components",
      level1_eli5: `This is the shared whiteboard of the app. Instead of passing notes between every single person, anyone can look at the whiteboard to see the active project or selected file.`,
      level2_checklist: `Architectural Purpose: Uses React Context / custom hooks to share project files, analysis results, and active UI selections without prop drilling.`,
      level3_walkthrough: `Open the project context and trace how files are loaded, parsed into a tree structure, and stored in state.`,
      level4_debugging: `Avoid infinite re-render loops by memoizing callback functions and context values properly.`,
      level5_production: `Keep global context lean and split unrelated state into separate contexts if component re-renders become a bottleneck.`,
      tasks: ["Find where project files are stored in context", "Trace how selecting a file updates the active view"],
      files: stateFiles.length > 0 ? stateFiles : filePaths.slice(0, 2),
      time: "40 min",
      branches: createBranches(4),
    },
    {
      id: 5,
      title: "5. Full Codebase Mastery",
      subtitle: "Connecting all architectural layers",
      level1_eli5: `You now understand the entire journey of data — from when a user clicks a button, to how state updates, to how the server responds. You are ready to build!`,
      level2_checklist: `Architectural Purpose: Synthesizes UI, server APIs, state stores, and styling tokens into a cohesive, maintainable product.`,
      level3_walkthrough: `Review any remaining utility modules or helper functions and test making a small modification to see it live.`,
      level4_debugging: `Run TypeScript compiler checks (tsc --noEmit) to ensure that your modifications maintain 100% type safety.`,
      level5_production: `You can now confidently refactor components, add new features, or optimize production performance independently.`,
      tasks: ["Run a type check across the project", "Add or customize a feature in your preferred branch"],
      files: filePaths.slice(0, 3),
      time: "1 hr",
      branches: createBranches(5),
    },
  ];
}
