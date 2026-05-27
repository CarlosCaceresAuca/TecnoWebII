import { GoogleGenerativeAI, GenerativeModel } from '@google/generative-ai';

let genAI: GoogleGenerativeAI | null = null;
let defaultModel: GenerativeModel | null = null;

export const initGemini = (apiKey: string) => {
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is required to initialize Gemini Client');
  }
  genAI = new GoogleGenerativeAI(apiKey);
  defaultModel = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
};

export const getGeminiModel = (modelName: string = 'gemini-1.5-flash'): GenerativeModel => {
  if (!genAI) {
    throw new Error('Gemini Client not initialized. Call initGemini(apiKey) first.');
  }
  if (modelName === 'gemini-1.5-flash' && defaultModel) {
    return defaultModel;
  }
  return genAI.getGenerativeModel({ model: modelName });
};
