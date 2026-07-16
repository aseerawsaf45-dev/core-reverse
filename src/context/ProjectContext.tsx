"use client";

import React, { createContext, useContext, useState, useCallback, useRef } from "react";

// Re-export types for external consumers
export type { FileEntry, TreeNode, ProjectAnalysis };

// ── Types ──────────────────────────────────────────────────────────
interface FileEntry {
  name: string;
  path: string;           // relative path from project root
  content: string;        // text content of the file
  size: number;
  extension: string;
}

interface TreeNode {
  name: string;
  type: "file" | "folder";
  path: string;
  children?: TreeNode[];
  fileIndex?: number;     // index into the files array (files only)
}

interface ProjectAnalysis {
  projectName: string;
  totalFiles: number;
  totalSize: string;
  frameworks: string[];
  languages: { name: string; count: number; color: string }[];
  entryPoints: string[];
  summary: string;
}

interface IngestionProgress {
  completed: number;
  total: number;
}

interface ProjectContextType {
  // State
  projectName: string;
  files: FileEntry[];
  fileTree: TreeNode[];
  analysis: ProjectAnalysis | null;
  selectedFile: FileEntry | null;
  isLoaded: boolean;
  ingestionProgress: IngestionProgress | null;
  ingestionError: string | null;

  // Actions
  ingestFiles: (fileList: FileList) => Promise<void>;
  ingestGithubUrl: (url: string) => Promise<void>;
  selectFile: (path: string) => void;
  clearProject: () => void;
}

const ProjectContext = createContext<ProjectContextType | null>(null);

export function useProject() {
  const ctx = useContext(ProjectContext);
  if (!ctx) throw new Error("useProject must be used within ProjectProvider");
  return ctx;
}

// ── Imports from extracted modules ─────────────────────────────────
import { isTextFile, buildFileTree, buildAnalysis } from "@/lib/fileUtils";
import { fetchWithLimit } from "@/lib/fetchWithLimit";

// ── Provider ───────────────────────────────────────────────────────

export function ProjectProvider({ children }: { children: React.ReactNode }) {
  const [projectName, setProjectName] = useState("");
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [fileTree, setFileTree] = useState<TreeNode[]>([]);
  const [analysis, setAnalysis] = useState<ProjectAnalysis | null>(null);
  const [selectedFile, setSelectedFile] = useState<FileEntry | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [ingestionProgress, setIngestionProgress] = useState<IngestionProgress | null>(null);
  const [ingestionError, setIngestionError] = useState<string | null>(null);

  const processFiles = useCallback((entries: FileEntry[], name: string) => {
    setProjectName(name);
    setFiles(entries);
    setFileTree(buildFileTree(entries));
    setAnalysis(buildAnalysis(name, entries));
    setSelectedFile(entries.length > 0 ? entries[0] : null);
    setIsLoaded(true);
  }, []);

  const ingestFiles = useCallback(async (fileList: FileList) => {
    setIngestionError(null);
    setIngestionProgress(null);

    const entries: FileEntry[] = [];
    const readPromises: Promise<void>[] = [];

    // Derive project name from first file's path
    let folderName = "project";
    if (fileList[0]?.webkitRelativePath) {
      folderName = fileList[0].webkitRelativePath.split("/")[0];
    }

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      const relativePath = file.webkitRelativePath
        ? file.webkitRelativePath.split("/").slice(1).join("/") // strip root folder
        : file.name;

      // Skip hidden/large/binary files
      if (relativePath.includes("node_modules/")) continue;
      if (relativePath.includes(".git/")) continue;
      if (relativePath.includes("__pycache__/")) continue;
      if (relativePath.includes(".next/")) continue;
      if (relativePath.includes("dist/")) continue;
      if (relativePath.includes("build/")) continue;
      if (file.size > 500_000) continue; // skip files > 500KB
      if (!isTextFile(file.name)) continue;

      const ext = file.name.split(".").pop()?.toLowerCase() || "";

      readPromises.push(
        file.text().then(content => {
          entries.push({
            name: file.name,
            path: relativePath,
            content,
            size: file.size,
            extension: ext,
          });
        })
      );
    }

    await Promise.all(readPromises);

    // Sort by path for consistent ordering
    entries.sort((a, b) => a.path.localeCompare(b.path));

    processFiles(entries, folderName);
  }, [processFiles]);

  const ingestGithubUrl = useCallback(async (url: string) => {
    setIngestionError(null);
    setIngestionProgress(null);

    // Parse GitHub URL to get owner/repo
    const match = url.match(/github\.com\/([^/]+)\/([^/]+)/);
    if (!match) {
      setIngestionError("Invalid GitHub URL. Please use a format like: https://github.com/username/repository");
      return;
    }
    const [, owner, repo] = match;
    const repoName = repo.replace(/\.git$/, "");

    try {
      // Fetch repo tree via GitHub API
      const apiRes = await fetch(`https://api.github.com/repos/${owner}/${repoName}/git/trees/HEAD?recursive=1`);

      if (!apiRes.ok) {
        if (apiRes.status === 404) {
          setIngestionError("Repository not found. Make sure the URL is correct and the repo is public.");
        } else if (apiRes.status === 403) {
          setIngestionError("GitHub rate limit reached. Wait a minute and try again, or use a smaller repository.");
        } else {
          setIngestionError(`GitHub API error (${apiRes.status}). Please try again.`);
        }
        return;
      }

      const data = await apiRes.json();

      if (!data.tree) {
        setIngestionError("Could not read repository file tree. The repository may be empty.");
        return;
      }

      const entries: FileEntry[] = [];

      // Build task list for concurrency-limited fetching
      const fetchTasks: (() => Promise<void>)[] = [];

      for (const item of data.tree) {
        if (item.type !== "blob") continue;
        if (item.path.includes("node_modules/")) continue;
        if (item.path.includes(".git/")) continue;
        if (item.path.includes("__pycache__/")) continue;
        if (item.path.includes("dist/")) continue;
        if (item.size > 500_000) continue;

        const name = item.path.split("/").pop() || item.path;
        if (!isTextFile(name)) continue;

        const ext = name.split(".").pop()?.toLowerCase() || "";

        fetchTasks.push(async () => {
          const r = await fetch(`https://raw.githubusercontent.com/${owner}/${repoName}/HEAD/${item.path}`);
          if (!r.ok) return; // skip failed fetches
          const content = await r.text();
          entries.push({
            name,
            path: item.path,
            content,
            size: item.size || content.length,
            extension: ext,
          });
        });
      }

      // Set initial progress
      setIngestionProgress({ completed: 0, total: fetchTasks.length });

      // Fetch with concurrency limit of 6, reporting progress
      await fetchWithLimit(fetchTasks, 6, (completed, total) => {
        setIngestionProgress({ completed, total });
      });

      entries.sort((a, b) => a.path.localeCompare(b.path));

      if (entries.length === 0) {
        setIngestionError("No readable source files found in this repository.");
        return;
      }

      processFiles(entries, repoName);
    } catch (err) {
      console.error("GitHub ingestion failed:", err);
      setIngestionError("Could not reach GitHub. Check your internet connection and try again.");
    } finally {
      setIngestionProgress(null);
    }
  }, [processFiles]);

  const selectFile = useCallback((path: string) => {
    const file = files.find(f => f.path === path);
    if (file) setSelectedFile(file);
  }, [files]);

  const clearProject = useCallback(() => {
    setProjectName("");
    setFiles([]);
    setFileTree([]);
    setAnalysis(null);
    setSelectedFile(null);
    setIsLoaded(false);
    setIngestionProgress(null);
    setIngestionError(null);
  }, []);

  return (
    <ProjectContext.Provider
      value={{
        projectName, files, fileTree, analysis, selectedFile, isLoaded,
        ingestionProgress, ingestionError,
        ingestFiles, ingestGithubUrl, selectFile, clearProject,
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
}
