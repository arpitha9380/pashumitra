import { prisma } from '../../utils/prisma.js';

export interface AnomalyResult {
  animalId: number;
  tagNumber: string;
  name: string;
  type: 'MILK' | 'FEED';
  expectedValue: number;
  actualValue: number;
  deviationPercent: number;
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
  confidence: number;
  contributingFactors: string[];
}

export const detectAnomalies = async (farmId: number): Promise<AnomalyResult[]> => {
  const animals = await prisma.animal.findMany({
    where: { farmId, status: 'ACTIVE' },
    include: {
      milkRecords: { orderBy: { productionDate: 'desc' }, take: 14 },
      feedRecords: { orderBy: { feedDate: 'desc' }, take: 14 },
      healthRecords: { orderBy: { recordDate: 'desc' }, take: 5 },
    }
  });

  const anomalies: AnomalyResult[] = [];

  for (const animal of animals) {
    // Check Milk Anomalies
    if (animal.milkRecords.length >= 7 && animal.gender === 'FEMALE') {
      const actualValue = animal.milkRecords[0].totalLiters;
      const expectedValue = animal.milkRecords.slice(1, 7).reduce((acc, c) => acc + c.totalLiters, 0) / 6;
      
      if (expectedValue > 0) {
        const deviationPercent = ((actualValue - expectedValue) / expectedValue) * 100;
        
        if (deviationPercent <= -15) { // 15% drop is anomalous
          const factors = [];
          if (animal.healthRecords.length > 0) factors.push('Recent health issue');
          if (animal.feedRecords.length > 0 && animal.feedRecords[0].quantityKg < animal.feedRecords.slice(1,4).reduce((a,b)=>a+b.quantityKg,0)/3) {
            factors.push('Reduced feed intake');
          }
          factors.push('Sudden production decline');
          
          anomalies.push({
            animalId: animal.id,
            tagNumber: animal.tagNumber,
            name: animal.name,
            type: 'MILK',
            expectedValue: parseFloat(expectedValue.toFixed(2)),
            actualValue,
            deviationPercent: parseFloat(deviationPercent.toFixed(1)),
            severity: deviationPercent <= -30 ? 'HIGH' : 'MEDIUM',
            confidence: animal.milkRecords.length >= 14 ? 90 : 70,
            contributingFactors: factors
          });
        }
      }
    }

    // Check Feed Anomalies
    if (animal.feedRecords.length >= 7) {
      const actualValue = animal.feedRecords[0].quantityKg;
      const expectedValue = animal.feedRecords.slice(1, 7).reduce((acc, c) => acc + c.quantityKg, 0) / 6;
      
      if (expectedValue > 0) {
        const deviationPercent = ((actualValue - expectedValue) / expectedValue) * 100;
        
        if (deviationPercent <= -20) { 
          anomalies.push({
            animalId: animal.id,
            tagNumber: animal.tagNumber,
            name: animal.name,
            type: 'FEED',
            expectedValue: parseFloat(expectedValue.toFixed(2)),
            actualValue,
            deviationPercent: parseFloat(deviationPercent.toFixed(1)),
            severity: deviationPercent <= -40 ? 'HIGH' : 'MEDIUM',
            confidence: animal.feedRecords.length >= 14 ? 90 : 70,
            contributingFactors: ['Reduced feed intake recorded', 'Requires attention']
          });
        }
      }
    }
  }

  return anomalies;
};
