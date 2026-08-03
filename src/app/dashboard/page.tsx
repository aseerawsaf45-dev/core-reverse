"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  Folder, FolderOpen, FileCode2, Play, Search, Network, Info, Zap,
  ChevronRight, ChevronDown, BarChart3, Layers, GitBranch, Sparkles, Lightbulb,
  ShieldCheck, Cpu, Maximize2, Minimize2, CheckCircle2, AlertTriangle, Activity, FileText,
  Volume2, VolumeX, MessageCircle, BookOpen, ArrowRight, ArrowLeft, Building2, Send, X,
} from "lucide-react";
import { useState, useMemo, useCallback, useEffect } from "react";
import { useProject, TreeNode, FileEntry } from "@/context/ProjectContext";
import { useToast } from "@/components/ToastProvider";
import CodeBlock from "@/components/CodeBlock";
import FileQA from "@/app/dashboard/components/FileQA";
import ExecutiveModal from "@/app/dashboard/components/ExecutiveModal";

// ── File Tree Item ─────────────────────────────────────────────────
function FileTreeItem({
  node,
  depth,
  selectedPath,
  onSelect,
}: {
  node: TreeNode;
  depth: number;
  selectedPath: string;
  onSelect: (path: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(depth < 2);
  const isFolder = node.type === "folder";
  const isSelected = node.path === selectedPath;

  return (
    <div>
      <button
        onClick={() => {
          if (isFolder) setIsOpen(!isOpen);
          else onSelect(node.path);
        }}
        className={`w-full flex items-center gap-1.5 px-2 py-1 text-sm rounded transition-all ${
          isSelected
            ? "bg-primary/10 text-primary border border-primary/20"
            : "hover:bg-white/5 text-gray-400 hover:text-gray-200 border border-transparent"
        }`}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
      >
        {isFolder ? (
          <>
            {isOpen ? (
              <ChevronDown className="w-3 h-3 text-gray-600 shrink-0" />
            ) : (
              <ChevronRight className="w-3 h-3 text-gray-600 shrink-0" />
            )}
            {isOpen ? (
              <FolderOpen className="w-4 h-4 text-primary shrink-0" />
            ) : (
              <Folder className="w-4 h-4 text-primary/60 shrink-0" />
            )}
          </>
        ) : (
          <>
            <span className="w-3 shrink-0" />
            <FileCode2 className="w-4 h-4 text-gray-500 shrink-0" />
          </>
        )}
        <span className="truncate text-left">{node.name}</span>
      </button>

      {isFolder && isOpen && node.children && (
        <AnimatePresence>
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            {node.children.map((child) => (
              <FileTreeItem
                key={child.path}
                node={child}
                depth={depth + 1}
                selectedPath={selectedPath}
                onSelect={onSelect}
              />
            ))}
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}

// ── Analysis Panel ─────────────────────────────────────────────────

interface JargonEntry {
  term: string;
  definition: string;
}

interface AIExplanation {
  tlDr?: string;
  whyShouldICare?: string;
  purpose: string;
  howItWorks: string;
  whyItExists: string;
  analogy: string;
  dataFlow?: string;
  keyFunctions?: string[];
  securityAudit?: string;
  performanceNotes?: string;
  keyExports: string[];
  complexity: "low" | "medium" | "high";
  refactorScore?: number;
  jargonBuster?: JargonEntry[];
  suggestions: string[];
}

function AnalysisPanel({ file }: { file: FileEntry }) {
  const { analysis } = useProject();
  const { showToast } = useToast();
  const [aiExplanation, setAiExplanation] = useState<AIExplanation | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [lastExplainedPath, setLastExplainedPath] = useState("");
  const [activeTab, setActiveTab] = useState<"overview" | "mechanism" | "security" | "suggestions">("overview");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showJargon, setShowJargon] = useState(false);

  // Reset AI explanation when file changes
  useEffect(() => {
    if (file.path !== lastExplainedPath) {
      setAiExplanation(null);
      setAiError(null);
      setActiveTab("overview");
    }
  }, [file.path, lastExplainedPath]);

  const fetchAIExplanation = useCallback(async () => {
    setAiLoading(true);
    setAiError(null);
    setLastExplainedPath(file.path);

    try {
      const res = await fetch("/api/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filePath: file.path,
          fileContent: file.content,
          fileName: file.name,
          projectFrameworks: analysis?.frameworks || [],
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        const errorMsg = data.message || data.error || "Failed to get explanation";

        // Parse common API errors into human-readable messages
        if (res.status === 429 || errorMsg.includes("429") || errorMsg.includes("RESOURCE_EXHAUSTED")) {
          const friendlyMsg = "API quota exceeded. Wait a minute and try again, or check your API key billing.";
          setAiError(friendlyMsg);
          showToast("error", friendlyMsg);
        } else if (res.status === 500 && errorMsg.includes("GEMINI_API_KEY")) {
          const friendlyMsg = "Gemini API key not configured. Add it to .env.local";
          setAiError(friendlyMsg);
          showToast("error", friendlyMsg);
        } else {
          setAiError(errorMsg);
          showToast("error", errorMsg);
        }
        return;
      }

      setAiExplanation(data.analysis);
    } catch {
      const msg = "Network error — check your connection";
      setAiError(msg);
      showToast("error", msg);
    } finally {
      setAiLoading(false);
    }
  }, [file, analysis, showToast]);

  // Generate file-specific analysis
  const fileAnalysis = useMemo(() => {
    const ext = file.extension;
    const lines = file.content.split("\n").length;
    const imports = file.content.match(/^import\s/gm)?.length || 0;
    const exports = file.content.match(/^export\s/gm)?.length || 0;
    const functions = file.content.match(/function\s+\w+/g)?.length || 0;
    const classes = file.content.match(/class\s+\w+/g)?.length || 0;
    const comments = file.content.match(/(\/\/.*$|#(?!!).*$)/gm)?.length || 0;

    // Extract imported dependencies
    const importMatches = file.content.match(/from\s+['"]([^'"]+)['"]/g) || [];
    const deps = importMatches
      .map((m) => m.replace(/from\s+['"]/, "").replace(/['"]/, ""))
      .filter((d) => !d.startsWith("."))
      .filter((v, i, a) => a.indexOf(v) === i);

    // Determine file purpose
    let purpose = "General source file";
    const lowerPath = file.path.toLowerCase();
    const lowerName = file.name.toLowerCase();

    if (lowerName.includes("layout")) purpose = "Layout component — defines page structure and shared UI wrapper";
    else if (lowerName === "page.tsx" || lowerName === "page.ts") purpose = "Page route — renders a full page at this URL path";
    else if (lowerPath.includes("component")) purpose = "UI Component — reusable piece of the interface";
    else if (lowerPath.includes("hook") || lowerName.startsWith("use")) purpose = "Custom Hook — reusable logic extracted from components";
    else if (lowerPath.includes("util") || lowerPath.includes("lib")) purpose = "Utility/Library — shared helper functions";
    else if (lowerPath.includes("api/") || lowerPath.includes("route")) purpose = "API Route — server-side endpoint handler";
    else if (lowerPath.includes("context")) purpose = "Context Provider — global state management";
    else if (lowerPath.includes("middleware")) purpose = "Middleware — intercepts requests before processing";
    else if (lowerName === "package.json") purpose = "Package manifest — project dependencies and scripts";
    else if (lowerName.includes("config")) purpose = "Configuration file — project or tool settings";
    else if (lowerName.includes(".css") || lowerName.includes(".scss")) purpose = "Stylesheet — defines visual appearance";
    else if (lowerName.includes("test") || lowerName.includes("spec")) purpose = "Test file — automated test cases";
    else if (ext === "md") purpose = "Documentation — project information and guides";

    return { lines, imports, exports, functions, classes, comments, deps, purpose };
  }, [file]);

  const complexityColors = {
    low: "text-green-400 border-green-500/30 bg-green-500/10",
    medium: "text-yellow-400 border-yellow-500/30 bg-yellow-500/10",
    high: "text-red-400 border-red-500/30 bg-red-500/10",
  };

  // Phase 4: Audio Tour Guide
  const speakExplanation = useCallback(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    const parts: string[] = [];
    if (aiExplanation?.tlDr) parts.push(aiExplanation.tlDr);
    if (aiExplanation?.analogy) parts.push(`Here is a real-world analogy: ${aiExplanation.analogy}`);
    if (aiExplanation?.whyShouldICare) parts.push(`Why should you care? ${aiExplanation.whyShouldICare}`);

    if (parts.length === 0) return;

    const utterance = new SpeechSynthesisUtterance(parts.join(". "));
    utterance.rate = 0.95;
    utterance.pitch = 1;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }, [aiExplanation, isSpeaking]);

  // Stop speaking when file changes
  useEffect(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, [file.path]);

  return (
    <div className="flex-1 overflow-auto p-4 space-y-5">
      {/* File Purpose */}
      <motion.div
        key={file.path + "-purpose"}
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        className="p-4 rounded-lg bg-card border border-border relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-1 h-full bg-primary" />
        <h4 className="font-bold text-white text-sm mb-2">What is this file?</h4>
        <p className="text-sm text-gray-400 leading-relaxed mb-3">
          {aiExplanation?.purpose || fileAnalysis.purpose}
        </p>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2 bg-white/5 rounded border border-white/10">
            <div className="text-lg font-bold text-white">{fileAnalysis.lines}</div>
            <div className="text-[10px] text-gray-500 uppercase tracking-wider">Lines</div>
          </div>
          <div className="p-2 bg-white/5 rounded border border-white/10">
            <div className="text-lg font-bold text-white">{fileAnalysis.functions}</div>
            <div className="text-[10px] text-gray-500 uppercase tracking-wider">Functions</div>
          </div>
          <div className="p-2 bg-white/5 rounded border border-white/10">
            <div className="text-lg font-bold text-white">{fileAnalysis.imports}</div>
            <div className="text-[10px] text-gray-500 uppercase tracking-wider">Imports</div>
          </div>
        </div>
      </motion.div>

      {/* AI Explanation Button / Result */}
      <motion.div
        key={file.path + "-ai"}
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.05 }}
        className="space-y-3"
      >
        {!aiExplanation && !aiLoading && (
          <button
            onClick={fetchAIExplanation}
            className="w-full py-3 flex items-center justify-center gap-2 bg-primary/10 border border-primary/20 text-primary rounded-lg text-xs font-bold uppercase tracking-widest hover:bg-primary hover:text-white transition-all group"
          >
            <Sparkles className="w-4 h-4 group-hover:animate-pulse" /> Get Deep AI Explanation
          </button>
        )}

        {aiLoading && (
          <div className="p-4 rounded-lg bg-primary/5 border border-primary/20 flex items-center gap-3">
            <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin shrink-0" />
            <div>
              <div className="text-xs text-white font-bold">Gemini Deep Analysis in Progress...</div>
              <div className="text-[10px] text-gray-500 font-mono mt-0.5">Auditing security, data flow, and architecture</div>
            </div>
          </div>
        )}

        {aiError && (
          <div className="p-4 rounded-lg bg-yellow-500/5 border border-yellow-500/20 text-yellow-300 text-xs">
            <strong className="block mb-1">⚠ {aiError}</strong>
            <button onClick={fetchAIExplanation} className="text-yellow-500 underline">Retry</button>
          </div>
        )}

        {aiExplanation && (
          <>
            {/* Health & Complexity Badge Bar */}
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#0A0A0A] border border-border">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${complexityColors[aiExplanation.complexity] || complexityColors.medium}`}>
                  {aiExplanation.complexity} complexity
                </span>
                {typeof aiExplanation.refactorScore === "number" && (
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold font-mono border ${
                    aiExplanation.refactorScore >= 80 ? "text-green-400 border-green-500/30 bg-green-500/10" :
                    aiExplanation.refactorScore >= 60 ? "text-yellow-400 border-yellow-500/30 bg-yellow-500/10" :
                    "text-red-400 border-red-500/30 bg-red-500/10"
                  }`}>
                    Health: {aiExplanation.refactorScore}/100
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {/* Phase 4: Audio Tour Listen button */}
                <button
                  onClick={speakExplanation}
                  className={`p-1 rounded-lg border transition-all ${
                    isSpeaking
                      ? "border-primary bg-primary/20 text-primary"
                      : "border-border bg-card/60 text-gray-400 hover:text-white hover:border-primary/40"
                  }`}
                  title={isSpeaking ? "Stop Speaking" : "Listen to Summary"}
                >
                  {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                </button>
                <button
                  onClick={fetchAIExplanation}
                  className="text-[10px] text-gray-500 hover:text-primary underline"
                >
                  Re-scan
                </button>
              </div>
            </div>

            {/* Tabs bar */}
            <div className="flex gap-1 bg-card border border-border rounded-xl p-1">
              {[
                { id: "overview", label: "Overview", icon: FileText },
                { id: "mechanism", label: "Data Flow", icon: Activity },
                { id: "security", label: "Security", icon: ShieldCheck },
                { id: "suggestions", label: "Perf & Tips", icon: Zap },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-1 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all ${
                      isActive ? "bg-primary text-white shadow-sm" : "text-gray-500 hover:text-gray-300"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* TAB 1: OVERVIEW */}
            {activeTab === "overview" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
                {/* ELI5 TL;DR Card */}
                {aiExplanation.tlDr && (
                  <div className="p-4 rounded-lg bg-gradient-to-r from-primary/10 to-purple-500/10 border border-primary/30 relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-primary to-purple-500" />
                    <div className="text-[10px] text-primary uppercase font-bold tracking-widest mb-1.5 flex items-center gap-1.5">
                      <Sparkles className="w-3 h-3" /> Plain English Summary
                    </div>
                    <p className="text-sm text-white font-medium leading-relaxed">{aiExplanation.tlDr}</p>
                  </div>
                )}

                {/* Why Should I Care Card */}
                {aiExplanation.whyShouldICare && (
                  <div className="p-3.5 rounded-lg bg-red-500/5 border border-red-500/20 flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-[10px] text-red-400 uppercase font-bold tracking-wider mb-0.5">Why Should I Care?</div>
                      <p className="text-xs text-gray-300 leading-relaxed">{aiExplanation.whyShouldICare}</p>
                    </div>
                  </div>
                )}

                <div className="p-4 rounded-lg bg-card border border-border">
                  <h4 className="font-bold text-white text-xs mb-2 uppercase tracking-wider flex items-center gap-2">
                    <Zap className="w-3.5 h-3.5 text-yellow-500" /> How It Works
                  </h4>
                  <p className="text-xs text-gray-300 leading-relaxed">{aiExplanation.howItWorks}</p>
                </div>

                <div className="p-4 rounded-lg bg-card border border-border">
                  <h4 className="font-bold text-white text-xs mb-2 uppercase tracking-wider flex items-center gap-2">
                    <Lightbulb className="w-3.5 h-3.5 text-blue-400" /> Why It Exists
                  </h4>
                  <p className="text-xs text-gray-300 leading-relaxed">{aiExplanation.whyItExists}</p>
                </div>

                {aiExplanation.analogy && (
                  <div className="p-3.5 rounded-lg bg-[#0A0A0A] border border-yellow-500/20 flex items-start gap-2.5">
                    <span className="text-base mt-0.5">💡</span>
                    <div>
                      <div className="text-[10px] text-yellow-500 uppercase font-bold tracking-wider mb-0.5">Real-World Analogy</div>
                      <p className="text-xs text-gray-300 leading-relaxed italic">&quot;{aiExplanation.analogy}&quot;</p>
                    </div>
                  </div>
                )}

                {/* Jargon Buster Glossary */}
                {aiExplanation.jargonBuster && aiExplanation.jargonBuster.length > 0 && (
                  <div className="rounded-lg bg-card border border-border overflow-hidden">
                    <button
                      onClick={() => setShowJargon(!showJargon)}
                      className="w-full p-3 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-gray-400 hover:text-white transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        <BookOpen className="w-3.5 h-3.5 text-cyan-400" /> Jargon Buster ({aiExplanation.jargonBuster.length} terms)
                      </span>
                      <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showJargon ? "rotate-180" : ""}`} />
                    </button>
                    {showJargon && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="px-3 pb-3 space-y-2">
                        {aiExplanation.jargonBuster.map((entry, idx) => (
                          <div key={idx} className="flex gap-2 text-xs">
                            <span className="px-1.5 py-0.5 bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 rounded font-mono shrink-0 text-[10px]">{entry.term}</span>
                            <span className="text-gray-400 leading-relaxed">{entry.definition}</span>
                          </div>
                        ))}
                      </motion.div>
                    )}
                  </div>
                )}

                {aiExplanation.keyExports?.length > 0 && (
                  <div className="p-3 rounded-lg bg-card border border-border">
                    <div className="text-[10px] text-gray-500 uppercase tracking-wider font-bold mb-1.5">Key Exports</div>
                    <div className="flex flex-wrap gap-1.5">
                      {aiExplanation.keyExports.map((ex, idx) => (
                        <span key={`${ex}-${idx}`} className="px-2 py-0.5 bg-primary/10 border border-primary/20 text-primary rounded font-mono text-[10px]">
                          {ex}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* TAB 2: DATA FLOW & FUNCTIONS */}
            {activeTab === "mechanism" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
                <div className="p-4 rounded-lg bg-card border border-border">
                  <h4 className="font-bold text-white text-xs mb-2 uppercase tracking-wider flex items-center gap-2">
                    <Activity className="w-3.5 h-3.5 text-green-400" /> Data Flow &amp; Execution
                  </h4>
                  <p className="text-xs text-gray-300 leading-relaxed">
                    {aiExplanation.dataFlow || "No specific data flow reported for this file."}
                  </p>
                </div>

                {aiExplanation.keyFunctions && aiExplanation.keyFunctions.length > 0 ? (
                  <div className="p-4 rounded-lg bg-card border border-border space-y-2">
                    <h4 className="font-bold text-white text-xs mb-2 uppercase tracking-wider flex items-center gap-2">
                      <Cpu className="w-3.5 h-3.5 text-purple-400" /> Major Functions / Symbols
                    </h4>
                    <ul className="space-y-1.5">
                      {aiExplanation.keyFunctions.map((fn, idx) => (
                        <li key={idx} className="text-xs text-gray-300 flex items-start gap-2 font-mono">
                          <span className="text-primary mt-0.5">•</span>
                          <span>{fn}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="p-4 rounded-lg bg-card border border-border text-center text-gray-500 text-xs">
                    No individual functions highlighted for this file.
                  </div>
                )}
              </motion.div>
            )}

            {/* TAB 3: SECURITY & HEALTH */}
            {activeTab === "security" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
                <div className="p-4 rounded-lg bg-card border border-border">
                  <h4 className="font-bold text-white text-xs mb-2 uppercase tracking-wider flex items-center gap-2">
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-400" /> Security Audit
                  </h4>
                  <p className="text-xs text-gray-300 leading-relaxed">
                    {aiExplanation.securityAudit || "No major security risks detected."}
                  </p>
                </div>

                {file.name.includes(".env") || file.path.includes("config") ? (
                  <div className="p-3.5 rounded-lg bg-yellow-500/10 border border-yellow-500/30 flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-yellow-500 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-[10px] text-yellow-500 uppercase font-bold tracking-wider mb-0.5">Sensitive Config File</div>
                      <p className="text-xs text-gray-300 leading-relaxed">
                        Ensure secrets or production API keys in this file are never committed to public git repositories.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 rounded-lg bg-green-500/5 border border-green-500/20 flex items-center gap-2 text-xs text-green-400">
                    <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                    <span>File checked for secrets and common vulnerability patterns.</span>
                  </div>
                )}
              </motion.div>
            )}

            {/* TAB 4: SUGGESTIONS & PERF */}
            {activeTab === "suggestions" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
                {aiExplanation.performanceNotes && (
                  <div className="p-4 rounded-lg bg-card border border-border">
                    <h4 className="font-bold text-white text-xs mb-2 uppercase tracking-wider flex items-center gap-2">
                      <Zap className="w-3.5 h-3.5 text-yellow-500" /> Performance Assessment
                    </h4>
                    <p className="text-xs text-gray-300 leading-relaxed">
                      {aiExplanation.performanceNotes}
                    </p>
                  </div>
                )}

                {aiExplanation.suggestions?.length > 0 ? (
                  <div className="p-4 rounded-lg bg-card border border-border">
                    <h4 className="font-bold text-white text-xs mb-2.5 uppercase tracking-wider">💡 Improvement Suggestions</h4>
                    <ul className="space-y-2">
                      {aiExplanation.suggestions.map((s, i) => (
                        <li key={i} className="text-xs text-gray-300 flex items-start gap-2">
                          <span className="text-primary mt-0.5">•</span> <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="p-4 rounded-lg bg-card border border-border text-center text-gray-500 text-xs">
                    No specific improvement suggestions for this file.
                  </div>
                )}
              </motion.div>
            )}
          </>
        )}
      </motion.div>

      {/* Dependencies */}
      {fileAnalysis.deps.length > 0 && (
        <motion.div
          key={file.path + "-deps"}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className="p-4 rounded-lg glass border border-border"
        >
          <h4 className="font-bold text-white text-sm mb-2 flex items-center gap-2">
            <Info className="w-4 h-4 text-blue-400" /> External Dependencies
          </h4>
          <div className="flex flex-wrap gap-2">
            {fileAnalysis.deps.map((dep) => (
              <span
                key={dep}
                className="px-2 py-1 text-xs bg-white/5 border border-white/10 rounded font-mono"
              >
                {dep}
              </span>
            ))}
          </div>
        </motion.div>
      )}

      {/* Phase 2: File Q&A Widget */}
      {aiExplanation && (
        <motion.div
          key={file.path + "-qa"}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.15 }}
        >
          <FileQA
            filePath={file.path}
            fileName={file.name}
            fileContent={file.content}
            aiSummary={aiExplanation.tlDr || aiExplanation.purpose}
            projectName={analysis?.projectName}
          />
        </motion.div>
      )}

      {/* Project Overview */}
      {analysis && (
        <motion.div
          key="project-overview"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="p-4 rounded-lg bg-[#0A0A0A] border border-border"
        >
          <h4 className="font-bold text-white text-sm mb-3 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-primary" /> Project Overview
          </h4>
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-gray-500">Total Files</span>
              <span className="text-white font-mono">{analysis.totalFiles}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-gray-500">Total Size</span>
              <span className="text-white font-mono">{analysis.totalSize}</span>
            </div>
            {analysis.frameworks.length > 0 && (
              <div className="pt-2 border-t border-border/50">
                <span className="text-xs text-gray-500 block mb-2">Frameworks</span>
                <div className="flex flex-wrap gap-1.5">
                  {analysis.frameworks.map((fw) => (
                    <span
                      key={fw}
                      className="px-2 py-0.5 text-[10px] bg-primary/10 text-primary border border-primary/20 rounded-full font-bold uppercase tracking-wider"
                    >
                      {fw}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* Language Breakdown */}
      {analysis && analysis.languages.length > 0 && (
        <motion.div
          key="languages"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          className="p-4 rounded-lg bg-[#0A0A0A] border border-border"
        >
          <h4 className="font-bold text-white text-sm mb-3 flex items-center gap-2">
            <Layers className="w-4 h-4 text-purple-400" /> Languages
          </h4>
          <div className="space-y-2">
            {analysis.languages.map((lang) => (
              <div key={lang.name} className="flex items-center gap-2">
                <div
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: lang.color }}
                />
                <span className="text-xs text-gray-400 flex-1">{lang.name}</span>
                <span className="text-xs text-white font-mono">{lang.count}</span>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}

// ── Main Dashboard ─────────────────────────────────────────────────
export default function Dashboard() {
  const { files, fileTree, selectedFile, selectFile, isLoaded, analysis } = useProject();
  const [searchQuery, setSearchQuery] = useState("");
  const [panelWidth, setPanelWidth] = useState<"standard" | "wide">("standard");

  // Filter file tree based on search
  const filterTree = useCallback(
    (nodes: TreeNode[], query: string): TreeNode[] => {
      if (!query) return nodes;
      const lower = query.toLowerCase();
      return nodes
        .map((node) => {
          if (node.type === "file") {
            return node.name.toLowerCase().includes(lower) ? node : null;
          }
          const filteredChildren = filterTree(node.children || [], query);
          return filteredChildren.length > 0
            ? { ...node, children: filteredChildren }
            : null;
        })
        .filter(Boolean) as TreeNode[];
    },
    []
  );

  const displayTree = useMemo(
    () => filterTree(fileTree, searchQuery),
    [fileTree, searchQuery, filterTree]
  );

  // Empty state
  if (!isLoaded || files.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
        <div className="w-20 h-20 rounded-2xl bg-card border border-border flex items-center justify-center mb-6">
          <GitBranch className="w-10 h-10 text-gray-600" />
        </div>
        <h2 className="font-display text-3xl text-white uppercase tracking-widest mb-3">
          No Project <span className="text-primary">Loaded</span>
        </h2>
        <p className="text-gray-500 max-w-md mb-6">
          Import a codebase from the home page or click the{" "}
          <span className="text-primary font-bold">+</span> button above to
          get started. Paste a GitHub URL or select a local folder.
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full">
      {/* File Explorer */}
      <div className="w-64 border-r border-border/50 bg-[#050505]/80 flex flex-col shrink-0">
        <div className="p-4 border-b border-border/50">
          <div className="relative">
            <Search className="absolute left-2.5 top-2 w-4 h-4 text-gray-500" />
            <input
              type="text"
              placeholder="Search files..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-card border border-border rounded pl-9 pr-3 py-1.5 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-primary/50"
            />
          </div>
          <div className="mt-2 text-[10px] text-gray-600 font-mono uppercase tracking-wider">
            {files.length} files indexed
          </div>
        </div>
        <div className="flex-1 overflow-auto p-1">
          {displayTree.map((node) => (
            <FileTreeItem
              key={node.path}
              node={node}
              depth={0}
              selectedPath={selectedFile?.path || ""}
              onSelect={selectFile}
            />
          ))}
        </div>
      </div>

      {/* Code View & Analysis */}
      <div className="flex-1 flex flex-col bg-[#020202]">
        {/* Code Header */}
        <div className="h-12 border-b border-border/50 flex items-center px-4 justify-between glass shrink-0">
          <div className="flex items-center gap-2 text-sm text-gray-300">
            <FileCode2 className="w-4 h-4 text-primary" />
            <span className="font-mono truncate">{selectedFile?.path || "No file selected"}</span>
            {selectedFile && (
              <span className="text-xs text-gray-600 ml-2">
                {selectedFile.content.split("\n").length} lines
              </span>
            )}
          </div>
          {/* Phase 3: Executive Briefing button */}
          {analysis && (
            <ExecutiveModal
              projectName={analysis.projectName}
              totalFiles={analysis.totalFiles}
              totalSize={analysis.totalSize}
              frameworks={analysis.frameworks}
              languages={analysis.languages}
              files={files.map(f => ({ path: f.path, size: f.content.length }))}
            />
          )}
        </div>

        {/* Phase 5: Dependency Banner */}
        {selectedFile && (() => {
          const importMatches = selectedFile.content.match(/from\s+['"]([^'"]+)['"]/g) || [];
          const importsFrom = importMatches
            .map((m: string) => m.replace(/from\s+['"]/, "").replace(/['"]/, ""))
            .filter((v: string, i: number, a: string[]) => a.indexOf(v) === i)
            .slice(0, 8);
          const baseName = selectedFile.name.replace(/\.[^.]+$/, "");
          const importedBy = (baseName && baseName.length >= 2)
            ? Array.from(new Set(
                files
                  .filter(f => f.path !== selectedFile.path && f.content.includes(baseName))
                  .map(f => f.name)
              )).slice(0, 6)
            : [];
          return (importsFrom.length > 0 || importedBy.length > 0) ? (
            <div className="px-4 py-2 border-b border-border/50 bg-[#050505] flex items-center gap-4 text-[10px] overflow-x-auto shrink-0">
              {importsFrom.length > 0 && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-gray-600 uppercase font-bold tracking-wider">Depends on:</span>
                  {importsFrom.map((dep: string, idx: number) => (
                    <span key={`${dep}-${idx}`} className="px-1.5 py-0.5 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded font-mono">{dep.split('/').pop()}</span>
                  ))}
                </div>
              )}
              {importedBy.length > 0 && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-gray-600 uppercase font-bold tracking-wider">Used by:</span>
                  {importedBy.map((name: string, idx: number) => (
                    <span key={`${name}-${idx}`} className="px-1.5 py-0.5 bg-green-500/10 border border-green-500/20 text-green-400 rounded font-mono">{name}</span>
                  ))}
                </div>
              )}
            </div>
          ) : null;
        })()}

        <div className="flex-1 flex overflow-hidden">
          {/* Code Area */}
          <div className="flex-1 overflow-auto relative">
            {selectedFile ? (
              <CodeBlock
                code={selectedFile.content}
                extension={selectedFile.extension}
                showLineNumbers={true}
              />
            ) : (
              <div className="flex items-center justify-center h-full text-gray-600">
                Select a file from the explorer
              </div>
            )}
          </div>

          {/* AI Explanation Panel */}
          <div className={`${panelWidth === "wide" ? "w-[560px]" : "w-96"} border-l border-border/50 bg-[#050505] flex flex-col shrink-0 transition-all duration-300`}>
            <div className="p-4 border-b border-border/50 flex items-center justify-between">
              <div>
                <div className="font-display text-lg uppercase tracking-wider text-white mb-1 flex items-center gap-2">
                  <Play className="w-4 h-4 text-primary fill-primary" /> AI Analysis
                </div>
                <p className="text-xs text-gray-400">
                  {analysis?.projectName || "Project"} — {analysis?.totalFiles || 0} files scanned
                </p>
              </div>
              <button
                onClick={() => setPanelWidth(w => w === "standard" ? "wide" : "standard")}
                className="p-1.5 rounded-lg border border-border bg-card/60 text-gray-400 hover:text-white hover:border-primary/40 transition-all shrink-0"
                title={panelWidth === "standard" ? "Expand Panel Width" : "Standard Panel Width"}
              >
                {panelWidth === "standard" ? <Maximize2 className="w-4 h-4" /> : <Minimize2 className="w-4 h-4" />}
              </button>
            </div>

            {selectedFile ? (
              <AnalysisPanel file={selectedFile} />
            ) : (
              <div className="flex-1 flex items-center justify-center p-6 text-center text-gray-600 text-sm">
                Select a file to view analysis
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
