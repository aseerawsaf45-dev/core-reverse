"use client";

import React from "react";
import { Baby, Layers, Search, AlertTriangle, Shield, Plus } from "lucide-react";

export type ArchitectureDepthLevel = 1 | 2 | 3 | 4 | 5;

interface ArchitectureDepthTabsProps {
  currentLevel: ArchitectureDepthLevel;
  onSelectLevel: (level: ArchitectureDepthLevel) => void;
}

const DEPTH_LEVELS = [
  { level: 1 as ArchitectureDepthLevel, label: "ELI5 & Analogy", icon: Baby, color: "text-green-400 bg-green-500/10 border-green-500/30" },
  { level: 2 as ArchitectureDepthLevel, label: "Blueprint", icon: Layers, color: "text-blue-400 bg-blue-500/10 border-blue-500/30" },
  { level: 3 as ArchitectureDepthLevel, label: "Walkthrough", icon: Search, color: "text-cyan-400 bg-cyan-500/10 border-cyan-500/30" },
  { level: 4 as ArchitectureDepthLevel, label: "Failure Modes", icon: AlertTriangle, color: "text-yellow-400 bg-yellow-500/10 border-yellow-500/30" },
  { level: 5 as ArchitectureDepthLevel, label: "Masterclass", icon: Shield, color: "text-purple-400 bg-purple-500/10 border-purple-500/30" },
];

export default function ArchitectureDepthTabs({ currentLevel, onSelectLevel }: ArchitectureDepthTabsProps) {
  const handleNextDepth = () => {
    if (currentLevel < 5) {
      onSelectLevel((currentLevel + 1) as ArchitectureDepthLevel);
    } else {
      onSelectLevel(1);
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-1.5 p-2 bg-[#0A0A0A] border border-border rounded-xl">
      <div className="flex flex-wrap items-center gap-1">
        {DEPTH_LEVELS.map((item) => {
          const Icon = item.icon;
          const isActive = currentLevel === item.level;
          return (
            <button
              key={item.level}
              onClick={() => onSelectLevel(item.level)}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all border ${
                isActive
                  ? `${item.color} shadow-sm`
                  : "bg-transparent border-transparent text-gray-500 hover:text-gray-300 hover:bg-white/5"
              }`}
            >
              <Icon className="w-3 h-3 shrink-0" />
              <span>L{item.level}: {item.label}</span>
            </button>
          );
        })}
      </div>

      <button
        onClick={handleNextDepth}
        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary/20 border border-primary/40 text-primary hover:bg-primary/30 transition-colors text-[10px] font-bold uppercase tracking-wider shrink-0"
        title="Explore Deeper Explanation Level"
      >
        <Plus className="w-3 h-3" />
        <span>Go Deeper ({currentLevel < 5 ? `L${currentLevel + 1}` : "L1"})</span>
      </button>
    </div>
  );
}
