import { generateAIContent } from "@/lib/llm";

const SYSTEM_PROMPT = `You are a CTO-level software architecture consultant explaining a codebase to a non-technical CEO or investor.

RULES:
- Respond ONLY with valid JSON — no markdown fences, no extra text.
- Use ZERO programming jargon. Every explanation must be understandable by someone who has never written code.
- Use vivid real-world analogies (e.g., "This app is like a restaurant where...").
- Be honest about strengths and weaknesses.

OUTPUT FORMAT:
{
  "projectMission": "What this app is building and who uses it, in 2-3 plain-English sentences",
  "grandAnalogy": "The entire codebase explained as a real-world system (e.g., a restaurant, hospital, airport). 3-5 sentences painting a vivid picture.",
  "topCriticalFiles": [
    { "file": "filename", "role": "Why this file is critical, in plain English", "riskIfBroken": "What breaks for users if this file fails" }
  ],
  "architectureStyle": "Name of the architecture pattern in simple terms (e.g., 'Modular building blocks')",
  "overallHealthScore": 85,
  "healthVerdict": "Plain English assessment of overall project quality (2-3 sentences)",
  "teamAdvice": "1-2 sentences of practical advice for the development team"
}`;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { files, frameworks, projectName, totalSize, languages } = body as {
      files: { path: string; size: number }[];
      frameworks: string[];
      projectName: string;
      totalSize: string;
      languages: { name: string; count: number }[];
    };

    if (!files || files.length === 0) {
      return Response.json(
        { error: "files array is required" },
        { status: 400 }
      );
    }

    // Build a summary of the project structure
    const fileList = files
      .sort((a, b) => b.size - a.size)
      .slice(0, 40)
      .map((f) => `  ${f.path} (${f.size} bytes)`)
      .join("\n");

    const langSummary = languages
      .map((l) => `${l.name}: ${l.count} files`)
      .join(", ");

    const prompt = `Give me an executive briefing for this software project:

PROJECT NAME: ${projectName}
TOTAL FILES: ${files.length}
TOTAL SIZE: ${totalSize}
FRAMEWORKS: ${frameworks.join(", ") || "None detected"}
LANGUAGES: ${langSummary}

TOP FILES BY SIZE:
${fileList}

Provide your executive briefing as JSON following the format in your instructions. Focus on the 3 most critical files.`;

    const text = await generateAIContent({
      systemInstruction: SYSTEM_PROMPT,
      prompt,
      temperature: 0.3,
      maxOutputTokens: 1500,
    });

    let briefing;
    try {
      const cleaned = text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      const parsed = JSON.parse(cleaned);
      briefing = {
        projectMission: parsed.projectMission || "A software project.",
        grandAnalogy: parsed.grandAnalogy || "This project is like a well-organized workshop.",
        topCriticalFiles: Array.isArray(parsed.topCriticalFiles) ? parsed.topCriticalFiles.slice(0, 3) : [],
        architectureStyle: parsed.architectureStyle || "Standard modular architecture",
        overallHealthScore: typeof parsed.overallHealthScore === "number" ? parsed.overallHealthScore : 80,
        healthVerdict: parsed.healthVerdict || "The project appears to be in reasonable condition.",
        teamAdvice: parsed.teamAdvice || "Continue following established patterns and write tests.",
      };
    } catch {
      briefing = {
        projectMission: text.slice(0, 200),
        grandAnalogy: "Could not generate analogy.",
        topCriticalFiles: [],
        architectureStyle: "Unknown",
        overallHealthScore: 75,
        healthVerdict: "AI returned unstructured text.",
        teamAdvice: "Review the codebase manually.",
      };
    }

    return Response.json({ briefing });
  } catch (error: unknown) {
    console.error("Briefing API error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return Response.json(
      { error: "Executive briefing failed", message },
      { status: 500 }
    );
  }
}
