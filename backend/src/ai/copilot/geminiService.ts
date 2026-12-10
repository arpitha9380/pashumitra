export const callGeminiAPI = async (
  farmId: number,
  query: string,
  conversationHistory: string,
  groundedEvidencePacket?: string
) => {
  const apiKey = process.env.GEMINI_API_KEY;
  const groqKey = process.env.GROQ_API_KEY;

  if (!apiKey && !groqKey) {
    return {
      success: false,
      message: 'No external LLM key configured; using deterministic farm-data diagnostic engine.',
    };
  }

  try {
    const systemInstruction = `
You are PashuMitra AI Copilot, a strictly farm-data-grounded Dairy Decision Support Assistant.

GROUNDED FARM EVIDENCE RETRIEVED FROM AUTHORIZED DATABASE RECORDS (PRIMARY FARM ID: ${farmId || 'MULTI-FARM'}):
${groundedEvidencePacket || 'No records retrieved.'}

STRICT RULES:
1. Base every farm-specific statement strictly on the retrieved evidence above. NEVER invent animal tags, liters, dates, or expenses.
2. Explicitly separate:
   - Confirmed Findings (actual numbers/dates/tags from retrieved records)
   - Possible Contributing Factors (hypotheses/assumptions to verify)
   - Prioritized Recommendations (with brief explanation of why each action helps)
   - Practical Follow-up Checks
3. If records are missing for a metric, state that clearly instead of guessing.
4. Support follow-up questions using the conversation history.
`;

    if (groqKey) {
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${groqKey}`,
        },
        body: JSON.stringify({
          model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
          messages: [
            { role: 'system', content: systemInstruction },
            { role: 'user', content: `Conversation History:\n${conversationHistory}\n\nUser Query: ${query}` },
          ],
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Groq API Error: ${response.status} - ${errText}`);
      }

      const data = (await response.json()) as any;
      const aiText = data.choices?.[0]?.message?.content;
      if (!aiText) throw new Error('No response content returned from Groq API');

      return { success: true, text: aiText };
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `${systemInstruction}\n\nConversation History:\n${conversationHistory}\n\nUser Query: ${query}`,
                },
              ],
            },
          ],
        }),
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Gemini API Error: ${response.status} - ${errText}`);
    }

    const data = (await response.json()) as any;
    const aiText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!aiText) throw new Error('No response content returned from Gemini API');

    return { success: true, text: aiText };
  } catch (error: any) {
    console.error('LLM service failed:', error.message);
    return {
      success: false,
      message: `LLM API Call failed: ${error.message}`,
    };
  }
};
