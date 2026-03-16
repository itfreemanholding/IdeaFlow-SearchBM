const { GoogleGenAI } = require('@google/genai');
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Function to classify and parse messages using Gemini
async function analyzeMessage(rawText) {
    if (!rawText) return { category: 'Thoughts', text: '' };

    try {
        if (!process.env.GEMINI_API_KEY) {
            console.warn('[Warning] GEMINI_API_KEY is not set. Falling back to basic classification.');
            return fallbackClassify(rawText);
        }

        const prompt = `
You are an AI assistant that analyzes messages from a business ideas Telegram group.
Your task is to:
1. Determine the category of the message. It MUST be EXACTLY ONE of the following: "Business Ideas", "Links", or "Thoughts". 
   - "Business Ideas" are concepts for a business, startup, or product.
   - "Links" are just URLs being shared.
   - "Thoughts" is for general discussion, questions, or random thoughts.
2. Extract and format the main content. If it's a business idea, provide a clean, readable version of it. If it's a link, just return the link. If it's thoughts, return the text relatively unchanged.

Analyze the following message and return ONLY a JSON object in this format:
{"category": "Category Name", "text": "Cleaned up text"}

Message:
"${rawText}"
`;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: 'application/json'
            }
        });
        
        const resultText = response.text;
        const parsed = JSON.parse(resultText);
        
        // Ensure category is valid
        if (!['Business Ideas', 'Links', 'Thoughts'].includes(parsed.category)) {
            parsed.category = 'Thoughts';
        }
        
        return { category: parsed.category, text: parsed.text || rawText };
    } catch (err) {
        console.error('[Bot] Error analyzing message with Gemini:', err);
        return fallbackClassify(rawText);
    }
}

// Fallback classifier in case Gemini fails or API key is missing
function fallbackClassify(text) {
    const textLower = text.toLowerCase();
    const urlRegex = /(https?:\/\/[^\s]+)/g;

    let category = 'Thoughts';
    if (urlRegex.test(text)) {
        category = 'Links';
    } else if (textLower.includes('бизнес') || textLower.includes('business') || textLower.includes('модель') || textLower.includes('idea') || textLower.includes('идея')) {
        category = 'Business Ideas';
    }

    return { category, text };
}

module.exports = { analyzeMessage };
