"use client";

import React, { useCallback, useMemo } from "react";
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
import { motion } from "framer-motion";
import { Layers, GitBranch, Info, X } from "lucide-react";
import { useProject } from "@/context/ProjectContext";
import { useState, useEffect } from "react";
import Link from "next/link";

// ── Node type colors by category ──────────────────────────────────
function categoryOf(path: string): {
  label: string; color: string; bg: string;
} {
  const p = path.toLowerCase();
  if (p.includes("/api/") || p.includes("route") || p.includes("server"))
    return { label: "API Route", color: "#60a5fa", bg: "#1e3a5f" };
  if (p.includes("layout"))
    return { label: "Layout", color: "#FF2B2B", bg: "#3b0e0e" };
  if (p.includes("page") || p.match(/app\/[^/]+\.(tsx|ts|js)$/))
    return { label: "Page", color: "#f472b6", bg: "#3b1230" };
  if (p.includes("component") || p.includes("ui/"))
    return { label: "Component", color: "#a78bfa", bg: "#2d1b69" };
  if (p.includes("context") || p.includes("store") || p.includes("hook") || p.startsWith("use"))
    return { label: "State/Hook", color: "#34d399", bg: "#064e3b" };
  if (p.includes("util") || p.includes("lib") || p.includes("helper"))
    return { label: "Utility", color: "#fbbf24", bg: "#451a03" };
  if (p.includes("middleware"))
    return { label: "Middleware", color: "#f97316", bg: "#431407" };
  if (p === "package.json" || p.includes("config") || p.endsWith(".json"))
    return { label: "Config", color: "#94a3b8", bg: "#1e293b" };
  return { label: "Module", color: "#6b7280", bg: "#111" };
}

// ── Build nodes + edges from real files ───────────────────────────
function buildGraph(files: { path: string; content: string; name: string }[]) {
  // Cap at 40 most important files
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
      },
      position: { x: 260 * col + 60, y: 130 * row + 60 },
      style: {
        background: cat.bg,
        border: `1px solid ${cat.color}40`,
        borderRadius: 12,
        padding: "10px 14px",
        width: 180,
        boxShadow: `0 0 12px ${cat.color}20`,
        cursor: "pointer",
      },
    };
  });

  // Build edges: detect import relationships
  const edges: Edge[] = [];
  const pathSet = new Set(sorted.map(f => f.path));

  sorted.forEach(f => {
    const importMatches = f.content.match(/from\s+['"]([^'"]+)['"]/g) || [];
    importMatches.forEach(match => {
      const imp = match.replace(/from\s+['"]/, "").replace(/['"]/, "");
      if (imp.startsWith(".")) {
        // Try to resolve relative import to a file path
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

// ── Legend ────────────────────────────────────────────────────────
const LEGEND = [
  { label: "Layout", color: "#FF2B2B" },
  { label: "Page", color: "#f472b6" },
  { label: "Component", color: "#a78bfa" },
  { label: "API Route", color: "#60a5fa" },
  { label: "State/Hook", color: "#34d399" },
  { label: "Utility", color: "#fbbf24" },
  { label: "Config", color: "#94a3b8" },
];

// ── Main ──────────────────────────────────────────────────────────
export default function ArchitecturePage() {
  const { files, isLoaded, analysis } = useProject();
  const [selectedNode, setSelectedNode] = useState<{
    path: string; category: string; color: string;
  } | null>(null);

  const { nodes: initialNodes, edges: initialEdges } = useMemo(
    () => (files.length > 0 ? buildGraph(files) : { nodes: [], edges: [] }),
    [files]
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
  }, [initialNodes, initialEdges]);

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
  }, []);

  // Find file content for selected node
  const selectedFile = selectedNode
    ? files.find(f => f.path === selectedNode.path)
    : null;

  if (!isLoaded || files.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center p-12">
        <GitBranch className="w-16 h-16 text-gray-700 mb-6" />
        <h2 className="font-display text-3xl text-white uppercase tracking-widest mb-3">
          No Project <span className="text-primary">Loaded</span>
        </h2>
        <p className="text-gray-500 max-w-md mb-6">
          Import a project to generate an interactive architecture map showing all files and their connections.
        </p>
        <Link href="/" className="px-6 py-3 bg-primary text-white font-bold rounded-xl glow-red uppercase tracking-widest text-sm">
          Import Project
        </Link>
      </div>
    );
  }

  return (
    <div className="h-full w-full flex flex-col">
      {/* Header */}
      <div className="p-5 border-b border-border/50 bg-[#050505] flex items-center justify-between shrink-0">
        <div>
          <h1 className="font-display text-2xl uppercase tracking-widest text-white">
            Architecture <span className="text-primary">Map</span>
          </h1>
          <p className="text-gray-500 text-xs mt-1">
            {nodes.length} nodes · {edges.length} connections · {analysis?.projectName}
          </p>
        </div>
        <div className="flex items-center gap-4">
          {/* Legend */}
          <div className="hidden lg:flex items-center gap-3 flex-wrap">
            {LEGEND.map(l => (
              <div key={l.label} className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full" style={{ background: l.color }} />
                <span className="text-[10px] text-gray-500 uppercase tracking-wider">{l.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Map + Info Panel */}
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

          {/* Hint */}
          <div className="absolute bottom-20 left-4 text-[10px] text-gray-700 font-mono">
            Click any node to inspect · Drag to rearrange · Scroll to zoom
          </div>
        </div>

        {/* Side info panel */}
        {selectedNode && selectedFile && (
          <motion.div
            initial={{ x: 360 }}
            animate={{ x: 0 }}
            exit={{ x: 360 }}
            transition={{ type: "spring", damping: 25 }}
            className="w-96 border-l border-border/50 bg-[#050505] flex flex-col shrink-0 overflow-auto"
          >
            <div className="p-5 border-b border-border/50 flex items-start justify-between">
              <div>
                <div
                  className="text-[10px] font-bold uppercase tracking-widest mb-1"
                  style={{ color: selectedNode.color }}
                >
                  {selectedNode.category}
                </div>
                <h3 className="text-white font-mono text-sm font-bold">{selectedFile.name}</h3>
                <p className="text-gray-600 text-[10px] font-mono mt-1 truncate">{selectedFile.path}</p>
              </div>
              <button
                onClick={() => setSelectedNode(null)}
                className="text-gray-600 hover:text-white p-1 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-5 flex-1 overflow-auto">
              {/* Stats */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-3 rounded-lg bg-card border border-border">
                  <div className="text-base font-bold text-white">{selectedFile.content.split("\n").length}</div>
                  <div className="text-[9px] text-gray-500 uppercase">Lines</div>
                </div>
                <div className="p-3 rounded-lg bg-card border border-border">
                  <div className="text-base font-bold text-white">
                    {(selectedFile.content.match(/function\s+\w+|=>\s*{|const\s+\w+\s*=/g) || []).length}
                  </div>
                  <div className="text-[9px] text-gray-500 uppercase">Functions</div>
                </div>
                <div className="p-3 rounded-lg bg-card border border-border">
                  <div className="text-base font-bold text-white">
                    {(selectedFile.content.match(/^import\s/gm) || []).length}
                  </div>
                  <div className="text-[9px] text-gray-500 uppercase">Imports</div>
                </div>
              </div>

              {/* What this file does */}
              <div className="p-4 rounded-xl bg-card border border-border">
                <div className="flex items-center gap-2 mb-2">
                  <Info className="w-4 h-4 text-primary" />
                  <h4 className="text-sm font-bold text-white">Role in Architecture</h4>
                </div>
                <p className="text-xs text-gray-400 leading-relaxed">
                  {selectedNode.category === "Layout" && "This file wraps all pages within its route group. It provides shared UI elements like headers, sidebars, and providers that persist across navigation."}
                  {selectedNode.category === "Page" && "This file renders the UI for a specific URL route. When a user visits that path, Next.js loads this component automatically."}
                  {selectedNode.category === "Component" && "A reusable UI piece that can be imported into any page or layout. Components accept props to customize their appearance and behavior."}
                  {selectedNode.category === "API Route" && "A server-side endpoint. When called, it runs on the server (not in the browser), handles data processing, and returns a JSON response."}
                  {selectedNode.category === "State/Hook" && "Manages shared state or reusable logic. Other files import this to access or update application-wide data without prop drilling."}
                  {selectedNode.category === "Utility" && "Contains pure helper functions with no UI. These are imported by other files to avoid duplicating logic across the codebase."}
                  {selectedNode.category === "Middleware" && "Intercepts every request before it reaches a route. Used for authentication checks, redirects, and request transformations."}
                  {selectedNode.category === "Config" && "Configuration file that sets up tools, environments, or dependencies. Not executed at runtime — read during build time."}
                  {selectedNode.category === "Module" && "A source module that contributes functionality to the application. Its specific role depends on its imports and exports."}
                </p>
              </div>

              {/* Imports */}
              {(() => {
                const deps = (selectedFile.content.match(/from\s+['"]([^'"]+)['"]/g) || [])
                  .map(m => m.replace(/from\s+['"]/, "").replace(/['"]/, ""))
                  .filter((v, i, a) => a.indexOf(v) === i)
                  .slice(0, 10);
                if (!deps.length) return null;
                const external = deps.filter(d => !d.startsWith("."));
                const internal = deps.filter(d => d.startsWith("."));
                return (
                  <div>
                    {external.length > 0 && (
                      <div className="mb-3">
                        <div className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-2">External Deps</div>
                        <div className="flex flex-wrap gap-1.5">
                          {external.map(d => (
                            <span key={d} className="px-2 py-1 bg-blue-500/10 border border-blue-500/20 rounded text-[10px] text-blue-400 font-mono">{d}</span>
                          ))}
                        </div>
                      </div>
                    )}
                    {internal.length > 0 && (
                      <div>
                        <div className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-2">Internal Imports</div>
                        <div className="flex flex-wrap gap-1.5">
                          {internal.map(d => (
                            <span key={d} className="px-2 py-1 bg-primary/5 border border-primary/20 rounded text-[10px] text-primary font-mono">{d}</span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Code preview */}
              <div>
                <div className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-2">Code Preview</div>
                <div className="bg-black/60 rounded-xl border border-border p-4 overflow-auto max-h-52">
                  <pre className="text-[10px] text-gray-400 font-mono leading-relaxed whitespace-pre-wrap break-all">
                    {selectedFile.content.split("\n").slice(0, 25).join("\n")}
                    {selectedFile.content.split("\n").length > 25 && "\n..."}
                  </pre>
                </div>
              </div>

              <Link
                href="/dashboard"
                onClick={() => {
                  // selectFile(selectedNode.path) — can't do cross-page navigation + state easily here
                }}
                className="w-full py-3 flex items-center justify-center gap-2 bg-primary/10 border border-primary/20 text-primary rounded-xl text-xs font-bold uppercase tracking-widest hover:bg-primary hover:text-white transition-all"
              >
                <Layers className="w-4 h-4" /> Open in Explorer
              </Link>
            </div>
          </motion.div>
        )}
      </div>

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
