import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

/**
 * Initializes and exports a singleton instance of GoogleGenAI client.
 * Uses GEMINI_API_KEY from environment variables.
 */
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || ""
});

export default ai;
