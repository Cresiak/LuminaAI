
import { GoogleGenAI } from "@google/genai";

const PROMPT = `
Act as a professional high-end photo retoucher. 
Enhance this image following these specific instructions:
1. Balance the exposure: Brighten shadows and recover highlights for a high dynamic range look.
2. Color Correction: Adjust white balance for natural tones and enhance color saturation/vibrancy tastefully.
3. Sharpening: Increase micro-contrast and overall sharpness to bring out hidden details.
4. Noise Reduction: Smooth out digital noise while preserving textures.

The output must be ONLY the enhanced version of the image.
`;

export async function enhanceImage(base64Data: string, mimeType: string): Promise<string> {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Data.split(',')[1], // Remove prefix if present
              mimeType: mimeType,
            },
          },
          {
            text: PROMPT
          },
        ],
      },
    });

    let enhancedBase64 = '';
    
    if (response.candidates && response.candidates[0].content.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          enhancedBase64 = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
          break;
        }
      }
    }

    if (!enhancedBase64) {
      throw new Error("Gemini did not return an enhanced image part.");
    }

    return enhancedBase64;
  } catch (error: any) {
    console.error("Gemini Enhancement Error:", error);
    throw new Error(error.message || "Failed to enhance image");
  }
}
