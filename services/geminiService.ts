// services/geminiService.ts
import { GoogleGenAI, GenerateContentResponse, Type } from "@google/genai";
import { MediaPart } from "../types";

// Fix: The error indicates that 'window.aistudio' is expected to be of type 'AIStudio'.
// Assuming 'AIStudio' is a globally defined interface with the expected methods,
// we should use that type directly to avoid conflicting declarations.
// This resolves the 'Subsequent property declarations must have the same type' error.
// We assume AIStudio is defined elsewhere in the project or environment.
declare global {
  interface Window {
    aistudio?: AIStudio;
  }
}

/**
 * Analyzes the given media content using the Gemini AI model.
 * It describes the audio content, identifying music, speech, and sound effects.
 *
 * @param ai An initialized GoogleGenAI instance.
 * @param mediaPart The media content as a MediaPart object (base64 encoded audio/video).
 * @returns A string describing the content from Gemini.
 */
export const analyzeContent = async (ai: GoogleGenAI, mediaPart: MediaPart): Promise<string> => {
  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash', // Using gemini-2.5-flash for general content analysis
      contents: [{
        parts: [
          mediaPart,
          {
            text: `Carefully analyze the audio and video content of this media. Describe the overall theme, main subjects, and key audio elements present, such as prominent music (genre, mood), speech (number of speakers, language, topics), and significant sound effects. Estimate approximate durations or timestamps for distinct audio or visual segments if possible. Specifically highlight any characteristics that might indicate the presence of copyrighted material, particularly music.`,
          },
        ],
      }],
      config: {
        temperature: 0.2,
        topP: 0.9,
        topK: 32,
        maxOutputTokens: 1024,
      },
    });

    return response.text ?? 'The AI could not generate a description for the content.';
  } catch (error: any) {
    console.error("Error analyzing content with Gemini:", error);
    // Explicitly check for API key related errors
    if (error.message && error.message.includes('API_KEY_INVALID') || error.message.includes('GoogleGenerativeAI is not initialized with an API key')) {
      throw new Error('API Key is invalid or missing. Please ensure your API_KEY environment variable is correctly set and is a valid, paid GCP project API key.');
    }
    throw new Error(`Gemini content analysis failed: ${error.message}`);
  }
};

/**
 * Suggests royalty-free audio alternatives based on a description of a copyrighted music segment.
 * Uses JSON response schema for structured output.
 *
 * @param ai An initialized GoogleGenAI instance.
 * @param musicDescription A description of the music or general context for which alternatives are needed.
 * @returns An array of strings, each being a suggested royalty-free music genre or style.
 */
export const suggestSafeAudio = async (ai: GoogleGenAI, musicDescription: string): Promise<string[] | undefined> => {
  try {
    const prompt = `Given the context: "${musicDescription}", suggest 3-5 distinct royalty-free music genres, styles, or specific descriptions (e.g., "upbeat acoustic folk", "calm cinematic ambient", "lo-fi hip hop beats") that evoke a similar mood or would be suitable for online content to avoid copyright issues. Provide the suggestions as a JSON array of strings.`;
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        temperature: 0.7,
        topP: 0.95,
        topK: 64,
        maxOutputTokens: 256,
        responseMimeType: "application/json",
        responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.STRING,
              description: 'A royalty-free music genre or style suggestion.',
            },
          },
      },
    });

    const jsonStr = response.text?.trim();
    if (jsonStr) {
      try {
        const suggestions: string[] = JSON.parse(jsonStr);
        return suggestions.filter(s => typeof s === 'string' && s.trim() !== '');
      } catch (parseError) {
        console.error("Failed to parse JSON suggestions:", parseError);
        // Fallback if JSON parsing fails
        return jsonStr.split('\n').map(s => s.trim()).filter(s => s !== '');
      }
    }
    return [];

  } catch (error: any) {
    console.error("Error suggesting safe audio with Gemini:", error);
    if (error.message && error.message.includes('API_KEY_INVALID') || error.message.includes('GoogleGenerativeAI is not initialized with an API key')) {
      throw new Error('API Key is invalid or missing. Please ensure your API_KEY environment variable is correctly set and is a valid, paid GCP project API key.');
    }
    throw new Error(`Gemini audio suggestion failed: ${error.message}`);
  }
};