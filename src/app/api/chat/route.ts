import { GoogleGenAI } from "@google/genai";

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
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey || apiKey === "your_gemini_api_key_here") {
      return Response.json(
        {
          error: "GEMINI_API_KEY not configured",
          message:
            "Please add your Gemini API key to `.env.local`. Get one free at https://aistudio.google.com/apikey",
        },
        { status: 500 }
      );
    }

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

    const ai = new GoogleGenAI({ apiKey });

    // Build the conversation history for Gemini
    const geminiMessages = messages.map((msg) => ({
      role: msg.role === "user" ? ("user" as const) : ("model" as const),
      parts: [{ text: msg.content }],
    }));

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: geminiMessages,
      config: {
        systemInstruction: SYSTEM_PROMPT + "\n\n" + contextBlock,
        temperature: 0.4,
        maxOutputTokens: 1024,
      },
    });

    const text = response.text ?? "I wasn't able to generate a response. Please try again.";

    return Response.json({ response: text });
  } catch (error: unknown) {
    console.error("Chat API error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return Response.json(
      { error: "AI generation failed", message },
      { status: 500 }
    );
  }
}
