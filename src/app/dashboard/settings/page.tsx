"use client";

import { motion } from "framer-motion";
import { 
  Settings, User, Bell, Shield, Cpu, Zap, Eye, 
  Moon, GitBranch, Globe, Save, RefreshCcw
} from "lucide-react";
import { useState } from "react";

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState("general");

  const tabs = [
    { id: "general", label: "General", icon: Settings },
    { id: "account", label: "Account", icon: User },
    { id: "notifications", label: "Alerts", icon: Bell },
    { id: "security", label: "Security", icon: Shield },
    { id: "ai", label: "AI Engine", icon: Cpu },
  ];

  return (
    <div className="h-full w-full flex flex-col bg-[#050505]">
      {/* Header */}
      <div className="p-8 border-b border-border/50 bg-[#0D0D0D]/50 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 blur-[80px] rounded-full pointer-events-none" />
        <div className="max-w-4xl relative z-10">
          <div className="flex items-center gap-3 mb-4">
             <div className="p-2 rounded bg-primary/20 border border-primary/40">
                <Settings className="w-6 h-6 text-primary" />
             </div>
             <h1 className="font-display text-4xl uppercase tracking-widest text-white">System <span className="text-primary">Settings</span></h1>
          </div>
          <p className="text-gray-400 text-lg font-light leading-relaxed">
            Configure your reverse-engineering environment and AI parameters.
          </p>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar Tabs */}
        <div className="w-64 border-r border-border/50 p-4 space-y-1 bg-[#080808]">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  isActive 
                    ? "bg-primary/10 text-primary border border-primary/20" 
                    : "text-gray-500 hover:text-gray-300 hover:bg-white/5 border border-transparent"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-sm font-bold uppercase tracking-wider">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-auto p-8">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="max-w-3xl space-y-8"
          >
            {activeTab === "general" && (
              <>
                <section className="space-y-6">
                  <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-primary border-b border-primary/20 pb-2">Appearance</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-2xl bg-card border border-border flex items-center justify-between group hover:border-primary/30 transition-colors">
                      <div className="flex items-center gap-3">
                        <Moon className="w-5 h-5 text-gray-400" />
                        <div>
                          <div className="text-sm font-bold text-white uppercase tracking-wider">Interface Theme</div>
                          <div className="text-xs text-gray-500">Dark Matter (OLED Optimized)</div>
                        </div>
                      </div>
                      <div className="w-10 h-5 bg-primary/20 border border-primary/40 rounded-full relative">
                        <div className="absolute right-0.5 top-0.5 w-4 h-4 bg-primary rounded-full shadow-[0_0_10px_#FF2B2B]" />
                      </div>
                    </div>
                    <div className="p-4 rounded-2xl bg-card border border-border flex items-center justify-between group hover:border-primary/30 transition-colors">
                      <div className="flex items-center gap-3">
                        <Eye className="w-5 h-5 text-gray-400" />
                        <div>
                          <div className="text-sm font-bold text-white uppercase tracking-wider">Glassmorphism</div>
                          <div className="text-xs text-gray-500">High Transparency UI</div>
                        </div>
                      </div>
                      <div className="w-10 h-5 bg-primary/20 border border-primary/40 rounded-full relative">
                        <div className="absolute right-0.5 top-0.5 w-4 h-4 bg-primary rounded-full shadow-[0_0_10px_#FF2B2B]" />
                      </div>
                    </div>
                  </div>
                </section>

                <section className="space-y-6">
                  <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-primary border-b border-primary/20 pb-2">Code Analysis</h3>
                  <div className="space-y-4">
                    <div className="p-6 rounded-2xl bg-card border border-border space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Zap className="w-5 h-5 text-yellow-500" />
                          <div>
                            <div className="text-sm font-bold text-white uppercase tracking-wider">Auto-Scan on Import</div>
                            <div className="text-xs text-gray-500">Immediately analyze files after ingestion</div>
                          </div>
                        </div>
                        <div className="w-10 h-5 bg-primary/20 border border-primary/40 rounded-full relative">
                          <div className="absolute right-0.5 top-0.5 w-4 h-4 bg-primary rounded-full shadow-[0_0_10px_#FF2B2B]" />
                        </div>
                      </div>
                      <div className="pt-4 border-t border-border/50">
                        <label className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-2 block">Maximum File Size for Deep Scan</label>
                        <div className="flex items-center gap-4">
                          <input type="range" className="flex-1 accent-primary h-1 bg-border rounded-full appearance-none" />
                          <span className="text-xs font-mono text-white">500 KB</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </section>
              </>
            )}

            {activeTab === "ai" && (
              <section className="space-y-6">
                <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-primary border-b border-primary/20 pb-2">AI Neural Engine</h3>
                <div className="p-6 rounded-2xl bg-card border border-border space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Cpu className="w-8 h-8 text-primary p-1.5 bg-primary/10 rounded-lg border border-primary/30" />
                      <div>
                        <div className="text-sm font-bold text-white uppercase tracking-wider">Model Selection</div>
                        <div className="text-xs text-gray-500">GPT-4o (Reasoning Optimized)</div>
                      </div>
                    </div>
                    <button className="px-4 py-2 bg-white/5 border border-border text-white text-xs font-bold uppercase tracking-widest rounded-lg hover:border-primary/50 transition-all">
                      Change Model
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-border/50">
                    <div className="space-y-2">
                       <label className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Temperature (Creativity)</label>
                       <div className="flex items-center gap-3">
                         <input type="range" defaultValue={20} className="flex-1 accent-primary h-1 bg-border rounded-full appearance-none" />
                         <span className="text-xs font-mono text-white">0.2</span>
                       </div>
                    </div>
                    <div className="space-y-2">
                       <label className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Max Context Window</label>
                       <div className="flex items-center gap-3">
                         <input type="range" defaultValue={80} className="flex-1 accent-primary h-1 bg-border rounded-full appearance-none" />
                         <span className="text-xs font-mono text-white">128k</span>
                       </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 flex items-start gap-3">
                    <Zap className="w-5 h-5 text-primary shrink-0" />
                    <p className="text-[11px] text-primary/80 leading-relaxed font-mono">
                      Higher context window allows for cross-file analysis of larger codebases but increases token consumption.
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* Save Button */}
            <div className="pt-8 flex items-center gap-4">
              <button className="px-8 py-3 bg-primary text-white font-bold uppercase tracking-[0.2em] rounded-xl glow-red hover:bg-primary-dark transition-all flex items-center gap-2">
                <Save className="w-4 h-4" /> Save Changes
              </button>
              <button className="px-8 py-3 bg-card border border-border text-gray-400 font-bold uppercase tracking-[0.2em] rounded-xl hover:text-white hover:border-white/20 transition-all flex items-center gap-2">
                <RefreshCcw className="w-4 h-4" /> Reset Defaults
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
