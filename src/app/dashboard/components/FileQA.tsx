"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, MessageCircle, X, Sparkles } from "lucide-react";

interface FileQAProps {
  filePath: string;
  fileName: string;
  fileContent: string;
  aiSummary?: string;
  projectName?: string;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const QUICK_PROMPTS = [
  "Explain this file like I'm 5 years old",
  "What happens if I delete this file?",
  "Give me another real-world analogy",
  "What are the most important lines?",
];

export default function FileQA({ filePath, fileName, fileContent, aiSummary, projectName }: FileQAProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom when messages change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Reset messages when file changes
  useEffect(() => {
    setMessages([]);
    setInput("");
  }, [filePath]);

  const sendMessage = async (text: string) => {
    if (!text.trim()) return;

    const userMsg: ChatMessage = { role: "user", content: text };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput("");
    setIsLoading(true);

    try {
      // Build context-enriched messages for the chat API
      const contextMessages = [
        {
          role: "user",
          content: `I'm looking at the file "${fileName}" (path: ${filePath}). Here is the current AI summary of this file:\n\n${aiSummary || "No summary available yet."}\n\nHere is the actual file content (first 6000 chars):\n\`\`\`\n${fileContent.slice(0, 6000)}\n\`\`\`\n\nPlease answer my following question about this specific file. Use very simple, beginner-friendly language. Avoid jargon — if you must use a technical term, define it in parentheses.`,
        },
        ...updatedMessages.map((m) => ({
          role: m.role,
          content: m.content,
        })),
      ];

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: contextMessages,
          projectContext: {
            projectName: projectName || "Project",
            totalFiles: 0,
            totalSize: "",
            frameworks: [],
            languages: [],
            entryPoints: [],
            summary: aiSummary || "",
          },
        }),
      });

      const data = await res.json();

      if (res.ok && data.response) {
        setMessages([...updatedMessages, { role: "assistant", content: data.response }]);
      } else {
        setMessages([...updatedMessages, { role: "assistant", content: "Sorry, I couldn't generate a response. Please try again." }]);
      }
    } catch {
      setMessages([...updatedMessages, { role: "assistant", content: "Network error — please check your connection." }]);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="w-full py-2.5 flex items-center justify-center gap-2 bg-card border border-border text-gray-400 rounded-lg text-xs font-bold uppercase tracking-widest hover:bg-primary/10 hover:text-primary hover:border-primary/30 transition-all group"
      >
        <MessageCircle className="w-3.5 h-3.5 group-hover:animate-pulse" /> Ask AI About This File
      </button>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-lg bg-card border border-primary/30 overflow-hidden flex flex-col"
      style={{ maxHeight: "360px" }}
    >
      {/* Header */}
      <div className="p-2.5 border-b border-border flex items-center justify-between bg-[#0A0A0A]">
        <div className="flex items-center gap-2 text-xs font-bold text-white uppercase tracking-wider">
          <MessageCircle className="w-3.5 h-3.5 text-primary" /> Ask About {fileName}
        </div>
        <button
          onClick={() => setIsOpen(false)}
          className="p-1 rounded hover:bg-white/10 text-gray-500 hover:text-white transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Messages area */}
      <div ref={scrollRef} className="flex-1 overflow-auto p-3 space-y-2.5 min-h-[120px] max-h-[220px]">
        {messages.length === 0 && (
          <div className="space-y-2">
            <p className="text-[10px] text-gray-600 uppercase tracking-wider text-center mb-2">Quick Questions</p>
            {QUICK_PROMPTS.map((prompt, idx) => (
              <button
                key={idx}
                onClick={() => sendMessage(prompt)}
                className="w-full text-left px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-xs text-gray-400 hover:text-white hover:border-primary/30 hover:bg-primary/5 transition-all flex items-center gap-2"
              >
                <Sparkles className="w-3 h-3 text-primary shrink-0" />
                {prompt}
              </button>
            ))}
          </div>
        )}

        <AnimatePresence>
          {messages.map((msg, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] px-3 py-2 rounded-lg text-xs leading-relaxed ${
                  msg.role === "user"
                    ? "bg-primary/20 text-white border border-primary/30"
                    : "bg-white/5 text-gray-300 border border-white/10"
                }`}
              >
                <div className="whitespace-pre-wrap">{msg.content}</div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {isLoading && (
          <div className="flex items-center gap-2 text-xs text-primary">
            <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            Thinking...
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-2 border-t border-border bg-[#0A0A0A]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything about this file..."
            className="flex-1 bg-card border border-border rounded px-3 py-1.5 text-xs text-white placeholder:text-gray-600 focus:outline-none focus:border-primary/50"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="px-3 py-1.5 rounded bg-primary text-white text-xs font-bold disabled:opacity-30 hover:bg-primary/80 transition-all flex items-center gap-1"
          >
            <Send className="w-3 h-3" />
          </button>
        </form>
      </div>
    </motion.div>
  );
}
