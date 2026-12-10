import { FarmDiagnosticContext } from './contextRetriever.js';

export interface CopilotDiagnosticReport {
  confirmedFindings: string[];
  possibleFactors: string[];
  prioritizedActions: Array<{ priority: 'HIGH' | 'MEDIUM' | 'LOW'; action: string; why: string }>;
  followUpChecks: string[];
  evidenceSummaryText: string;
}

export const buildDiagnosticReport = (
  contexts: FarmDiagnosticContext[],
  intent: string,
  userQuery: string
): CopilotDiagnosticReport => {
  if (contexts.length === 0) {
    return {
      confirmedFindings: ['No authorized farms or farm records were found for your account yet.'],
      possibleFactors: [],
      prioritizedActions: [
        {
          priority: 'HIGH',
          action: 'Register a farm (or request farm assignment from your Farm Owner / Super Admin) and start logging milk, feed, and health records.',
          why: 'Data-grounded AI analysis requires actual farm records.',
        },
      ],
      followUpChecks: ['Verify your farm assignments on the Farms page.'],
      evidenceSummaryText: [
        '### No Farm Records Available Yet',
        '',
        'No authorized farms or operational records were found for your account yet.',
        '',
        '**Next Steps to Unlock Data-Grounded Diagnostics:**',
        '1. Open the **Farms** page and register a farm (or ask your Farm Owner / Super Admin to assign you to a farm).',
        '2. Add your livestock on the **Animals** page and log daily **Milk Production**, **Feed**, **Health**, and **Vaccinations**.',
        '3. Return here and ask any question (e.g., *"Why has milk production dropped while feed expenses increased?"*) — I will analyze your real farm records before answering.',
      ].join('\n'),
    };
  }

  const confirmedFindings: string[] = [];
  const possibleFactors: string[] = [];
  const prioritizedActions: CopilotDiagnosticReport['prioritizedActions'] = [];
  const followUpChecks: string[] = [];

  for (const ctx of contexts) {
    confirmedFindings.push(
      `Farm "${ctx.farmName}" (${ctx.district}): ${ctx.activeAnimals} active animals (${ctx.femaleAnimals} female), milk price ₹${ctx.milkPricePerLiter}/L, ${ctx.activeWorkforce} active staff.`
    );

    if (ctx.milkRecordCountLast10 > 0 || ctx.milkPrev10DaysLiters > 0) {
      const milkTrendStr =
        ctx.milkChangePercent !== null
          ? `${ctx.milkChangePercent >= 0 ? '+' : ''}${ctx.milkChangePercent}% vs prior 10 days (${ctx.milkPrev10DaysLiters}L)`
          : 'no prior 10-day baseline logged';
      confirmedFindings.push(
        `[${ctx.farmName}] Milk (last 10 days): ${ctx.milkLast10DaysLiters}L across ${ctx.milkRecordCountLast10} logs (${milkTrendStr}).`
      );
    } else {
      confirmedFindings.push(`[${ctx.farmName}] No milk production logs recorded in the last 20 days.`);
    }

    if (ctx.feedCostLast10Days > 0 || ctx.feedCostPrev10Days > 0) {
      const feedTrendStr =
        ctx.feedCostChangePercent !== null
          ? `${ctx.feedCostChangePercent >= 0 ? '+' : ''}${ctx.feedCostChangePercent}% vs prior 10 days (₹${ctx.feedCostPrev10Days})`
          : 'no prior 10-day feed baseline logged';
      confirmedFindings.push(
        `[${ctx.farmName}] Feed records (last 10 days): ${ctx.feedKgLast10Days} kg costing ₹${ctx.feedCostLast10Days} (${feedTrendStr}). 30-day farm expenses: ₹${ctx.expensesLast30Days} (₹${ctx.feedCategoryExpensesLast30} in FEED category).`
      );
    } else {
      confirmedFindings.push(
        `[${ctx.farmName}] 30-day logged farm expenses: ₹${ctx.expensesLast30Days} (FEED category: ₹${ctx.feedCategoryExpensesLast30}).`
      );
    }

    if (ctx.decliningAnimals.length > 0) {
      confirmedFindings.push(
        `[${ctx.farmName}] Animals with >=10% 10-day yield drop: ${ctx.decliningAnimals
          .map((a) => `${a.tagNumber} (${a.name}: ${a.prevAvg}L -> ${a.recentAvg}L, ${a.dropPercent}%)`)
          .join('; ')}.`
      );
    }

    if (ctx.recentHealthIssues.length > 0) {
      confirmedFindings.push(
        `[${ctx.farmName}] Recent health records (last 14 days): ${ctx.recentHealthIssues
          .map((h) => `${h.tagNumber} (${h.condition} on ${h.recordDate})`)
          .join('; ')}.`
      );
    }

    if (ctx.overdueVaccinations.length > 0) {
      confirmedFindings.push(
        `[${ctx.farmName}] ${ctx.overdueVaccinations.length} overdue vaccination(s), e.g., ${ctx.overdueVaccinations
          .slice(0, 3)
          .map((v) => `${v.tagNumber}: ${v.vaccineName} due ${v.nextDueDate}`)
          .join('; ')}.`
      );
    }

    // Possible contributing factors (explicitly separated from confirmed record facts)
    const milkDropped = ctx.milkChangePercent !== null && ctx.milkChangePercent <= -5;
    const feedRose = ctx.feedCostChangePercent !== null && ctx.feedCostChangePercent >= 5;

    if (milkDropped && feedRose) {
      possibleFactors.push(
        `[${ctx.farmName}] Milk yield fell (${ctx.milkChangePercent}%) while feed spending rose (+${ctx.feedCostChangePercent}%): possible causes include feed unit-price inflation without higher energy density, subclinical health stress, or ration imbalance.`
      );
    } else if (milkDropped) {
      possibleFactors.push(
        `[${ctx.farmName}] Milk yield declined (${ctx.milkChangePercent}%): could relate to recent illnesses, ration/forage quality changes, heat stress, or late-lactation/pregnancy transitions.`
      );
    }

    if (ctx.recentHealthIssues.length > 0 && (milkDropped || ctx.decliningAnimals.length > 0)) {
      possibleFactors.push(
        `[${ctx.farmName}] Recorded medical conditions (${ctx.recentHealthIssues
          .map((h) => h.condition)
          .slice(0, 3)
          .join(', ')}) may be suppressing appetite and milk synthesis in affected cows.`
      );
    } else if (ctx.decliningAnimals.length > 0 && ctx.recentHealthIssues.length === 0) {
      possibleFactors.push(
        `[${ctx.farmName}] No health records were logged in the last 14 days for the declining animals — unrecorded subclinical mastitis or digestive upset is a possible explanation.`
      );
    }

    if (ctx.feedKgLast10Days > 0 && ctx.feedKgPrev10Days > 0 && ctx.feedCostLast10Days > ctx.feedCostPrev10Days && ctx.feedKgLast10Days <= ctx.feedKgPrev10Days) {
      possibleFactors.push(
        `[${ctx.farmName}] Feed quantity did not increase (${ctx.feedKgPrev10Days} kg -> ${ctx.feedKgLast10Days} kg) while cost rose — suggesting higher per-kg fodder/concentrate pricing rather than higher intake.`
      );
    }

    // Prioritized Actions with reasoning
    if (ctx.recentHealthIssues.length > 0 || ctx.decliningAnimals.length > 0) {
      const targetTags = [
        ...new Set([
          ...ctx.decliningAnimals.map((a) => a.tagNumber),
          ...ctx.recentHealthIssues.map((h) => h.tagNumber),
        ]),
      ].slice(0, 4);

      prioritizedActions.push({
        priority: 'HIGH',
        action: `Inspect declining/affected cattle (${targetTags.join(', ')}) for mastitis, fever, and feed intake at ${ctx.farmName}.`,
        why: 'Early veterinary intervention prevents prolonged yield loss and secondary herd spread.',
      });
    }

    if (ctx.overdueVaccinations.length > 0) {
      prioritizedActions.push({
        priority: 'HIGH',
        action: `Clear ${ctx.overdueVaccinations.length} overdue vaccination(s) at ${ctx.farmName}.`,
        why: 'Overdue immunization elevates herd disease risk and undermines yield stability.',
      });
    }

    if (feedRose || ctx.feedCategoryExpensesLast30 > 0) {
      prioritizedActions.push({
        priority: 'MEDIUM',
        action: `Audit feed ration cost per liter of milk at ${ctx.farmName} and compare concentrate vs green/dry fodder ratios.`,
        why: 'Targeting concentrate allocation to peak-lactation cows avoids over-spending on low-yield animals.',
      });
    }

    if (ctx.recentMonitoringPhotos === 0) {
      prioritizedActions.push({
        priority: 'LOW',
        action: `Upload recent hygiene and feed-storage monitoring photos for ${ctx.farmName}.`,
        why: 'Photo evidence helps verify barn cleanliness and feed storage quality remotely.',
      });
    }

    followUpChecks.push(
      `Check morning vs. evening milk logs and feed-storage photos for ${ctx.farmName} over the next 3 days.`
    );
  }

  // Multi-farm comparison insight when multiple farms are analyzed
  if (contexts.length > 1) {
    const sortedByMilk = [...contexts].sort((a, b) => b.milkLast10DaysLiters - a.milkLast10DaysLiters);
    const highestExp = [...contexts].sort((a, b) => b.expensesLast30Days - a.expensesLast30Days)[0];
    confirmedFindings.push(
      `Multi-Farm Comparison: Highest 10-day milk output is "${sortedByMilk[0].farmName}" (${sortedByMilk[0].milkLast10DaysLiters}L); highest 30-day expenses are at "${highestExp.farmName}" (₹${highestExp.expensesLast30Days}).`
    );
  }

  if (prioritizedActions.length === 0) {
    prioritizedActions.push({
      priority: 'LOW',
      action: 'Continue daily milk, feed, and vaccination logging to maintain baseline visibility.',
      why: 'Consistent logs allow early anomaly detection.',
    });
  }

  const qLower = userQuery.toLowerCase();
  const focusIntro = qLower.includes('compar')
    ? 'Multi-Farm Performance & Record Comparison'
    : intent === 'explainMilkDecline' || (qLower.includes('milk') && qLower.includes('feed'))
    ? 'Milk & Feed Diagnostic Analysis'
    : 'Farm Data-Grounded Decision Support';

  const evidenceSummaryText = [
    `### ${focusIntro}`,
    '',
    '**Confirmed Findings (From Actual Farm Records):**',
    ...confirmedFindings.map((f) => `- ${f}`),
    '',
    ...(possibleFactors.length > 0
      ? [
          '**Possible Contributing Factors (Hypotheses to Verify):**',
          ...possibleFactors.map((p) => `- ${p}`),
          '',
        ]
      : []),
    '**Prioritized Recommended Actions:**',
    ...prioritizedActions.map((a) => `- [${a.priority}] ${a.action} (Why: ${a.why})`),
    '',
    '**Suggested Follow-Up Checks:**',
    ...Array.from(new Set(followUpChecks)).map((c) => `- ${c}`),
  ].join('\n');

  return {
    confirmedFindings,
    possibleFactors,
    prioritizedActions,
    followUpChecks: Array.from(new Set(followUpChecks)),
    evidenceSummaryText,
  };
};
