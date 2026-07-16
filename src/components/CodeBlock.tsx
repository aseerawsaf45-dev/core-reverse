"use client";

import { useEffect, useRef } from "react";
import Prism from "prismjs";

// ── Language imports ───────────────────────────────────────────────
// Core languages included with prismjs by default: markup, css, clike, javascript
// Import additional languages we need
import "prismjs/components/prism-typescript";
import "prismjs/components/prism-jsx";
import "prismjs/components/prism-tsx";
import "prismjs/components/prism-python";
import "prismjs/components/prism-json";
import "prismjs/components/prism-bash";
import "prismjs/components/prism-yaml";
import "prismjs/components/prism-markdown";
import "prismjs/components/prism-sql";
import "prismjs/components/prism-graphql";
import "prismjs/components/prism-go";
import "prismjs/components/prism-rust";
import "prismjs/components/prism-java";
import "prismjs/components/prism-c";
import "prismjs/components/prism-cpp";

// ── Extension to Prism language map ────────────────────────────────
const EXT_TO_LANG: Record<string, string> = {
  ts: "typescript",
  tsx: "tsx",
  js: "javascript",
  jsx: "jsx",
  mjs: "javascript",
  cjs: "javascript",
  py: "python",
  css: "css",
  scss: "css",
  less: "css",
  html: "markup",
  htm: "markup",
  xml: "markup",
  svg: "markup",
  json: "json",
  yaml: "yaml",
  yml: "yaml",
  md: "markdown",
  mdx: "markdown",
  sh: "bash",
  bash: "bash",
  zsh: "bash",
  sql: "sql",
  graphql: "graphql",
  gql: "graphql",
  go: "go",
  rs: "rust",
  java: "java",
  c: "c",
  cpp: "cpp",
  h: "c",
  hpp: "cpp",
};

interface CodeBlockProps {
  code: string;
  extension: string;
  maxLines?: number;          // limit displayed lines (undefined = show all)
  showLineNumbers?: boolean;
}

export default function CodeBlock({
  code,
  extension,
  maxLines,
  showLineNumbers = true,
}: CodeBlockProps) {
  const codeRef = useRef<HTMLElement>(null);
  const language = EXT_TO_LANG[extension] || "javascript";

  const displayCode = maxLines
    ? code.split("\n").slice(0, maxLines).join("\n")
    : code;

  const truncated = maxLines && code.split("\n").length > maxLines;
  const totalLines = displayCode.split("\n").length;

  useEffect(() => {
    if (codeRef.current) {
      Prism.highlightElement(codeRef.current);
    }
  }, [displayCode, language]);

  return (
    <div className="flex overflow-auto text-sm leading-relaxed font-mono">
      {/* Line numbers */}
      {showLineNumbers && (
        <div className="sticky left-0 bg-[#020202] border-r border-border/30 px-3 pt-6 pb-6 select-none text-right shrink-0">
          {Array.from({ length: totalLines }, (_, i) => (
            <div key={i} className="text-xs text-gray-700 leading-relaxed">
              {i + 1}
            </div>
          ))}
          {truncated && (
            <div className="text-xs text-gray-700 leading-relaxed">⋮</div>
          )}
        </div>
      )}

      {/* Code */}
      <pre
        className="p-6 flex-1 overflow-x-auto !bg-transparent !m-0"
        style={{ background: "transparent" }}
      >
        <code
          ref={codeRef}
          className={`language-${language} !bg-transparent !text-sm !leading-relaxed`}
        >
          {displayCode}
        </code>
        {truncated && (
          <div className="text-gray-600 italic mt-2 text-xs">
            ... {code.split("\n").length - maxLines!} more lines
          </div>
        )}
      </pre>
    </div>
  );
}
