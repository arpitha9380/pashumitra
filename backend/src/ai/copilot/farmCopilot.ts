import { prisma } from '../../utils/prisma.js';
import { detectIntent } from './intentDetector.js';
import * as tools from './tools.js';
import { callGeminiAPI } from './geminiService.js';
import { AuthUserContext } from '../../utils/accessControl.js';
import { retrieveFarmDiagnosticContext, retrieveMultiFarmContexts } from './contextRetriever.js';
import { buildDiagnosticReport } from './diagnosticEngine.js';

export const handleCopilotQuery = async (
  userId: number,
  farmId: number | null,
  query: string,
  conversationId?: number,
  userContext?: AuthUserContext,
  scope?: 'ALL'
) => {
  // Retrieve or create conversation for context (enforcing user ownership)
  let conversation;
  if (conversationId) {
    conversation = await prisma.aIConversation.findFirst({
      where: { id: conversationId, userId },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });
    if (!conversation) {
      const err: any = new Error('Conversation not found or unauthorized');
      err.statusCode = 403;
      throw err;
    }
  }

  if (!conversation) {
    conversation = await prisma.aIConversation.create({
      data: {
        userId,
        title: query.substring(0, 60),
        messages: {
          create: { role: 'USER', content: query },
        },
      },
      include: { messages: true },
    });
  } else {
    await prisma.aIConversationMessage.create({
      data: { conversationId: conversation.id, role: 'USER', content: query },
    });
  }

  const previousMessages = conversation.messages
    .slice(-6)
    .map((m) => `${m.role}: ${m.content}`)
    .join('\n');
  const combinedContextQuery = `${previousMessages} ${query}`;
  const intent = detectIntent(combinedContextQuery);

  const wantsAllFarms =
    scope === 'ALL' ||
    !farmId ||
    /all farms|compare|across farms|which farm/i.test(query);

  // Retrieve real authorized farm diagnostic records before answering
  const diagnosticContexts = wantsAllFarms
    ? await retrieveMultiFarmContexts(userContext || { id: userId, email: '', role: 'FARMER', name: '' })
    : (() => Promise.resolve([]))();

  const resolvedContexts = wantsAllFarms
    ? await diagnosticContexts
    : await (async () => {
        const single = farmId ? await retrieveFarmDiagnosticContext(farmId) : null;
        return single ? [single] : [];
      })();

  const diagnosticReport = buildDiagnosticReport(resolvedContexts, intent, query);

  // Also run targeted intent tool for single-farm queries
  let toolData = '';
  const targetFarmId = farmId || resolvedContexts[0]?.farmId;
  if (targetFarmId) {
    try {
      switch (intent) {
        case 'getFarmSummary':
          toolData = await tools.getFarmSummary(targetFarmId);
          break;
        case 'getMilkProductionSummary':
          toolData = await tools.getMilkProductionSummary(targetFarmId);
          break;
        case 'explainMilkDecline':
          toolData = await tools.explainMilkDecline(targetFarmId);
          break;
        case 'getLowMilkProduction':
          toolData = await tools.getLowMilkProduction(targetFarmId);
          break;
        case 'getVaccinationsDue':
          toolData = await tools.getVaccinationsDue(targetFarmId);
          break;
        case 'getBreedingSchedule':
          toolData = await tools.getBreedingSchedule(targetFarmId);
          break;
        case 'getFeedConsumption':
          toolData = await tools.getFeedConsumption(targetFarmId);
          break;
        case 'getFinancialSummary':
          toolData = await tools.getFinancialSummary(targetFarmId);
          break;
        case 'getHealthRisks':
          toolData = await tools.getHealthRisks(targetFarmId);
          break;
        case 'getMilkForecast':
          toolData = await tools.getMilkForecast(targetFarmId);
          break;
        case 'getRecommendations':
          toolData = await tools.getRecommendationsSummary(targetFarmId);
          break;
        default:
          toolData = await tools.getFarmSummary(targetFarmId);
          break;
      }
    } catch {
      toolData = '';
    }
  }

  let aiResponse = '';
  let aiMode: 'LLM_GROUNDED' | 'DETERMINISTIC_ENGINE' = 'DETERMINISTIC_ENGINE';

  const llmResult = await callGeminiAPI(
    targetFarmId || 0,
    query,
    previousMessages,
    `${diagnosticReport.evidenceSummaryText}${toolData ? `\n\nAdditional Tool Output:\n${toolData}` : ''}`
  );

  if (llmResult.success && llmResult.text) {
    aiResponse = llmResult.text;
    aiMode = 'LLM_GROUNDED';
  } else {
    aiResponse = diagnosticReport.evidenceSummaryText;
  }

  const savedMsg = await prisma.aIConversationMessage.create({
    data: { conversationId: conversation.id, role: 'AI', content: aiResponse },
  });

  return {
    conversationId: conversation.id,
    response: aiResponse,
    intent,
    aiMode,
    evidence: {
      confirmedFindings: diagnosticReport.confirmedFindings,
      possibleFactors: diagnosticReport.possibleFactors,
      prioritizedActions: diagnosticReport.prioritizedActions,
      followUpChecks: diagnosticReport.followUpChecks,
      farmsAnalyzed: resolvedContexts.map((c) => ({ farmId: c.farmId, farmName: c.farmName })),
    },
    timestamp: savedMsg.createdAt,
  };
};
