"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, GitCommit, Map, RotateCcw, ArrowRight } from "lucide-react";

interface StoryTreeModalProps {
  isOpen: boolean;
  onClose: () => void;
  visitedPaths: string[];
  currentPath: string;
  onJumpToPath: (path: string) => void;
  onResetStory: () => void;
}

export default function StoryTreeModal({
  isOpen,
  onClose,
  visitedPaths,
  currentPath,
  onJumpToPath,
  onResetStory,
}: StoryTreeModalProps) {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="w-full max-w-lg bg-[#0A0A0A] border border-border rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[80vh]"
        >
          {/* Header */}
          <div className="p-4 border-b border-border/50 flex items-center justify-between glass shrink-0">
            <div className="flex items-center gap-2 text-white font-display uppercase tracking-widest text-sm">
              <Map className="w-4 h-4 text-primary" />
              <span>Adventure Map</span>
              <span className="text-[10px] font-mono text-gray-500">
                ({visitedPaths.length} steps visited)
              </span>
            </div>
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Tree list */}
          <div className="flex-1 overflow-y-auto p-4 space-y-2">
            {visitedPaths.length === 0 ? (
              <div className="text-center py-8 text-gray-500 text-xs font-mono">
                No chapters explored yet. Start your adventure!
              </div>
            ) : (
              visitedPaths.map((path, idx) => {
                const isCurrent = path === currentPath;
                return (
                  <div key={`${path}-${idx}`} className="flex items-center gap-2">
                    <div className="flex flex-col items-center">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold font-mono border ${
                        isCurrent
                          ? "bg-primary border-primary text-white"
                          : "bg-white/5 border-white/10 text-gray-400"
                      }`}>
                        {idx + 1}
                      </div>
                      {idx < visitedPaths.length - 1 && (
                        <div className="w-0.5 h-6 bg-border my-0.5" />
                      )}
                    </div>

                    <button
                      onClick={() => {
                        onJumpToPath(path);
                        onClose();
                      }}
                      className={`flex-1 text-left p-3 rounded-xl border transition-all flex items-center justify-between group ${
                        isCurrent
                          ? "bg-primary/10 border-primary/40 text-white"
                          : "bg-card border-border hover:border-gray-500 text-gray-400 hover:text-gray-200"
                      }`}
                    >
                      <div>
                        <div className="text-xs font-bold truncate">
                          {path.split("/").pop()}
                        </div>
                        <div className="text-[10px] font-mono text-gray-600 truncate">
                          {path}
                        </div>
                      </div>

                      <ArrowRight className="w-4 h-4 text-gray-600 group-hover:text-primary group-hover:translate-x-1 transition-all" />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-border/50 bg-[#080808] flex items-center justify-between shrink-0">
            <button
              onClick={() => {
                onResetStory();
                onClose();
              }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-500/20 text-red-400 hover:bg-red-500/10 transition-colors text-xs font-bold uppercase tracking-wider"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Adventure</span>
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-primary text-white font-bold text-xs uppercase tracking-wider"
            >
              Close Map
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
