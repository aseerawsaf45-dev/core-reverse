"use client";

import React from "react";
import { Layout, Server, Cpu, Terminal, ArrowRight, Sparkles } from "lucide-react";
import { RoadmapTrackBranch } from "@/app/api/roadmap/generate/route";

interface RoadmapBranchCardProps {
  branch: RoadmapTrackBranch;
  isSelected: boolean;
  onSelect: (branch: RoadmapTrackBranch) => void;
}

export default function RoadmapBranchCard({ branch, isSelected, onSelect }: RoadmapBranchCardProps) {
  const getBranchTheme = (type: string) => {
    switch (type) {
      case "frontend":
        return {
          icon: Layout,
          badgeColor: "bg-green-500/10 border-green-500/30 text-green-400",
          activeBorder: "border-green-500 bg-green-500/10",
          hoverBorder: "hover:border-green-500/50",
          glow: "shadow-[0_0_20px_rgba(34,197,94,0.15)]",
        };
      case "backend":
        return {
          icon: Server,
          badgeColor: "bg-blue-500/10 border-blue-500/30 text-blue-400",
          activeBorder: "border-blue-500 bg-blue-500/10",
          hoverBorder: "hover:border-blue-500/50",
          glow: "shadow-[0_0_20px_rgba(59,130,246,0.15)]",
        };
      case "devops":
        return {
          icon: Cpu,
          badgeColor: "bg-purple-500/10 border-purple-500/30 text-purple-400",
          activeBorder: "border-purple-500 bg-purple-500/10",
          hoverBorder: "hover:border-purple-500/50",
          glow: "shadow-[0_0_20px_rgba(168,85,247,0.15)]",
        };
      case "challenge":
      default:
        return {
          icon: Terminal,
          badgeColor: "bg-yellow-500/10 border-yellow-500/30 text-yellow-400",
          activeBorder: "border-yellow-500 bg-yellow-500/10",
          hoverBorder: "hover:border-yellow-500/50",
          glow: "shadow-[0_0_20px_rgba(234,179,8,0.15)]",
        };
    }
  };

  const theme = getBranchTheme(branch.type);
  const Icon = theme.icon;

  return (
    <button
      onClick={() => onSelect(branch)}
      className={`w-full text-left p-4 rounded-xl transition-all duration-200 border flex flex-col justify-between group ${
        isSelected
          ? `${theme.activeBorder} ${theme.glow}`
          : `bg-[#0A0A0A] border-border ${theme.hoverBorder}`
      }`}
    >
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border font-mono flex items-center gap-1 ${theme.badgeColor}`}>
            <Icon className="w-3 h-3 shrink-0" />
            {branch.badge || branch.type}
          </span>
          {isSelected && (
            <span className="text-[10px] uppercase font-bold tracking-wider text-primary flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> Selected Track
            </span>
          )}
        </div>

        <h4 className="text-white font-bold text-sm mb-1 group-hover:text-primary transition-colors flex items-center justify-between">
          <span>{branch.title}</span>
          <ArrowRight className={`w-4 h-4 transition-all ${isSelected ? "text-primary translate-x-1" : "text-gray-600 group-hover:text-primary group-hover:translate-x-1"}`} />
        </h4>

        <p className="text-xs text-gray-400 leading-relaxed line-clamp-2 mb-3">
          {branch.description}
        </p>

        {branch.targetFiles && branch.targetFiles.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-auto pt-2 border-t border-border/40">
            {branch.targetFiles.map((file, idx) => (
              <span
                key={idx}
                className="px-1.5 py-0.5 bg-white/5 border border-white/10 rounded text-[9px] font-mono text-gray-400 truncate max-w-[140px]"
              >
                {file.split("/").pop()}
              </span>
            ))}
          </div>
        )}
      </div>
    </button>
  );
}
