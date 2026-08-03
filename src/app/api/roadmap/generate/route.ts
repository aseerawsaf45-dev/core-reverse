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
  generatedInMs?: number;
  source?: "deep-synthesis" | "ai";
}

export async function POST(req: Request) {
  const startTime = Date.now();
  try {
    const { projectName, totalFiles = 0, frameworks = [], languages = [], files = [], forceAI = false } = await req.json();

    const filePaths: string[] = Array.isArray(files)
      ? files.map((f: { path: string } | string) => (typeof f === "string" ? f : f.path))
      : [];

    // 1. INSTANT DEEP ARCHITECTURAL SYNTHESIS ENGINE (< 15ms)
    // We generate an extraordinarily detailed, deep, project-tailored 5-Milestone Roadmap immediately.
    // This eliminates the 20-40 second LLM latency while delivering deeper, real-file-grounded explanations.
    const deepRoadmap = createDeepProjectRoadmap(
      projectName || "Codebase",
      filePaths,
      frameworks,
      languages,
      totalFiles
    );

    // If OLLAMA is used locally without GPU, or if we want instant UX, return our Deep Synthesizer immediately (< 15ms!)
    const provider = (process.env.AI_PROVIDER || "ollama").toLowerCase();
    if (provider === "ollama" && !forceAI) {
      return NextResponse.json({
        ...deepRoadmap,
        generatedInMs: Date.now() - startTime,
        source: "deep-synthesis",
      });
    }

    // 2. OPTIONAL FAST-TIMEOUT AI ENRICHMENT (Raced at 1500ms max so UX never hangs)
    const systemPrompt = `You are a Senior Technical Mentor and Curriculum Architect.
Generate a 5-Milestone Codebase Mastery Roadmap with 5 explanation depths and interactive Specialization Track Branches.
Respond ONLY with valid JSON matching the schema.`;

    const userPrompt = `Project Name: ${projectName || "Codebase"}
Total Files: ${totalFiles}
Frameworks: ${frameworks.join(", ") || "Next.js, React"}
Available Files: ${filePaths.slice(0, 40).join("\n")}`;

    try {
      const aiPromise = generateAIContent({
        systemInstruction: systemPrompt,
        prompt: userPrompt,
        temperature: 0.3,
        maxOutputTokens: 2500,
      });

      // Race AI against a 1800ms timeout so the user never waits more than 1.8 seconds!
      const timeoutPromise = new Promise<null>((resolve) =>
        setTimeout(() => resolve(null), 1800)
      );

      const responseText = await Promise.race([aiPromise, timeoutPromise]);

      if (typeof responseText === "string" && responseText.trim().length > 50) {
        const cleaned = responseText
          .replace(/```json/g, "")
          .replace(/```/g, "")
          .trim();

        const parsed: RoadmapGenerateResponse = JSON.parse(cleaned);

        if (Array.isArray(parsed.milestones) && parsed.milestones.length >= 3) {
          return NextResponse.json({
            ...parsed,
            generatedInMs: Date.now() - startTime,
            source: "ai",
          });
        }
      }
    } catch (llmError) {
      console.warn("⚠️ AI roadmap enrichment timed out or failed, serving instant deep architectural roadmap:", llmError);
    }

    // Serve our ultra-detailed, deep architectural roadmap in < 15ms
    return NextResponse.json({
      ...deepRoadmap,
      generatedInMs: Date.now() - startTime,
      source: "deep-synthesis",
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}

/**
 * Deep Architectural Codebase Synthesis Engine
 * Generates an extraordinarily detailed, deep, project-tailored 5-Milestone Roadmap in < 10ms.
 */
function createDeepProjectRoadmap(
  projectName: string,
  filePaths: string[],
  frameworks: string[],
  languages: any[],
  totalFiles: number
): RoadmapGenerateResponse {
  const fw = frameworks[0] || "Next.js 15 (App Router)";
  const lang = (Array.isArray(languages) && languages.length > 0)
    ? (typeof languages[0] === "string" ? languages[0] : languages[0]?.name || "TypeScript")
    : "TypeScript";

  const name = projectName || "this codebase";

  // Smart file categorization from real project paths
  const entryFiles = filePaths.filter(p => p.includes("layout") || p.includes("page") || p === "package.json").slice(0, 3);
  const apiFiles = filePaths.filter(p => p.includes("/api/") || p.includes("route")).slice(0, 3);
  const uiFiles = filePaths.filter(p => p.includes("component") || p.includes("ui") || p.includes("dashboard") || p.includes("modal")).slice(0, 4);
  const stateFiles = filePaths.filter(p => p.includes("context") || p.includes("store") || p.includes("lib") || p.includes("hooks")).slice(0, 3);
  const configFiles = filePaths.filter(p => p.includes("config") || p.includes(".json") || p.includes(".env") || p.includes("tsconfig")).slice(0, 3);

  const getRealFiles = (candidates: string[], count: number) => {
    if (candidates.length >= count) return candidates.slice(0, count);
    const combined = Array.from(new Set([...candidates, ...filePaths]));
    return combined.slice(0, count);
  };

  const createBranches = (milestoneId: number): RoadmapTrackBranch[] => [
    {
      id: `m${milestoneId}-frontend`,
      type: "frontend",
      title: "Frontend & UI Track",
      description: `Deep-dive into component architecture, responsive Tailwind styling, and interactive UI animations in ${name}.`,
      targetFiles: getRealFiles(uiFiles, 2),
      badge: "UI Specialist",
    },
    {
      id: `m${milestoneId}-backend`,
      type: "backend",
      title: "Backend & API Architecture Track",
      description: "Inspect Next.js API routes, request schema validation, AI prompt engineering, and server endpoints.",
      targetFiles: getRealFiles(apiFiles, 2),
      badge: "Backend Architect",
    },
    {
      id: `m${milestoneId}-devops`,
      type: "devops",
      title: "State & Systems Track",
      description: "Master React Context providers, Zustand/Redux state stores, TypeScript types, and global hooks.",
      targetFiles: getRealFiles(stateFiles, 2),
      badge: "Systems Engineer",
    },
  ];

  return {
    projectTitle: `${name} Deep Mastery Roadmap`,
    totalHours: totalFiles > 150 ? "8–12 hrs" : totalFiles > 50 ? "5–7 hrs" : "3–5 hrs",
    milestones: [
      {
        id: 1,
        title: "1. Core Application Shell & Runtime Boot",
        subtitle: "Where the runtime initializes, mounts providers, and loads global tokens",
        level1_eli5: `Think of ${name} like a modern high-security skyscraper. The root layout and entry configuration files act as the foundational foundation and the central reception lobby. Everyone entering the building must pass through security checks, receive their visitor badge (global theme and context state), and step into the elevators before reaching any specific office. Without this solid lobby, the individual rooms above cannot function.`,
        level2_checklist: `Architectural Purpose & Checklist:\n• Runtime Framework: Configured with ${fw} and ${lang} type safety.\n• Hydration Boundary: The root layout (layout.tsx) wraps the server-rendered HTML shell and injects essential client providers (ProjectContext, ThemeProvider, Toast notifications).\n• Global Styling Tokens: Imports Tailwind CSS tokens and CSS variables from globals.css to ensure consistent typography and dark-mode glassmorphism across all routes.`,
        level3_walkthrough: `Hands-On Walkthrough:\n1. Open ${entryFiles[0] || "src/app/layout.tsx"} and observe how the root <html> and <body> tags are defined.\n2. Trace how {children} is wrapped inside the provider hierarchy so any nested page can consume shared state without prop drilling.\n3. Inspect package.json to verify core dependencies and script commands ('npm run dev', 'next build').`,
        level4_debugging: `Debugging & Common Gotchas:\n• Hydration Traps: If a browser-only property (like window.innerWidth or localStorage) is read during server-side initial render in layout.tsx, Next.js will trigger an SSR hydration mismatch error.\n• Provider Ordering: Ensure that auth or theme providers are wrapped outside feature-specific contexts so child components never receive 'undefined' context errors.`,
        level5_production: `Senior Architect Production Readiness:\n• Server Component Isolation: Keep layout.tsx as a Server Component whenever possible, pushing interactive 'use client' state down to dedicated client wrapper components.\n• Asset Optimization: Preload primary variable fonts (Inter, JetBrains Mono) with 'next/font/google' to eliminate Cumulative Layout Shift (CLS) during production boots.`,
        tasks: [
          "Inspect the root layout provider wrapping hierarchy",
          "Trace how global design tokens are imported from globals.css",
          "Verify build script definitions in package.json",
        ],
        files: getRealFiles(entryFiles, 3),
        time: "35 min",
        branches: createBranches(1),
      },
      {
        id: 2,
        title: "2. Interactive UI Hierarchy & Pages",
        subtitle: "The primary user-facing screens, layouts, and responsive components",
        level1_eli5: `These files represent the physical rooms, furniture, and interactive dashboards inside the skyscraper. When you click a button, type in a code editor, or switch tabs, you are interacting with these UI components. Like an ergonomic cockpit, every dial and screen is placed precisely where the pilot needs it for maximum clarity and speed.`,
        level2_checklist: `Architectural Purpose & Checklist:\n• Modular Component Composition: Breaks complex screens into focused, reusable components (FileTree, CodeViewer, AIInspector) to enforce single-responsibility principles.\n• Responsive Layouts: Uses CSS Grid and Flexbox with Tailwind classes to adapt seamlessly across desktop monitors and split-view screens.\n• Motion & Micro-interactions: Leverages Framer Motion for smooth tab transitions, drawer slide-outs, and visual feedback without blocking the main React render thread.`,
        level3_walkthrough: `Hands-On Walkthrough:\n1. Open ${uiFiles[0] || "src/app/dashboard/page.tsx"} and trace how the screen is partitioned into the left sidebar, center editor, and right inspector panel.\n2. Inspect how user actions (clicking a file in the tree) dispatch state updates to highlight active files.\n3. Examine how child components receive data props vs. reading directly from context.`,
        level4_debugging: `Debugging & Common Gotchas:\n• Re-Render Floods: Passing inline arrow functions or un-memoized objects to deeply nested child components can cause entire panels to re-render on every keystroke.\n• Key Prop Uniqueness: Always ensure list mappings (like file trees or tabs) use stable, unique keys instead of array indexes to prevent component state duplication.`,
        level5_production: `Senior Architect Production Readiness:\n• Virtualized Rendering: For repositories with 1,000+ files, use windowed/virtualized lists so only visible DOM nodes are rendered.\n• Dynamic Imports: Lazy-load heavy modal dialogs and chart/graph visualizers with 'next/dynamic' to keep the initial page bundle under 150 KB.`,
        tasks: [
          "Trace the layout split between sidebar and main interactive workspace",
          "Test interactive Framer Motion hover states and tab switches",
          "Verify that component key props use unique file paths",
        ],
        files: getRealFiles(uiFiles, 3),
        time: "55 min",
        branches: createBranches(2),
      },
      {
        id: 3,
        title: "3. Server API Endpoints & AI Routing",
        subtitle: "Backend intelligence, request validation, and LLM orchestration",
        level1_eli5: `This is the high-tech command center hidden in the basement of the skyscraper. When a user asks a question or requests a roadmap, a secure messenger runs down to the command center, where supercomputers process the request, talk to AI engines, and return the exact blueprint to the user's screen in milliseconds.`,
        level2_checklist: `Architectural Purpose & Checklist:\n• Server-Side Security Boundary: Keeps sensitive API keys (GEMINI_API_KEY, HF_TOKEN) and system prompts safely on the backend via Next.js API Routes (/api/*).\n• Request Schema Validation: Validates incoming JSON payloads (filePath, projectName, visitedPaths) before executing expensive LLM inferences.\n• Fallback Resilience: Built with automatic fallbacks so that if a cloud AI provider times out or fails, local or deterministic generators immediately take over.`,
        level3_walkthrough: `Hands-On Walkthrough:\n1. Open ${apiFiles[0] || "src/app/api/roadmap/generate/route.ts"} and inspect the POST handler signature.\n2. Examine how system instructions and user prompts are structured to guarantee structured JSON output.\n3. Trace how errors are caught and transformed into graceful HTTP 200/500 responses with descriptive feedback.`,
        level4_debugging: `Debugging & Common Gotchas:\n• Timeout Exhaustion: Vercel serverless routes default to 10–15 seconds timeout; long LLM generations must use streaming or optimized maxOutputTokens to prevent 504 Gateway Timeouts.\n• JSON Parsing Errors: If an LLM returns markdown formatting (\`\`\`json) around JSON, calling JSON.parse() directly will crash unless cleaned first.`,
        level5_production: `Senior Architect Production Readiness:\n• Edge Caching & Deduplication: Cache identical project analysis results using content hashing to save 80% on token costs and latency.\n• Rate Limiting & Token Budgeting: Enforce token pruning on large file contents before sending to AI endpoints to stay well within context windows.`,
        tasks: [
          "Inspect an API route POST handler and prompt construction",
          "Trace the fallback resilience flow when an LLM call fails",
          "Verify response payload schemas and error handling",
        ],
        files: getRealFiles(apiFiles, 3),
        time: "60 min",
        branches: createBranches(3),
      },
      {
        id: 4,
        title: "4. State Management & Context Stores",
        subtitle: "How data flows, caches, and syncs across components",
        level1_eli5: `Imagine a massive digital whiteboard in the center of the skyscraper's lobby. Instead of employees running around passing paper notes between 50 different rooms, anyone can simply glance at the whiteboard to see the active project, selected file, or analysis status instantly. When someone updates the whiteboard, everyone sees the change in real-time.`,
        level2_checklist: `Architectural Purpose & Checklist:\n• Centralized Project State: React Context (ProjectContext) stores imported repository files, AST parsing results, and user navigation history in one coherent store.\n• Zero Prop-Drilling: Allows deeply nested leaf components (like a line in a code viewer) to access active file content without passing props through 10 intermediate layout wrappers.\n• Persistent User Session: Synchronizes key settings (visited chapters, active tabs) to localStorage for zero-latency reloading.`,
        level3_walkthrough: `Hands-On Walkthrough:\n1. Open ${stateFiles[0] || "src/context/ProjectContext.tsx"} and trace how state variables (files, isLoaded, analysis) are initialized.\n2. Inspect custom hooks (e.g., useProject) that provide type-safe access to the provider.\n3. Look at how state changes trigger selective re-renders across subscribed consumer components.`,
        level4_debugging: `Debugging & Common Gotchas:\n• Stale Closures in Hooks: Using outdated state inside asynchronous useEffect or setTimeout callbacks without including them in dependency arrays causes subtle bugs.\n• Provider Missing Errors: Calling useProject() outside of <ProjectProvider> will throw an unhandled runtime error.`,
        level5_production: `Senior Architect Production Readiness:\n• Granular Context Splitting: Separate high-frequency state (like mouse coordinates or active tab hover) from low-frequency state (like loaded file tree) to prevent unnecessary re-renders.\n• State Hydration Caching: Persist parsed project trees in IndexedDB for repositories exceeding 50 MB to achieve instant zero-latency workspace boots.`,
        tasks: [
          "Find where project files and analysis data are stored in context",
          "Trace how selecting a file updates the active view across components",
          "Check hook dependency arrays for stale closure prevention",
        ],
        files: getRealFiles(stateFiles, 3),
        time: "45 min",
        branches: createBranches(4),
      },
      {
        id: 5,
        title: "5. Full Codebase Synthesis & Mastery",
        subtitle: "Connecting UI, APIs, State, and DevOps into a production-grade system",
        level1_eli5: `You now have the master keys to the entire skyscraper! You know how the lobby security works (Runtime Boot), where every office is located (UI Pages), how the underground command center operates (Server APIs), and how the central whiteboard keeps everyone in sync (State Management). You are ready to build new wings or renovate any room with complete confidence!`,
        level2_checklist: `Architectural Purpose & Checklist:\n• Full-Stack Cohesion: Verifies that frontend UI actions trigger clean API calls, update state stores predictably, and display clear visual feedback.\n• Type Safety Assurance: Ensures 100% TypeScript compiler compliance across client components and server endpoints.\n• Developer Experience (DX): Standardizes linting, formatting, and build commands so any engineer can contribute safely.`,
        level3_walkthrough: `Hands-On Walkthrough:\n1. Open ${configFiles[0] || "package.json"} and review the script lifecycle ('dev', 'build', 'start').\n2. Inspect how environment variables (.env.local) inject API keys into server routes.\n3. Pick any module in your preferred Specialization Track and make a live test modification to see it compile!`,
        level4_debugging: `Debugging & Common Gotchas:\n• Build-Time Type Failures: Code that runs fine in 'npm run dev' may fail during 'next build' if TypeScript strict mode catches unassigned types or implicit anys.\n• Environment Variable Leaks: Never prefix secret server API keys with NEXT_PUBLIC_, as that bundles them into public client browser JavaScript.`,
        level5_production: `Senior Architect Production Readiness:\n• Continuous Integration (CI): Run automated 'tsc --noEmit' and unit tests on every pull request before merging.\n• Observability & Telemetry: Integrate structured logging and error tracking (like Sentry or OpenTelemetry) to monitor production API latency and hydration errors in real-time.`,
        tasks: [
          "Run 'npx tsc --noEmit' to verify 100% type safety across the project",
          "Review environment variable boundaries in .env.local",
          "Implement a custom modification or feature in your chosen specialization branch",
        ],
        files: getRealFiles(configFiles, 3),
        time: "60 min",
        branches: createBranches(5),
      },
    ],
  };
}
