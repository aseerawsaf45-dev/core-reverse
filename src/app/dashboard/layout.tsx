"use client";

import { Code2, Network, MessageSquare, Compass, Settings, Zap, Plus, X, LayoutDashboard } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import ProjectIngester from "@/components/ProjectIngester";
import { useProject } from "@/context/ProjectContext";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isIngestOpen, setIsIngestOpen] = useState(false);
  const { projectName, isLoaded } = useProject();
  const pathname = usePathname();

  const navItems = [
    { name: "Explorer", href: "/dashboard", icon: LayoutDashboard },
    { name: "Architecture Maps", href: "/dashboard/architecture", icon: Network },
    { name: "AI Mentor", href: "/dashboard/ai", icon: MessageSquare },
    { name: "Code Story Mode", href: "/dashboard/story", icon: Zap },
    { name: "Learning Path", href: "/dashboard/roadmap", icon: Compass },
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar Navigation */}
      <aside className="w-16 md:w-64 border-r border-border bg-card flex flex-col justify-between hidden sm:flex shrink-0">
        <div>
          <div className="h-16 flex items-center justify-center md:justify-start md:px-6 border-b border-border/50">
            <Link href="/" className="flex items-center gap-2">
              <Code2 className="text-primary w-6 h-6 md:w-8 md:h-8 glow-red" />
              <span className="font-display text-xl tracking-wider text-white hidden md:block">CORE<span className="text-primary">REVERSE</span></span>
            </Link>
          </div>
          
          <div className="p-2 md:p-4 space-y-2">
            <div className="hidden md:block text-xs font-bold uppercase tracking-widest text-gray-500 mb-4 px-2">Navigation</div>
            
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link 
                  key={item.href}
                  href={item.href} 
                  className={`flex items-center gap-3 px-3 py-2 rounded transition-all duration-300 ${
                    isActive 
                      ? "bg-primary/10 text-primary border border-primary/20 glow-red-sm" 
                      : "hover:bg-white/5 text-gray-400 hover:text-white border border-transparent"
                  }`}
                >
                  <Icon className={`w-5 h-5 ${isActive ? 'text-primary' : ''}`} />
                  <span className="hidden md:block text-sm font-medium">{item.name}</span>
                </Link>
              );
            })}

            <div className="pt-8 hidden md:block">
              <div className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-4 px-2">Active Project</div>
              <div className="space-y-1 px-1">
                {isLoaded && projectName ? (
                  <button className="w-full flex items-center gap-2 px-3 py-2 rounded bg-primary/5 border border-primary/10 text-white transition-colors text-xs font-mono group">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                    {projectName}
                  </button>
                ) : (
                  <p className="text-[10px] text-gray-600 px-3 uppercase tracking-widest font-bold">No projects loaded</p>
                )}
              </div>
            </div>
          </div>
        </div>
        
        <div className="p-2 md:p-4 border-t border-border/50">
          <Link 
            href="/dashboard/settings" 
            className={`flex items-center gap-3 px-3 py-2 rounded transition-all ${
              pathname === "/dashboard/settings" 
                ? "bg-white/10 text-white" 
                : "hover:bg-white/5 text-gray-400 hover:text-white"
            }`}
          >
            <Settings className="w-5 h-5" />
            <span className="hidden md:block text-sm font-medium">Settings</span>
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col relative overflow-hidden">
        {/* Top Header */}
        <header className="h-16 border-b border-border/50 glass flex items-center justify-between px-6 z-20 shrink-0">
           <div className="flex items-center gap-4">
              {isLoaded && projectName ? (
                <div className="px-3 py-1 rounded bg-card border border-border text-xs font-mono text-gray-300 flex items-center gap-2">
                  Project: <span className="text-primary font-bold">{projectName}</span>
                </div>
              ) : (
                <div className="px-3 py-1 rounded bg-card border border-border text-xs font-mono text-gray-500">
                  No project loaded
                </div>
              )}
              <button 
                onClick={() => setIsIngestOpen(true)}
                className="p-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary hover:bg-primary hover:text-white transition-all group"
                title="Import new project"
              >
                <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform" />
              </button>
           </div>
           <div className="flex items-center gap-3">
              <div className={`w-2 h-2 rounded-full ${isLoaded ? 'bg-green-500 animate-pulse' : 'bg-gray-600'}`} />
              <span className="text-xs text-gray-400 font-mono">{isLoaded ? 'AI Active' : 'Standby'}</span>
           </div>
        </header>


        {/* Page Content */}
        <div className="flex-1 overflow-auto">
          {children}
        </div>

        {/* Ingestion Modal Overlay */}
        {isIngestOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm">
            <div className="relative w-full max-w-2xl">
              <button 
                onClick={() => setIsIngestOpen(false)}
                className="absolute -top-12 right-0 p-2 text-gray-400 hover:text-white transition-colors"
              >
                <X className="w-8 h-8" />
              </button>
              <ProjectIngester onAnalyze={() => setIsIngestOpen(false)} />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
