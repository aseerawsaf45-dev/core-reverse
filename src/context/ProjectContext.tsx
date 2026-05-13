"use client";

import React, { createContext, useContext, useState, useCallback } from "react";

// ── Types ──────────────────────────────────────────────────────────
export interface FileEntry {
  name: string;
  path: string;           // relative path from project root
  content: string;        // text content of the file
  size: number;
  extension: string;
}

export interface TreeNode {
  name: string;
  type: "file" | "folder";
  path: string;
  children?: TreeNode[];
  fileIndex?: number;     // index into the files array (files only)
}

export interface ProjectAnalysis {
  projectName: string;
  totalFiles: number;
  totalSize: string;
  frameworks: string[];
  languages: { name: string; count: number; color: string }[];
  entryPoints: string[];
  summary: string;
}

interface ProjectContextType {
  // State
  projectName: string;
  files: FileEntry[];
  fileTree: TreeNode[];
  analysis: ProjectAnalysis | null;
  selectedFile: FileEntry | null;
  isLoaded: boolean;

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

// ── Helpers ────────────────────────────────────────────────────────

const EXT_COLORS: Record<string, string> = {
  ts: "#3178c6", tsx: "#3178c6",
  js: "#f7df1e", jsx: "#f7df1e",
  py: "#3776ab",
  css: "#264de4", scss: "#cd6799",
  html: "#e34c26",
  json: "#292929",
  md: "#083fa1",
  yaml: "#cb171e", yml: "#cb171e",
};

const LANG_NAMES: Record<string, string> = {
  ts: "TypeScript", tsx: "TypeScript (JSX)",
  js: "JavaScript", jsx: "JavaScript (JSX)",
  py: "Python",
  css: "CSS", scss: "SCSS",
  html: "HTML",
  json: "JSON",
  md: "Markdown",
  yaml: "YAML", yml: "YAML",
};

function detectFrameworks(files: FileEntry[]): string[] {
  const found: string[] = [];
  const allPaths = files.map(f => f.path.toLowerCase());
  const allContent = files.map(f => f.content);

  // Check package.json for deps
  const pkgFile = files.find(f => f.name === "package.json");
  if (pkgFile) {
    try {
      const pkg = JSON.parse(pkgFile.content);
      const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };
      if (allDeps["next"]) found.push("Next.js");
      if (allDeps["react"]) found.push("React");
      if (allDeps["vue"]) found.push("Vue.js");
      if (allDeps["angular"] || allDeps["@angular/core"]) found.push("Angular");
      if (allDeps["express"]) found.push("Express");
      if (allDeps["tailwindcss"]) found.push("TailwindCSS");
      if (allDeps["prisma"] || allDeps["@prisma/client"]) found.push("Prisma");
      if (allDeps["framer-motion"]) found.push("Framer Motion");
      if (allDeps["clerk"] || allDeps["@clerk/nextjs"]) found.push("Clerk Auth");
      if (allDeps["next-auth"]) found.push("NextAuth");
      if (allDeps["lucide-react"]) found.push("Lucide Icons");
      if (allDeps["shadcn/ui"] || allDeps["@radix-ui/react-primitive"]) found.push("Shadcn UI");
      if (allDeps["zod"]) found.push("Zod Validation");
      if (allDeps["typescript"]) found.push("TypeScript");
    } catch {}
  }

  // Check Python
  if (allPaths.some(p => p.endsWith(".py"))) found.push("Python");
  if (allPaths.some(p => p === "requirements.txt")) found.push("pip");
  if (allPaths.some(p => p === "pyproject.toml")) found.push("Poetry/PDM");

  // Docker
  if (allPaths.some(p => p.includes("dockerfile"))) found.push("Docker");

  return [...new Set(found)];
}

function buildFileTree(files: FileEntry[]): TreeNode[] {
  const root: TreeNode = { name: "", type: "folder", path: "", children: [] };

  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    const parts = f.path.split("/");
    let current = root;

    for (let j = 0; j < parts.length; j++) {
      const part = parts[j];
      const isFile = j === parts.length - 1;
      const partPath = parts.slice(0, j + 1).join("/");

      if (isFile) {
        current.children!.push({
          name: part,
          type: "file",
          path: partPath,
          fileIndex: i,
        });
      } else {
        let existing = current.children!.find(
          c => c.name === part && c.type === "folder"
        );
        if (!existing) {
          existing = { name: part, type: "folder", path: partPath, children: [] };
          current.children!.push(existing);
        }
        current = existing;
      }
    }
  }

  // Sort: folders first, then files, alphabetically
  const sortChildren = (node: TreeNode) => {
    if (node.children) {
      node.children.sort((a, b) => {
        if (a.type !== b.type) return a.type === "folder" ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
      node.children.forEach(sortChildren);
    }
  };
  sortChildren(root);

  return root.children || [];
}

function buildAnalysis(projectName: string, files: FileEntry[]): ProjectAnalysis {
  // Language breakdown
  const langCounts: Record<string, number> = {};
  for (const f of files) {
    const ext = f.extension;
    const lang = LANG_NAMES[ext] || ext.toUpperCase() || "Other";
    langCounts[lang] = (langCounts[lang] || 0) + 1;
  }
  const languages = Object.entries(langCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 8)
    .map(([name, count]) => {
      const ext = Object.keys(LANG_NAMES).find(k => LANG_NAMES[k] === name) || "";
      return { name, count, color: EXT_COLORS[ext] || "#888" };
    });

  // Total size
  const totalBytes = files.reduce((s, f) => s + f.size, 0);
  const totalSize =
    totalBytes > 1024 * 1024
      ? `${(totalBytes / (1024 * 1024)).toFixed(1)} MB`
      : `${(totalBytes / 1024).toFixed(1)} KB`;

  // Detect frameworks
  const frameworks = detectFrameworks(files);

  // Find likely entry points
  const entryNames = [
    "layout.tsx", "page.tsx", "App.tsx", "main.tsx", "index.tsx", "index.ts", 
    "index.js", "main.ts", "main.js", "app.ts", "app.tsx", "app.js", "server.ts", "server.js",
  ];
  const entryPoints = files
    .filter(f => entryNames.includes(f.name))
    .map(f => f.path)
    .slice(0, 5);

  // Summary
  const topLang = languages[0]?.name || "Unknown";
  const fwStr = frameworks.length > 0 ? frameworks.slice(0, 3).join(", ") : "No major framework detected";
  const summary = `A ${topLang}-based project with ${files.length} files (${totalSize}). Built with ${fwStr}. ${entryPoints.length > 0 ? `Entry point${entryPoints.length > 1 ? "s" : ""}: ${entryPoints.join(", ")}.` : "No standard entry point detected."}`;

  return {
    projectName,
    totalFiles: files.length,
    totalSize,
    frameworks,
    languages,
    entryPoints,
    summary,
  };
}

// Accepted text file extensions
const TEXT_EXTENSIONS = new Set([
  "ts", "tsx", "js", "jsx", "mjs", "cjs",
  "py", "rb", "go", "rs", "java", "kt", "swift", "c", "cpp", "h", "hpp",
  "css", "scss", "less", "sass",
  "html", "htm", "xml", "svg",
  "json", "yaml", "yml", "toml", "ini", "env",
  "md", "mdx", "txt", "csv",
  "sh", "bash", "zsh", "bat", "ps1",
  "sql", "graphql", "gql",
  "dockerfile",
  "gitignore", "eslintrc", "prettierrc",
  "lock", // package-lock, etc (large but useful)
  "mts", "cts",
]);

function isTextFile(name: string): boolean {
  const lower = name.toLowerCase();
  // Known exact names
  if (["makefile", "dockerfile", "procfile", "gemfile", ".gitignore", ".env", ".eslintrc"].includes(lower)) return true;
  const ext = lower.split(".").pop() || "";
  return TEXT_EXTENSIONS.has(ext);
}

// ── Provider ───────────────────────────────────────────────────────

export function ProjectProvider({ children }: { children: React.ReactNode }) {
  const [projectName, setProjectName] = useState("");
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [fileTree, setFileTree] = useState<TreeNode[]>([]);
  const [analysis, setAnalysis] = useState<ProjectAnalysis | null>(null);
  const [selectedFile, setSelectedFile] = useState<FileEntry | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  const processFiles = useCallback((entries: FileEntry[], name: string) => {
    setProjectName(name);
    setFiles(entries);
    setFileTree(buildFileTree(entries));
    setAnalysis(buildAnalysis(name, entries));
    setSelectedFile(entries.length > 0 ? entries[0] : null);
    setIsLoaded(true);
  }, []);

  const ingestFiles = useCallback(async (fileList: FileList) => {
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
    // Parse GitHub URL to get owner/repo
    const match = url.match(/github\.com\/([^/]+)\/([^/]+)/);
    if (!match) return;
    const [, owner, repo] = match;
    const repoName = repo.replace(/\.git$/, "");

    try {
      // Fetch repo tree via GitHub API
      const apiRes = await fetch(`https://api.github.com/repos/${owner}/${repoName}/git/trees/HEAD?recursive=1`);
      const data = await apiRes.json();
      
      if (!data.tree) return;

      const entries: FileEntry[] = [];
      const blobPromises: Promise<void>[] = [];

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

        blobPromises.push(
          fetch(`https://raw.githubusercontent.com/${owner}/${repoName}/HEAD/${item.path}`)
            .then(r => r.text())
            .then(content => {
              entries.push({
                name,
                path: item.path,
                content,
                size: item.size || content.length,
                extension: ext,
              });
            })
            .catch(() => {}) // skip failed fetches
        );
      }

      await Promise.all(blobPromises);
      entries.sort((a, b) => a.path.localeCompare(b.path));
      processFiles(entries, repoName);
    } catch (err) {
      console.error("GitHub ingestion failed:", err);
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
  }, []);

  return (
    <ProjectContext.Provider
      value={{
        projectName, files, fileTree, analysis, selectedFile, isLoaded,
        ingestFiles, ingestGithubUrl, selectFile, clearProject,
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
}
