"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  Target, Clock, ChevronRight, BookOpen, CheckCircle2, Circle,
  Lightbulb, Code2, HelpCircle, Wrench, ArrowRight, FileText,
  Map, Volume2, VolumeX, Sparkles, Trophy, GitBranch, Shield,
  AlertTriangle, RefreshCw, Layers, Zap
} from "lucide-react";
import { useProject } from "@/context/ProjectContext";
import Link from "next/link";
import { useState, useEffect, useCallback } from "react";
import RoadmapDepthTabs, { RoadmapDepthLevel } from "./components/RoadmapDepthTabs";
import RoadmapBranchCard from "./components/RoadmapBranchCard";
import RoadmapSkillTreeModal from "./components/RoadmapSkillTreeModal";
import { RoadmapGenerateResponse, RoadmapMilestone, RoadmapTrackBranch } from "@/app/api/roadmap/generate/route";

export default function RoadmapPage() {
  const { analysis, isLoaded, files, projectName } = useProject();
  const [roadmapData, setRoadmapData] = useState<RoadmapGenerateResponse | null>(null);
  const [openStep, setOpenStep] = useState<number>(0);
  const [depthLevel, setDepthLevel] = useState<RoadmapDepthLevel>(1);
  const [selectedBranches, setSelectedBranches] = useState<Record<number, RoadmapTrackBranch>>({});
  const [loading, setLoading] = useState<boolean>(false);
  const [isSkillTreeOpen, setIsSkillTreeOpen] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [generationTimeMs, setGenerationTimeMs] = useState<number | null>(null);

  const totalFiles = analysis?.totalFiles || files.length || 0;
  const complexity =
    totalFiles > 200 ? "Advanced" :
    totalFiles > 80  ? "Intermediate" :
    totalFiles > 20  ? "Beginner" : "Minimal";

  // Fetch Roadmap (with instant localStorage caching + lightning-fast API backend)
  const fetchRoadmap = useCallback(async (forceRefresh = false) => {
    if (!isLoaded || files.length === 0) return;

    const cacheKey = `core_reverse_roadmap_cache_${projectName || "default"}`;

    if (!forceRefresh && typeof window !== "undefined") {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        try {
          const parsed: RoadmapGenerateResponse = JSON.parse(cached);
          if (parsed && Array.isArray(parsed.milestones) && parsed.milestones.length > 0) {
            setRoadmapData(parsed);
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

    setLoading(true);
    const startFetch = Date.now();
    try {
      const res = await fetch("/api/roadmap/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectName,
          totalFiles,
          frameworks: analysis?.frameworks || [],
          languages: analysis?.languages || [],
          files: files.slice(0, 40).map(f => ({ path: f.path })),
          forceAI: forceRefresh,
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to generate AI roadmap");
      }

      const data: RoadmapGenerateResponse = await res.json();
      setRoadmapData(data);
      const elapsed = Date.now() - startFetch;
      setGenerationTimeMs(data.generatedInMs || elapsed);

      if (typeof window !== "undefined") {
        localStorage.setItem(cacheKey, JSON.stringify(data));
      }
    } catch (error) {
      console.error("Roadmap generation error:", error);
    } finally {
      setLoading(false);
    }
  }, [analysis, files, isLoaded, projectName, totalFiles]);

  useEffect(() => {
    if (isLoaded && files.length > 0 && !roadmapData && !loading) {
      fetchRoadmap(false);
    }
  }, [isLoaded, files, roadmapData, loading, fetchRoadmap]);

  const milestones = roadmapData?.milestones || [];
  const current = milestones[openStep] || null;

  // Web Speech API Audio Narration
  const speakMilestone = useCallback(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    if (!current) return;

    const parts: string[] = [];
    parts.push(`${current.title}. ${current.subtitle}.`);

    if (depthLevel === 1) {
      parts.push(current.level1_eli5);
    } else if (depthLevel === 2) {
      parts.push(current.level2_checklist);
    } else if (depthLevel === 3) {
      parts.push(current.level3_walkthrough);
    } else if (depthLevel === 4) {
      parts.push(current.level4_debugging);
    } else if (depthLevel === 5) {
      parts.push(current.level5_production);
    }

    const utterance = new SpeechSynthesisUtterance(parts.join(" "));
    utterance.rate = 0.95;
    utterance.pitch = 1;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }, [current, depthLevel, isSpeaking]);

  useEffect(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, [openStep, depthLevel]);

  const handleSelectBranch = (branch: RoadmapTrackBranch) => {
    if (!current) return;
    setSelectedBranches(prev => ({
      ...prev,
      [current.id]: branch,
    }));
  };

  const getExplanationContent = () => {
    if (!current) return "";
    switch (depthLevel) {
      case 1:
        return current.level1_eli5;
      case 2:
        return current.level2_checklist;
      case 3:
        return current.level3_walkthrough;
      case 4:
        return current.level4_debugging;
      case 5:
        return current.level5_production;
      default:
        return current.level1_eli5;
    }
  };

  if (!isLoaded || files.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center p-12 bg-[#050505]">
        <Target className="w-16 h-16 text-gray-700 mb-6" />
        <h2 className="font-display text-3xl text-white uppercase tracking-widest mb-3">
          No Project <span className="text-primary">Loaded</span>
        </h2>
        <p className="text-gray-500 max-w-md mb-6">
          Import a codebase to generate an AI-Powered Adaptive Roadmap with 5 progressive explanation depths and specialization branches.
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
            <Target className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="font-display text-lg uppercase tracking-widest text-white leading-none flex items-center gap-2">
              <span>Codebase <span className="text-primary">Adaptive Roadmap</span></span>
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-primary/20 text-primary border border-primary/40 font-mono flex items-center gap-1">
                <Zap className="w-3 h-3 text-yellow-400 fill-yellow-400" />
                {generationTimeMs ? `Deep Engine (${generationTimeMs}ms)` : "Instant Synthesis"}
              </span>
            </h1>
            <p className="text-[10px] text-gray-500 font-mono">
              {projectName} · {totalFiles} files · {roadmapData?.totalHours || "4-6 hrs"} estimated mastery
            </p>
          </div>
        </div>

        {/* Header Actions */}
        <div className="flex items-center gap-3">
          {/* Refresh AI Roadmap */}
          <button
            onClick={() => fetchRoadmap(true)}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-card/60 border border-border text-gray-400 hover:text-white hover:border-primary/50 transition-colors text-xs font-bold uppercase tracking-wider"
            title="Force Regenerate Deep Roadmap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-primary" : ""}`} />
            <span>{loading ? "Synthesizing..." : "Regenerate"}</span>
          </button>

          {/* Audio Tour Guide Button */}
          <button
            onClick={speakMilestone}
            disabled={!current || loading}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all text-xs font-bold uppercase tracking-wider ${
              isSpeaking
                ? "border-primary bg-primary/20 text-primary"
                : "border-border bg-card/60 text-gray-400 hover:text-white hover:border-primary/40"
            }`}
            title={isSpeaking ? "Stop Voice Narration" : "Listen to Milestone Out Loud"}
          >
            {isSpeaking ? <VolumeX className="w-4 h-4 animate-pulse" /> : <Volume2 className="w-4 h-4" />}
            <span>{isSpeaking ? "Speaking..." : "Listen"}</span>
          </button>

          {/* Adaptive Skill Tree Button */}
          <button
            onClick={() => setIsSkillTreeOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-card/80 border border-border hover:border-primary/50 text-gray-300 hover:text-white transition-all text-xs font-bold uppercase tracking-wider"
          >
            <Map className="w-4 h-4 text-primary" />
            <span>Skill Tree Map ({Object.keys(selectedBranches).length}/{milestones.length})</span>
          </button>
        </div>
      </div>

      {/* ── Main Split View ── */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar — Milestone Path */}
        <div className="w-72 border-r border-border/50 flex flex-col shrink-0 bg-[#080808]">
          {/* Stats Box */}
          <div className="grid grid-cols-2 gap-2 p-4 border-b border-border/50">
            <div className="p-3 rounded-xl bg-card border border-border text-center">
              <div className="text-lg font-display text-white">{complexity}</div>
              <div className="text-[9px] text-gray-500 uppercase tracking-wider">Complexity</div>
            </div>
            <div className="p-3 rounded-xl bg-card border border-border text-center">
              <div className="text-lg font-display text-primary">{Object.keys(selectedBranches).length} / {milestones.length}</div>
              <div className="text-[9px] text-gray-500 uppercase tracking-wider">Specialized</div>
            </div>
          </div>

          {/* Milestone Buttons */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {loading && milestones.length === 0 ? (
              <div className="space-y-3 p-2 animate-pulse">
                {[1, 2, 3, 4, 5].map(i => (
                  <div key={i} className="h-16 rounded-xl bg-white/5" />
                ))}
              </div>
            ) : (
              milestones.map((step, idx) => {
                const isSelected = openStep === idx;
                const selectedBranch = selectedBranches[step.id];

                return (
                  <button
                    key={step.id}
                    onClick={() => { setOpenStep(idx); setDepthLevel(1); }}
                    className={`w-full text-left p-4 rounded-xl border transition-all ${
                      isSelected
                        ? "bg-primary/10 border-primary/40 text-white shadow-sm"
                        : selectedBranch
                        ? "bg-card border-green-500/30 text-gray-200"
                        : "bg-card/40 border-border/50 text-gray-400 hover:text-gray-200 hover:border-border"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`w-7 h-7 rounded-full border-2 flex items-center justify-center shrink-0 text-xs font-bold mt-0.5 ${
                        selectedBranch
                          ? "bg-green-500 border-green-500 text-white"
                          : isSelected
                          ? "border-primary text-primary"
                          : "border-border text-gray-600"
                      }`}>
                        {selectedBranch ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-sm leading-tight truncate">{step.title}</div>
                        <div className="text-[10px] text-gray-500 truncate mt-0.5">{step.subtitle}</div>

                        {selectedBranch && (
                          <div className="inline-flex items-center gap-1 mt-1.5 px-1.5 py-0.5 rounded bg-green-500/10 border border-green-500/30 text-[9px] font-mono text-green-400">
                            🌿 {selectedBranch.badge}
                          </div>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Progress bar */}
          <div className="p-4 border-t border-border/50 bg-[#060606]">
            <div className="flex justify-between text-[10px] text-gray-500 mb-2">
              <span>SPECIALIZATION PROGRESS</span>
              <span>
                {milestones.length > 0
                  ? Math.round((Object.keys(selectedBranches).length / milestones.length) * 100)
                  : 0}%
              </span>
            </div>
            <div className="h-1.5 bg-card rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-primary"
                animate={{
                  width: `${
                    milestones.length > 0
                      ? (Object.keys(selectedBranches).length / milestones.length) * 100
                      : 0
                  }%`,
                }}
                transition={{ duration: 0.5 }}
              />
            </div>
          </div>
        </div>

        {/* Center Panel: Progressive Explanations & Branching */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {loading && !current ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-3 text-gray-400 text-sm font-mono animate-pulse">
              <Zap className="w-8 h-8 text-yellow-400 animate-bounce" />
              <span>Synthesizing deep project-tailored architectural roadmap...</span>
            </div>
          ) : current ? (
            <div className="flex-1 overflow-y-auto p-8">
              <div className="max-w-4xl mx-auto space-y-6">
                {/* Milestone Header */}
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <span className="text-[10px] font-mono text-primary font-bold bg-primary/10 border border-primary/20 px-2.5 py-1 rounded">
                        MILESTONE {openStep + 1} OF {milestones.length}
                      </span>
                      {selectedBranches[current.id] && (
                        <span className="text-[10px] font-mono text-green-400 bg-green-500/10 border border-green-500/30 px-2.5 py-1 rounded">
                          🌿 Active Track: {selectedBranches[current.id].title}
                        </span>
                      )}
                    </div>
                    <h2 className="font-display text-3xl sm:text-4xl uppercase tracking-wider text-white mb-1">
                      {current.title}
                    </h2>
                    <p className="text-gray-400 text-sm">{current.subtitle}</p>
                  </div>

                  <div className="flex items-center gap-2 text-gray-400 text-xs shrink-0 bg-card px-3 py-1.5 rounded-lg border border-border font-mono">
                    <Clock className="w-3.5 h-3.5 text-primary" />
                    <span>{current.time}</span>
                  </div>
                </div>

                {/* 5-Level Progressive Disclosure Tabs */}
                <RoadmapDepthTabs
                  currentLevel={depthLevel}
                  onSelectLevel={setDepthLevel}
                />

                {/* Narrative Explanation Card */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`${current.id}-${depthLevel}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                    className="p-6 rounded-2xl bg-card border border-border relative overflow-hidden space-y-4 shadow-xl"
                  >
                    <div className="absolute top-0 left-0 w-1.5 h-full bg-primary rounded-l-2xl" />

                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-400 font-mono">
                      {depthLevel === 1 && <span className="text-green-400">👶 Level 1: ELI5 & Real-World Metaphor</span>}
                      {depthLevel === 2 && <span className="text-blue-400">🗺️ Level 2: Architectural Purpose & Checklist</span>}
                      {depthLevel === 3 && <span className="text-cyan-400">🔍 Level 3: Hands-On Code Walkthrough</span>}
                      {depthLevel === 4 && <span className="text-yellow-400">🛠️ Level 4: Debugging Mastery & Gotchas</span>}
                      {depthLevel === 5 && <span className="text-purple-400">🏛️ Level 5: Production Readiness & Architecture</span>}
                    </div>

                    <p className="text-gray-200 text-sm leading-relaxed whitespace-pre-wrap">
                      {getExplanationContent()}
                    </p>
                  </motion.div>
                </AnimatePresence>

                {/* Hands-On Checklist Tasks */}
                <div>
                  <h3 className="text-[10px] text-gray-400 uppercase tracking-widest font-bold mb-3 flex items-center gap-2 font-mono">
                    <BookOpen className="w-3.5 h-3.5 text-primary" /> Hands-On Mastery Tasks
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {current.tasks.map((task, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-3 p-4 rounded-xl bg-[#0A0B10] border border-border/80 hover:border-primary/40 transition-all group"
                      >
                        <div className="w-6 h-6 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center shrink-0 mt-0.5 text-[10px] text-primary font-bold font-mono group-hover:bg-primary group-hover:text-white transition-all">
                          {idx + 1}
                        </div>
                        <p className="text-xs text-gray-300 leading-relaxed font-mono">{task}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* ── Choose Your Learning Track Branch ── */}
                {Array.isArray(current.branches) && current.branches.length > 0 && (
                  <div className="space-y-4 pt-6 border-t border-border/50">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <GitBranch className="w-5 h-5 text-primary" />
                        <h3 className="text-white font-bold text-base uppercase tracking-wider">
                          Choose Your Specialization Track
                        </h3>
                      </div>
                      <span className="text-xs text-gray-500 font-mono">
                        {current.branches.length} learning tracks available
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {current.branches.map((branch) => (
                        <RoadmapBranchCard
                          key={branch.id}
                          branch={branch}
                          isSelected={selectedBranches[current.id]?.id === branch.id}
                          onSelect={handleSelectBranch}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Footer Navigation Buttons */}
                <div className="flex items-center justify-between pt-6 border-t border-border/50">
                  <button
                    onClick={() => setOpenStep(s => Math.max(0, s - 1))}
                    disabled={openStep === 0}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-border text-gray-400 hover:text-white hover:border-border/80 transition-all disabled:opacity-30 text-xs font-bold uppercase tracking-wider"
                  >
                    ← Previous Milestone
                  </button>
                  <span className="text-xs text-gray-500 font-mono">
                    Milestone {openStep + 1} of {milestones.length}
                  </span>
                  {openStep < milestones.length - 1 ? (
                    <button
                      onClick={() => setOpenStep(s => Math.min(milestones.length - 1, s + 1))}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white font-bold text-xs uppercase tracking-wider glow-red hover:bg-primary-dark transition-all"
                    >
                      Next Milestone →
                    </button>
                  ) : (
                    <button
                      onClick={() => setIsSkillTreeOpen(true)}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-green-600 text-white font-bold text-xs uppercase tracking-wider hover:bg-green-700 transition-all"
                    >
                      View Mastery Tree <Trophy className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Adaptive Skill Tree Modal */}
      <RoadmapSkillTreeModal
        isOpen={isSkillTreeOpen}
        onClose={() => setIsSkillTreeOpen(false)}
        milestones={milestones}
        activeStep={openStep}
        selectedBranches={selectedBranches}
        onSelectMilestone={setOpenStep}
      />
    </div>
  );
}
