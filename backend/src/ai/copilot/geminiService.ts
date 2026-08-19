import * as tools from './tools.js';

export const callGeminiAPI = async (farmId: number, query: string, conversationHistory: string) => {
  const apiKey = process.env.GEMINI_API_KEY;
  const groqKey = process.env.GROQ_API_KEY;
  
  if (!apiKey && !groqKey) {
    return {
      success: false,
      message: "To unlock full conversational AI capabilities, please set GEMINI_API_KEY or GROQ_API_KEY in your backend .env file."
    };
  }

  try {
    // 1. Gather all farm context dynamically to feed into the prompt
    const farmSummary = await tools.getFarmSummary(farmId).catch(() => "Unknown");
    const milkSummary = await tools.getMilkProductionSummary(farmId).catch(() => "Unknown");
    const lowMilk = await tools.getLowMilkProduction(farmId).catch(() => "Unknown");
    const vaccines = await tools.getVaccinationsDue(farmId).catch(() => "Unknown");
    const breeding = await tools.getBreedingSchedule(farmId).catch(() => "Unknown");
    const financials = await tools.getFinancialSummary(farmId).catch(() => "Unknown");

    const context = `
    CURRENT FARM CONTEXT (FARM ID: ${farmId}):
    - Herd Summary: ${farmSummary}
    - Milk Production: ${milkSummary}
    - Low Production Animals: ${lowMilk}
    - Overdue Vaccinations: ${vaccines}
    - Breeding & Pregnancy Status: ${breeding}
    - Financial Overview: ${financials}
    `;

    const systemInstruction = `
    You are an expert AI Copilot for a Dairy Farm Management System.
    Your job is to assist farmers, veterinarians, and admins with operational questions, diagnostics, and general dairy farming knowledge (e.g. disease treatment, feed ratios, cattle management).
    
    You have access to the current live state of the farm:
    ${context}
    
    Guidelines:
    1. Answer the user's questions accurately and concisely.
    2. If the user asks about their specific farm details (e.g. "how many cows are pregnant?", "what is the milk yield?"), refer to the CURRENT FARM CONTEXT above.
    3. If the user asks a general question (e.g. "what is Mastitis and how to treat it?", "what feed is best for lactating cows?"), answer using your general knowledge of dairy farming.
    4. Keep answers readable and structured.
    `;

    // 2. Call the active provider
    if (groqKey) {
      // Call Groq Llama-3 API
      const response = await fetch(`https://api.groq.com/openai/v1/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${groqKey}`
        },
        body: JSON.stringify({
          model: 'groq/compound-mini', // Active model on your Groq organization
          messages: [
            {
              role: 'system',
              content: systemInstruction
            },
            {
              role: 'user',
              content: `Conversation History:\n${conversationHistory}\n\nUser Query: ${query}`
            }
          ]
        })
      });

      if (!response.ok) {
         const errText = await response.text();
         throw new Error(`Groq API Error: ${response.status} - ${errText}`);
      }

      const data = await response.json() as any;
      const aiText = data.choices?.[0]?.message?.content;
      
      if (!aiText) throw new Error("No response content returned from Groq API");

      return {
        success: true,
        text: aiText
      };
    } else {
      // Call Gemini API
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                { text: `${systemInstruction}\n\nConversation History:\n${conversationHistory}\n\nUser Query: ${query}` }
              ]
            }
          ]
        })
      });

      if (!response.ok) {
         const errText = await response.text();
         throw new Error(`Gemini API Error: ${response.status} - ${errText}`);
      }

      const data = await response.json() as any;
      const aiText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      
      if (!aiText) {
         throw new Error("No response content returned from Gemini API");
      }

      return {
        success: true,
        text: aiText
      };
    }

  } catch (error: any) {
    console.error("Gemini service failed:", error.message);
    return {
      success: false,
      message: `Gemini API Call failed: ${error.message}`
    };
  }
};
