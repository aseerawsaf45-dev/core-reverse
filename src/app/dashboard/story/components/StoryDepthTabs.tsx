"use client";

import React from "react";
import { Baby, Activity, Search, AlertTriangle, Shield, Plus } from "lucide-react";

export type DepthLevel = 1 | 2 | 3 | 4 | 5;

interface StoryDepthTabsProps {
  currentLevel: DepthLevel;
  onSelectLevel: (level: DepthLevel) => void;
}

const DEPTH_LEVELS = [
  { level: 1 as DepthLevel, label: "ELI5 & Analogy", icon: Baby, color: "text-green-400 bg-green-500/10 border-green-500/30" },
  { level: 2 as DepthLevel, label: "Data Flow", icon: Activity, color: "text-blue-400 bg-blue-500/10 border-blue-500/30" },
  { level: 3 as DepthLevel, label: "Walkthrough", icon: Search, color: "text-cyan-400 bg-cyan-500/10 border-cyan-500/30" },
  { level: 4 as DepthLevel, label: "What Breaks?", icon: AlertTriangle, color: "text-yellow-400 bg-yellow-500/10 border-yellow-500/30" },
  { level: 5 as DepthLevel, label: "Architect", icon: Shield, color: "text-purple-400 bg-purple-500/10 border-purple-500/30" },
];

export default function StoryDepthTabs({ currentLevel, onSelectLevel }: StoryDepthTabsProps) {
  const handleNextDepth = () => {
    if (currentLevel < 5) {
      onSelectLevel((currentLevel + 1) as DepthLevel);
    } else {
      onSelectLevel(1);
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 p-2 bg-[#0A0A0A] border border-border rounded-xl">
      <div className="flex flex-wrap items-center gap-1">
        {DEPTH_LEVELS.map((item) => {
          const Icon = item.icon;
          const isActive = currentLevel === item.level;
          return (
            <button
              key={item.level}
              onClick={() => onSelectLevel(item.level)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all border ${
                isActive
                  ? `${item.color} shadow-sm`
                  : "bg-transparent border-transparent text-gray-500 hover:text-gray-300 hover:bg-white/5"
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{item.level}: {item.label}</span>
            </button>
          );
        })}
      </div>

      <button
        onClick={handleNextDepth}
        className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary/20 border border-primary/40 text-primary hover:bg-primary/30 transition-colors text-xs font-bold uppercase tracking-wider shrink-0"
        title="Explore Deeper Explanation Level"
      >
        <Plus className="w-3.5 h-3.5" />
        <span>Go Deeper ({currentLevel < 5 ? `L${currentLevel + 1}` : "L1"})</span>
      </button>
    </div>
  );
}
