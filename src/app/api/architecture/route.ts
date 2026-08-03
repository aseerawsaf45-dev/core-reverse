import { generateAIContent } from "@/lib/llm";

const SYSTEM_PROMPT = `You are a software architecture analyst. Given a list of files and their import relationships, produce a structured architecture summary.

RULES:
- Respond ONLY with valid JSON — no markdown fences, no extra text.
- Be concise but insightful.
- Identify architectural patterns (MVC, component-based, micro-services, etc.).
- Highlight potential issues or anti-patterns.

OUTPUT FORMAT:
{
  "pattern": "Name of the architectural pattern detected",
  "summary": "2-3 sentence overview of how the codebase is organized",
  "layers": [
    { "name": "Layer name", "description": "What it does", "files": ["file1.tsx", "file2.tsx"] }
  ],
  "dataFlow": "Description of how data flows through the application",
  "strengths": ["list of architectural strengths"],
  "concerns": ["list of potential concerns or anti-patterns"],
  "recommendations": ["list of improvement suggestions"]
}`;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { files, frameworks, projectName } = body as {
      files: { path: string; imports: string[] }[];
      frameworks: string[];
      projectName: string;
    };

    if (!files || files.length === 0) {
      return Response.json(
        { error: "files array is required" },
        { status: 400 }
      );
    }

    // Build a concise file map for the prompt
    const fileMap = files
      .slice(0, 50)
      .map((f) => `  ${f.path} → imports: [${f.imports.slice(0, 8).join(", ")}]`)
      .join("\n");

    const prompt = `Analyze the architecture of this project:

PROJECT: ${projectName}
FRAMEWORKS: ${frameworks.join(", ") || "None detected"}
TOTAL FILES: ${files.length}

FILE MAP (path → imports):
${fileMap}

Provide your architectural analysis as JSON following the format in your instructions.`;

    const text = await generateAIContent({
      systemInstruction: SYSTEM_PROMPT,
      prompt,
      temperature: 0.3,
      maxOutputTokens: 1200,
    });

    let analysis;
    try {
      const cleaned = text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      analysis = JSON.parse(cleaned);
    } catch {
      analysis = {
        pattern: "Unknown",
        summary: text.slice(0, 300),
        layers: [],
        dataFlow: "Could not parse structured response",
        strengths: [],
        concerns: [],
        recommendations: [],
      };
    }

    return Response.json({ analysis });
  } catch (error: unknown) {
    console.error("Architecture API error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return Response.json(
      { error: "Architecture analysis failed", message },
      { status: 500 }
    );
  }
}
