"use client";

import { motion } from "framer-motion";
import { Upload, Network, Link2, Zap, Cpu, FolderOpen, CheckCircle2, AlertTriangle } from "lucide-react";
import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useProject } from "@/context/ProjectContext";
import { useToast } from "@/components/ToastProvider";

interface ProjectIngesterProps {
  onAnalyze?: () => void;
  compact?: boolean;
}

export default function ProjectIngester({ onAnalyze, compact = false }: ProjectIngesterProps) {
  const [ingestMode, setIngestMode] = useState<"github" | "local">("github");
  const [githubUrl, setGithubUrl] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("");
  const [selectedFolderName, setSelectedFolderName] = useState("");
  const [fileCount, setFileCount] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const storedFilesRef = useRef<FileList | null>(null);
  const router = useRouter();
  const { ingestFiles, ingestGithubUrl, ingestionProgress, ingestionError } = useProject();
  const { showToast } = useToast();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const path = files[0].webkitRelativePath;
      const folderName = path ? path.split("/")[0] : files[0].name;
      setSelectedFolderName(folderName);
      setFileCount(files.length);
      storedFilesRef.current = files;
    }
  };

  const handleAnalyze = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (ingestMode === "github" && !githubUrl) return;
    if (ingestMode === "local" && !storedFilesRef.current) return;

    setIsAnalyzing(true);
    setProgress(0);
    setStatus("Initializing...");

    // Run the actual ingestion
    if (ingestMode === "local" && storedFilesRef.current) {
      // Local folder ingestion is fast — use animated progress
      const statuses = [
        "Scanning file system...",
        "Reading source files...",
        "Detecting frameworks...",
        "Parsing dependency graph...",
        "Building file tree...",
        "Generating analysis report...",
      ];

      const progressPromise = (async () => {
        for (let i = 0; i <= 60; i += 1) {
          setProgress(i);
          if (i % 12 === 0) setStatus(statuses[Math.min(i / 12, statuses.length - 1)]);
          await new Promise(r => setTimeout(r, 30));
        }
      })();

      const ingestionPromise = ingestFiles(storedFilesRef.current);

      await Promise.all([progressPromise, ingestionPromise]);

      // Finish the progress bar
      for (let i = 60; i <= 100; i += 2) {
        setProgress(i);
        if (i === 80) setStatus("Finalizing analysis...");
        if (i === 96) setStatus("Ready!");
        await new Promise(r => setTimeout(r, 20));
      }
    } else {
      // GitHub ingestion — use real progress from context
      setStatus("Fetching repository tree...");
      setProgress(5);

      const ingestionPromise = ingestGithubUrl(githubUrl);

      // Poll ingestionProgress from context to update UI
      const progressInterval = setInterval(() => {
        // We read the latest progress from the DOM re-render cycle
      }, 100);

      await ingestionPromise;
      clearInterval(progressInterval);

      // Check for errors
      if (ingestionError) {
        showToast("error", ingestionError);
        setIsAnalyzing(false);
        setProgress(0);
        return;
      }

      setProgress(100);
      setStatus("Ready!");
    }

    await new Promise(r => setTimeout(r, 300));

    if (onAnalyze) onAnalyze();
    router.push("/dashboard");
  };

  // Derive progress percentage from real ingestion data for GitHub mode
  const displayProgress = ingestMode === "github" && ingestionProgress
    ? Math.round(5 + (ingestionProgress.completed / Math.max(ingestionProgress.total, 1)) * 90)
    : progress;

  const displayStatus = ingestMode === "github" && ingestionProgress
    ? ingestionProgress.completed < ingestionProgress.total
      ? `Fetching files... ${ingestionProgress.completed}/${ingestionProgress.total}`
      : "Building analysis..."
    : status;

  if (isAnalyzing) {
    return (
      <div className={`glass rounded-2xl border border-primary/50 overflow-hidden shadow-2xl relative p-12 flex flex-col items-center justify-center min-h-[400px] ${compact ? "max-w-md" : "w-full max-w-2xl"}`}>
        <div className="w-24 h-24 relative mb-8">
          <div className="absolute inset-0 border-4 border-primary/20 rounded-full" />
          <div
            className="absolute inset-0 border-4 border-primary rounded-full border-t-transparent shadow-[0_0_15px_rgba(255,43,43,0.5)]"
            style={{ animation: "spin 2s linear infinite" }}
          />
          <Cpu className="absolute inset-0 m-auto w-10 h-10 text-primary animate-pulse" />
        </div>

        <h3 className="font-display text-2xl text-white uppercase tracking-widest mb-2">{displayStatus}</h3>
        <div className="w-full bg-card border border-border rounded-full h-2 overflow-hidden mb-4">
          <motion.div
            className="h-full bg-primary glow-red"
            initial={{ width: 0 }}
            animate={{ width: `${displayProgress}%` }}
            transition={{ ease: "easeOut" }}
          />
        </div>
        <p className="text-gray-500 font-mono text-sm">{displayProgress}% COMPLETE</p>

        {/* Show error inline if it happened during loading */}
        {ingestionError && (
          <div className="mt-6 p-4 rounded-lg bg-red-500/5 border border-red-500/20 flex items-start gap-3 max-w-md">
            <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm text-red-300">{ingestionError}</p>
              <button
                onClick={() => { setIsAnalyzing(false); setProgress(0); }}
                className="text-xs text-red-400 underline mt-2"
              >
                Try again
              </button>
            </div>
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-primary/5 to-transparent pointer-events-none" />
      </div>
    );
  }

  return (
    <div className={`glass rounded-2xl border border-border/50 overflow-hidden shadow-2xl relative group ${compact ? "max-w-md" : "w-full max-w-2xl"}`}>
      {/* Tab Switcher */}
      <div className="flex border-b border-border/50 bg-black/40">
        <button
          onClick={() => setIngestMode("github")}
          className={`flex-1 flex items-center justify-center gap-2 py-4 text-sm font-bold tracking-widest uppercase transition-all ${ingestMode === "github" ? "text-primary bg-primary/5 border-b-2 border-primary" : "text-gray-500 hover:text-gray-300"}`}
        >
          <Network className="w-4 h-4" />
          GitHub Repo
        </button>
        <button
          onClick={() => setIngestMode("local")}
          className={`flex-1 flex items-center justify-center gap-2 py-4 text-sm font-bold tracking-widest uppercase transition-all ${ingestMode === "local" ? "text-primary bg-primary/5 border-b-2 border-primary" : "text-gray-500 hover:text-gray-300"}`}
        >
          <Upload className="w-4 h-4" />
          Local Folder
        </button>
      </div>

      {/* Input Area */}
      <div className={compact ? "p-4" : "p-8"}>
        {ingestMode === "github" ? (
          <motion.div
            key="github"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-4"
          >
            <div className="relative group">
              <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-gray-500 group-focus-within:text-primary transition-colors">
                <Link2 className="w-5 h-5" />
              </div>
              <input
                type="text"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/username/repository"
                className="w-full bg-card border border-border rounded-xl pl-12 pr-4 py-4 text-white placeholder:text-gray-600 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all text-lg"
              />
            </div>
            {!compact && (
              <p className="text-xs text-gray-500 flex items-center gap-2 px-2">
                <Zap className="w-3 h-3 text-yellow-500" />
                Public repositories — paste any GitHub URL
              </p>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="local"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-4"
          >
            <label
              className={`flex flex-col items-center justify-center w-full ${compact ? "h-24" : "h-32"} border-2 border-dashed ${selectedFolderName ? "border-primary/50 bg-primary/5" : "border-border"} rounded-xl hover:border-primary/50 hover:bg-primary/5 transition-all cursor-pointer group`}
            >
              <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center px-4">
                {selectedFolderName ? (
                  <>
                    <CheckCircle2 className="w-8 h-8 text-primary mb-2" />
                    <p className="text-sm text-white font-bold uppercase tracking-wider flex items-center gap-2">
                      <FolderOpen className="w-4 h-4 text-primary" />
                      {selectedFolderName}
                    </p>
                    <p className="text-xs text-gray-500 font-mono mt-1">
                      {fileCount} files detected
                    </p>
                  </>
                ) : (
                  <>
                    <Upload className="w-8 h-8 text-gray-500 group-hover:text-primary mb-2 transition-colors" />
                    <p className="text-sm text-gray-400 font-medium">
                      Select a project folder or{" "}
                      <span className="text-primary">browse</span>
                    </p>
                    <p className="text-xs text-gray-600 mt-1 uppercase tracking-tighter">
                      Selects entire folder with all subfolders
                    </p>
                  </>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={handleFileChange}
                {...({ webkitdirectory: "", directory: "", multiple: true } as any)}
              />
            </label>
          </motion.div>
        )}

        <button
          onClick={handleAnalyze}
          disabled={
            (ingestMode === "github" && !githubUrl) ||
            (ingestMode === "local" && !selectedFolderName)
          }
          className={`w-full mt-6 py-4 bg-primary text-white font-bold tracking-[0.2em] rounded-xl border border-primary/50 glow-red hover:bg-primary-dark transition-all uppercase flex items-center justify-center gap-3 ${compact ? "text-sm" : "text-lg"} group/btn disabled:opacity-30 disabled:cursor-not-allowed disabled:shadow-none`}
        >
          <Cpu className={`group-hover/btn:rotate-180 transition-transform duration-500 ${compact ? "w-4 h-4" : "w-6 h-6"}`} />
          Analyze Codebase
        </button>
      </div>

      {/* Decorative side accent */}
      {!compact && (
        <div className="absolute top-0 right-0 w-24 h-24 bg-primary/10 blur-3xl rounded-full -mr-12 -mt-12" />
      )}
    </div>
  );
}
