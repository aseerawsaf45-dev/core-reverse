import { generateAIContent } from "@/lib/llm";

const SYSTEM_PROMPT = `You are CORE REVERSE AI Mentor — a genius-level code tutor who explains codebases in simple, beginner-friendly language.

RULES:
- Use short paragraphs, bullet points, and analogies.
- When referencing file paths, wrap them in backticks.
- If the user asks about architecture, explain the data flow between layers.
- If the user asks "explain like I'm 15", use everyday analogies (restaurants, LEGO, etc.).
- Be opinionated about best practices but respectful.
- When you don't know something specific about the code, say so honestly.
- Format responses in Markdown.
- Keep responses concise but thorough — aim for 150-300 words.`;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { messages, projectContext } = body as {
      messages: { role: string; content: string }[];
      projectContext?: {
        projectName: string;
        totalFiles: number;
        totalSize: string;
        frameworks: string[];
        languages: { name: string; count: number }[];
        entryPoints: string[];
        summary: string;
      };
    };

    if (!messages || messages.length === 0) {
      return Response.json({ error: "No messages provided" }, { status: 400 });
    }

    // Build context string from project data
    let contextBlock = "";
    if (projectContext) {
      contextBlock = `
PROJECT CONTEXT (use this to answer questions accurately):
- Project Name: ${projectContext.projectName}
- Total Files: ${projectContext.totalFiles}
- Size: ${projectContext.totalSize}
- Frameworks: ${projectContext.frameworks.join(", ") || "None detected"}
- Languages: ${projectContext.languages.map((l) => `${l.name} (${l.count})`).join(", ")}
- Entry Points: ${projectContext.entryPoints.join(", ") || "None detected"}
- Summary: ${projectContext.summary}
`;
    }

    const text = await generateAIContent({
      systemInstruction: SYSTEM_PROMPT + "\n\n" + contextBlock,
      messages: messages.map((msg) => ({
        role: msg.role === "user" ? "user" : "assistant",
        content: msg.content,
      })),
      temperature: 0.4,
      maxOutputTokens: 1024,
    });

    return Response.json({
      response: text || "I wasn't able to generate a response. Please try again.",
    });
  } catch (error: unknown) {
    console.error("Chat API error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return Response.json(
      { error: "AI generation failed", message },
      { status: 500 }
    );
  }
}

