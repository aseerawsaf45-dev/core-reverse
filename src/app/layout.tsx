import type { Metadata } from "next";
import "./globals.css";
import { ProjectProvider } from "@/context/ProjectContext";

export const metadata: Metadata = {
  title: "CORE REVERSE | Understand Any Codebase",
  description: "A premium AI-powered Codebase Learning & Reverse Engineering Platform.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark h-full antialiased" suppressHydrationWarning>
      <body className="min-h-full flex flex-col bg-background text-foreground selection:bg-primary/30 selection:text-white">
        <ProjectProvider>
          {children}
        </ProjectProvider>
      </body>
    </html>
  );
}
