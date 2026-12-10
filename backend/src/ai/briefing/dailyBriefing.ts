import { prisma } from '../../utils/prisma.js';
import { DEFAULT_MILK_PRICE_PER_LITER } from '../../utils/constants.js';

export const generateDailyBriefing = async (farmId: number) => {
  const farm = await prisma.farm.findUnique({
    where: { id: farmId },
    include: {
      animals: {
        include: {
          milkRecords: { orderBy: { productionDate: 'desc' }, take: 1 },
          vaccinations: { where: { nextDueDate: { lt: new Date() } } },
          healthRecords: { orderBy: { recordDate: 'desc' }, take: 1 }
        }
      }
    }
  });

  if (!farm) return null;

  const totalAnimals = farm.animals.filter(a => a.status === 'ACTIVE').length;
  
  let expectedMilk = 0;
  let healthIssues = 0;
  let overdueVaccines = 0;

  for (const animal of farm.animals) {
    if (animal.status !== 'ACTIVE') continue;
    
    if (animal.gender === 'FEMALE') {
       expectedMilk += animal.species === 'COW' ? 14 : 11; // Basic assumption for expected milk
    }
    
    overdueVaccines += animal.vaccinations.length;

    if (animal.healthRecords.length > 0) {
      const rec = animal.healthRecords[0];
      const daysAgo = (new Date().getTime() - new Date(rec.recordDate).getTime()) / (1000 * 3600 * 24);
      if (daysAgo <= 7) healthIssues++;
    }
  }

  // Generate Natural Language Briefing Struct
  const greeting = "Good Morning!";
  const overview = `${totalAnimals} active animals currently on farm ${farm.name}. Expected daily milk production is ~${Math.round(expectedMilk)} L.`;
  
  const alerts = [];
  if (healthIssues > 0) {
     alerts.push(`${healthIssues} animal(s) require health attention.`);
  }
  if (overdueVaccines > 0) {
     alerts.push(`${overdueVaccines} vaccination(s) are due.`);
  }
  if (alerts.length === 0) {
     alerts.push("No critical priority alerts today.");
  }

  const estimatedRevenue = expectedMilk * (farm.milkPricePerLiter || DEFAULT_MILK_PRICE_PER_LITER);

  const content = {
    greeting,
    overview,
    alerts,
    financial: `Estimated daily revenue: ₹${Math.round(estimatedRevenue).toLocaleString()}`,
    timestamp: new Date().toISOString()
  };

  // Save to DB
  const briefing = await prisma.aIBriefing.create({
    data: {
      farmId,
      content: JSON.stringify(content)
    }
  });

  return {
     id: briefing.id,
     date: briefing.date,
     ...content
  };
};
