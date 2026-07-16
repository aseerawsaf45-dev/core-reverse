# CORE REVERSE

**Understand Any Codebase.** A premium AI-powered platform that helps developers and beginners reverse-engineer, explore, and learn complex codebases — visually and interactively.

Upload a project (via GitHub URL or local folder), and Core Reverse will scan every file, detect frameworks, map the architecture, and use **Google Gemini AI** to explain how the code works in plain English.

---

## ✨ Features

### 🗂️ Smart Codebase Ingestion
- **GitHub URL** — paste any public repo URL and the app fetches all source files via the GitHub API
- **Local Folder** — select a folder from your machine; the app reads all text-based source files
- Automatically filters out `node_modules`, `.git`, `dist`, `build`, and binary files
- Detects frameworks (Next.js, React, Vue, Angular, Express, Tailwind, Prisma, etc.) from `package.json`

### 🔍 Interactive File Explorer
- Full file tree with collapsible folders, search, and syntax-highlighted code viewer
- Click any file to view its source with line numbers
- Right-hand **AI Analysis Panel** shows:
  - Static metrics (lines, functions, imports, dependencies)
  - **"Get AI Explanation"** button — calls Gemini to explain the file's purpose, mechanism, real-world analogy, complexity rating, and improvement suggestions

### 🗺️ Architecture Maps
- Interactive node graph (powered by **React Flow**) showing all files and their import relationships
- Color-coded by file role: Layout, Page, Component, API Route, State/Hook, Utility, Config
- Click any node to see stats, dependencies, code preview, and architectural role explanation
- Draggable, zoomable canvas with minimap

### 🤖 AI Mentor (Chat)
- Conversational AI tutor powered by **Gemini 2.0 Flash**
- Context-aware — knows your project's frameworks, file count, entry points, and languages
- Ask questions like:
  - *"What are the entry points?"*
  - *"Explain the folder structure"*
  - *"How does data flow through this app?"*
- Markdown-formatted responses with inline code highlighting

### 📖 Code Story Mode
- Cinematic, chapter-by-chapter walkthrough of the most important files
- Each chapter explains **What** the file does, **Why** it exists, and **How** it works
- Includes real-world analogies, export/dependency breakdowns, and a code preview panel
- Navigate with Previous/Next or click any chapter in the sidebar

### 🛤️ Learning Path
- Auto-generated study roadmap tailored to the loaded project
- Steps: Entry Point → Architecture → Data Flow → Styling System → Full Mastery
- Each step has hands-on tasks, relevant files, estimated time, and What/Why/How tabs
- Progress bar tracks your advancement

### ⚙️ Settings
- Interface theme, glassmorphism toggle, auto-scan preferences
- AI Engine configuration (model selection, temperature, context window)

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | [Next.js 16](https://nextjs.org) (App Router, Turbopack) |
| **Language** | TypeScript |
| **UI** | React 19, Framer Motion, Lucide Icons |
| **Styling** | Tailwind CSS 4, custom design tokens |
| **Graphs** | React Flow |
| **AI** | Google Gemini 2.0 Flash via `@google/genai` |
| **Fonts** | Bebas Neue, Space Grotesk, Inter (Google Fonts) |

---

## 📁 Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── chat/route.ts           # AI Mentor chat endpoint (Gemini)
│   │   ├── explain/route.ts        # File explanation endpoint (Gemini)
│   │   └── architecture/route.ts   # Architecture analysis endpoint (Gemini)
│   ├── dashboard/
│   │   ├── page.tsx                # File Explorer + Code Viewer + AI Analysis Panel
│   │   ├── layout.tsx              # Dashboard shell with sidebar navigation
│   │   ├── ai/page.tsx             # AI Mentor chat interface
│   │   ├── architecture/page.tsx   # Interactive architecture node graph
│   │   ├── story/page.tsx          # Code Story Mode (chapter walkthrough)
│   │   ├── roadmap/page.tsx        # Learning Path with study roadmap
│   │   └── settings/page.tsx       # System settings
│   ├── login/page.tsx              # Login page
│   ├── page.tsx                    # Landing page with project ingestion
│   ├── layout.tsx                  # Root layout with ProjectProvider
│   └── globals.css                 # Design system (colors, fonts, glass effects)
├── components/
│   └── ProjectIngester.tsx         # GitHub URL / local folder import widget
└── context/
    └── ProjectContext.tsx           # Global state: files, tree, analysis, selection
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** 18+ 
- A **Gemini API Key** (free) from [Google AI Studio](https://aistudio.google.com/apikey)

### Installation

```bash
# Clone the repository
git clone https://github.com/your-username/core-reverse.git
cd core-reverse

# Install dependencies
npm install

# Create your environment file
cp .env.local.example .env.local
# Then edit .env.local and add your Gemini API key:
# GEMINI_API_KEY=your_key_here
```

### Running the Dev Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
npm run build
npm start
```

---

## 🔑 Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `GEMINI_API_KEY` | Yes (for AI features) | Your Google Gemini API key. Get one free at [aistudio.google.com/apikey](https://aistudio.google.com/apikey) |

Create a `.env.local` file in the project root:

```env
GEMINI_API_KEY=your_gemini_api_key_here
```

> **Note:** The app works without an API key — all static analysis features (file tree, code viewer, architecture map, story mode, learning path) function normally. Only the AI-powered features (AI Mentor chat, "Get AI Explanation" button) require the key.

---

## 🧠 API Routes

### `POST /api/chat`
AI Mentor conversation endpoint.

**Request:**
```json
{
  "messages": [
    { "role": "user", "content": "What are the entry points?" }
  ],
  "projectContext": {
    "projectName": "my-app",
    "totalFiles": 42,
    "frameworks": ["Next.js", "React"],
    "languages": [{ "name": "TypeScript", "count": 30 }],
    "entryPoints": ["app/layout.tsx", "app/page.tsx"]
  }
}
```

**Response:**
```json
{
  "response": "The main entry points in **my-app** are..."
}
```

### `POST /api/explain`
File-level AI explanation.

**Request:**
```json
{
  "filePath": "src/app/page.tsx",
  "fileContent": "export default function Home() {...}",
  "fileName": "page.tsx",
  "projectFrameworks": ["Next.js"]
}
```

**Response:**
```json
{
  "analysis": {
    "purpose": "Landing page component...",
    "howItWorks": "Uses React server components...",
    "whyItExists": "Every Next.js route needs a page.tsx...",
    "analogy": "Like the front door of a building...",
    "keyExports": ["Home"],
    "complexity": "medium",
    "suggestions": ["Add error boundaries"]
  }
}
```

### `POST /api/architecture`
Project-wide architecture analysis.

**Request:**
```json
{
  "files": [
    { "path": "src/app/page.tsx", "imports": ["react", "./components/Header"] }
  ],
  "frameworks": ["Next.js"],
  "projectName": "my-app"
}
```

**Response:**
```json
{
  "analysis": {
    "pattern": "Component-based SPA",
    "summary": "A Next.js application following...",
    "layers": [...],
    "dataFlow": "Data flows from...",
    "strengths": ["Clean separation of concerns"],
    "concerns": ["No error boundaries"],
    "recommendations": ["Add loading states"]
  }
}
```

---

## 📜 License

This project is private and proprietary.
