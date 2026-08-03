"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Map, CheckCircle2, Circle, Trophy, Sparkles, ArrowRight } from "lucide-react";
import { RoadmapMilestone, RoadmapTrackBranch } from "@/app/api/roadmap/generate/route";

interface RoadmapSkillTreeModalProps {
  isOpen: boolean;
  onClose: () => void;
  milestones: RoadmapMilestone[];
  activeStep: number;
  selectedBranches: Record<number, RoadmapTrackBranch>;
  onSelectMilestone: (index: number) => void;
}

export default function RoadmapSkillTreeModal({
  isOpen,
  onClose,
  milestones,
  activeStep,
  selectedBranches,
  onSelectMilestone,
}: RoadmapSkillTreeModalProps) {
  if (!isOpen) return null;

  const completedCount = Object.keys(selectedBranches).length;
  const masteryPercentage = milestones.length > 0
    ? Math.round((completedCount / milestones.length) * 100)
    : 0;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="w-full max-w-xl bg-[#0A0A0A] border border-border rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh]"
        >
          {/* Header */}
          <div className="p-5 border-b border-border/50 flex items-center justify-between glass shrink-0">
            <div className="flex items-center gap-2 text-white font-display uppercase tracking-widest text-sm">
              <Map className="w-4 h-4 text-primary" />
              <span>Adaptive Skill Tree Map</span>
            </div>
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Mastery Score Progress Banner */}
          <div className="p-4 bg-gradient-to-r from-primary/10 via-purple-500/10 to-transparent border-b border-border/50 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/20 border border-primary/40 flex items-center justify-center text-primary">
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-white">
                  Specialization Mastery
                </div>
                <div className="text-[10px] font-mono text-gray-400">
                  {completedCount} of {milestones.length} milestones specialized
                </div>
              </div>
            </div>

            <div className="text-right">
              <div className="text-xl font-display text-primary">{masteryPercentage}%</div>
              <div className="text-[9px] uppercase font-mono text-gray-500">Mastery Score</div>
            </div>
          </div>

          {/* Tree list */}
          <div className="flex-1 overflow-y-auto p-5 space-y-3">
            {milestones.map((milestone, idx) => {
              const isCurrent = idx === activeStep;
              const selectedBranch = selectedBranches[milestone.id];

              return (
                <div key={milestone.id} className="flex items-start gap-3">
                  <div className="flex flex-col items-center pt-2">
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold font-mono border ${
                      selectedBranch
                        ? "bg-green-500 border-green-500 text-white"
                        : isCurrent
                        ? "bg-primary border-primary text-white"
                        : "bg-white/5 border-white/10 text-gray-400"
                    }`}>
                      {selectedBranch ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                    </div>
                    {idx < milestones.length - 1 && (
                      <div className="w-0.5 h-10 bg-border my-1" />
                    )}
                  </div>

                  <button
                    onClick={() => {
                      onSelectMilestone(idx);
                      onClose();
                    }}
                    className={`flex-1 text-left p-4 rounded-xl border transition-all flex items-center justify-between group ${
                      isCurrent
                        ? "bg-primary/10 border-primary/40 text-white"
                        : selectedBranch
                        ? "bg-card border-green-500/30 text-white"
                        : "bg-card border-border hover:border-gray-500 text-gray-400 hover:text-gray-200"
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider flex items-center gap-2">
                        <span>{milestone.title}</span>
                        {selectedBranch && (
                          <span className="px-2 py-0.5 rounded text-[9px] font-mono bg-green-500/20 text-green-400 border border-green-500/30">
                            🌿 {selectedBranch.badge}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        {milestone.subtitle}
                      </div>
                    </div>

                    <ArrowRight className="w-4 h-4 text-gray-600 group-hover:text-primary group-hover:translate-x-1 transition-all shrink-0 ml-2" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-border/50 bg-[#080808] flex items-center justify-end shrink-0">
            <button
              onClick={onClose}
              className="px-5 py-2 rounded-lg bg-primary text-white font-bold text-xs uppercase tracking-wider"
            >
              Close Skill Tree
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
