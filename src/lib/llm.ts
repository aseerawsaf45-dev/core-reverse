import { GoogleGenAI } from "@google/genai";

export interface GenerateAIOptions {
  systemInstruction?: string;
  prompt?: string;
  messages?: { role: string; content: string }[];
  temperature?: number;
  maxOutputTokens?: number;
}

export async function generateAIContent(options: GenerateAIOptions): Promise<string> {
  const provider = (process.env.AI_PROVIDER || "ollama").toLowerCase();
  const temperature = options.temperature ?? 0.3;
  const maxOutputTokens = options.maxOutputTokens ?? 1024;

  // 1. OLLAMA (100% Free & Local open-source models)
  if (provider === "ollama") {
    const baseUrl = process.env.OLLAMA_BASE_URL || "http://localhost:11434";
    const model = process.env.OLLAMA_MODEL || "llama3.2";

    const chatMessages: { role: string; content: string }[] = [];
    if (options.systemInstruction) {
      chatMessages.push({ role: "system", content: options.systemInstruction });
    }

    if (options.messages && options.messages.length > 0) {
      chatMessages.push(...options.messages);
    } else if (options.prompt) {
      chatMessages.push({ role: "user", content: options.prompt });
    }

    try {
      const response = await fetch(`${baseUrl}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          messages: chatMessages,
          stream: false,
          options: {
            temperature,
            num_predict: maxOutputTokens,
          },
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Ollama API returned ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      const content = data?.message?.content;
      if (!content) {
        throw new Error("Ollama returned an empty response.");
      }
      return content;
    } catch (error: unknown) {
      console.warn(
        `⚠️ Ollama is not running or not installed at ${baseUrl}. Automatically falling back to Google Gemini cloud API...`
      );
      // Automatically fall through to cloud fallback below so the app never breaks!
    }
  }

  // 2. HUGGING FACE (Free Cloud Serverless Open-Source Models)
  if (provider === "huggingface" || provider === "hf") {
    const token = process.env.HF_TOKEN;
    if (!token || token === "your_hf_token_here") {
      throw new Error(
        "HF_TOKEN is not configured in .env.local. Get your free Hugging Face token at https://huggingface.co/settings/tokens"
      );
    }

    const model =
      process.env.HF_MODEL || "meta-llama/Llama-3.2-3B-Instruct";

    const chatMessages: { role: string; content: string }[] = [];
    if (options.systemInstruction) {
      chatMessages.push({ role: "system", content: options.systemInstruction });
    }

    if (options.messages && options.messages.length > 0) {
      chatMessages.push(...options.messages);
    } else if (options.prompt) {
      chatMessages.push({ role: "user", content: options.prompt });
    }

    try {
      const response = await fetch(
        "https://router.huggingface.co/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            model,
            messages: chatMessages,
            max_tokens: maxOutputTokens,
            temperature,
          }),
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `Hugging Face Inference API error (${response.status}): ${errorText}`
        );
      }

      const data = await response.json();
      const content = data?.choices?.[0]?.message?.content;
      if (!content) {
        throw new Error("Hugging Face returned an empty response.");
      }
      return content;
    } catch (error: unknown) {
      console.warn(
        `⚠️ Hugging Face model (${model}) error or unavailable. Automatically falling back to Google Gemini cloud API...`,
        error instanceof Error ? error.message : error
      );
      // Automatically fall through to Google Gemini fallback below!
    }
  }

  // 3. GOOGLE GEMINI (Default / Fallback Cloud Provider)
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    throw new Error(
      "GEMINI_API_KEY not configured in .env.local. Get one free at https://aistudio.google.com/apikey"
    );
  }

  const ai = new GoogleGenAI({ apiKey });

  let contents: unknown;
  if (options.messages && options.messages.length > 0) {
    contents = options.messages.map((msg) => ({
      role: msg.role === "user" ? ("user" as const) : ("model" as const),
      parts: [{ text: msg.content }],
    }));
  } else {
    contents = options.prompt || "";
  }

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: contents as any,
    config: {
      systemInstruction: options.systemInstruction,
      temperature,
      maxOutputTokens,
    },
  });

  return response.text ?? "";
}
