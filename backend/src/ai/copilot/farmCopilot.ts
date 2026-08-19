import { prisma } from '../../utils/prisma.js';
import { detectIntent } from './intentDetector.js';
import * as tools from './tools.js';
import { callGeminiAPI } from './geminiService.js';

export const handleCopilotQuery = async (userId: number, farmId: number, query: string, conversationId?: number) => {
  // Retrieve or create conversation for context
  let conversation;
  if (conversationId) {
    conversation = await prisma.aIConversation.findUnique({
      where: { id: conversationId },
      include: { messages: { orderBy: { createdAt: 'asc' } } }
    });
  }

  if (!conversation) {
    conversation = await prisma.aIConversation.create({
      data: {
        userId,
        title: query.substring(0, 50),
        messages: {
          create: { role: 'USER', content: query }
        }
      },
      include: { messages: true }
    });
  } else {
    await prisma.aIConversationMessage.create({
      data: { conversationId: conversation.id, role: 'USER', content: query }
    });
  }

  // Phase 12: Context
  const previousMessages = conversation.messages.slice(-5).map(m => `${m.role}: ${m.content}`).join('\n');
  const combinedContextQuery = `${previousMessages} ${query}`;

  const intent = detectIntent(combinedContextQuery);
  let toolData = "";
  
  try {
    switch(intent) {
      case 'getFarmSummary':
        toolData = await tools.getFarmSummary(farmId);
        break;
      case 'getMilkProductionSummary':
        toolData = await tools.getMilkProductionSummary(farmId);
        break;
      case 'explainMilkDecline':
        toolData = await tools.explainMilkDecline(farmId);
        break;
      case 'getLowMilkProduction':
        toolData = await tools.getLowMilkProduction(farmId);
        break;
      case 'getVaccinationsDue':
        toolData = await tools.getVaccinationsDue(farmId);
        break;
      case 'getBreedingSchedule':
        toolData = await tools.getBreedingSchedule(farmId);
        break;
      case 'getFeedConsumption':
        toolData = await tools.getFeedConsumption(farmId);
        break;
      case 'getFinancialSummary':
        toolData = await tools.getFinancialSummary(farmId);
        break;
      default:
        toolData = "I do not have specific database tool output for this query right now, but I'm learning!";
        break;
    }
  } catch(e) {
    toolData = "Data unavailable.";
  }

  // Try calling Gemini API first for complete conversational response
  let aiResponse = "";
  const geminiResult = await callGeminiAPI(farmId, query, previousMessages);
  
  if (geminiResult.success && geminiResult.text) {
     aiResponse = geminiResult.text;
  } else {
     // Fallback to local structured tool output
     aiResponse = `Based on your farm data: ${toolData}\n\n[AI Info: ${geminiResult.message}]`;
  }

  const savedMsg = await prisma.aIConversationMessage.create({
    data: { conversationId: conversation.id, role: 'AI', content: aiResponse }
  });

  return {
    conversationId: conversation.id,
    response: aiResponse,
    intent,
    timestamp: savedMsg.createdAt
  };
};
