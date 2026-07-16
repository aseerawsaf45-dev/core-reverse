"use client";

import { motion, AnimatePresence } from "framer-motion";
import { MessageSquare, Send, Sparkles, User, Cpu, ChevronRight, Zap, Code2, AlertTriangle } from "lucide-react";
import { useState, useRef, useEffect, useCallback } from "react";
import { useProject } from "@/context/ProjectContext";

interface Message {
  role: "assistant" | "user";
  content: string;
  suggestions?: string[];
  insight?: string;
  isError?: boolean;
}

export default function AIChatPage() {
  const { analysis, files, projectName, isLoaded } = useProject();

  const initialMessage: Message = {
    role: "assistant",
    content: isLoaded && projectName
      ? `Greetings. I have indexed **${projectName}** — ${analysis?.totalFiles || 0} files scanned. Detected: ${analysis?.frameworks?.join(", ") || "no major frameworks"}. Where shall we begin?`
      : "Greetings, developer. No codebase loaded yet — import a project using the + button above to get started.",
    suggestions: isLoaded
      ? ["What are the entry points?", "Explain the folder structure", "What frameworks are used?", "How does data flow through this app?"]
      : ["How do I import a project?", "What can you analyze?"],
  };

  const [messages, setMessages] = useState<Message[]>([initialMessage]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendToAPI = useCallback(async (userMessage: string) => {
    // Build the message history for the API (only user and assistant text)
    const chatHistory = messages
      .filter(m => !m.isError)
      .map(m => ({
        role: m.role === "user" ? "user" : "assistant",
        content: m.content,
      }));
    chatHistory.push({ role: "user", content: userMessage });

    // Build project context
    const projectContext = isLoaded && analysis ? {
      projectName: analysis.projectName,
      totalFiles: analysis.totalFiles,
      totalSize: analysis.totalSize,
      frameworks: analysis.frameworks,
      languages: analysis.languages,
      entryPoints: analysis.entryPoints,
      summary: analysis.summary,
    } : undefined;

    // Also include a sample of file paths for context
    if (projectContext && files.length > 0) {
      const filePaths = files.slice(0, 30).map(f => f.path);
      projectContext.summary += `\n\nFile paths in project:\n${filePaths.join("\n")}`;
    }

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: chatHistory,
          projectContext,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        return {
          role: "assistant" as const,
          content: data.message || data.error || "Something went wrong with the AI service.",
          isError: true,
        };
      }

      return {
        role: "assistant" as const,
        content: data.response,
      };
    } catch (err) {
      return {
        role: "assistant" as const,
        content: "Network error — could not reach the AI backend. Make sure the dev server is running.",
        isError: true,
      };
    }
  }, [messages, isLoaded, analysis, files]);

  const handleSend = useCallback(async (text?: string) => {
    const messageText = text || input.trim();
    if (!messageText) return;

    const userMsg: Message = { role: "user", content: messageText };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    const response = await sendToAPI(messageText);
    setIsTyping(false);
    setMessages(prev => [...prev, response]);
  }, [input, sendToAPI]);

  // Simple markdown-to-JSX renderer for bold, code, and backticks
  const renderMarkdown = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return parts.map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return <strong key={i} className="text-white font-bold">{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith("`") && part.endsWith("`")) {
        return <code key={i} className="px-1.5 py-0.5 bg-white/10 border border-white/10 rounded text-primary text-xs font-mono">{part.slice(1, -1)}</code>;
      }
      return <span key={i}>{part}</span>;
    });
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
                {isLoaded ? `${analysis?.totalFiles} FILES INDEXED · GEMINI ACTIVE` : "STANDBY — NO PROJECT"}
              </span>
            </div>
          </div>
          <div className="hidden md:flex flex-col items-end">
            <span className="text-[10px] text-gray-500 uppercase tracking-widest">Model</span>
            <span className="text-xs text-white font-mono uppercase">Gemini 2.0 Flash</span>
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
                  msg.role === "user" ? "bg-white/10 border border-white/20" : msg.isError ? "bg-yellow-500/20 border border-yellow-500/40" : "bg-primary/20 border border-primary/40 shadow-[0_0_10px_rgba(255,43,43,0.2)]"
                }`}>
                  {msg.role === "user" ? <User className="w-4 h-4 text-white" /> : msg.isError ? <AlertTriangle className="w-4 h-4 text-yellow-500" /> : <Cpu className="w-4 h-4 text-primary" />}
                </div>
                <div className={`max-w-2xl space-y-3 ${msg.role === "user" ? "text-right" : ""}`}>
                  <div className={`p-4 rounded-2xl border ${
                    msg.role === "user"
                      ? "bg-white/5 border-white/10 text-gray-200"
                      : msg.isError
                        ? "bg-yellow-500/5 border-yellow-500/20 text-yellow-200"
                        : "bg-card border-border/50 text-gray-300"
                  }`}>
                    <div className="text-sm leading-relaxed whitespace-pre-wrap">{renderMarkdown(msg.content)}</div>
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
                          onClick={() => handleSend(s)}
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
                <span className="ml-2 text-xs text-gray-600 font-mono">Gemini is thinking...</span>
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
                onKeyDown={(e) => e.key === "Enter" && !isTyping && handleSend()}
                placeholder="Ask anything about this codebase..."
                disabled={isTyping}
                className="flex-1 bg-transparent border-none text-white placeholder:text-gray-600 focus:ring-0 focus:outline-none text-sm disabled:opacity-50"
              />
              <button
                onClick={() => handleSend()}
                disabled={!input.trim() || isTyping}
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
