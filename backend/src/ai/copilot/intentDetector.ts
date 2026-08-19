export const detectIntent = (userQuery: string): string => {
  const query = userQuery.toLowerCase();
  
  if (query.includes('health') || query.includes('sick') || query.includes('disease') || query.includes('attention')) {
    return 'getHealthRisks';
  }
  
  if (query.includes('milk') || query.includes('production') || query.includes('produce')) {
    if (query.includes('predict') || query.includes('forecast') || query.includes('next')) {
       return 'getMilkForecast';
    }
    if (query.includes('why') || query.includes('reason')) {
       return 'explainMilkDecline';
    }
    if (query.includes('low') || query.includes('below') || query.includes('decline') || query.includes('drop') || query.includes('less') || query.includes('decrease') || query.includes('lower')) {
       return 'getLowMilkProduction';
    }
    return 'getMilkProductionSummary';
  }
  
  if (query.includes('expense') || query.includes('cost') || query.includes('profit') || query.includes('revenue')) {
    return 'getFinancialSummary';
  }
  
  if (query.includes('vaccin') || query.includes('overdue')) {
    return 'getVaccinationsDue';
  }
  
  if (query.includes('breed') || query.includes('pregnan') || query.includes('delivery')) {
    return 'getBreedingSchedule';
  }
  
  if (query.includes('feed') || query.includes('eat') || query.includes('ration')) {
    return 'getFeedConsumption';
  }
  
  if (query.includes('recommendation') || query.includes('alert')) {
    return 'getRecommendations';
  }

  if (query.includes('summary') || query.includes('overview') || query.includes('today')) {
    return 'getFarmSummary';
  }

  return 'unknown';
};
