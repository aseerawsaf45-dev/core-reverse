"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Building2, X, Sparkles, AlertTriangle, CheckCircle2, Lightbulb } from "lucide-react";

interface BriefingData {
  projectMission: string;
  grandAnalogy: string;
  topCriticalFiles: { file: string; role: string; riskIfBroken: string }[];
  architectureStyle: string;
  overallHealthScore: number;
  healthVerdict: string;
  teamAdvice: string;
}

interface ExecutiveModalProps {
  projectName: string;
  totalFiles: number;
  totalSize: string;
  frameworks: string[];
  languages: { name: string; count: number }[];
  files: { path: string; size: number }[];
}

export default function ExecutiveModal({
  projectName,
  totalFiles,
  totalSize,
  frameworks,
  languages,
  files,
}: ExecutiveModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [briefing, setBriefing] = useState<BriefingData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchBriefing = async () => {
    setIsOpen(true);
    if (briefing) return; // Already fetched

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/briefing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          files: files.map((f) => ({ path: f.path, size: f.size })),
          frameworks,
          projectName,
          totalSize,
          languages,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.message || data.error || "Failed to generate briefing");
        return;
      }

      setBriefing(data.briefing);
    } catch {
      setError("Network error — please check your connection");
    } finally {
      setLoading(false);
    }
  };

  const healthColor =
    briefing && briefing.overallHealthScore >= 80
      ? "text-green-400 border-green-500/30 bg-green-500/10"
      : briefing && briefing.overallHealthScore >= 60
      ? "text-yellow-400 border-yellow-500/30 bg-yellow-500/10"
      : "text-red-400 border-red-500/30 bg-red-500/10";

  return (
    <>
      {/* Trigger Button */}
      <button
        onClick={fetchBriefing}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-card border border-border text-gray-400 hover:text-white hover:border-primary/40 transition-all text-xs font-bold uppercase tracking-wider"
      >
        <Building2 className="w-4 h-4 text-primary" /> Executive Briefing
      </button>

      {/* Modal Overlay */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            onClick={() => setIsOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="w-full max-w-2xl max-h-[85vh] overflow-auto rounded-2xl bg-[#0A0A0A] border border-border shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="sticky top-0 z-10 p-6 pb-4 border-b border-border bg-[#0A0A0A]/95 backdrop-blur-sm flex items-center justify-between">
                <div>
                  <div className="font-display text-xl uppercase tracking-wider text-white flex items-center gap-2.5">
                    <Building2 className="w-5 h-5 text-primary" /> Executive Briefing
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    {projectName} — {totalFiles} files • {totalSize}
                  </p>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-2 rounded-lg border border-border bg-card/60 text-gray-400 hover:text-white hover:border-primary/40 transition-all"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Content */}
              <div className="p-6 space-y-5">
                {loading && (
                  <div className="py-12 flex flex-col items-center gap-4">
                    <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    <div className="text-center">
                      <div className="text-sm text-white font-bold">Generating Executive Briefing...</div>
                      <div className="text-xs text-gray-500 font-mono mt-1">AI is reviewing {totalFiles} files</div>
                    </div>
                  </div>
                )}

                {error && (
                  <div className="p-4 rounded-lg bg-yellow-500/5 border border-yellow-500/20 text-yellow-300 text-xs">
                    <strong className="block mb-1">⚠ {error}</strong>
                    <button onClick={fetchBriefing} className="text-yellow-500 underline">
                      Retry
                    </button>
                  </div>
                )}

                {briefing && (
                  <>
                    {/* Mission */}
                    <div className="p-5 rounded-xl bg-gradient-to-r from-primary/10 to-purple-500/10 border border-primary/30 relative overflow-hidden">
                      <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-primary to-purple-500" />
                      <div className="text-[10px] text-primary uppercase font-bold tracking-widest mb-2 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" /> Project Mission
                      </div>
                      <p className="text-sm text-white leading-relaxed">{briefing.projectMission}</p>
                    </div>

                    {/* Grand Analogy */}
                    <div className="p-5 rounded-xl bg-[#080808] border border-yellow-500/20">
                      <div className="text-[10px] text-yellow-500 uppercase font-bold tracking-widest mb-2">🏛️ The Big Picture Analogy</div>
                      <p className="text-sm text-gray-300 leading-relaxed italic">&quot;{briefing.grandAnalogy}&quot;</p>
                    </div>

                    {/* Health Score */}
                    <div className="flex items-center gap-4 p-4 rounded-xl bg-card border border-border">
                      <div className={`text-3xl font-bold font-mono px-4 py-2 rounded-xl border ${healthColor}`}>
                        {briefing.overallHealthScore}
                      </div>
                      <div className="flex-1">
                        <div className="text-xs text-gray-500 uppercase tracking-wider font-bold mb-1">Overall Health Verdict</div>
                        <p className="text-xs text-gray-300 leading-relaxed">{briefing.healthVerdict}</p>
                      </div>
                    </div>

                    {/* Architecture Style */}
                    <div className="p-4 rounded-xl bg-card border border-border">
                      <div className="text-[10px] text-gray-500 uppercase font-bold tracking-wider mb-1">Architecture Style</div>
                      <p className="text-sm text-white font-medium">{briefing.architectureStyle}</p>
                    </div>

                    {/* Top Critical Files */}
                    {briefing.topCriticalFiles.length > 0 && (
                      <div className="space-y-2.5">
                        <div className="text-xs text-gray-400 uppercase font-bold tracking-wider flex items-center gap-2">
                          <AlertTriangle className="w-3.5 h-3.5 text-yellow-500" /> Top Critical Files
                        </div>
                        {briefing.topCriticalFiles.map((cf, idx) => (
                          <div key={idx} className="p-4 rounded-xl bg-card border border-border">
                            <div className="text-xs text-white font-mono font-bold mb-1">{cf.file}</div>
                            <p className="text-xs text-gray-400 leading-relaxed mb-1.5">{cf.role}</p>
                            <div className="flex items-start gap-1.5 text-[10px] text-red-400">
                              <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
                              <span>If broken: {cf.riskIfBroken}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Team Advice */}
                    <div className="p-4 rounded-xl bg-green-500/5 border border-green-500/20 flex items-start gap-3">
                      <Lightbulb className="w-5 h-5 text-green-400 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-[10px] text-green-400 uppercase font-bold tracking-wider mb-1">Advice for the Team</div>
                        <p className="text-xs text-gray-300 leading-relaxed">{briefing.teamAdvice}</p>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
