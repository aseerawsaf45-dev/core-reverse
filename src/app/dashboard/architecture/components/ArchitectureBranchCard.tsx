"use client";

import React from "react";
import { ArrowUpRight, ArrowDownRight, Layers, Lightbulb, ArrowRight } from "lucide-react";
import { ArchitectureBranch } from "@/app/api/architecture/explain/route";

interface ArchitectureBranchCardProps {
  branch: ArchitectureBranch;
  onSelect: (targetPath: string) => void;
}

export default function ArchitectureBranchCard({ branch, onSelect }: ArchitectureBranchCardProps) {
  const getBranchTheme = (type: string) => {
    switch (type) {
      case "upstream":
        return {
          icon: ArrowUpRight,
          badgeColor: "bg-blue-500/10 border-blue-500/30 text-blue-400",
          hoverBorder: "hover:border-blue-500/50",
          glow: "hover:shadow-[0_0_15px_rgba(59,130,246,0.15)]",
        };
      case "downstream":
        return {
          icon: ArrowDownRight,
          badgeColor: "bg-green-500/10 border-green-500/30 text-green-400",
          hoverBorder: "hover:border-green-500/50",
          glow: "hover:shadow-[0_0_15px_rgba(16,185,129,0.15)]",
        };
      case "detour":
        return {
          icon: Lightbulb,
          badgeColor: "bg-yellow-500/10 border-yellow-500/30 text-yellow-400",
          hoverBorder: "hover:border-yellow-500/50",
          glow: "hover:shadow-[0_0_15px_rgba(234,179,8,0.15)]",
        };
      case "sibling":
      default:
        return {
          icon: Layers,
          badgeColor: "bg-purple-500/10 border-purple-500/30 text-purple-400",
          hoverBorder: "hover:border-purple-500/50",
          glow: "hover:shadow-[0_0_15px_rgba(168,85,247,0.15)]",
        };
    }
  };

  const theme = getBranchTheme(branch.type);
  const Icon = theme.icon;

  return (
    <button
      onClick={() => onSelect(branch.targetPath)}
      className={`w-full text-left p-3.5 rounded-xl bg-[#080808] border border-border transition-all duration-200 group flex flex-col justify-between ${theme.hoverBorder} ${theme.glow}`}
    >
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider border font-mono flex items-center gap-1 ${theme.badgeColor}`}>
            <Icon className="w-3 h-3 shrink-0" />
            {branch.badge || branch.type}
          </span>
          <span className="text-[9px] text-gray-500 font-mono truncate max-w-[130px]">
            {branch.targetPath}
          </span>
        </div>

        <h4 className="text-white font-bold text-xs mb-1 group-hover:text-primary transition-colors flex items-center justify-between">
          <span>{branch.title}</span>
          <ArrowRight className="w-3.5 h-3.5 text-gray-600 group-hover:text-primary group-hover:translate-x-1 transition-all" />
        </h4>

        <p className="text-[11px] text-gray-400 leading-relaxed line-clamp-2">
          {branch.description}
        </p>
      </div>
    </button>
  );
}
