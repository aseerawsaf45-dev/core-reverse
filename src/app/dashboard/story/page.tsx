"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  Play, SkipForward, Rewind, Globe, Code2, Zap, Database,
  FileCode2, Layers, ChevronRight, BookOpen, Lightbulb,
  Eye, AlertTriangle,
} from "lucide-react";
import { useState, useMemo } from "react";
import { useProject } from "@/context/ProjectContext";
import Link from "next/link";

// ── helpers ────────────────────────────────────────────────────────

function firstNLines(content: string, n = 12): string {
  return content.split("\n").slice(0, n).join("\n");
}

function extractExports(content: string): string[] {
  const matches = content.match(/export\s+(default\s+)?(function|class|const|async function)\s+(\w+)/g) || [];
  return matches.map(m => m.replace(/export\s+(default\s+)?/, "").trim());
}

function extractImportedPackages(content: string): string[] {
  return (content.match(/from\s+['"]([^.'"@][^'"]*)['"]/g) || [])
    .map(m => m.replace(/from\s+['"]/, "").replace(/['"]/, "").split("/")[0])
    .filter((v, i, a) => a.indexOf(v) === i)
    .slice(0, 6);
}

function fileRole(path: string, content: string): { title: string; subtitle: string; what: string; why: string; how: string; analogy: string } {
  const p = path.toLowerCase();
  const exports = extractExports(content);
  const pkgs = extractImportedPackages(content);
  const lines = content.split("\n").length;

  if (p.includes("layout")) return {
    title: "Root Layout",
    subtitle: "The persistent shell of the app",
    what: `This file wraps ALL pages. Every route in the app renders INSIDE this. It sets up fonts, global styles, providers, and shared UI like navbars. It exports: ${exports.join(", ") || "a layout component"}.`,
    why: "Without a layout, every page would need to re-declare the navbar, fonts, and providers. The layout lets you write that once and have it automatically wrap everything.",
    how: `It uses ${pkgs.length ? pkgs.join(", ") : "core framework APIs"} and has ${lines} lines. The \`{children}\` prop is where each page gets injected — think of it as a picture frame, and each page is a new painting.`,
    analogy: "Like the walls and roof of a building — they exist for every room. Each page is just furniture you bring in.",
  };

  if (p.includes("page") || p.match(/app\/[^/]+\.(tsx|ts)$/)) return {
    title: "Page Component",
    subtitle: "A screen the user sees at a specific URL",
    what: `This renders the UI when a user visits its URL route. It ${exports.length ? `exports: ${exports.join(", ")}` : "is the default export"}. The file has ${lines} lines.`,
    why: "Each page maps 1:1 to a URL. When the router sees `/dashboard`, it loads `app/dashboard/page.tsx`. This makes routing predictable — you always know which file to look at for any URL.",
    how: `It ${content.includes("async") ? "fetches data server-side (async component)" : "renders client-side"}. Uses: ${pkgs.join(", ") || "no external packages"}. ${content.includes("useState") ? "Has local state (useState)." : ""}`,
    analogy: "Like a specific page in a book. The cover and spine are the layout; each page is its own story.",
  };

  if (p.includes("component") || p.includes("/ui/")) return {
    title: "UI Component",
    subtitle: "A reusable piece of the interface",
    what: `This is a reusable widget used by pages or other components. It exports: ${exports.join(", ") || "a component"}. It accepts props to customize its appearance and behavior.`,
    why: "Instead of copy-pasting the same button or card code in 10 places, you write it once as a component and import it everywhere. One change fixes it everywhere.",
    how: `${lines} lines. Uses ${pkgs.join(", ") || "no external packages"}. ${content.includes("useState") ? "Has internal state." : "Stateless — purely driven by props."} ${content.includes("motion") ? "Animated with Framer Motion." : ""}`,
    analogy: "Like a LEGO brick. The same brick can be used in many different builds. Change the mold, change every build that uses it.",
  };

  if (p.includes("/api/") || p.includes("route")) return {
    title: "API Route",
    subtitle: "A server-side endpoint",
    what: `This is a backend endpoint. When called via HTTP, it runs server-side code and returns data — never exposed to the browser. It handles: ${content.includes("GET") ? "GET" : ""} ${content.includes("POST") ? "POST" : ""} ${content.includes("DELETE") ? "DELETE" : ""} requests.`,
    why: "You can't safely connect to a database from the browser (anyone could see your credentials). API routes run on the server, so they can safely access databases, secrets, and third-party services.",
    how: `${lines} lines. Uses: ${pkgs.join(", ") || "built-in Node APIs"}. ${content.includes("prisma") ? "Queries the database via Prisma." : ""} ${content.includes("NextResponse") ? "Returns NextResponse JSON objects." : ""}`,
    analogy: "Like a restaurant kitchen — the customer (browser) never enters. They place an order (API call), the kitchen prepares it (server logic), and sends the dish back (JSON response).",
  };

  if (p.includes("context") || p.includes("store")) return {
    title: "State Context / Store",
    subtitle: "Global state shared across the app",
    what: `This manages data that multiple components need simultaneously — like the logged-in user, theme, or cart. Exports: ${exports.join(", ") || "a provider and hook"}.`,
    why: "Without shared state, you'd need to pass data through dozens of components (prop drilling). Context/stores let any component access shared data directly, like a central whiteboard everyone can read.",
    how: `Uses ${pkgs.includes("zustand") ? "Zustand (lightweight store)" : pkgs.includes("redux") ? "Redux" : "React Context API"}. ${lines} lines. Components wrap in its Provider and use its hook to read/update state.`,
    analogy: "Like a shared Google Doc — everyone can read it and update it, and all viewers see changes instantly.",
  };

  if (p.startsWith("use") || p.includes("hook")) return {
    title: "Custom Hook",
    subtitle: "Reusable stateful logic",
    what: `A custom React hook starting with \`use\`. It encapsulates logic — fetching, timers, event listeners — so components stay clean. Exports: ${exports.join(", ") || "a hook function"}.`,
    why: "Components should focus on rendering, not complex logic. Hooks extract that logic into reusable functions. If 5 components need the same behavior, you write one hook.",
    how: `${lines} lines. ${content.includes("useEffect") ? "Runs side effects (data fetching, subscriptions)." : ""} ${content.includes("useState") ? "Manages local state." : ""} Returns values and setter functions for components to use.`,
    analogy: "Like a power tool — you don't rebuild it each time you need to drill a hole. You just plug it in.",
  };

  if (p === "package.json") return {
    title: "Package Manifest",
    subtitle: "The project's dependency list and scripts",
    what: "Declares every external library the project needs, and the scripts to run it. Without this file, npm doesn't know what to install.",
    why: "Every Node project needs one. It's the blueprint for recreating the project's environment anywhere — another developer runs `npm install` and gets the exact same libraries.",
    how: `Contains \`dependencies\` (runtime), \`devDependencies\` (build-time only), and \`scripts\` like \`dev\`, \`build\`, \`start\`. Uses semantic versioning (\`^1.2.3\`) to allow minor updates automatically.`,
    analogy: "Like a recipe ingredient list — you can hand it to anyone and they'll know exactly what to buy to recreate the dish.",
  };

  return {
    title: path.split("/").pop() || "Source File",
    subtitle: "A source code module",
    what: `This file has ${lines} lines and exports: ${exports.join(", ") || "no detected exports"}. It uses: ${pkgs.join(", ") || "no external packages"}.`,
    why: "Every file in a codebase exists because some piece of logic needed a home. This file handles a specific concern so other files don't have to.",
    how: `Written in ${path.endsWith(".tsx") || path.endsWith(".jsx") ? "JSX (JavaScript + HTML syntax)" : path.endsWith(".ts") || path.endsWith(".js") ? "TypeScript/JavaScript" : "a source language"}. ${lines} lines.`,
    analogy: "Like a specialist in a team — each file has a defined responsibility, and delegates everything else.",
  };
}

// ── Component ──────────────────────────────────────────────────────
export default function StoryPage() {
  const { files, isLoaded, projectName, analysis } = useProject();
  const [step, setStep] = useState(0);
  const [activeTab, setActiveTab] = useState<"what" | "why" | "how">("what");
  const [autoPlay, setAutoPlay] = useState(false);

  // Pick the most meaningful files for the story
  const storyFiles = useMemo(() => {
    if (!isLoaded || files.length === 0) return [];
    const PRIORITY_KEYS = ["layout", "page", "/api/", "context", "store", "middleware", "component", "hook", "util", "package.json"];
    const scored = files
      .map(f => ({ f, score: PRIORITY_KEYS.findIndex(k => f.path.toLowerCase().includes(k)) }))
      .filter(x => x.score >= 0)
      .sort((a, b) => a.score - b.score);
    const seen = new Set<string>();
    const result = [];
    for (const { f } of scored) {
      const cat = f.path.split("/").slice(0, 3).join("/");
      if (!seen.has(cat) && result.length < 10) {
        seen.add(cat);
        result.push(f);
      }
    }
    if (result.length === 0) return files.slice(0, 6);
    return result;
  }, [files, isLoaded]);

  const currentFile = storyFiles[step];
  const role = currentFile ? fileRole(currentFile.path, currentFile.content) : null;
  const exports = currentFile ? extractExports(currentFile.content) : [];
  const pkgs = currentFile ? extractImportedPackages(currentFile.content) : [];

  if (!isLoaded || storyFiles.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center p-12">
        <FileCode2 className="w-16 h-16 text-gray-700 mb-6" />
        <h2 className="font-display text-3xl text-white uppercase tracking-widest mb-3">
          No Project <span className="text-primary">Loaded</span>
        </h2>
        <p className="text-gray-500 max-w-md mb-6">
          Import a codebase to generate a cinematic, file-by-file narrative of how it works.
        </p>
        <Link href="/" className="px-6 py-3 bg-primary text-white font-bold rounded-xl glow-red uppercase tracking-widest text-sm">
          Import Project
        </Link>
      </div>
    );
  }

  return (
    <div className="h-full w-full flex flex-col bg-[#050505] overflow-hidden">

      {/* ── Cinematic Header ── */}
      <div className="h-16 border-b border-border/50 flex items-center justify-between px-6 glass shrink-0">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-primary/20 border border-primary/40 flex items-center justify-center">
            <Play className="w-5 h-5 text-primary fill-primary" />
          </div>
          <div>
            <h1 className="font-display text-lg uppercase tracking-widest text-white leading-none">
              Code Story <span className="text-primary">Mode</span>
            </h1>
            <p className="text-[10px] text-gray-500 font-mono">{projectName} · {storyFiles.length} key files</p>
          </div>
        </div>

        {/* Progress dots */}
        <div className="flex items-center gap-3">
          <div className="flex gap-1.5">
            {storyFiles.map((_, i) => (
              <button
                key={i}
                onClick={() => { setStep(i); setActiveTab("what"); }}
                className={`rounded-full transition-all ${
                  i === step ? "w-6 h-2 bg-primary" : "w-2 h-2 bg-border hover:bg-gray-500"
                }`}
              />
            ))}
          </div>
          <span className="text-xs text-gray-500 font-mono">{step + 1}/{storyFiles.length}</span>
        </div>
      </div>

      {/* ── Main Content ── */}
      <div className="flex-1 flex overflow-hidden">

        {/* Left: File List */}
        <div className="w-56 border-r border-border/50 bg-[#080808] flex flex-col shrink-0">
          <div className="p-3 border-b border-border/50 text-[10px] text-gray-500 uppercase tracking-widest font-bold">
            Story Chapters
          </div>
          <div className="flex-1 overflow-auto p-2 space-y-1">
            {storyFiles.map((f, i) => (
              <button
                key={f.path}
                onClick={() => { setStep(i); setActiveTab("what"); }}
                className={`w-full text-left p-3 rounded-lg transition-all ${
                  i === step
                    ? "bg-primary/10 border border-primary/30 text-white"
                    : "hover:bg-white/5 text-gray-500 hover:text-gray-300 border border-transparent"
                }`}
              >
                <div className="text-[10px] text-primary font-mono font-bold mb-1">#{String(i + 1).padStart(2, "0")}</div>
                <div className="text-xs font-medium truncate">{f.name}</div>
                <div className="text-[9px] text-gray-700 truncate mt-0.5">
                  {f.path.split("/").slice(0, -1).join("/")}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Center: Narrative */}
        <div className="flex-1 flex flex-col overflow-hidden">

          <AnimatePresence mode="wait">
            <motion.div
              key={`${step}-${activeTab}`}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.3 }}
              className="flex-1 overflow-auto p-8"
            >
              {role && currentFile && (
                <div className="max-w-2xl mx-auto space-y-6">

                  {/* Phase badge */}
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 rounded border border-primary/30 bg-primary/10 text-primary text-[10px] font-bold uppercase tracking-widest">
                      Chapter {step + 1}
                    </span>
                    <span className="text-gray-600 text-[10px] font-mono">{currentFile.path}</span>
                  </div>

                  {/* Title */}
                  <div>
                    <h2 className="font-display text-4xl uppercase tracking-wider text-white leading-tight">
                      {role.title}
                    </h2>
                    <p className="text-primary font-mono text-sm mt-1">{role.subtitle}</p>
                  </div>

                  {/* Tab bar */}
                  <div className="flex gap-1 bg-card border border-border rounded-xl p-1 w-fit">
                    {(["what", "why", "how"] as const).map(t => (
                      <button
                        key={t}
                        onClick={() => setActiveTab(t)}
                        className={`px-5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                          activeTab === t ? "bg-primary text-white" : "text-gray-500 hover:text-gray-300"
                        }`}
                      >
                        {t === "what" ? "📋 What" : t === "why" ? "💡 Why" : "⚙️ How"}
                      </button>
                    ))}
                  </div>

                  {/* Explanation */}
                  <div className="p-6 rounded-2xl bg-card border border-border relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-1 h-full bg-primary rounded-l-2xl" />
                    <p className="text-gray-300 leading-relaxed">{
                      activeTab === "what" ? role.what :
                      activeTab === "why" ? role.why : role.how
                    }</p>
                  </div>

                  {/* Analogy */}
                  <div className="p-5 rounded-2xl bg-[#0A0A0A] border border-yellow-500/20 flex items-start gap-3">
                    <Lightbulb className="w-5 h-5 text-yellow-500 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-[10px] text-yellow-500 uppercase font-bold tracking-wider mb-1">Analogy</div>
                      <p className="text-gray-400 text-sm leading-relaxed italic">"{role.analogy}"</p>
                    </div>
                  </div>

                  {/* Exports + Packages */}
                  {(exports.length > 0 || pkgs.length > 0) && (
                    <div className="grid grid-cols-2 gap-4">
                      {exports.length > 0 && (
                        <div className="p-4 rounded-xl bg-card border border-border">
                          <div className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-2">Exports</div>
                          <div className="flex flex-wrap gap-1.5">
                            {exports.map(e => (
                              <span key={e} className="px-2 py-1 bg-primary/5 border border-primary/20 text-primary text-[10px] font-mono rounded">{e}</span>
                            ))}
                          </div>
                        </div>
                      )}
                      {pkgs.length > 0 && (
                        <div className="p-4 rounded-xl bg-card border border-border">
                          <div className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-2">Dependencies</div>
                          <div className="flex flex-wrap gap-1.5">
                            {pkgs.map(p => (
                              <span key={p} className="px-2 py-1 bg-blue-500/5 border border-blue-500/20 text-blue-400 text-[10px] font-mono rounded">{p}</span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Navigation bar */}
          <div className="p-5 border-t border-border/50 bg-[#080808] flex items-center justify-between shrink-0">
            <button
              onClick={() => { setStep(s => Math.max(0, s - 1)); setActiveTab("what"); }}
              disabled={step === 0}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-border text-gray-400 hover:text-white hover:border-border/80 disabled:opacity-30 transition-all text-sm font-bold"
            >
              <Rewind className="w-4 h-4" /> Previous
            </button>

            {step < storyFiles.length - 1 ? (
              <button
                onClick={() => { setStep(s => s + 1); setActiveTab("what"); }}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-white font-bold text-sm glow-red hover:bg-primary-dark transition-all"
              >
                Next Chapter <SkipForward className="w-4 h-4" />
              </button>
            ) : (
              <Link
                href="/dashboard/ai"
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-white font-bold text-sm glow-red hover:bg-primary-dark transition-all"
              >
                Ask AI Mentor <ChevronRight className="w-4 h-4" />
              </Link>
            )}
          </div>
        </div>

        {/* Right: Code panel */}
        <div className="w-96 border-l border-border/50 bg-[#020202] flex flex-col shrink-0">
          <div className="p-4 border-b border-border/50 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-gray-300">
              <Eye className="w-4 h-4 text-primary" />
              <span className="font-mono text-xs truncate">{currentFile?.name}</span>
            </div>
            <span className="text-[10px] text-gray-600 font-mono">
              {currentFile?.content.split("\n").length} lines
            </span>
          </div>

          <div className="flex-1 overflow-auto relative">
            {currentFile && (
              <div className="flex">
                {/* Line numbers */}
                <div className="px-3 pt-4 select-none text-right shrink-0">
                  {currentFile.content.split("\n").slice(0, 60).map((_, i) => (
                    <div key={i} className="text-[10px] text-gray-800 leading-5 font-mono">{i + 1}</div>
                  ))}
                </div>
                {/* Code */}
                <pre className="p-4 text-[11px] font-mono leading-5 text-gray-400 overflow-x-auto flex-1">
                  {currentFile.content.split("\n").slice(0, 60).map((line, i) => (
                    <div key={i} className="hover:bg-white/5 transition-colors px-1 rounded">
                      {line || " "}
                    </div>
                  ))}
                  {currentFile.content.split("\n").length > 60 && (
                    <div className="text-gray-700 italic mt-2 text-[10px]">
                      ... {currentFile.content.split("\n").length - 60} more lines
                    </div>
                  )}
                </pre>
              </div>
            )}
          </div>

          {/* Stats footer */}
          {currentFile && (
            <div className="p-4 border-t border-border/50 grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-sm font-bold text-white">{currentFile.content.split("\n").length}</div>
                <div className="text-[9px] text-gray-600 uppercase">Lines</div>
              </div>
              <div>
                <div className="text-sm font-bold text-white">
                  {(currentFile.content.match(/function\s+\w+|=>\s*{/g) || []).length}
                </div>
                <div className="text-[9px] text-gray-600 uppercase">Functions</div>
              </div>
              <div>
                <div className="text-sm font-bold text-white">
                  {(currentFile.content.match(/^import\s/gm) || []).length}
                </div>
                <div className="text-[9px] text-gray-600 uppercase">Imports</div>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
