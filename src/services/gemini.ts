import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export async function analyzeCatanBoard(base64Image: string) {
  const model = "gemini-3-flash-preview";
  
  const prompt = `
    You are a Settlers of Catan Grandmaster. 
    Analyze this screenshot of a Catan game. 
    1. Identify the current board state (hexes, numbers, settlements, roads).
    2. Identify the user's current resources and position (if visible).
    3. Provide 3 specific strategic recommendations to win:
       - Immediate next move (e.g., where to build, what to trade).
       - Long-term expansion strategy.
       - Defensive play (who to block, what to watch out for).
    
    Format your response in Markdown. Be concise and professional.
  `;

  const imagePart = {
    inlineData: {
      mimeType: "image/png",
      data: base64Image.split(',')[1], // Remove the data:image/png;base64, prefix
    },
  };

  try {
    const response = await ai.models.generateContent({
      model,
      contents: [{ parts: [{ text: prompt }, imagePart] }],
    });

    return response.text;
  } catch (error) {
    console.error("Error analyzing Catan board:", error);
    throw error;
  }
}
