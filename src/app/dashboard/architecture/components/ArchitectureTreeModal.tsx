"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Map, CheckCircle2, Circle, Trophy, ArrowRight, Layers } from "lucide-react";

interface ArchitectureTreeModalProps {
  isOpen: boolean;
  onClose: () => void;
  files: { path: string; name: string }[];
  inspectedPaths: string[];
  currentPath: string | null;
  onSelectNode: (path: string) => void;
}

export default function ArchitectureTreeModal({
  isOpen,
  onClose,
  files,
  inspectedPaths,
  currentPath,
  onSelectNode,
}: ArchitectureTreeModalProps) {
  if (!isOpen) return null;

  const totalCount = files.length;
  const inspectedCount = inspectedPaths.length;
  const explorationPercentage = totalCount > 0
    ? Math.min(100, Math.round((inspectedCount / totalCount) * 100))
    : 0;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="w-full max-w-2xl bg-[#0A0A0A] border border-border rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh]"
        >
          {/* Header */}
          <div className="p-5 border-b border-border/50 flex items-center justify-between glass shrink-0">
            <div className="flex items-center gap-2 text-white font-display uppercase tracking-widest text-sm">
              <Map className="w-4 h-4 text-primary" />
              <span>Cybernetic Architecture Map</span>
              <span className="text-[10px] font-mono text-gray-500">
                ({inspectedCount} of {totalCount} nodes inspected)
              </span>
            </div>
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Exploration Score Progress Banner */}
          <div className="p-4 bg-gradient-to-r from-primary/10 via-purple-500/10 to-transparent border-b border-border/50 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/20 border border-primary/40 flex items-center justify-center text-primary">
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-white">
                  Architecture Exploration Mastery
                </div>
                <div className="text-[10px] font-mono text-gray-400">
                  Inspect nodes to unlock their 5-depth architectural explanations
                </div>
              </div>
            </div>

            <div className="text-right">
              <div className="text-xl font-display text-primary">{explorationPercentage}%</div>
              <div className="text-[9px] uppercase font-mono text-gray-500">Exploration Score</div>
            </div>
          </div>

          {/* Nodes Grid */}
          <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 sm:grid-cols-2 gap-2">
            {files.map((file, idx) => {
              const isInspected = inspectedPaths.includes(file.path);
              const isCurrent = file.path === currentPath;

              return (
                <button
                  key={file.path}
                  onClick={() => {
                    onSelectNode(file.path);
                    onClose();
                  }}
                  className={`text-left p-3 rounded-xl border transition-all flex items-center justify-between group ${
                    isCurrent
                      ? "bg-primary/20 border-primary text-white shadow-sm"
                      : isInspected
                      ? "bg-card border-green-500/30 text-white"
                      : "bg-[#080808] border-border/50 hover:border-gray-500 text-gray-400 hover:text-gray-200"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                      isInspected
                        ? "text-green-400"
                        : isCurrent
                        ? "text-primary"
                        : "text-gray-600"
                    }`}>
                      {isInspected ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-3.5 h-3.5" />}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold font-mono truncate">{file.name}</div>
                      <div className="text-[9px] text-gray-500 font-mono truncate">{file.path}</div>
                    </div>
                  </div>

                  <ArrowRight className="w-3.5 h-3.5 text-gray-600 group-hover:text-primary group-hover:translate-x-1 transition-all shrink-0 ml-2" />
                </button>
              );
            })}
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-border/50 bg-[#080808] flex items-center justify-end shrink-0">
            <button
              onClick={onClose}
              className="px-5 py-2 rounded-lg bg-primary text-white font-bold text-xs uppercase tracking-wider"
            >
              Close Exploration Map
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
