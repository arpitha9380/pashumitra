export const calculateConfidence = (dataPoints: number, requiredPoints: number): number => {
  if (dataPoints >= requiredPoints) return 95;
  if (dataPoints === 0) return 0;
  return Math.min(95, Math.round((dataPoints / requiredPoints) * 100));
};

export const getConfidenceLabel = (score: number): 'High' | 'Medium' | 'Low' => {
  if (score >= 80) return 'High';
  if (score >= 50) return 'Medium';
  return 'Low';
};
