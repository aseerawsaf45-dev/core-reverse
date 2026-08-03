"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  Play, Map, Volume2, VolumeX, Sparkles, RefreshCw, GitBranch,
  Code2, Eye, ChevronRight, Lightbulb, BookOpen, Layers,
  AlertTriangle, Shield, Compass, Rewind, SkipForward, FileCode2,
  CheckCircle2, ArrowRight, Dices, Copy, Check, Trophy, ExternalLink, Zap
} from "lucide-react";
import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { useProject } from "@/context/ProjectContext";
import Link from "next/link";
import CodeBlock from "@/components/CodeBlock";
import StoryDepthTabs, { DepthLevel } from "./components/StoryDepthTabs";
import StoryBranchCard from "./components/StoryBranchCard";
import StoryTreeModal from "./components/StoryTreeModal";
import { StoryChapterResponse, StoryBranch } from "@/app/api/story/chapter/route";

export default function StoryPage() {
  const { files, isLoaded, projectName } = useProject();

  // Find a smart default starting file
  const initialFile = useMemo(() => {
    if (!files || files.length === 0) return null;
    const layout = files.find(f => f.path.toLowerCase().includes("layout.tsx") || f.path.toLowerCase().includes("layout.jsx"));
    if (layout) return layout;
    const pkg = files.find(f => f.name.toLowerCase() === "package.json");
    if (pkg) return pkg;
    const appPage = files.find(f => f.path.toLowerCase().includes("page.tsx") || f.path.toLowerCase().includes("page.jsx"));
    if (appPage) return appPage;
    return files[0];
  }, [files]);

  const [currentPath, setCurrentPath] = useState<string>("");
  const [visitedPaths, setVisitedPaths] = useState<string[]>([]);
  const [depthLevel, setDepthLevel] = useState<DepthLevel>(1);
  const [chapterCache, setChapterCache] = useState<Record<string, StoryChapterResponse>>({});
  const [loading, setLoading] = useState<boolean>(false);
  const [isTreeModalOpen, setIsTreeModalOpen] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [copiedPath, setCopiedPath] = useState<boolean>(false);
  const [generationTimeMs, setGenerationTimeMs] = useState<number | null>(null);
  const narrativeContainerRef = useRef<HTMLDivElement>(null);

  // Initialize currentPath when files load
  useEffect(() => {
    if (initialFile && !currentPath) {
      setCurrentPath(initialFile.path);
      setVisitedPaths([initialFile.path]);
    }
  }, [initialFile, currentPath]);

  const currentFile = useMemo(() => {
    return files.find(f => f.path === currentPath) || null;
  }, [files, currentPath]);

  // Calculate Adventure XP and Rank
  const totalXP = useMemo(() => visitedPaths.length * 250, [visitedPaths]);
  const adventureRank = useMemo(() => {
    const count = visitedPaths.length;
    if (count >= 15) return { title: "Senior System Architect", color: "text-purple-400 bg-purple-500/20 border-purple-500/40" };
    if (count >= 8) return { title: "Codebase Specialist", color: "text-cyan-400 bg-cyan-500/20 border-cyan-500/40" };
    if (count >= 3) return { title: "Architecture Detective", color: "text-blue-400 bg-blue-500/20 border-blue-500/40" };
    return { title: "Codebase Explorer", color: "text-green-400 bg-green-500/20 border-green-500/40" };
  }, [visitedPaths]);

  // Fetch AI Chapter with instant localStorage caching + lightning-fast API backend
  const fetchChapter = useCallback(async (targetFile: typeof currentFile, forceRefresh = false) => {
    if (!targetFile) return;

    const cacheKey = `core_reverse_story_cache_${targetFile.path}`;

    if (!forceRefresh) {
      if (chapterCache[targetFile.path]) {
        if (chapterCache[targetFile.path].generatedInMs) {
          setGenerationTimeMs(chapterCache[targetFile.path].generatedInMs || null);
        }
        return;
      }

      if (typeof window !== "undefined") {
        const cached = localStorage.getItem(cacheKey);
        if (cached) {
          try {
            const parsed: StoryChapterResponse = JSON.parse(cached);
            if (parsed && parsed.title && Array.isArray(parsed.branches)) {
              setChapterCache(prev => ({ ...prev, [targetFile.path]: parsed }));
              if (parsed.generatedInMs) {
                setGenerationTimeMs(parsed.generatedInMs);
              }
              return;
            }
          } catch (e) {
            localStorage.removeItem(cacheKey);
          }
        }
      }
    }

    setLoading(true);
    const startFetch = Date.now();
    try {
      const res = await fetch("/api/story/chapter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filePath: targetFile.path,
          fileName: targetFile.name,
          fileContent: targetFile.content,
          projectName,
          projectFiles: files.slice(0, 40).map(f => ({ path: f.path })),
          visitedPaths,
          forceAI: forceRefresh,
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to fetch chapter");
      }

      const data: StoryChapterResponse = await res.json();
      setChapterCache(prev => ({
        ...prev,
        [targetFile.path]: data,
      }));

      const elapsed = Date.now() - startFetch;
      setGenerationTimeMs(data.generatedInMs || elapsed);

      if (typeof window !== "undefined") {
        localStorage.setItem(cacheKey, JSON.stringify(data));
      }
    } catch (error) {
      console.error("Story Chapter fetch error:", error);
    } finally {
      setLoading(false);
    }
  }, [chapterCache, files, projectName, visitedPaths]);

  useEffect(() => {
    if (currentFile) {
      fetchChapter(currentFile, false);
    }
  }, [currentPath, currentFile, fetchChapter]);

  const currentChapter = currentPath ? chapterCache[currentPath] : null;

  // Web Speech API Voice Narration
  const speakChapter = useCallback(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    if (!currentChapter) return;

    const parts: string[] = [];
    parts.push(`Chapter: ${currentChapter.title}. ${currentChapter.subtitle}.`);

    if (depthLevel === 1) {
      parts.push(currentChapter.level1_eli5);
    } else if (depthLevel === 2) {
      parts.push(currentChapter.level2_flow);
    } else if (depthLevel === 3) {
      parts.push(currentChapter.level3_walkthrough);
    } else if (depthLevel === 4) {
      parts.push(currentChapter.level4_impact);
    } else if (depthLevel === 5) {
      parts.push(currentChapter.level5_architect);
    }

    const utterance = new SpeechSynthesisUtterance(parts.join(" "));
    utterance.rate = 0.95;
    utterance.pitch = 1;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }, [currentChapter, depthLevel, isSpeaking]);

  useEffect(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, [currentPath, depthLevel]);

  // Navigate to branch
  const handleSelectBranch = (targetPath: string) => {
    const targetFile = files.find(f => f.path === targetPath);
    if (!targetFile) return;

    setCurrentPath(targetPath);
    setDepthLevel(1);
    setVisitedPaths(prev => {
      if (prev[prev.length - 1] === targetPath) return prev;
      return [...prev, targetPath];
    });

    if (narrativeContainerRef.current) {
      narrativeContainerRef.current.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Surprise Quest — Jump to a random unvisited file!
  const handleRandomQuest = () => {
    if (files.length === 0) return;
    const unvisited = files.filter(f => !visitedPaths.includes(f.path));
    const candidate = unvisited.length > 0
      ? unvisited[Math.floor(Math.random() * unvisited.length)]
      : files[Math.floor(Math.random() * files.length)];
    handleSelectBranch(candidate.path);
  };

  const handleResetStory = () => {
    if (initialFile) {
      setCurrentPath(initialFile.path);
      setVisitedPaths([initialFile.path]);
      setDepthLevel(1);
    }
  };

  const handleCopyPath = () => {
    if (!currentPath) return;
    navigator.clipboard.writeText(currentPath);
    setCopiedPath(true);
    setTimeout(() => setCopiedPath(false), 2000);
  };

  const getExplanationContent = () => {
    if (!currentChapter) return "";
    switch (depthLevel) {
      case 1:
        return currentChapter.level1_eli5;
      case 2:
        return currentChapter.level2_flow;
      case 3:
        return currentChapter.level3_walkthrough;
      case 4:
        return currentChapter.level4_impact;
      case 5:
        return currentChapter.level5_architect;
      default:
        return currentChapter.level1_eli5;
    }
  };

  if (!isLoaded || files.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center p-12 bg-[#050505]">
        <FileCode2 className="w-16 h-16 text-gray-700 mb-6" />
        <h2 className="font-display text-3xl text-white uppercase tracking-widest mb-3">
          No Project <span className="text-primary">Loaded</span>
        </h2>
        <p className="text-gray-500 max-w-md mb-6">
          Import a codebase to generate an interactive Choose-Your-Own-Adventure story RPG.
        </p>
        <Link href="/" className="px-6 py-3 bg-primary text-white font-bold rounded-xl glow-red uppercase tracking-widest text-sm">
          Import Project
        </Link>
      </div>
    );
  }

  return (
    <div className="h-full w-full flex flex-col bg-[#050505] overflow-hidden">
      {/* ── Cinematic Cybernetic Header ── */}
      <div className="h-16 border-b border-border/50 flex items-center justify-between px-6 glass shrink-0 bg-[#06060A]/90">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-primary/20 border border-primary/40 flex items-center justify-center text-primary shadow-sm">
            <Play className="w-5 h-5 fill-primary" />
          </div>
          <div>
            <h1 className="font-display text-lg uppercase tracking-widest text-white leading-none flex items-center gap-2">
              <span>Code Story <span className="text-primary">RPG Mode</span></span>
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-primary/20 text-primary border border-primary/40 font-mono flex items-center gap-1">
                <Zap className="w-3 h-3 text-yellow-400 fill-yellow-400" />
                {generationTimeMs ? `Deep Engine (${generationTimeMs}ms)` : "Instant Synthesis"}
              </span>
            </h1>
            <p className="text-[10px] text-gray-500 font-mono mt-0.5">
              {projectName} · Chapter {visitedPaths.length} of {files.length} available
            </p>
          </div>
        </div>

        {/* Adventure Controls */}
        <div className="flex items-center gap-2.5">
          {/* Refresh Chapter */}
          <button
            onClick={() => currentFile && fetchChapter(currentFile, true)}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-card/60 border border-border text-gray-400 hover:text-white hover:border-primary/50 transition-colors text-xs font-bold uppercase tracking-wider"
            title="Force Regenerate Deep Story Chapter"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-primary" : ""}`} />
            <span>{loading ? "Synthesizing..." : "Regenerate"}</span>
          </button>

          {/* Surprise Quest Button */}
          <button
            onClick={handleRandomQuest}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-purple-500/20 to-primary/20 border border-purple-500/40 hover:border-primary/60 text-purple-300 hover:text-white transition-all text-xs font-bold uppercase tracking-wider"
            title="Jump to a Surprise Coding Quest in an unvisited file!"
          >
            <Dices className="w-4 h-4 text-purple-400" />
            <span>Surprise Quest</span>
          </button>

          {/* Audio Narration Button */}
          <button
            onClick={speakChapter}
            disabled={!currentChapter}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition-all text-xs font-bold uppercase tracking-wider ${
              isSpeaking
                ? "border-primary bg-primary/20 text-primary"
                : "border-border bg-card/60 text-gray-400 hover:text-white hover:border-primary/40"
            }`}
            title={isSpeaking ? "Stop Voice Narration" : "Listen to Chapter Out Loud"}
          >
            {isSpeaking ? <VolumeX className="w-4 h-4 animate-pulse" /> : <Volume2 className="w-4 h-4" />}
            <span>{isSpeaking ? "Speaking..." : "Listen"}</span>
          </button>

          {/* Adventure Map Button */}
          <button
            onClick={() => setIsTreeModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-card/80 border border-border hover:border-primary/50 text-gray-300 hover:text-white transition-all text-xs font-bold uppercase tracking-wider"
          >
            <Map className="w-4 h-4 text-primary" />
            <span>Adventure Map ({visitedPaths.length})</span>
          </button>
        </div>
      </div>

      {/* ── RPG Quest Progress Bar ── */}
      <div className="px-6 py-2.5 bg-[#08080E] border-b border-border/50 flex flex-wrap items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border font-mono ${adventureRank.color}`}>
            ★ {adventureRank.title}
          </span>
          <span className="text-xs font-mono text-gray-400">
            Total Mastery XP: <strong className="text-primary">{totalXP.toLocaleString()} XP</strong>
          </span>
        </div>

        <div className="flex items-center gap-2 w-48">
          <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-primary to-purple-500 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, Math.round((visitedPaths.length / Math.max(1, files.length)) * 100))}%` }}
            />
          </div>
          <span className="text-[10px] font-mono text-gray-500">
            {Math.min(100, Math.round((visitedPaths.length / Math.max(1, files.length)) * 100))}%
          </span>
        </div>
      </div>

      {/* ── Main RPG Split View ── */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Visited History Sidebar */}
        <div className="w-64 border-r border-border/50 bg-[#07070A] flex flex-col shrink-0">
          <div className="p-3 border-b border-border/50 flex items-center justify-between">
            <span className="text-[10px] text-gray-400 uppercase tracking-widest font-bold flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-primary" /> Your Story Path
            </span>
            <button
              onClick={handleResetStory}
              className="text-[10px] text-gray-500 hover:text-red-400 underline font-mono transition-colors"
            >
              Reset Quest
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
            {visitedPaths.map((path, idx) => {
              const isCurrent = path === currentPath;
              const fileName = path.split("/").pop() || path;
              return (
                <button
                  key={`${path}-${idx}`}
                  onClick={() => handleSelectBranch(path)}
                  className={`w-full text-left p-3 rounded-xl transition-all duration-200 border ${
                    isCurrent
                      ? "bg-primary/15 border-primary/50 text-white shadow-sm"
                      : "bg-transparent border-transparent hover:bg-white/5 text-gray-400 hover:text-gray-200"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-[10px] font-mono font-bold ${isCurrent ? "text-primary" : "text-gray-600"}`}>
                      #{String(idx + 1).padStart(2, "0")}
                    </span>
                    {isCurrent && (
                      <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                    )}
                  </div>
                  <div className="text-xs font-bold truncate">{fileName}</div>
                  <div className="text-[9px] text-gray-600 truncate font-mono mt-0.5">
                    {path}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="p-3 border-t border-border/50 bg-[#050508] text-[10px] text-gray-500 font-mono">
            Tip: Earn +100 XP every time you select a new branch card!
          </div>
        </div>

        {/* Center: Narrative & Progressive Explanations */}
        <div
          ref={narrativeContainerRef}
          className="flex-1 overflow-y-auto p-8 flex flex-col justify-between"
        >
          <div className="max-w-3xl mx-auto w-full space-y-6">
            {/* Chapter Header */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded bg-primary/10 border border-primary/30 text-primary text-[10px] font-bold uppercase tracking-widest font-mono">
                    Chapter #{visitedPaths.length}
                  </span>
                  <span className="text-gray-400 font-mono text-xs">{currentPath}</span>
                </div>

                <button
                  onClick={handleCopyPath}
                  className="flex items-center gap-1 text-[10px] font-mono text-gray-500 hover:text-white px-2 py-1 rounded bg-card/60 border border-border/50 transition-colors"
                >
                  {copiedPath ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedPath ? "Copied Path" : "Copy Path"}</span>
                </button>
              </div>

              {loading ? (
                <div className="py-6 space-y-3 animate-pulse">
                  <div className="h-8 bg-white/10 rounded w-3/4" />
                  <div className="h-4 bg-white/5 rounded w-1/2" />
                </div>
              ) : currentChapter ? (
                <div>
                  <h2 className="font-display text-3xl sm:text-4xl uppercase tracking-wider text-white leading-tight">
                    {currentChapter.title}
                  </h2>
                  <p className="text-primary font-mono text-sm mt-1">
                    {currentChapter.subtitle}
                  </p>
                </div>
              ) : null}
            </div>

            {/* 5-Level Progressive Disclosure Tabs */}
            <StoryDepthTabs
              currentLevel={depthLevel}
              onSelectLevel={setDepthLevel}
            />

            {/* Narrative Explanation Content */}
            {loading ? (
              <div className="p-6 rounded-2xl bg-card border border-border space-y-4 animate-pulse">
                <div className="h-4 bg-white/10 rounded w-full" />
                <div className="h-4 bg-white/10 rounded w-5/6" />
                <div className="h-4 bg-white/10 rounded w-4/6" />
              </div>
            ) : currentChapter ? (
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${currentPath}-${depthLevel}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="p-6 rounded-2xl bg-card border border-border relative overflow-hidden space-y-4 shadow-xl"
                >
                  <div className="absolute top-0 left-0 w-1.5 h-full bg-primary rounded-l-2xl" />

                  {/* Level Title Badge */}
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-400 font-mono">
                    {depthLevel === 1 && <span className="text-green-400">👶 Level 1: ELI5 & Plain English Story</span>}
                    {depthLevel === 2 && <span className="text-blue-400">🗺️ Level 2: Purpose & Data Flow</span>}
                    {depthLevel === 3 && <span className="text-cyan-400">🔍 Level 3: Interactive Code Walkthrough</span>}
                    {depthLevel === 4 && <span className="text-yellow-400">🛠️ Level 4: What Breaks & Edge Cases</span>}
                    {depthLevel === 5 && <span className="text-purple-400">🏛️ Level 5: Architect Masterclass</span>}
                  </div>

                  <p className="text-gray-200 text-sm leading-relaxed whitespace-pre-wrap">
                    {getExplanationContent()}
                  </p>
                </motion.div>
              </AnimatePresence>
            ) : null}

            {/* ── Choose Your Own Adventure Branch Cards ── */}
            {currentChapter && Array.isArray(currentChapter.branches) && currentChapter.branches.length > 0 && (
              <div className="space-y-4 pt-6 border-t border-border/50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <GitBranch className="w-5 h-5 text-primary" />
                    <h3 className="text-white font-bold text-base uppercase tracking-wider">
                      Choose Your Next Adventure Path
                    </h3>
                  </div>
                  <span className="text-xs text-gray-500 font-mono">
                    {currentChapter.branches.length} alternative story paths
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {currentChapter.branches.map((branch, idx) => (
                    <StoryBranchCard
                      key={`${branch.id}-${idx}`}
                      branch={branch}
                      onSelect={handleSelectBranch}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Code Viewer Panel */}
        <div className="w-[420px] border-l border-border/50 bg-[#030305] flex flex-col shrink-0">
          <div className="p-4 border-b border-border/50 flex items-center justify-between glass shrink-0">
            <div className="flex items-center gap-2 text-sm text-gray-300 min-w-0">
              <Eye className="w-4 h-4 text-primary shrink-0" />
              <span className="font-mono text-xs truncate max-w-[220px]">
                {currentFile?.name || "No file selected"}
              </span>
            </div>
            {currentFile && (
              <span className="text-[10px] text-gray-500 font-mono bg-card px-2 py-0.5 rounded border border-border/50">
                {currentFile.content.split("\n").length} lines
              </span>
            )}
          </div>

          <div className="flex-1 overflow-auto relative">
            {currentFile ? (
              <CodeBlock
                code={currentFile.content}
                extension={currentFile.extension}
                showLineNumbers={true}
              />
            ) : (
              <div className="flex items-center justify-center h-full text-gray-600 text-sm">
                Select a chapter to inspect code
              </div>
            )}
          </div>

          <div className="p-3 border-t border-border/50 bg-[#050508] flex items-center justify-between text-[10px] font-mono text-gray-500">
            <span>Codebase RPG Viewer</span>
            <span>{currentFile?.path || ""}</span>
          </div>
        </div>
      </div>

      {/* Adventure Map Modal */}
      <StoryTreeModal
        isOpen={isTreeModalOpen}
        onClose={() => setIsTreeModalOpen(false)}
        visitedPaths={visitedPaths}
        currentPath={currentPath}
        onJumpToPath={handleSelectBranch}
        onResetStory={handleResetStory}
      />
    </div>
  );
}
