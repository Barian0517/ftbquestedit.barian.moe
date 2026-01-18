import { GoogleGenAI } from "@google/genai";

let ai: GoogleGenAI | null = null;

export const initGemini = () => {
  if (process.env.API_KEY) {
    ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  }
};

export const generateQuestDescription = async (title: string, context?: string): Promise<string> => {
  if (!ai) {
    initGemini();
    if (!ai) throw new Error("Gemini API not initialized. Missing API Key.");
  }

  const prompt = `
    You are a creative writer for a Minecraft Modpack.
    Write a short, lore-friendly, immersive description for a quest titled "${title}".
    ${context ? `Context: ${context}` : ''}
    
    Output Format:
    Return only the raw string of the description. No markdown block code. Keep it under 3 sentences.
  `;

  try {
    const response = await ai!.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response.text?.trim() || "No description generated.";
  } catch (error) {
    console.error("Gemini Gen Error:", error);
    return "Failed to generate description via AI.";
  }
};

export const prettifyTitle = async (rawId: string): Promise<string> => {
    if (!ai) {
        initGemini();
        if (!ai) throw new Error("Gemini API not initialized.");
      }
    
      const prompt = `Convert this raw Minecraft ID or SNBT key "${rawId}" into a readable Quest Title. Capitalize correctly. Return only the title text.`;
    
      try {
        const response = await ai!.models.generateContent({
          model: 'gemini-3-flash-preview',
          contents: prompt,
        });
        return response.text?.trim() || rawId;
      } catch (error) {
        return rawId;
      }
}
