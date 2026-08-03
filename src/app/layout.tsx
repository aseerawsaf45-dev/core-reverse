import type { Metadata } from "next";
import "./globals.css";
import { ProjectProvider } from "@/context/ProjectContext";
import { ToastProvider } from "@/components/ToastProvider";

export const metadata: Metadata = {
  title: "CORE REVERSE | Understand Any Codebase",
  description: "A premium AI-powered Codebase Learning & Reverse Engineering Platform.",
  icons: {
    icon: "/icon.png",
    shortcut: "/favicon.ico",
    apple: "/icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark h-full antialiased scroll-smooth" suppressHydrationWarning>
      <body suppressHydrationWarning className="min-h-full flex flex-col bg-background text-foreground selection:bg-primary/30 selection:text-white">
        <ToastProvider>
          <ProjectProvider>
            {children}
          </ProjectProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
