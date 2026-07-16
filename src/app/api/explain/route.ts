import { GoogleGenAI } from "@google/genai";

const SYSTEM_PROMPT = `You are a code explanation engine. Given a source code file, you produce a structured JSON analysis.

RULES:
- Respond ONLY with valid JSON — no markdown fences, no extra text.
- Be concise: each field should be 1-3 sentences max.
- Use simple, beginner-friendly language.
- The "analogy" should use a real-world comparison (restaurant, building, factory, etc.).

OUTPUT FORMAT:
{
  "purpose": "What this file does in the project",
  "howItWorks": "How it achieves its purpose (key mechanisms)",
  "whyItExists": "Why the codebase needs this file",
  "analogy": "A real-world analogy a 15-year-old would understand",
  "keyExports": ["list", "of", "exported", "names"],
  "complexity": "low" | "medium" | "high",
  "suggestions": ["optional improvement suggestion"]
}`;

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
    const { filePath, fileContent, fileName, projectFrameworks } = body as {
      filePath: string;
      fileContent: string;
      fileName: string;
      projectFrameworks?: string[];
    };

    if (!fileContent || !filePath) {
      return Response.json(
        { error: "filePath and fileContent are required" },
        { status: 400 }
      );
    }

    // Truncate very large files to avoid token limits
    const truncated =
      fileContent.length > 12000
        ? fileContent.slice(0, 12000) + "\n\n// ... truncated ..."
        : fileContent;

    const ai = new GoogleGenAI({ apiKey });

    const prompt = `Analyze this source file:

FILE: ${filePath}
NAME: ${fileName}
FRAMEWORKS IN PROJECT: ${projectFrameworks?.join(", ") || "Unknown"}

\`\`\`
${truncated}
\`\`\`

Return your analysis as JSON following the format in your instructions.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        temperature: 0.2,
        maxOutputTokens: 800,
      },
    });

    const text = response.text ?? "";

    // Parse the JSON response, handling potential markdown fences
    let analysis;
    try {
      const cleaned = text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      analysis = JSON.parse(cleaned);
    } catch {
      // If parsing fails, return raw text wrapped in a structure
      analysis = {
        purpose: text.slice(0, 200),
        howItWorks: "Could not parse structured response",
        whyItExists: "AI returned unstructured text",
        analogy: "",
        keyExports: [],
        complexity: "medium",
        suggestions: [],
      };
    }

    return Response.json({ analysis });
  } catch (error: unknown) {
    console.error("Explain API error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return Response.json(
      { error: "AI explanation failed", message },
      { status: 500 }
    );
  }
}
