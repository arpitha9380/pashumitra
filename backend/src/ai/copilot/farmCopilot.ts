import { prisma } from '../../utils/prisma.js';
import { detectIntent } from './intentDetector.js';
import * as tools from './tools.js';
import { callGeminiAPI } from './geminiService.js';
import { AuthUserContext, getFarmWhereForUser } from '../../utils/accessControl.js';
import { retrieveFarmDiagnosticContext, retrieveMultiFarmContexts } from './contextRetriever.js';
import { buildDiagnosticReport } from './diagnosticEngine.js';

const isConversationalGreetingOrHelp = (query: string): boolean => {
  const trimmed = query.trim();
  return (
    /^(hi+|hello+|hey+|hlo+|hola|namaste|howdy|greetings|yo|sup|good\s*(morning|afternoon|evening|day))[\s!.,?]*$/i.test(trimmed) ||
    /^(help|what can you do|what do you do|how do you work|who are you|capabilities|examples?|start|menu)[\s!.,?]*$/i.test(trimmed) ||
    /^(hi+|hello+|hey+)[,\s]+(what can you do|how can you help|help|who are you)[\s!.,?]*$/i.test(trimmed)
  );
};

const buildWelcomeResponse = (farms: Array<{ id: number; name: string }>): string => {
  const farmStatusLine =
    farms.length > 0
      ? `I currently have access to **${farms.length} farm${farms.length > 1 ? 's' : ''}** (${farms
          .slice(0, 3)
          .map((f) => f.name)
          .join(', ')}${farms.length > 3 ? ', …' : ''}) and can inspect your real records before answering.`
      : 'You do not have any farms registered or assigned yet. Add a farm on the **Farms** page (or request farm access from your Farm Owner / Super Admin) and log animals, milk, or feed so I can analyze your data.';

  return [
    'Hello! Welcome to the **PashuMitra AI Decision Copilot**.',
    '',
    farmStatusLine,
    '',
    '**What I can help you with:**',
    '- **Milk & Feed Diagnostics:** Identify why milk output changed while feed or farm costs shifted.',
    '- **Herd Health & Vaccinations:** Spot animals with yield drops, recent clinical issues, and overdue vaccines.',
    '- **Multi-Farm Comparison:** Compare production, expenses, and workforce across your authorized farms.',
    '- **Actionable Next Steps:** Separate confirmed facts from possible causes with prioritized recommendations.',
    '',
    '**Try asking:**',
    '- *"Why has milk production dropped while feed expenses increased?"*',
    '- *"Which animals show declining milk yields or overdue vaccinations?"*',
    '- *"Compare performance across all my farms for the last 30 days."*',
    '- *"Give me a summary of milk output and feed costs this week."*',
  ].join('\n');
};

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

  const effectiveUser = userContext || { id: userId, email: '', role: 'FARMER', name: '' };

  if (isConversationalGreetingOrHelp(query)) {
    const authorizedFarms = await prisma.farm.findMany({
      where: getFarmWhereForUser(effectiveUser),
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });
    const welcomeText = buildWelcomeResponse(authorizedFarms);
    const savedMsg = await prisma.aIConversationMessage.create({
      data: { conversationId: conversation.id, role: 'AI', content: welcomeText },
    });
    return {
      conversationId: conversation.id,
      response: welcomeText,
      intent: 'greeting',
      aiMode: 'DETERMINISTIC_ENGINE' as const,
      evidence: {
        confirmedFindings: [],
        possibleFactors: [],
        prioritizedActions:
          authorizedFarms.length === 0
            ? [
                {
                  priority: 'HIGH' as const,
                  action: 'Register your first farm on the Farms page or request assignment from a Farm Owner / Super Admin.',
                  why: 'Farm records unlock personalized milk, feed, and health diagnostics.',
                },
              ]
            : [],
        followUpChecks: [],
        farmsAnalyzed: authorizedFarms.map((f) => ({ farmId: f.id, farmName: f.name })),
      },
      timestamp: savedMsg.createdAt,
    };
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
