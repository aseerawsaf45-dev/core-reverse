"use client";

import { motion } from "framer-motion";
import { Code2, GitBranch, Mail, ShieldCheck, Lock } from "lucide-react";
import Link from "next/link";

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background Ambience */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/10 blur-[100px] rounded-full" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-primary-dark/10 blur-[100px] rounded-full" />
      
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full z-10"
      >
        <div className="text-center mb-10">
          <Link href="/" className="inline-flex items-center gap-3 mb-6 group">
             <div className="p-3 rounded-xl bg-primary/10 border border-primary/30 group-hover:bg-primary/20 transition-all">
                <Code2 className="w-8 h-8 text-primary" />
             </div>
             <span className="font-display text-4xl tracking-widest text-white">CORE<span className="text-primary">REVERSE</span></span>
          </Link>
          <h1 className="text-xl text-gray-400 font-light tracking-wide uppercase">Initialize Security Protocols</h1>
        </div>

        <div className="glass border-border/50 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary to-transparent opacity-50" />
          
          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-[0.2em] font-bold text-gray-500 ml-1">Access Identity</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600" />
                <input 
                  type="email" 
                  placeholder="Enter your terminal ID (Email)" 
                  className="w-full bg-black/40 border border-border rounded-xl pl-12 pr-4 py-3.5 text-white placeholder:text-gray-700 focus:outline-none focus:border-primary/50 transition-all"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-[0.2em] font-bold text-gray-500 ml-1">Security Key</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600" />
                <input 
                  type="password" 
                  placeholder="••••••••" 
                  className="w-full bg-black/40 border border-border rounded-xl pl-12 pr-4 py-3.5 text-white placeholder:text-gray-700 focus:outline-none focus:border-primary/50 transition-all"
                />
              </div>
            </div>

            <button className="w-full py-4 bg-primary text-white rounded-xl font-bold tracking-[0.2em] uppercase glow-red hover:bg-primary-dark transition-all flex items-center justify-center gap-3">
              Grant Access <ShieldCheck className="w-5 h-5" />
            </button>

            <div className="relative my-8">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div>
              <div className="relative flex justify-center text-[10px] uppercase tracking-widest"><span className="bg-[#0D0D0D] px-4 text-gray-500 font-bold">Or sync via</span></div>
            </div>

            <button className="w-full py-3.5 bg-card border border-border text-white rounded-xl font-medium flex items-center justify-center gap-3 hover:bg-white/5 transition-all">
              <GitBranch className="w-5 h-5" /> GitHub Sync
            </button>
          </div>
        </div>

        <p className="text-center mt-8 text-sm text-gray-500">
          New operative? <Link href="#" className="text-primary hover:underline">Register your clearance</Link>
        </p>
      </motion.div>
    </div>
  );
}
