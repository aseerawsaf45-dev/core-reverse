"use client";

import { motion } from "framer-motion";
import { Terminal, Upload, Cpu, Zap, Code2, Lock, FileCode2, Network } from "lucide-react";
import Link from "next/link";
import ProjectIngester from "@/components/ProjectIngester";

const features = [
  {
    icon: <Upload className="w-6 h-6 text-primary" />,
    title: "AI Codebase Ingestion",
    description: "Upload ZIP, connect GitHub, or local folder. Instantly scan and detect frameworks.",
  },
  {
    icon: <Cpu className="w-6 h-6 text-primary" />,
    title: "Project Explanation Engine",
    description: "Beginner-friendly explanations, simple analogies, and execution flow breakdowns.",
  },
  {
    icon: <Terminal className="w-6 h-6 text-primary" />,
    title: "Interactive Learning Mode",
    description: "Click any file to explain in simple English. 'Explain like I’m 15' or trace API flows.",
  },
  {
    icon: <Network className="w-6 h-6 text-primary" />,
    title: "Visual System Mapping",
    description: "Animated node graphs, API flows, component trees, and cinematic architecture views.",
  },
];

export default function Home() {
  return (
    <div className="relative min-h-screen overflow-x-hidden w-full flex flex-col items-center">
      {/* Background Glows */}
      <div className="fixed inset-0 w-full h-full pointer-events-none z-0 overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-primary/20 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[50%] bg-primary-dark/20 blur-[120px] rounded-full" />
      </div>

      {/* Navbar */}
      <div className="fixed top-0 left-0 w-full flex justify-center z-50 px-6 pt-4 pointer-events-none">
        <nav className="pointer-events-auto w-full max-w-7xl px-6 py-4 flex justify-between items-center glass rounded-2xl shadow-2xl shadow-black border border-border/50 bg-[#050505]/80 backdrop-blur-md">
          <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <Code2 className="text-primary w-8 h-8" />
            <span className="font-display text-2xl tracking-wider text-white">CORE<span className="text-primary">REVERSE</span></span>
          </Link>
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-300">
            <Link href="#features" className="hover:text-primary transition-colors">Features</Link>
            <Link href="#how-it-works" className="hover:text-primary transition-colors">How it Works</Link>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="px-5 py-2.5 bg-primary text-white text-sm font-bold tracking-wide rounded border border-primary/50 glow-red hover:bg-primary/90 transition-all uppercase">
              Initialize
            </Link>
          </div>
        </nav>
      </div>

      {/* Hero Section */}
      <main className="w-full max-w-7xl mx-auto px-6 flex-1 flex flex-col items-center text-center z-10 pt-32 pb-32">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="max-w-4xl flex flex-col items-center"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-primary/30 bg-primary/10 text-primary text-xs font-semibold uppercase tracking-widest mb-8">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            System v2.0 Online
          </div>
          <h1 className="font-display text-6xl md:text-8xl lg:text-9xl tracking-tight leading-[0.9] text-white mb-6 uppercase">
            Understand <br/>
            <span className="text-gradient">Any Codebase.</span>
          </h1>
          <p className="text-lg md:text-2xl text-gray-400 max-w-2xl font-light mb-10">
            Upload a project. Learn how it actually works. <br className="hidden md:block"/>
            The premium AI learning system for developers and builders.
          </p>

          <div className="w-full mt-12 flex justify-center">
            <ProjectIngester />
          </div>
        </motion.div>


        {/* Cinematic Dashboard Preview Placeholder */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.2, ease: "easeOut" }}
          className="w-full max-w-5xl mt-24 relative"
        >
          <div className="absolute -inset-1 bg-gradient-to-r from-primary to-primary-dark rounded-xl blur opacity-20"></div>
          <div className="relative rounded-xl border border-border bg-card p-2 shadow-2xl glass overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary to-transparent opacity-50" />
            <div className="h-[400px] md:h-[600px] w-full bg-[#050505] rounded-lg border border-border/50 relative overflow-hidden flex flex-col">
              {/* Fake UI Header */}
              <div className="h-12 border-b border-border/50 flex items-center px-4 gap-2">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-red-500/20 border border-red-500/50" />
                  <div className="w-3 h-3 rounded-full bg-yellow-500/20 border border-yellow-500/50" />
                  <div className="w-3 h-3 rounded-full bg-green-500/20 border border-green-500/50" />
                </div>
                <div className="mx-auto px-4 py-1 bg-card border border-border rounded text-xs text-gray-500 font-mono flex items-center gap-2">
                  <Lock className="w-3 h-3" /> core-reverse/src/app/page.tsx
                </div>
              </div>
              {/* Fake UI Body */}
              <div className="flex-1 flex">
                <div className="w-64 border-r border-border/50 hidden md:block p-4">
                  <div className="h-4 w-24 bg-border/50 rounded mb-4" />
                  <div className="space-y-2">
                    {[1,2,3,4,5].map(i => (
                      <div key={i} className="h-3 w-full bg-border/30 rounded flex items-center gap-2 px-2 py-3">
                         <FileCode2 className="w-3 h-3 text-gray-500" />
                         <div className="h-2 w-16 bg-gray-700 rounded" />
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex-1 p-6 flex flex-col">
                   <div className="flex-1 relative">
                      {/* Architecture Graph mockup lines */}
                      <svg className="absolute inset-0 w-full h-full opacity-20 pointer-events-none">
                         <path d="M 100 100 Q 250 100 400 250" stroke="var(--primary)" strokeWidth="2" fill="none" className="animate-pulse" />
                         <path d="M 400 250 Q 550 400 700 400" stroke="var(--primary)" strokeWidth="2" fill="none" />
                      </svg>
                      <div className="absolute top-10 left-10 p-4 glass border-primary/30 rounded shadow-[0_0_15px_rgba(255,43,43,0.2)]">
                        <div className="text-xs text-primary mb-1 uppercase font-bold tracking-wider">Frontend</div>
                        <div className="font-mono text-sm">Next.js Interface</div>
                      </div>
                      <div className="absolute top-40 left-1/2 p-4 glass border-border rounded">
                        <div className="text-xs text-gray-400 mb-1 uppercase font-bold tracking-wider">API Layer</div>
                        <div className="font-mono text-sm">Express Middleware</div>
                      </div>
                   </div>
                </div>
                <div className="w-80 border-l border-border/50 hidden lg:flex flex-col">
                  <div className="p-4 border-b border-border/50 font-display text-lg tracking-wide uppercase text-white">
                    AI Analysis
                  </div>
                  <div className="p-4 flex-1 space-y-4">
                    <div className="p-3 rounded bg-primary/5 border border-primary/20 text-sm text-gray-300">
                      <strong className="text-primary block mb-1">Code Story:</strong>
                      This architecture routes user requests through a secure middleware before accessing the database.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </main>

      {/* Features Grid */}
      <section id="features" className="w-full bg-[#050505] border-t border-border py-32 relative z-10 scroll-mt-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-20">
             <h2 className="font-display text-4xl md:text-6xl uppercase tracking-wider text-white">
               The Ultimate <span className="text-primary">Mental Model</span>
             </h2>
             <p className="text-gray-400 mt-4 text-lg max-w-2xl mx-auto">
               Everything you need to reverse-engineer complex systems and build faster.
             </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="p-6 rounded-xl glass hover:border-primary/50 transition-colors group relative overflow-hidden"
              >
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="w-12 h-12 rounded-lg bg-card border border-border flex items-center justify-center mb-6 group-hover:shadow-[0_0_15px_rgba(255,43,43,0.3)] transition-shadow">
                  {feature.icon}
                </div>
                <h3 className="font-display text-xl uppercase tracking-wide mb-2 text-white">{feature.title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How it Works Section */}
      <section id="how-it-works" className="w-full bg-[#020202] py-32 relative z-10 scroll-mt-24">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <h2 className="font-display text-4xl md:text-6xl uppercase tracking-wider text-white mb-6">
            How it <span className="text-primary">Works</span>
          </h2>
          <p className="text-gray-400 max-w-2xl mx-auto text-lg mb-16">
            Core Reverse automates the hardest part of onboarding into a new codebase.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-6 glass rounded-xl border border-border">
              <div className="w-12 h-12 bg-primary/20 text-primary font-bold flex items-center justify-center rounded-full mx-auto mb-4 text-xl">1</div>
              <h3 className="text-white font-bold mb-2">Import Project</h3>
              <p className="text-gray-400 text-sm">Paste a GitHub URL or upload a local folder. We support major frameworks and languages.</p>
            </div>
            <div className="p-6 glass rounded-xl border border-border">
              <div className="w-12 h-12 bg-primary/20 text-primary font-bold flex items-center justify-center rounded-full mx-auto mb-4 text-xl">2</div>
              <h3 className="text-white font-bold mb-2">AI Analyzes Everything</h3>
              <p className="text-gray-400 text-sm">Our AI parses the dependency graph, reads every file, and understands the architecture.</p>
            </div>
            <div className="p-6 glass rounded-xl border border-border border-primary/30 shadow-[0_0_15px_rgba(255,43,43,0.1)]">
              <div className="w-12 h-12 bg-primary text-white font-bold flex items-center justify-center rounded-full mx-auto mb-4 text-xl">3</div>
              <h3 className="text-white font-bold mb-2">Start Exploring</h3>
              <p className="text-gray-400 text-sm">Use the visual map, file explorer, and AI Mentor to understand the code instantly.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="w-full bg-[#050505] border-t border-border py-12 relative z-10">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between">
          <div className="flex items-center gap-2 mb-4 md:mb-0">
            <Code2 className="text-gray-500 w-5 h-5" />
            <span className="font-display text-lg tracking-wider text-gray-500">CORE<span className="text-gray-700">REVERSE</span></span>
          </div>
          <p className="text-sm text-gray-600 font-mono text-center md:text-right">
            System v2.0 // Ready for ingestion
          </p>
        </div>
      </footer>
    </div>
  );
}
