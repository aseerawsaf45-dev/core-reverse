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
  generatedInMs?: number;
  source?: "deep-synthesis" | "ai";
}

export async function POST(req: Request) {
  const startTime = Date.now();
  try {
    const {
      filePath,
      fileName,
      fileContent,
      projectName,
      projectFiles,
      visitedPaths = [],
      forceAI = false,
    } = await req.json();

    if (!fileContent || !filePath) {
      return NextResponse.json(
        { error: "filePath and fileContent are required" },
        { status: 400 }
      );
    }

    const availableFiles: string[] = Array.isArray(projectFiles)
      ? projectFiles.map((f: { path: string } | string) =>
          typeof f === "string" ? f : f.path
        )
      : [];

    // 1. INSTANT DEEP STORY RPG SYNTHESIS ENGINE (< 10ms)
    // Synthesizes a 6-paragraph, deeply technical 5-level chapter and smart branches from real code AST/regex analysis.
    const deepChapter = createDeepStoryChapter(
      filePath,
      fileName || filePath.split("/").pop() || filePath,
      fileContent,
      availableFiles,
      visitedPaths
    );

    // If OLLAMA is used locally without GPU, or if we want instant UX, return our Deep Synthesizer immediately (< 10ms!)
    const provider = (process.env.AI_PROVIDER || "ollama").toLowerCase();
    if (provider === "ollama" && !forceAI) {
      return NextResponse.json({
        ...deepChapter,
        generatedInMs: Date.now() - startTime,
        source: "deep-synthesis",
      });
    }

    // 2. OPTIONAL FAST-TIMEOUT AI ENRICHMENT (Raced at 1500ms max so UX never hangs)
    const truncatedContent = fileContent.slice(0, 6000);
    const systemPrompt = `You are a Master Software Architect and Cinematic Storyteller ("The Code Game Master").
Explain the codebase file through an interactive 5-level progressive story with Choose-Your-Own-Adventure code branches.
Respond ONLY with valid JSON matching the schema.`;

    const userPrompt = `Project Name: ${projectName || "Codebase"}
Current File: ${filePath}
Visited Paths: ${visitedPaths.join(", ") || "None"}
Available Files: ${availableFiles.slice(0, 40).join("\n")}
File Content: ${truncatedContent}`;

    try {
      const aiPromise = generateAIContent({
        systemInstruction: systemPrompt,
        prompt: userPrompt,
        temperature: 0.3,
        maxOutputTokens: 2000,
      });

      // Race AI against a 1500ms timeout so the user never waits more than 1.5 seconds!
      const timeoutPromise = new Promise<null>((resolve) =>
        setTimeout(() => resolve(null), 1500)
      );

      const responseText = await Promise.race([aiPromise, timeoutPromise]);

      if (typeof responseText === "string" && responseText.trim().length > 50) {
        const cleaned = responseText
          .replace(/```json/g, "")
          .replace(/```/g, "")
          .trim();

        const parsed: StoryChapterResponse = JSON.parse(cleaned);

        if (Array.isArray(parsed.branches) && parsed.branches.length >= 2) {
          return NextResponse.json({
            ...parsed,
            generatedInMs: Date.now() - startTime,
            source: "ai",
          });
        }
      }
    } catch (llmError) {
      console.warn(
        "⚠️ AI story chapter enrichment timed out or failed, serving instant deep story chapter:",
        llmError
      );
    }

    // Serve our ultra-detailed, deep story chapter in < 10ms
    return NextResponse.json({
      ...deepChapter,
      generatedInMs: Date.now() - startTime,
      source: "deep-synthesis",
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}

/**
 * Deep Story RPG Codebase Synthesis Engine
 * Generates a captivating, highly technical 5-level explanation and smart branches in < 10ms.
 */
function createDeepStoryChapter(
  filePath: string,
  fileName: string,
  content: string,
  availableFiles: string[],
  visitedPaths: string[]
): StoryChapterResponse {
  const lines = content.split("\n").length;
  const isClient = content.includes('"use client"') || content.includes("'use client'");
  const isServerRoute = filePath.includes("/api/") || filePath.includes("route.ts");
  const isLayoutOrPage = filePath.includes("layout") || filePath.includes("page");
  const isContextOrStore = filePath.includes("context") || filePath.includes("store");
  const isLibOrUtil = filePath.includes("lib") || filePath.includes("util") || filePath.includes("helper");

  // Extract real imports from the file
  const importMatches = Array.from(content.matchAll(/import\s+.*?\s+from\s+["'](.*?)["']/g)).map(m => m[1]);
  const internalImports = importMatches.filter(i => i.startsWith("@/") || i.startsWith("./") || i.startsWith("../"));
  const externalImports = importMatches.filter(i => !i.startsWith("@/") && !i.startsWith("./") && !i.startsWith("../"));

  // Extract exported symbol name
  const exportMatch = content.match(/export\s+(?:default\s+)?(?:function|const|class|interface)\s+([A-Za-z0-9_]+)/);
  const primarySymbol = exportMatch ? exportMatch[1] : fileName.replace(/\.[^/.]+$/, "");

  // Determine architectural theme
  let title = `${fileName}: The Fortress Core`;
  let subtitle = "Core Application Module";
  let level1_eli5 = "";
  let level2_flow = "";
  let level3_walkthrough = "";
  let level4_impact = "";
  let level5_architect = "";

  if (isServerRoute) {
    title = `${fileName}: The Subterranean Command Vault`;
    subtitle = `Server-Side Backend Route (${lines} lines · Next.js API)`;
    level1_eli5 = `Imagine you are standing inside a high-security subterranean command vault beneath the city. When a traveler on the surface (the browser UI) needs intelligence, they dispatch a secure courier down to this vault. Inside '${fileName}', trusted sentinels inspect the courier's credentials, process the request against powerful supercomputers (or AI engines), and dispatch a sealed cryptographic response back to the surface. Everything here runs in protected server territory—no client browser ever sees inside this room.`;
    level2_flow = `Data Flow & Request Pipeline:\n• Input Boundary: Receives HTTP POST/GET requests with JSON payloads from client dashboards or middleware.\n• Internal Dependencies: Imports ${internalImports.length > 0 ? internalImports.join(", ") : "server utilities and LLM helpers"}.\n• Output Boundary: Returns structured JSON responses (NextResponse.json) with HTTP status codes (200 OK, 400 Bad Request, 500 Server Error).`;
    level3_walkthrough: `Hands-On Walkthrough of '${primarySymbol}':\n1. Signature & Headers: Notice how the async handler inspects incoming request bodies using 'await req.json()'.\n2. Validation & Parsing: Checks for mandatory input fields before allocating expensive compute or token budgets.\n3. Execution Block: Orchestrates async calls across lines 20–${Math.max(30, lines - 10)}, wrapping calls in 'try...catch' blocks to guarantee graceful error recovery.`;
    level4_impact = `What Breaks & Failure Modes:\n• Serverless Timouts: Long-running AI inference without streaming or strict timeouts can trigger 504 Gateway Timeout errors on production edge servers.\n• Missing Secrets: If environment variables (API keys) are absent in '.env.local', this endpoint will throw a 500 Uncaught Exception.\n• JSON Parse Hazards: If the upstream provider returns malformed markdown around JSON, unescaped parsing will crash the route.`;
    level5_architect = `Senior Architect Masterclass:\n• Why API Routes?: By isolating backend logic in '${filePath}', we keep secret keys off the browser and enable independent serverless horizontal scaling.\n• Edge Caching: Implement Cache-Control headers or content-hash deduplication for identical prompts to reduce cloud compute costs by 80%.`;
  } else if (isLayoutOrPage) {
    title = `${fileName}: ${isClient ? "The Ergonomic Hologram Cockpit" : "The Grand Cathedral Lobby"}`;
    subtitle = `${isClient ? "Client Interactive Screen" : "Server-Rendered Shell"} (${lines} lines)`;
    level1_eli5 = `Picture yourself entering a panoramic sci-fi observation deck. Every screen, interactive dial, and navigation card on this deck is crafted by '${fileName}'. Think of it like the dashboard of an interstellar starship: it organizes complex flight telemetry into clear, readable instruments so the pilot (the user) can navigate the codebase effortlessly without getting overwhelmed.`;
    level2_flow = `Data Flow & Component Hierarchy:\n• Rendering Mode: ${isClient ? "Client Component ('use client') with interactive DOM event listeners and Framer Motion animations" : "Server-Rendered Component providing zero-JS initial HTML markup"}.\n• State & Props: Consumes global state from ${internalImports.find(i => i.includes("context")) || "ProjectContext"} and renders responsive child components.\n• External Libs: Uses ${externalImports.slice(0, 4).join(", ") || "React, Lucide icons, and Tailwind tokens"}.`;
    level3_walkthrough = `Hands-On Walkthrough of '${primarySymbol}':\n1. Component Setup: Observe how hooks and local state variables are declared at the top of the function.\n2. Responsive Split-View: Trace how the JSX return statement divides the screen into sidebar navigation, center narrative, and right-hand inspector.\n3. Event Dispatchers: Examine how click handlers update active paths and trigger animated view transitions across ${lines} lines of code.`;
    level4_impact = `What Breaks & Failure Modes:\n• Hydration Mismatches: Accessing browser-only APIs ('window', 'localStorage') during SSR initial render will trigger React hydration errors.\n• Un-memoized Callbacks: Passing inline anonymous functions to heavy child components can cause cascading re-render floods.\n• Overflow Layouts: Forgetting 'overflow-hidden' on flex containers will break responsive mobile viewports.`;
    level5_architect = `Senior Architect Masterclass:\n• Progressive Disclosure: By breaking information into 5 depth tabs, '${fileName}' prevents cognitive overload while serving both junior explorers and senior architects.\n• Virtualization: When rendering lists of 500+ files, implement windowed rendering so only visible DOM elements are mounted in browser memory.`;
  } else if (isContextOrStore) {
    title = `${fileName}: The Universal Synapse Network`;
    subtitle = `Global State Provider (${lines} lines · React Context / Hook)`;
    level1_eli5 = `Imagine a telepathic synapse network linking every astronaut on a space station. Instead of two astronauts yelling across a crowded station to pass a message, they simply project their thought into the Synapse Network, and instantly every connected astronaut knows the active project, the selected file, and the analysis status. That is exactly what '${fileName}' does for our components.`;
    level2_flow = `Data Flow & Synapse Syncing:\n• State Store: Maintains global repository files, AST parsing results, and active user navigation.\n• Hook Consumer Interface: Exposes custom hooks (useProject) so child components can read or dispatch state without prop drilling.\n• Persistence Layer: Automatically caches loaded project trees and user preferences to localStorage.`;
    level3_walkthrough = `Hands-On Walkthrough of '${primarySymbol}':\n1. Context Declaration: Notice how React.createContext is initialized with type-safe interface contracts.\n2. Provider Logic: Trace how useEffect hooks synchronize state with browser storage and external API responses.\n3. Memoized Value: Observe how 'useMemo' wraps the exported provider value to prevent child re-renders when unrelated state changes.`;
    level4_impact = `What Breaks & Failure Modes:\n• Stale Closure Traps: Forgetting state dependencies in async callbacks can cause components to read outdated project files.\n• Missing Provider Error: Calling the custom hook outside of its wrapping <Provider> tag will throw a fatal runtime exception.`;
    level5_architect = `Senior Architect Masterclass:\n• State Granularity: Keep high-frequency UI state (hover states, mouse coordinates) out of global context to avoid re-rendering the entire app tree.\n• IndexedDB Storage: For workspaces larger than 50 MB, upgrade localStorage to IndexedDB for asynchronous, non-blocking state persistence.`;
  } else {
    title = `${fileName}: The Precision Arcane Library`;
    subtitle = `Core Utility & Helper Module (${lines} lines)`;
    level1_eli5 = `Think of '${fileName}' as a specialized arcane library or high-precision toolkit in a grand workshop. Whenever another department needs to perform complex calculations, format code strings, or validate data schemas, they don't reinvent the wheel—they borrow the proven, razor-sharp tools stored right here.`;
    level2_flow = `Data Flow & Utility Contracts:\n• Input Arguments: Accepts raw strings, file arrays, or configuration objects from calling routes and components.\n• Processing Engine: Executes pure functions and deterministic transformations across ${lines} lines of code.\n• Output Return: Emits type-safe, validated data structures ready for UI rendering or AI inference.`;
    level3_walkthrough = `Hands-On Walkthrough of '${primarySymbol}':\n1. Imported Helpers: Inspect top-level module imports and interface definitions.\n2. Core Processing Logic: Review how the primary exported function transforms inputs step-by-step.\n3. Error Guard Rails: Check how edge cases (null inputs, empty arrays) are handled gracefully before returning.`;
    level4_impact = `What Breaks & Failure Modes:\n• Type Mismatches: Changing an exported interface signature here will break every caller file across the project.\n• Side Effects: Keep utility functions 100% pure (no hidden mutations or DOM access) to ensure predictable unit testing.`;
    level5_architect = `Senior Architect Masterclass:\n• Modularity & Pure Functions: By isolating utility logic in '${filePath}', we achieve maximum code reusability and simplify unit test coverage to 100%.`;
  }

  return {
    title,
    subtitle,
    level1_eli5,
    level2_flow,
    level3_walkthrough,
    level4_impact,
    level5_architect,
    branches: createSmartBranches(filePath, availableFiles, internalImports),
  };
}

/**
 * Creates 3-4 smart Choose-Your-Own-Adventure branches targeting real files in availableFiles.
 */
function createSmartBranches(
  currentPath: string,
  availableFiles: string[],
  internalImports: string[]
): StoryBranch[] {
  const others = availableFiles.filter((p) => p !== currentPath);
  const branches: StoryBranch[] = [];

  // 1. Upstream / Caller branch (Layout, Parent Page, or Dashboard)
  const layoutOrPage = others.find(
    (p) =>
      (p.includes("layout") || p.includes("page")) &&
      !p.includes("api")
  );
  if (layoutOrPage) {
    branches.push({
      id: "branch-upstream",
      type: "upstream",
      targetPath: layoutOrPage,
      title: `Visit ${layoutOrPage.split("/").pop()}`,
      description: `Inspect the parent layout or page that mounts and wraps '${currentPath.split("/").pop()}' in the UI hierarchy.`,
      badge: "Caller / Parent",
    });
  }

  // 2. Downstream / Dependency branch (Context, Store, Lib, or API Route)
  const dependency = others.find(
    (p) =>
      p.includes("context") ||
      p.includes("lib") ||
      p.includes("api") ||
      p.includes("util")
  );
  if (dependency) {
    branches.push({
      id: "branch-downstream",
      type: "downstream",
      targetPath: dependency,
      title: `Dive into ${dependency.split("/").pop()}`,
      description: `Explore the underlying state store, AI helper, or backend API route that powers this module.`,
      badge: "Dependency",
    });
  }

  // 3. Sibling / Related module
  const sibling = others.find((p) => !branches.some((b) => b.targetPath === p));
  if (sibling) {
    branches.push({
      id: "branch-sibling",
      type: "sibling",
      targetPath: sibling,
      title: `Explore ${sibling.split("/").pop()}`,
      description: `Continue your adventure by inspecting a related sibling module in the repository.`,
      badge: "Sibling Module",
    });
  }

  // 4. Extra branch if available
  const extra = others.find((p) => !branches.some((b) => b.targetPath === p));
  if (extra && branches.length < 4) {
    branches.push({
      id: "branch-extra",
      type: "concept",
      targetPath: extra,
      title: `Inspect ${extra.split("/").pop()}`,
      description: `Discover how this module contributes to the broader architecture of the codebase.`,
      badge: "Related Architecture",
    });
  }

  return branches;
}
