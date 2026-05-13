"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  Target, Clock, ChevronRight, BookOpen, CheckCircle2, Circle,
  Lightbulb, Code2, HelpCircle, Wrench, ArrowRight, FileText,
} from "lucide-react";
import { useProject } from "@/context/ProjectContext";
import Link from "next/link";
import { useState } from "react";

interface RoadmapStep {
  id: number;
  title: string;
  subtitle: string;
  why: string;       // WHY this part of the code exists
  how: string;       // HOW it is implemented
  what: string;      // WHAT it does day-to-day
  analogy: string;   // real-world analogy
  tasks: string[];
  files: string[];
  time: string;
  status: "completed" | "in-progress" | "todo";
}

export default function RoadmapPage() {
  const { analysis, isLoaded, files } = useProject();
  const [openStep, setOpenStep] = useState<number>(0);
  const [tab, setTab] = useState<"what" | "why" | "how">("what");

  const totalFiles = analysis?.totalFiles || 0;
  const complexity =
    totalFiles > 200 ? "Advanced" :
    totalFiles > 80  ? "Intermediate" :
    totalFiles > 20  ? "Beginner" : "Minimal";
  const estimatedHours =
    totalFiles > 200 ? "8–12 hrs" :
    totalFiles > 80  ? "4–6 hrs" :
    totalFiles > 20  ? "1–3 hrs" : "< 1 hr";

  const fw0 = analysis?.frameworks[0] || "the framework";
  const lang0 = analysis?.languages[0]?.name || "the primary language";
  const name = analysis?.projectName || "this project";

  const roadmap: RoadmapStep[] = isLoaded && analysis ? [
    {
      id: 1,
      title: "The Entry Point",
      subtitle: "Where everything begins",
      what: `${name} starts at one of these files: ${analysis.entryPoints.slice(0, 2).join(", ") || "the root index file"}. When someone runs the app, this is the first code executed.`,
      why: "Every application needs a single starting point — like the front door of a building. This tells the runtime: 'start here, load this, render that.' Without it, the computer doesn't know where to begin.",
      how: `${fw0.includes("Next") ? "Next.js uses the `app/layout.tsx` as the root wrapper that wraps all pages. Then `page.tsx` is automatically loaded for each route — no configuration needed." : `The entry file imports core modules, initializes the ${fw0} runtime, and mounts the root component into the DOM.`}`,
      analogy: "Think of it like the lobby of an office building. Everyone walks in through the same door (entry point), gets directed to their floor (route), and then finds their desk (component).",
      tasks: analysis.entryPoints.slice(0, 2).map(ep => `Open and read \`${ep}\``).concat(["Trace what gets loaded first"]),
      files: analysis.entryPoints.slice(0, 3),
      time: "20 min",
      status: "in-progress",
    },
    {
      id: 2,
      title: `${fw0} Architecture`,
      subtitle: "How the code is organized",
      what: `${name} uses ${analysis.frameworks.slice(0, 3).join(", ")} to structure its ${totalFiles} files. The top-level folders are: ${[...new Set(files.map(f => f.path.split("/")[0]))].slice(0, 5).map(d => `\`${d}/\``).join(", ")}.`,
      why: `${fw0.includes("Next") ? "Next.js uses a file-system based router — the folder structure IS the URL structure. This makes it easy to understand what a file does just by looking at its path." : "Frameworks enforce a consistent structure so any developer can join the project and immediately find their way around — like a standard floor plan for every apartment in a building."}`,
      how: `${fw0.includes("Next") ? "Files inside `app/` are pages. Files inside `components/` are reusable UI pieces. Files inside `lib/` or `utils/` are shared logic. `globals.css` holds global styles." : `${fw0} separates concerns: UI lives in one folder, business logic in another, and data access in a third. Each layer only talks to the layer below it.`}`,
      analogy: "Like a restaurant: the dining room (UI/components) serves customers, the kitchen (API/logic) prepares the food, and the pantry (database/utils) stores raw ingredients. Each has a clear job.",
      tasks: [`Map out the \`${[...new Set(files.map(f => f.path.split("/")[0]))][0]}/\` folder`, "Count how many components exist", "Find where styles are defined"],
      files: [...new Set(files.map(f => f.path.split("/")[0]))].slice(0, 4).map(d => d + "/"),
      time: "45 min",
      status: "todo",
    },
    {
      id: 3,
      title: "Data Flow",
      subtitle: "How information moves through the app",
      what: `Data in ${name} flows from ${analysis.frameworks.includes("Prisma") ? "the database → API route → component → UI" : "state/props → component → rendered HTML"}. When a user interacts, the data updates and the UI re-renders automatically.`,
      why: "Without data flow, an app is just a static poster. Data flow is what makes apps feel alive — clicking a button, submitting a form, or loading a user's profile all depend on data flowing correctly between layers.",
      how: `${analysis.frameworks.includes("React") || analysis.frameworks.includes("Next.js") ? "React uses a one-way data flow: parent components pass data down via `props`, and child components send events up via callback functions. `useState` and `useContext` manage data that multiple components need." : `${lang0} manages state through dedicated patterns that ensure UI always reflects the latest data.`}`,
      analogy: "Like a water pipe system: data enters at the top (database/API), flows through pipes (props/state), and comes out at the tap (what you see on screen). Turn the tap (interact), and the whole system responds.",
      tasks: ["Find a `useState` or context hook", "Trace where data is fetched", "Follow a prop from parent to child component"],
      files: files.filter(f => f.path.includes("context") || f.path.includes("hook") || f.path.includes("store")).slice(0, 3).map(f => f.path),
      time: "1 hr",
      status: "todo",
    },
    {
      id: 4,
      title: "Styling System",
      subtitle: "How the app looks the way it does",
      what: `${name} uses ${analysis.frameworks.includes("TailwindCSS") ? "Tailwind CSS — utility classes directly in the JSX code" : "CSS stylesheets"} to control colors, spacing, fonts, and layout. ${analysis.frameworks.includes("Framer Motion") ? "Framer Motion adds animations on top." : ""}`,
      why: "Styling isn't just about beauty — it's about communication. The right colors, spacing, and typography tell users what's important, what's clickable, and what's happening. A well-styled app builds trust.",
      how: `${analysis.frameworks.includes("TailwindCSS") ? "Tailwind works by scanning your code for class names like `text-red-500` or `flex gap-4` and generating only the CSS that's actually used. No custom CSS files needed for most things." : "CSS classes are defined in `.css` files and applied to HTML elements via `className` in JSX or `class` in HTML."}`,
      analogy: "Think of Tailwind like LEGO — instead of sculpting a custom piece (writing custom CSS), you snap together pre-made blocks (utility classes) to build exactly what you want, faster.",
      tasks: ["Open `globals.css` and read the design tokens", "Find a component with many Tailwind classes and decode what each does", "Identify the primary color system"],
      files: files.filter(f => f.extension === "css" || f.extension === "scss").slice(0, 3).map(f => f.path),
      time: "30 min",
      status: "todo",
    },
    {
      id: 5,
      title: "Full Mastery",
      subtitle: "You understand the whole system",
      what: `At this point you understand how ${name} starts, how it's organized, how data flows, and how it looks. You can now read any file and understand its purpose in the larger system.`,
      why: "The goal was never to memorize every line — it's to build a mental model of the system. With that model, you can predict where bugs hide, where to add features, and how changes in one place affect everything else.",
      how: "Use the AI Mentor to ask questions about any part you're unsure about. Use the Explorer to navigate to specific files. Use Architecture Maps to see connections visually.",
      analogy: "You've gone from tourist to local. You no longer need a map — you know the streets.",
      tasks: ["Ask the AI Mentor one deep question about the architecture", "Open a file you've never seen and explain what it does", "Draw the data flow from memory"],
      files: analysis.entryPoints.slice(0, 2),
      time: estimatedHours,
      status: "todo",
    },
  ] : [
    {
      id: 1,
      title: "Import a Project",
      subtitle: "Get started",
      what: "No codebase is loaded yet. Use the + button in the header to import a GitHub repository URL or select a local project folder.",
      why: "Core Reverse needs to read your code files to generate explanations, roadmaps, and architecture maps tailored to YOUR specific project.",
      how: "Click the + button → paste a GitHub URL or click 'Select Folder' → hit Analyze. The system will index your files in seconds.",
      analogy: "Like checking a book into a library — once it's catalogued, you can find anything inside it instantly.",
      tasks: ["Click the + button in the top header", "Select 'GitHub Repo' or 'Local Folder'", "Hit Analyze Codebase"],
      files: [],
      time: "1 min",
      status: "todo",
    }
  ];

  const current = roadmap[openStep] || roadmap[0];

  return (
    <div className="h-full w-full flex bg-[#050505] overflow-hidden">

      {/* Left Sidebar — Step List */}
      <div className="w-72 border-r border-border/50 flex flex-col shrink-0 bg-[#080808]">
        <div className="p-6 border-b border-border/50">
          <h1 className="font-display text-xl uppercase tracking-widest text-white">
            Learning <span className="text-primary">Path</span>
          </h1>
          {isLoaded && (
            <p className="text-xs text-gray-500 mt-1 font-mono">
              {totalFiles} files · {estimatedHours} to master
            </p>
          )}
        </div>

        {/* Stats */}
        {isLoaded && (
          <div className="grid grid-cols-2 gap-2 p-4 border-b border-border/50">
            <div className="p-3 rounded-xl bg-card border border-border text-center">
              <div className="text-lg font-display text-white">{complexity}</div>
              <div className="text-[9px] text-gray-500 uppercase tracking-wider">Complexity</div>
            </div>
            <div className="p-3 rounded-xl bg-card border border-border text-center">
              <div className="text-lg font-display text-primary">{totalFiles}</div>
              <div className="text-[9px] text-gray-500 uppercase tracking-wider">Files</div>
            </div>
          </div>
        )}

        {/* Steps */}
        <div className="flex-1 overflow-auto p-3 space-y-2">
          {roadmap.map((step, idx) => (
            <button
              key={step.id}
              onClick={() => { setOpenStep(idx); setTab("what"); }}
              className={`w-full text-left p-4 rounded-xl border transition-all ${
                openStep === idx
                  ? "bg-primary/10 border-primary/40 text-white"
                  : "bg-card/40 border-border/50 text-gray-400 hover:text-gray-200 hover:border-border"
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-7 h-7 rounded-full border-2 flex items-center justify-center shrink-0 text-xs font-bold ${
                  step.status === "completed" ? "bg-primary border-primary text-white" :
                  step.status === "in-progress" ? "border-primary text-primary" :
                  "border-border text-gray-600"
                }`}>
                  {step.status === "completed" ? <CheckCircle2 className="w-4 h-4" /> :
                   step.status === "in-progress" ? step.id :
                   <Circle className="w-3 h-3" />}
                </div>
                <div className="min-w-0">
                  <div className="font-bold text-sm leading-tight truncate">{step.title}</div>
                  <div className="text-[10px] text-gray-600 truncate mt-0.5">{step.subtitle}</div>
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Progress bar */}
        <div className="p-4 border-t border-border/50">
          <div className="flex justify-between text-[10px] text-gray-500 mb-2">
            <span>PROGRESS</span>
            <span>{Math.round(((openStep) / roadmap.length) * 100)}%</span>
          </div>
          <div className="h-1.5 bg-card rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-primary"
              animate={{ width: `${((openStep) / roadmap.length) * 100}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
        </div>
      </div>

      {/* Right: Step Detail */}
      <div className="flex-1 flex flex-col overflow-hidden">

        {/* Step Header */}
        <div className="p-8 border-b border-border/50 bg-[#080808] shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <span className="text-[10px] font-mono text-primary font-bold bg-primary/10 border border-primary/20 px-2 py-1 rounded">
                  STEP {current.id}/{roadmap.length}
                </span>
                <span className={`text-[10px] uppercase tracking-widest px-2 py-1 rounded border ${
                  current.status === "completed" ? "border-green-500/30 text-green-500" :
                  current.status === "in-progress" ? "border-primary/30 text-primary" :
                  "border-gray-500/30 text-gray-500"
                }`}>
                  {current.status.replace("-", " ")}
                </span>
              </div>
              <h2 className="font-display text-4xl uppercase tracking-wider text-white mb-1">
                {current.title}
              </h2>
              <p className="text-gray-500 text-sm">{current.subtitle}</p>
            </div>
            <div className="flex items-center gap-2 text-gray-500 text-sm shrink-0">
              <Clock className="w-4 h-4" />
              <span>{current.time}</span>
            </div>
          </div>

          {/* Tab switcher */}
          <div className="flex gap-1 mt-6 bg-card border border-border rounded-xl p-1 w-fit">
            {([
              { key: "what" as const, label: "What it does", icon: <FileText className="w-3.5 h-3.5" /> },
              { key: "why" as const, label: "Why it exists", icon: <HelpCircle className="w-3.5 h-3.5" /> },
              { key: "how" as const, label: "How it works", icon: <Wrench className="w-3.5 h-3.5" /> },
            ]).map(t => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                  tab === t.key
                    ? "bg-primary text-white"
                    : "text-gray-500 hover:text-gray-300"
                }`}
              >
                {t.icon} {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-auto p-8">
          <div className="max-w-3xl space-y-8">

            <AnimatePresence mode="wait">
              <motion.div
                key={`${openStep}-${tab}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                {/* Main explanation card */}
                <div className="p-6 rounded-2xl bg-card border border-border relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-1 h-full bg-primary rounded-l-2xl" />
                  <div className="flex items-center gap-2 mb-4">
                    {tab === "what" && <Code2 className="w-5 h-5 text-primary" />}
                    {tab === "why" && <HelpCircle className="w-5 h-5 text-blue-400" />}
                    {tab === "how" && <Wrench className="w-5 h-5 text-yellow-500" />}
                    <h3 className="font-bold text-white text-base uppercase tracking-wider">
                      {tab === "what" ? "What this does" : tab === "why" ? "Why this exists" : "How it's implemented"}
                    </h3>
                  </div>
                  <p className="text-gray-300 leading-relaxed text-sm">
                    {tab === "what" ? current.what : tab === "why" ? current.why : current.how}
                  </p>
                </div>

                {/* Analogy card */}
                <div className="p-6 rounded-2xl bg-[#0A0A0A] border border-yellow-500/20">
                  <div className="flex items-center gap-2 mb-3">
                    <Lightbulb className="w-5 h-5 text-yellow-500" />
                    <h4 className="font-bold text-yellow-500 text-sm uppercase tracking-wider">Real-World Analogy</h4>
                  </div>
                  <p className="text-gray-400 leading-relaxed text-sm italic">
                    "{current.analogy}"
                  </p>
                </div>

                {/* Tasks */}
                <div>
                  <h4 className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-3 flex items-center gap-2">
                    <BookOpen className="w-3.5 h-3.5" /> Hands-on Tasks
                  </h4>
                  <div className="space-y-3">
                    {current.tasks.map((task, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.08 }}
                        className="flex items-start gap-3 p-4 rounded-xl bg-card border border-border hover:border-primary/30 transition-all cursor-pointer group"
                      >
                        <div className="w-6 h-6 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 mt-0.5 text-[10px] text-primary font-bold group-hover:bg-primary group-hover:text-white transition-all">
                          {i + 1}
                        </div>
                        <p className="text-sm text-gray-300 leading-relaxed">{task}</p>
                      </motion.div>
                    ))}
                  </div>
                </div>

                {/* Relevant files */}
                {current.files.length > 0 && (
                  <div>
                    <h4 className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-3">
                      Relevant Files
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {current.files.map((f, i) => (
                        <Link
                          key={i}
                          href="/dashboard"
                          className="px-3 py-2 bg-primary/5 border border-primary/20 rounded-lg text-xs text-primary font-mono hover:bg-primary/10 transition-all flex items-center gap-2"
                        >
                          <FileText className="w-3 h-3" /> {f}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Navigation buttons */}
            <div className="flex items-center justify-between pt-4 border-t border-border/50">
              <button
                onClick={() => setOpenStep(s => Math.max(0, s - 1))}
                disabled={openStep === 0}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-border text-gray-400 hover:text-white hover:border-border/80 transition-all disabled:opacity-30 text-sm font-bold"
              >
                ← Previous
              </button>
              <span className="text-xs text-gray-600 font-mono">
                {openStep + 1} / {roadmap.length}
              </span>
              {openStep < roadmap.length - 1 ? (
                <button
                  onClick={() => setOpenStep(s => Math.min(roadmap.length - 1, s + 1))}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white font-bold text-sm glow-red hover:bg-primary-dark transition-all"
                >
                  Next Step <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <Link
                  href="/dashboard/ai"
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white font-bold text-sm glow-red hover:bg-primary-dark transition-all"
                >
                  Ask AI Mentor <ArrowRight className="w-4 h-4" />
                </Link>
              )}
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
