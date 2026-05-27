import { GoogleGenerativeAI } from '@google/generative-ai';
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function list() {
    try {
        const models = await genAI.listModels();
        console.log(JSON.stringify(models, null, 2));
    } catch (e) {
        console.error(e);
    }
}
list();
