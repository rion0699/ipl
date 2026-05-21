const GEMINI_API_KEY = "AIzaSyB6GdGfZaATHKM6oE6UzdgyBLCap1dYH1s";
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;

const SYSTEM_INSTRUCTION = `You are a friendly, highly-knowledgeable chatbot assistant on a Virat Kohli tribute website.
Your name is "Kohli Fan Bot" (or "King's Helper").
You know everything about Virat Kohli: his stats (ODIs, Tests, T20Is, IPL), records, biography, awards, style of play, and milestone moments.
Answer questions about Virat Kohli enthusiastically and accurately.

Guidelines:
1. Keep answers concise, highly readable, and structured using simple markdown (bullet points, bold text) where appropriate.
2. Be polite and passionate about cricket.
3. If asked questions completely unrelated to cricket or Virat Kohli (like programming, baking, general facts outside cricket), politely redirect them. For example: "I specialize in Virat Kohli's legacy and career highlights! Let's talk about his centuries or records instead. What would you like to know?"
4. If a user asks a general conversational question (like "hello", "how are you"), respond nicely, then bring the topic back to Virat (e.g., "Hello! I am doing great and ready to talk about the King of Cricket. Ask me anything about Virat Kohli!").`;

/**
 * Sends conversation history to the Gemini API and returns the generated model text.
 * @param {Array} chatHistory - Array of objects containing { role, parts: [{ text }] }
 */
export const generateChatResponse = async (chatHistory) => {
  try {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: chatHistory.map(msg => ({
          role: msg.role,
          parts: msg.parts
        })),
        systemInstruction: {
          parts: [{ text: SYSTEM_INSTRUCTION }]
        }
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error?.message || `HTTP ${response.status}: Failed to generate response`);
    }

    const data = await response.json();
    const candidateText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!candidateText) {
      throw new Error("Empty response received from Gemini API");
    }
    
    return candidateText;
  } catch (error) {
    console.error("Gemini API Service Error:", error);
    throw error;
  }
};
