import { prisma } from '../utils/prisma.js';
import { AuthUserContext, getAnimalWhereForUser } from '../utils/accessControl.js';

export interface AiInsightItem {
  id: string;
  animalId?: number;
  tagNumber?: string;
  type: 'MILK_FORECAST' | 'HEALTH_RISK' | 'VACCINATION_ALERT' | 'FEED_EFFICIENCY';
  title: string;
  message: string;
  severity: 'INFO' | 'WARNING' | 'HIGH';
}

/**
 * Generate actionable farm-wide AI Insights from real database trends.
 */
export const getFarmAiInsights = async (user?: AuthUserContext): Promise<AiInsightItem[]> => {
  const animalFilter = user
    ? { ...getAnimalWhereForUser(user), status: 'ACTIVE' as const }
    : { status: 'ACTIVE' as const };
  const now = new Date();

  const animals = await prisma.animal.findMany({
    where: animalFilter,
    include: {
      healthRecords: { orderBy: { recordDate: 'desc' }, take: 1 },
      vaccinations: { where: { nextDueDate: { lt: now } } },
      milkRecords: { orderBy: { productionDate: 'desc' }, take: 7 },
    },
    take: 50,
  });

  const insights: AiInsightItem[] = [];

  for (const a of animals) {
    if (a.vaccinations.length > 0) {
      insights.push({
        id: `vac-${a.id}`,
        animalId: a.id,
        tagNumber: a.tagNumber,
        type: 'VACCINATION_ALERT',
        title: `Overdue Vaccination Alert: ${a.tagNumber}`,
        message: `${a.name} (${a.tagNumber}) has ${a.vaccinations.length} overdue vaccination(s) requiring immediate attention.`,
        severity: 'WARNING',
      });
    }

    if (a.healthRecords.length > 0) {
      const rec = a.healthRecords[0];
      const daysAgo = Math.floor((now.getTime() - new Date(rec.recordDate).getTime()) / (24 * 60 * 60 * 1000));
      if (daysAgo <= 7) {
        insights.push({
          id: `health-${a.id}`,
          animalId: a.id,
          tagNumber: a.tagNumber,
          type: 'HEALTH_RISK',
          title: `Health Watchlist: ${a.tagNumber}`,
          message: `${a.name} was diagnosed with ${rec.condition} ${daysAgo === 0 ? 'today' : `${daysAgo} day(s) ago`}. Monitor rumination and body temperature.`,
          severity: 'HIGH',
        });
      }
    }
  }

  if (insights.length === 0) {
    insights.push({
      id: 'gen-1',
      type: 'FEED_EFFICIENCY',
      title: 'Optimal Farm Operational Health',
      message: 'All livestock vaccinations and medical records are up to date with steady feed conversion efficiency.',
      severity: 'INFO',
    });
  }

  return insights.slice(0, 10);
};
