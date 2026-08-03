import { generateAIContent } from "@/lib/llm";

const SYSTEM_PROMPT = `You are an advanced code reverse-engineering engine AND a world-class beginner educator. Given a source code file, you produce a comprehensive, structured JSON analysis that is EASY TO UNDERSTAND for someone with ZERO programming experience.

RULES:
- Respond ONLY with valid JSON — no markdown fences, no extra text.
- The "tlDr" MUST be a single plain-English sentence a 10-year-old would understand. NO technical words allowed in this field.
- The "whyShouldICare" explains the real-world or business impact if this file breaks or is removed.
- The "jargonBuster" MUST define every technical term you use elsewhere in the analysis (e.g., "API", "props", "state", "middleware"). Use everyday analogies in definitions.
- The "analogy" should use a real-world comparison (restaurant, building, factory, etc.).
- "refactorScore" should be an integer from 0 to 100 representing code health and cleanliness (100 = perfect).

OUTPUT FORMAT:
{
  "tlDr": "One plain-English sentence summarizing what this file does, understandable by a child (NO jargon)",
  "whyShouldICare": "What breaks or what users lose if this file stops working (1-2 sentences, plain English)",
  "purpose": "What this file does in the project (1-3 sentences)",
  "howItWorks": "How it achieves its purpose and key mechanisms (2-4 sentences)",
  "whyItExists": "Why the codebase needs this file and its architectural role (1-3 sentences)",
  "analogy": "A real-world analogy a 15-year-old would understand (1-2 sentences)",
  "dataFlow": "How data enters, transforms, and exits this file (e.g., props, API calls, state, return values)",
  "keyFunctions": ["Short descriptions of major functions/classes/exports in format 'name(): what it does'"],
  "securityAudit": "Security assessment: exposed secrets, unsafe patterns, input validation, or 'No major security risks detected'",
  "performanceNotes": "Performance impact: bottlenecks, memory considerations, re-renders, or efficiency notes",
  "keyExports": ["list", "of", "exported", "names"],
  "complexity": "low" | "medium" | "high",
  "refactorScore": 85,
  "jargonBuster": [
    { "term": "Technical term used in this analysis", "definition": "Plain English definition using an everyday analogy" }
  ],
  "suggestions": ["actionable improvement suggestion 1", "actionable improvement suggestion 2"]
}`;

export async function POST(request: Request) {
  try {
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

    const prompt = `Analyze this source file:

FILE: ${filePath}
NAME: ${fileName}
FRAMEWORKS IN PROJECT: ${projectFrameworks?.join(", ") || "Unknown"}

\`\`\`
${truncated}
\`\`\`

Return your analysis as JSON following the format in your instructions.`;

    const text = await generateAIContent({
      systemInstruction: SYSTEM_PROMPT,
      prompt,
      temperature: 0.2,
      maxOutputTokens: 2500,
    });

    // Parse the JSON response, handling potential markdown fences
    let analysis;
    try {
      const cleaned = text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      const parsed = JSON.parse(cleaned);
      analysis = {
        tlDr: parsed.tlDr || "This file is a part of the project.",
        whyShouldICare: parsed.whyShouldICare || "If removed, part of the application would stop working.",
        purpose: parsed.purpose || "General source file",
        howItWorks: parsed.howItWorks || "Standard code execution",
        whyItExists: parsed.whyItExists || "Part of the application architecture",
        analogy: parsed.analogy || "Like a specialized tool in a workshop",
        dataFlow: parsed.dataFlow || "Standard input/output flow",
        keyFunctions: Array.isArray(parsed.keyFunctions) ? parsed.keyFunctions : [],
        securityAudit: parsed.securityAudit || "No major security risks detected",
        performanceNotes: parsed.performanceNotes || "Standard performance profile",
        keyExports: Array.isArray(parsed.keyExports) ? parsed.keyExports : [],
        complexity: parsed.complexity || "medium",
        refactorScore: typeof parsed.refactorScore === "number" ? parsed.refactorScore : 85,
        jargonBuster: Array.isArray(parsed.jargonBuster) ? parsed.jargonBuster : [],
        suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions : [],
      };
    } catch {
      // If parsing fails, return raw text wrapped in a structure
      analysis = {
        tlDr: "AI could not generate a simple summary for this file.",
        whyShouldICare: "Unknown impact.",
        purpose: text.slice(0, 200),
        howItWorks: "Could not parse structured response",
        whyItExists: "AI returned unstructured text",
        analogy: "",
        dataFlow: "Not available",
        keyFunctions: [],
        securityAudit: "Not audited",
        performanceNotes: "Not evaluated",
        keyExports: [],
        complexity: "medium",
        refactorScore: 80,
        jargonBuster: [],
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
