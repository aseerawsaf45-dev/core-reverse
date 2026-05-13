"use client";

import { motion, AnimatePresence } from "framer-motion";
import { MessageSquare, Send, Sparkles, User, Cpu, ChevronRight, Zap, Code2 } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { useProject } from "@/context/ProjectContext";

interface Message {
  role: "assistant" | "user";
  content: string;
  suggestions?: string[];
  insight?: string;
}

export default function AIChatPage() {
  const { analysis, files, projectName, isLoaded } = useProject();

  const initialMessage: Message = {
    role: "assistant",
    content: isLoaded && projectName
      ? `Greetings. I have indexed **${projectName}** — ${analysis?.totalFiles || 0} files scanned. Detected: ${analysis?.frameworks?.join(", ") || "no major frameworks"}. Where shall we begin?`
      : "Greetings, developer. No codebase loaded yet — import a project using the + button above to get started.",
    suggestions: isLoaded
      ? ["What are the entry points?", "Explain the folder structure", "What frameworks are used?"]
      : ["How do I import a project?", "What can you analyze?"],
  };

  const [messages, setMessages] = useState<Message[]>([initialMessage]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const getSmartResponse = (query: string): Message => {
    const q = query.toLowerCase();

    if (!isLoaded) {
      return {
        role: "assistant",
        content: "No project is loaded yet. Please use the + button in the header to import a GitHub repo or local folder first.",
      };
    }

    if (q.includes("entry") || q.includes("start") || q.includes("main")) {
      const entries = analysis?.entryPoints || [];
      return {
        role: "assistant",
        content: entries.length > 0
          ? `I found ${entries.length} entry point${entries.length > 1 ? "s" : ""} in **${projectName}**: ${entries.map(e => `\`${e}\``).join(", ")}. These are where execution begins — the first files the runtime loads.`
          : `No standard entry points detected in **${projectName}**. This might be a library or the structure uses non-standard patterns.`,
        insight: entries[0] ? `Core Insight: Start your exploration from \`${entries[0]}\`` : undefined,
      };
    }

    if (q.includes("framework") || q.includes("stack") || q.includes("technolog")) {
      const fws = analysis?.frameworks || [];
      return {
        role: "assistant",
        content: fws.length > 0
          ? `**${projectName}** is built with: ${fws.join(", ")}. ${fws.includes("Next.js") ? "It uses the App Router architecture with server and client components." : ""} ${fws.includes("Prisma") ? "Database operations are abstracted through Prisma ORM." : ""}`.trim()
          : `No major frameworks detected in **${projectName}**. It may be a vanilla project or uses lesser-known tooling.`,
        insight: `${analysis?.totalFiles} files across ${analysis?.languages.length || 0} languages`,
      };
    }

    if (q.includes("folder") || q.includes("structure") || q.includes("architect")) {
      const topFolders = [...new Set(files.map(f => f.path.split("/")[0]))].slice(0, 6);
      return {
        role: "assistant",
        content: `**${projectName}** has ${analysis?.totalFiles} files (${analysis?.totalSize}). Top-level directories: ${topFolders.map(f => `\`${f}/\``).join(", ")}. ${topFolders.includes("src") ? "Source code is organized under `src/` — a common monorepo/framework pattern." : ""}`,
        insight: "Tip: Click any file in the Explorer to see its purpose explained.",
      };
    }

    if (q.includes("language") || q.includes("lang")) {
      const langs = analysis?.languages || [];
      return {
        role: "assistant",
        content: `Primary languages in **${projectName}**: ${langs.map(l => `${l.name} (${l.count} files)`).join(", ")}.`,
        insight: langs[0] ? `${langs[0].name} dominates at ${Math.round((langs[0].count / (analysis?.totalFiles || 1)) * 100)}% of files` : undefined,
      };
    }

    // Generic response referencing real project data
    const randomFile = files[Math.floor(Math.random() * Math.min(files.length, 10))];
    return {
      role: "assistant",
      content: `Analyzing "${query}" in context of **${projectName}**... Based on my scan of ${analysis?.totalFiles} files, this relates to the ${analysis?.frameworks?.[0] || "core"} layer of the application. ${randomFile ? `I'd recommend examining \`${randomFile.path}\` as a starting point.` : ""}`,
      insight: analysis?.frameworks?.length ? `Stack: ${analysis.frameworks.slice(0, 3).join(" · ")}` : undefined,
    };
  };

  const handleSend = () => {
    if (!input.trim()) return;
    const userMsg: Message = { role: "user", content: input };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    setTimeout(() => {
      setIsTyping(false);
      setMessages(prev => [...prev, getSmartResponse(input)]);
    }, 900);
  };

  return (
    <div className="h-full w-full flex overflow-hidden">
      {/* Left Panel - Chat */}
      <div className="flex-1 flex flex-col bg-[#020202] relative">
        {/* Chat Header */}
        <div className="h-16 border-b border-border/50 flex items-center px-6 justify-between glass z-10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h2 className="font-display text-xl uppercase tracking-widest text-white leading-none">AI MENTOR</h2>
              <span className="text-[10px] text-primary font-mono font-bold tracking-[0.2em]">
                {isLoaded ? `${analysis?.totalFiles} FILES INDEXED` : "STANDBY — NO PROJECT"}
              </span>
            </div>
          </div>
          <div className="hidden md:flex flex-col items-end">
            <span className="text-[10px] text-gray-500 uppercase tracking-widest">Model</span>
            <span className="text-xs text-white font-mono uppercase">Reverse-Engine-v4</span>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-auto p-6 space-y-6 z-10">
          <AnimatePresence mode="popLayout">
            {messages.map((msg, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                className={`flex gap-4 ${msg.role === "user" ? "flex-row-reverse" : ""}`}
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  msg.role === "user" ? "bg-white/10 border border-white/20" : "bg-primary/20 border border-primary/40 shadow-[0_0_10px_rgba(255,43,43,0.2)]"
                }`}>
                  {msg.role === "user" ? <User className="w-4 h-4 text-white" /> : <Cpu className="w-4 h-4 text-primary" />}
                </div>
                <div className={`max-w-2xl space-y-3 ${msg.role === "user" ? "text-right" : ""}`}>
                  <div className={`p-4 rounded-2xl border ${
                    msg.role === "user"
                      ? "bg-white/5 border-white/10 text-gray-200"
                      : "bg-card border-border/50 text-gray-300"
                  }`}>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                    {msg.insight && (
                      <div className="mt-3 p-2 bg-primary/5 border border-primary/20 rounded text-[11px] text-primary font-mono italic">
                        {msg.insight}
                      </div>
                    )}
                  </div>
                  {msg.suggestions && (
                    <div className="flex flex-wrap gap-2 pt-2">
                      {msg.suggestions.map((s, j) => (
                        <button
                          key={j}
                          onClick={() => setInput(s)}
                          className="px-3 py-1.5 rounded-full bg-border/30 border border-border text-[10px] uppercase font-bold tracking-widest text-gray-400 hover:border-primary/50 hover:text-white transition-all"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Typing indicator */}
          {isTyping && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-4">
              <div className="w-8 h-8 rounded-lg bg-primary/20 border border-primary/40 flex items-center justify-center shrink-0">
                <Cpu className="w-4 h-4 text-primary" />
              </div>
              <div className="p-4 rounded-2xl border bg-card border-border/50 flex items-center gap-1.5">
                {[0,1,2].map(i => (
                  <div key={i} className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                ))}
              </div>
            </motion.div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="p-6 border-t border-border/50 bg-[#050505] z-10 shrink-0">
          <div className="max-w-4xl mx-auto relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 to-primary-dark/20 rounded-xl blur opacity-0 group-focus-within:opacity-100 transition-opacity" />
            <div className="relative flex items-center bg-card border border-border rounded-xl px-4 py-3">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSend()}
                placeholder="Ask anything about this codebase..."
                className="flex-1 bg-transparent border-none text-white placeholder:text-gray-600 focus:ring-0 focus:outline-none text-sm"
              />
              <button
                onClick={handleSend}
                disabled={!input.trim()}
                className="ml-2 p-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-all glow-red disabled:opacity-30"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel - Live Context */}
      <div className="w-80 border-l border-border/50 bg-[#050505] hidden lg:flex flex-col">
        <div className="p-6 border-b border-border/50">
          <h3 className="font-display text-lg uppercase tracking-wider text-white flex items-center gap-2">
            <Zap className="w-4 h-4 text-primary" /> Active Context
          </h3>
        </div>
        <div className="flex-1 p-6 space-y-6 overflow-auto">
          {isLoaded && analysis ? (
            <>
              <div>
                <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-3 block">Detected Frameworks</span>
                <div className="flex flex-wrap gap-2">
                  {analysis.frameworks.length > 0 ? analysis.frameworks.map(fw => (
                    <div key={fw} className="p-2 rounded bg-card border border-border flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                      <span className="text-xs font-mono">{fw}</span>
                    </div>
                  )) : <p className="text-xs text-gray-600">None detected</p>}
                </div>
              </div>

              <div>
                <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-3 block">Entry Points</span>
                <div className="space-y-2">
                  {analysis.entryPoints.length > 0 ? analysis.entryPoints.map(ep => (
                    <div key={ep} className="p-3 rounded-lg border border-border hover:border-primary/30 transition-colors group cursor-pointer">
                      <div className="flex items-center justify-between">
                        <Code2 className="w-4 h-4 text-gray-500 group-hover:text-primary transition-colors" />
                        <ChevronRight className="w-3 h-3 text-gray-600" />
                      </div>
                      <div className="text-[11px] text-gray-400 font-mono mt-1 truncate">{ep}</div>
                    </div>
                  )) : <p className="text-xs text-gray-600">No standard entry points found</p>}
                </div>
              </div>

              <div>
                <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-3 block">Project Summary</span>
                <p className="text-xs text-gray-500 leading-relaxed">{analysis.summary}</p>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-48 text-center">
              <MessageSquare className="w-8 h-8 text-gray-700 mb-3" />
              <p className="text-xs text-gray-600">Import a project to see live context here</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


