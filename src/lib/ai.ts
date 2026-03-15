import { GoogleGenAI } from "@google/genai";

/**
 * Utility for calling the Gemini AI service directly from the frontend.
 * Adheres to the rule: "Always call Gemini API from the frontend code... NEVER call Gemini API from the backend."
 */

export interface AIGenerateOptions {
  prompt: string;
  systemInstruction?: string;
  mediaData?: string;
  mimeType?: string;
}

export async function generateAIContent(options: AIGenerateOptions): Promise<string> {
  const { prompt, systemInstruction, mediaData, mimeType } = options;

  try {
    // Initialize the AI client with the platform-provided API key
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("Gemini API key is missing. Please ensure it is set in the environment.");
    }

    const ai = new GoogleGenAI({ apiKey });

    const contents = mediaData && mimeType 
      ? {
          parts: [
            { inlineData: { data: mediaData, mimeType } },
            { text: prompt }
          ]
        }
      : prompt;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents,
      config: {
        systemInstruction: systemInstruction || "You are a helpful research assistant.",
      },
    });

    if (!response.text) {
      throw new Error("Gemini returned an empty response.");
    }

    return response.text;
  } catch (error: any) {
    console.error("AI Generation Error:", error);
    
    // Provide user-friendly error messages for common issues
    if (error.message?.includes("quota") || error.message?.includes("429")) {
      throw new Error("AI service is currently busy (rate limit exceeded). Please wait a moment and try again.");
    }
    
    throw new Error(error.message || "An unexpected error occurred during AI generation.");
  }
}
