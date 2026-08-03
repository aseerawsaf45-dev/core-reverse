"use client";

import React from "react";
import { GitBranch, ArrowRight, CornerUpLeft, CornerDownRight, Layers, Lightbulb, Sparkles } from "lucide-react";
import { StoryBranch } from "@/app/api/story/chapter/route";

interface StoryBranchCardProps {
  branch: StoryBranch;
  onSelect: (targetPath: string) => void;
}

export default function StoryBranchCard({ branch, onSelect }: StoryBranchCardProps) {
  const getBranchTheme = (type: string) => {
    switch (type) {
      case "upstream":
        return {
          icon: CornerUpLeft,
          badgeColor: "bg-blue-500/10 border-blue-500/30 text-blue-400",
          hoverBorder: "hover:border-blue-500/60",
          glow: "hover:shadow-[0_0_20px_rgba(59,130,246,0.2)]",
          accentColor: "#3b82f6",
        };
      case "downstream":
        return {
          icon: CornerDownRight,
          badgeColor: "bg-green-500/10 border-green-500/30 text-green-400",
          hoverBorder: "hover:border-green-500/60",
          glow: "hover:shadow-[0_0_20px_rgba(16,185,129,0.2)]",
          accentColor: "#10b981",
        };
      case "concept":
        return {
          icon: Lightbulb,
          badgeColor: "bg-yellow-500/10 border-yellow-500/30 text-yellow-400",
          hoverBorder: "hover:border-yellow-500/60",
          glow: "hover:shadow-[0_0_20px_rgba(234,179,8,0.2)]",
          accentColor: "#eab308",
        };
      case "sibling":
      default:
        return {
          icon: Layers,
          badgeColor: "bg-purple-500/10 border-purple-500/30 text-purple-400",
          hoverBorder: "hover:border-purple-500/60",
          glow: "hover:shadow-[0_0_20px_rgba(168,85,247,0.2)]",
          accentColor: "#a855f7",
        };
    }
  };

  const theme = getBranchTheme(branch.type);
  const Icon = theme.icon;

  return (
    <button
      onClick={() => onSelect(branch.targetPath)}
      className={`w-full text-left p-4 rounded-2xl bg-[#0A0B12]/90 border border-border/80 transition-all duration-300 group flex flex-col justify-between ${theme.hoverBorder} ${theme.glow} relative overflow-hidden`}
    >
      {/* Top Accent Strip */}
      <div
        className="absolute top-0 left-0 w-full h-0.5 opacity-40 group-hover:opacity-100 transition-opacity"
        style={{ background: theme.accentColor }}
      />

      <div>
        <div className="flex items-center justify-between mb-2.5">
          <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border font-mono flex items-center gap-1 ${theme.badgeColor}`}>
            <Icon className="w-3 h-3 shrink-0" />
            {branch.badge || branch.type}
          </span>
          <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-primary/10 border border-primary/30 text-[9px] text-primary font-mono font-bold">
            <Sparkles className="w-2.5 h-2.5" /> +100 XP
          </span>
        </div>

        <h4 className="text-white font-bold text-sm mb-1.5 group-hover:text-primary transition-colors flex items-center justify-between">
          <span>{branch.title}</span>
          <ArrowRight className="w-4 h-4 text-gray-600 group-hover:text-primary group-hover:translate-x-1.5 transition-all" />
        </h4>

        <p className="text-xs text-gray-400 leading-relaxed line-clamp-2 mb-3">
          {branch.description}
        </p>
      </div>

      <div className="pt-2.5 border-t border-border/40 flex items-center justify-between">
        <span className="text-[10px] text-gray-500 font-mono truncate max-w-[170px]">
          {branch.targetPath}
        </span>
        <span className="text-[10px] font-bold uppercase tracking-wider text-primary opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
          Explore Path →
        </span>
      </div>
    </button>
  );
}
