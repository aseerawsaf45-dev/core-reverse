"use client";

import React, { useCallback, useMemo, useState, useEffect } from "react";
import ReactFlow, {
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  MarkerType,
  Connection,
  Edge,
  Node,
} from "reactflow";
import "reactflow/dist/style.css";
import { motion, AnimatePresence } from "framer-motion";
import {
  Layers, GitBranch, Info, X, Volume2, VolumeX, Map,
  Sparkles, RefreshCw, Cpu, Server, Layout, Eye, ArrowRight
} from "lucide-react";
import { useProject } from "@/context/ProjectContext";
import Link from "next/link";
import ArchitectureDepthTabs, { ArchitectureDepthLevel } from "./components/ArchitectureDepthTabs";
import ArchitectureBranchCard from "./components/ArchitectureBranchCard";
import ArchitectureTreeModal from "./components/ArchitectureTreeModal";
import { ArchitectureExplainResponse, ArchitectureBranch } from "@/app/api/architecture/explain/route";

type PerspectiveType = "all" | "data" | "api" | "ui";

// ── Node type colors by category ──────────────────────────────────
function categoryOf(path: string): {
  label: string; color: string; bg: string; group: PerspectiveType;
} {
  const p = path.toLowerCase();
  if (p.includes("/api/") || p.includes("route") || p.includes("server"))
    return { label: "API Route", color: "#60a5fa", bg: "#1e3a5f", group: "api" };
  if (p.includes("layout"))
    return { label: "Layout", color: "#FF2B2B", bg: "#3b0e0e", group: "ui" };
  if (p.includes("page") || p.match(/app\/[^/]+\.(tsx|ts|js)$/))
    return { label: "Page", color: "#f472b6", bg: "#3b1230", group: "ui" };
  if (p.includes("component") || p.includes("ui/"))
    return { label: "Component", color: "#a78bfa", bg: "#2d1b69", group: "ui" };
  if (p.includes("context") || p.includes("store") || p.includes("hook") || p.startsWith("use"))
    return { label: "State/Hook", color: "#34d399", bg: "#064e3b", group: "data" };
  if (p.includes("util") || p.includes("lib") || p.includes("helper"))
    return { label: "Utility", color: "#fbbf24", bg: "#451a03", group: "data" };
  if (p.includes("middleware"))
    return { label: "Middleware", color: "#f97316", bg: "#431407", group: "api" };
  if (p === "package.json" || p.includes("config") || p.endsWith(".json"))
    return { label: "Config", color: "#94a3b8", bg: "#1e293b", group: "api" };
  return { label: "Module", color: "#6b7280", bg: "#111", group: "data" };
}

// ── Build nodes + edges from real files ───────────────────────────
function buildGraph(
  files: { path: string; content: string; name: string }[],
  activePerspective: PerspectiveType
) {
  const PRIORITY = ["layout", "page", "route", "context", "store", "middleware", "hook", "util", "lib", "component"];
  const sorted = [...files].sort((a, b) => {
    const ai = PRIORITY.findIndex(p => a.path.toLowerCase().includes(p));
    const bi = PRIORITY.findIndex(p => b.path.toLowerCase().includes(p));
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
  }).slice(0, 40);

  const nodes: Node[] = sorted.map((f, i) => {
    const cat = categoryOf(f.path);
    const col = Math.floor(i / 8);
    const row = i % 8;
    const isHighlighted = activePerspective === "all" || cat.group === activePerspective;

    return {
      id: f.path,
      data: {
        label: (
          <div style={{ textAlign: "center", padding: "4px 2px" }}>
            <div style={{ fontSize: 9, color: cat.color, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>
              {cat.label}
            </div>
            <div style={{ fontSize: 11, color: "#e5e5e5", fontFamily: "monospace", wordBreak: "break-all", lineHeight: 1.3 }}>
              {f.name}
            </div>
          </div>
        ),
        filePath: f.path,
        category: cat.label,
        color: cat.color,
        group: cat.group,
      },
      position: { x: 260 * col + 60, y: 130 * row + 60 },
      style: {
        background: cat.bg,
        border: `1px solid ${cat.color}60`,
        borderRadius: 12,
        padding: "10px 14px",
        width: 180,
        boxShadow: isHighlighted ? `0 0 16px ${cat.color}30` : "none",
        opacity: isHighlighted ? 1 : 0.25,
        cursor: "pointer",
        transition: "opacity 0.2s, box-shadow 0.2s",
      },
    };
  });

  const edges: Edge[] = [];
  const pathSet = new Set(sorted.map(f => f.path));

  sorted.forEach(f => {
    const importMatches = f.content.match(/from\s+['"]([^'"]+)['"]/g) || [];
    importMatches.forEach(match => {
      const imp = match.replace(/from\s+['"]/, "").replace(/['"]/, "");
      if (imp.startsWith(".")) {
        const dir = f.path.includes("/") ? f.path.substring(0, f.path.lastIndexOf("/")) : "";
        const exts = ["", ".ts", ".tsx", ".js", ".jsx"];
        for (const ext of exts) {
          const resolved = dir ? `${dir}/${imp.replace(/^\.\//, "").replace(/^\.\.\//, "")}${ext}` : `${imp}${ext}`;
          const normResolved = resolved.replace(/\/\//g, "/");
          if (pathSet.has(normResolved) && normResolved !== f.path) {
            const edgeId = `${f.path}→${normResolved}`;
            if (!edges.find(e => e.id === edgeId)) {
              edges.push({
                id: edgeId,
                source: f.path,
                target: normResolved,
                style: { stroke: "#2A2A2A", strokeWidth: 1.5 },
                markerEnd: { type: MarkerType.ArrowClosed, color: "#444" },
              });
            }
          }
        }
      }
    });
  });

  return { nodes, edges };
}

const LEGEND = [
  { label: "Layout", color: "#FF2B2B" },
  { label: "Page", color: "#f472b6" },
  { label: "Component", color: "#a78bfa" },
  { label: "API Route", color: "#60a5fa" },
  { label: "State/Hook", color: "#34d399" },
  { label: "Utility", color: "#fbbf24" },
  { label: "Config", color: "#94a3b8" },
];

export default function ArchitecturePage() {
  const { files, isLoaded, analysis, projectName } = useProject();
  const [activePerspective, setActivePerspective] = useState<PerspectiveType>("all");
  const [selectedNode, setSelectedNode] = useState<{
    path: string; category: string; color: string;
  } | null>(null);

  const [inspectedPaths, setInspectedPaths] = useState<string[]>([]);
  const [depthLevel, setDepthLevel] = useState<ArchitectureDepthLevel>(1);
  const [explanationCache, setExplanationCache] = useState<Record<string, ArchitectureExplainResponse>>({});
  const [loadingExplain, setLoadingExplain] = useState<boolean>(false);
  const [isTreeModalOpen, setIsTreeModalOpen] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);

  const { nodes: initialNodes, edges: initialEdges } = useMemo(
    () => (files.length > 0 ? buildGraph(files, activePerspective) : { nodes: [], edges: [] }),
    [files, activePerspective]
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
  }, [initialNodes, initialEdges, setNodes, setEdges]);

  const onConnect = useCallback(
    (params: Connection | Edge) => setEdges(eds => addEdge(params, eds)),
    [setEdges]
  );

  const onNodeClick = useCallback((_: any, node: Node) => {
    setSelectedNode({
      path: node.data.filePath,
      category: node.data.category,
      color: node.data.color,
    });
    setDepthLevel(1);
    setInspectedPaths(prev => {
      if (prev.includes(node.data.filePath)) return prev;
      return [...prev, node.data.filePath];
    });
  }, []);

  const selectedFile = useMemo(() => {
    return selectedNode ? files.find(f => f.path === selectedNode.path) || null : null;
  }, [selectedNode, files]);

  // Fetch AI Explanation for Selected Node
  const fetchExplanation = useCallback(async (targetFile: typeof selectedFile, cat: string) => {
    if (!targetFile) return;
    if (explanationCache[targetFile.path]) return;

    setLoadingExplain(true);
    try {
      const deps = (targetFile.content.match(/from\s+['"]([^'"]+)['"]/g) || [])
        .map(m => m.replace(/from\s+['"]/, "").replace(/['"]/, ""))
        .filter((v, i, a) => a.indexOf(v) === i);

      const res = await fetch("/api/architecture/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filePath: targetFile.path,
          fileName: targetFile.name,
          fileContent: targetFile.content,
          category: cat,
          imports: deps,
          projectFiles: files.slice(0, 40).map(f => ({ path: f.path })),
          projectName,
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to fetch explanation");
      }

      const data: ArchitectureExplainResponse = await res.json();
      setExplanationCache(prev => ({
        ...prev,
        [targetFile.path]: data,
      }));
    } catch (err) {
      console.error("Architecture explain error:", err);
    } finally {
      setLoadingExplain(false);
    }
  }, [explanationCache, files, projectName]);

  useEffect(() => {
    if (selectedFile && selectedNode) {
      fetchExplanation(selectedFile, selectedNode.category);
    }
  }, [selectedFile, selectedNode, fetchExplanation]);

  const currentExplain = selectedNode ? explanationCache[selectedNode.path] : null;

  // Web Speech API Voice Narration
  const speakArchitecture = useCallback(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    if (!currentExplain) return;

    const parts: string[] = [];
    parts.push(`Module: ${currentExplain.filePath}. Category: ${currentExplain.category}.`);

    if (depthLevel === 1) {
      parts.push(currentExplain.level1_eli5);
    } else if (depthLevel === 2) {
      parts.push(currentExplain.level2_blueprint);
    } else if (depthLevel === 3) {
      parts.push(currentExplain.level3_walkthrough);
    } else if (depthLevel === 4) {
      parts.push(currentExplain.level4_failure_modes);
    } else if (depthLevel === 5) {
      parts.push(currentExplain.level5_masterclass);
    }

    const utterance = new SpeechSynthesisUtterance(parts.join(" "));
    utterance.rate = 0.95;
    utterance.pitch = 1;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }, [currentExplain, depthLevel, isSpeaking]);

  useEffect(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, [selectedNode, depthLevel]);

  const handleSelectBranch = (targetPath: string) => {
    const targetFile = files.find(f => f.path === targetPath);
    if (!targetFile) return;

    const cat = categoryOf(targetPath);
    setSelectedNode({
      path: targetFile.path,
      category: cat.label,
      color: cat.color,
    });
    setDepthLevel(1);
    setInspectedPaths(prev => {
      if (prev.includes(targetPath)) return prev;
      return [...prev, targetPath];
    });
  };

  const getExplanationContent = () => {
    if (!currentExplain) return "";
    switch (depthLevel) {
      case 1:
        return currentExplain.level1_eli5;
      case 2:
        return currentExplain.level2_blueprint;
      case 3:
        return currentExplain.level3_walkthrough;
      case 4:
        return currentExplain.level4_failure_modes;
      case 5:
        return currentExplain.level5_masterclass;
      default:
        return currentExplain.level1_eli5;
    }
  };

  if (!isLoaded || files.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center p-12 bg-[#050505]">
        <GitBranch className="w-16 h-16 text-gray-700 mb-6" />
        <h2 className="font-display text-3xl text-white uppercase tracking-widest mb-3">
          No Project <span className="text-primary">Loaded</span>
        </h2>
        <p className="text-gray-500 max-w-md mb-6">
          Import a codebase to generate an interactive AI cybernetic architecture map with 5 progressive depths and perspective branches.
        </p>
        <Link href="/" className="px-6 py-3 bg-primary text-white font-bold rounded-xl glow-red uppercase tracking-widest text-sm">
          Import Project
        </Link>
      </div>
    );
  }

  return (
    <div className="h-full w-full flex flex-col bg-[#050505] overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-border/50 bg-[#050505] flex flex-wrap items-center justify-between gap-4 shrink-0 glass">
        <div>
          <h1 className="font-display text-xl uppercase tracking-widest text-white flex items-center gap-2">
            <span>Cybernetic <span className="text-primary">Architecture Map</span></span>
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-primary/20 text-primary border border-primary/40 font-mono">
              SentinelX Design
            </span>
          </h1>
          <p className="text-gray-500 text-[11px] mt-0.5 font-mono">
            {nodes.length} nodes · {edges.length} connections · {inspectedPaths.length} explored
          </p>
        </div>

        {/* Perspective Branch Selector */}
        <div className="flex items-center gap-1 bg-card border border-border p-1 rounded-xl">
          {([
            { key: "all" as PerspectiveType, label: "All Nodes", icon: <Layers className="w-3.5 h-3.5" /> },
            { key: "data" as PerspectiveType, label: "Data & State", icon: <Cpu className="w-3.5 h-3.5 text-green-400" /> },
            { key: "api" as PerspectiveType, label: "API & Server", icon: <Server className="w-3.5 h-3.5 text-blue-400" /> },
            { key: "ui" as PerspectiveType, label: "UI Hierarchy", icon: <Layout className="w-3.5 h-3.5 text-purple-400" /> },
          ]).map(tab => (
            <button
              key={tab.key}
              onClick={() => setActivePerspective(tab.key)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                activePerspective === tab.key
                  ? "bg-primary text-white shadow-sm"
                  : "text-gray-500 hover:text-gray-300"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Top Actions */}
        <div className="flex items-center gap-2">
          {/* Audio Tour Guide */}
          <button
            onClick={speakArchitecture}
            disabled={!currentExplain || loadingExplain}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all text-xs font-bold uppercase tracking-wider ${
              isSpeaking
                ? "border-primary bg-primary/20 text-primary"
                : "border-border bg-card/60 text-gray-400 hover:text-white hover:border-primary/40"
            }`}
            title={isSpeaking ? "Stop Voice Narration" : "Listen to Architecture Explanation Out Loud"}
          >
            {isSpeaking ? <VolumeX className="w-4 h-4 animate-pulse" /> : <Volume2 className="w-4 h-4" />}
            <span>{isSpeaking ? "Speaking..." : "Listen"}</span>
          </button>

          {/* Exploration Map Modal */}
          <button
            onClick={() => setIsTreeModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-card/80 border border-border hover:border-primary/50 text-gray-300 hover:text-white transition-all text-xs font-bold uppercase tracking-wider"
          >
            <Map className="w-4 h-4 text-primary" />
            <span>Exploration Map ({inspectedPaths.length})</span>
          </button>
        </div>
      </div>

      {/* Map + Cybernetic Inspector Drawer */}
      <div className="flex-1 relative flex overflow-hidden">
        {/* ReactFlow canvas */}
        <div className="flex-1 relative">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={onNodeClick}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            className="bg-[#050505]"
          >
            <Background color="#1a1a1a" gap={24} size={1} />
            <Controls
              style={{ background: "#0D0D0D", border: "1px solid #2A2A2A", borderRadius: 8 }}
            />
            <MiniMap
              nodeColor={n => (n.data as any).color || "#2A2A2A"}
              maskColor="rgba(0,0,0,0.75)"
              style={{ background: "#0D0D0D", border: "1px solid #2A2A2A", borderRadius: 8 }}
            />
          </ReactFlow>

          {/* Canvas Hint */}
          <div className="absolute bottom-4 left-4 text-[10px] text-gray-600 font-mono bg-black/60 px-3 py-1.5 rounded-lg border border-border/50 backdrop-blur-sm">
            Click any node to open AI Cybernetic Inspector · Filter with perspective buttons
          </div>
        </div>

        {/* Cybernetic Inspector Drawer */}
        {selectedNode && selectedFile && (
          <motion.div
            initial={{ x: 440 }}
            animate={{ x: 0 }}
            exit={{ x: 440 }}
            transition={{ type: "spring", damping: 25 }}
            className="w-[480px] border-l border-border/50 bg-[#050505] flex flex-col shrink-0 overflow-y-auto shadow-2xl"
          >
            {/* Drawer Header */}
            <div className="p-5 border-b border-border/50 flex items-start justify-between glass shrink-0">
              <div>
                <div
                  className="text-[10px] font-bold uppercase tracking-widest mb-1 font-mono"
                  style={{ color: selectedNode.color }}
                >
                  ● {selectedNode.category}
                </div>
                <h3 className="text-white font-mono text-sm font-bold">{selectedFile.name}</h3>
                <p className="text-gray-500 text-[10px] font-mono mt-0.5 truncate">{selectedFile.path}</p>
              </div>
              <button
                onClick={() => setSelectedNode(null)}
                className="text-gray-500 hover:text-white p-1 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="p-6 space-y-6 flex-1 overflow-y-auto">
              {/* File Statistics */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-3 rounded-xl bg-card border border-border">
                  <div className="text-base font-bold text-white">{selectedFile.content.split("\n").length}</div>
                  <div className="text-[9px] text-gray-500 uppercase tracking-wider">Lines</div>
                </div>
                <div className="p-3 rounded-xl bg-card border border-border">
                  <div className="text-base font-bold text-white">
                    {(selectedFile.content.match(/function\s+\w+|=>\s*{|const\s+\w+\s*=/g) || []).length}
                  </div>
                  <div className="text-[9px] text-gray-500 uppercase tracking-wider">Functions</div>
                </div>
                <div className="p-3 rounded-xl bg-card border border-border">
                  <div className="text-base font-bold text-white">
                    {(selectedFile.content.match(/^import\s/gm) || []).length}
                  </div>
                  <div className="text-[9px] text-gray-500 uppercase tracking-wider">Imports</div>
                </div>
              </div>

              {/* 5-Level Progressive Disclosure Tabs */}
              <ArchitectureDepthTabs
                currentLevel={depthLevel}
                onSelectLevel={setDepthLevel}
              />

              {/* AI Explanation Box */}
              {loadingExplain ? (
                <div className="p-6 rounded-2xl bg-card border border-border space-y-4 animate-pulse">
                  <div className="h-4 bg-white/10 rounded w-full" />
                  <div className="h-4 bg-white/10 rounded w-5/6" />
                  <div className="h-4 bg-white/10 rounded w-4/6" />
                </div>
              ) : currentExplain ? (
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`${selectedNode.path}-${depthLevel}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                    className="p-6 rounded-2xl bg-card border border-border relative overflow-hidden space-y-4 shadow-lg"
                  >
                    <div
                      className="absolute top-0 left-0 w-1.5 h-full rounded-l-2xl"
                      style={{ background: selectedNode.color }}
                    />

                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-400">
                      {depthLevel === 1 && <span className="text-green-400">👶 Level 1: ELI5 & Real-World Metaphor</span>}
                      {depthLevel === 2 && <span className="text-blue-400">🗺️ Level 2: Blueprint & System Relationships</span>}
                      {depthLevel === 3 && <span className="text-cyan-400">🔍 Level 3: Interactive Code Walkthrough</span>}
                      {depthLevel === 4 && <span className="text-yellow-400">🛠️ Level 4: Failure Modes & Gotchas</span>}
                      {depthLevel === 5 && <span className="text-purple-400">🏛️ Level 5: Senior Architect Masterclass</span>}
                    </div>

                    <p className="text-gray-200 text-sm leading-relaxed whitespace-pre-wrap">
                      {getExplanationContent()}
                    </p>
                  </motion.div>
                </AnimatePresence>
              ) : null}

              {/* ── Choose Your Architectural Branch ── */}
              {currentExplain && Array.isArray(currentExplain.branches) && currentExplain.branches.length > 0 && (
                <div className="space-y-3 pt-6 border-t border-border/50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <GitBranch className="w-4 h-4 text-primary" />
                      <h4 className="text-white font-bold text-xs uppercase tracking-wider">
                        Explore Architectural Branches
                      </h4>
                    </div>
                    <span className="text-[10px] text-gray-500 font-mono">
                      {currentExplain.branches.length} paths
                    </span>
                  </div>

                  <div className="space-y-2">
                    {currentExplain.branches.map((branch) => (
                      <ArchitectureBranchCard
                        key={branch.id}
                        branch={branch}
                        onSelect={handleSelectBranch}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Code Preview Box */}
              <div className="pt-4 border-t border-border/50">
                <div className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-2">Code Preview</div>
                <div className="bg-black/60 rounded-xl border border-border p-4 overflow-x-auto max-h-48">
                  <pre className="text-[10px] text-gray-400 font-mono leading-relaxed whitespace-pre-wrap break-all">
                    {selectedFile.content.split("\n").slice(0, 20).join("\n")}
                    {selectedFile.content.split("\n").length > 20 && "\n..."}
                  </pre>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </div>

      {/* Exploration Map Modal */}
      <ArchitectureTreeModal
        isOpen={isTreeModalOpen}
        onClose={() => setIsTreeModalOpen(false)}
        files={nodes.map(n => ({ path: n.id, name: (files.find(f => f.path === n.id)?.name || n.id) }))}
        inspectedPaths={inspectedPaths}
        currentPath={selectedNode?.path || null}
        onSelectNode={handleSelectBranch}
      />

      {/* ReactFlow global CSS overrides */}
      <style>{`
        .react-flow__controls { background: #0D0D0D !important; }
        .react-flow__controls-button { background: #0D0D0D !important; border-color: #2A2A2A !important; color: #aaa !important; fill: #aaa !important; }
        .react-flow__controls-button:hover { background: #1a1a1a !important; }
        .react-flow__edge-path { stroke-width: 1.5; }
        .react-flow__attribution { display: none; }
      `}</style>
    </div>
  );
}
