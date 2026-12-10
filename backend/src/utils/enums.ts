export type Role =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'FARM_OWNER'
  | 'MULTI_FARM_MANAGER'
  | 'FARMER'
  | 'FARM_MANAGER'
  | 'SUPERVISOR';

export const Role = {
  SUPER_ADMIN: 'SUPER_ADMIN' as const,
  ADMIN: 'ADMIN' as const,
  FARM_OWNER: 'FARM_OWNER' as const,
  MULTI_FARM_MANAGER: 'MULTI_FARM_MANAGER' as const,
  FARMER: 'FARMER' as const,
  FARM_MANAGER: 'FARM_MANAGER' as const,
  SUPERVISOR: 'SUPERVISOR' as const,
};

export type WorkforcePosition =
  | 'MILKING'
  | 'ANIMAL_CARE'
  | 'FEEDING'
  | 'HYGIENE'
  | 'VET_ASSISTANT'
  | 'MAINTENANCE'
  | 'SUPERVISOR_STAFF'
  | 'OTHER';

export const WorkforcePosition = {
  MILKING: 'MILKING' as const,
  ANIMAL_CARE: 'ANIMAL_CARE' as const,
  FEEDING: 'FEEDING' as const,
  HYGIENE: 'HYGIENE' as const,
  VET_ASSISTANT: 'VET_ASSISTANT' as const,
  MAINTENANCE: 'MAINTENANCE' as const,
  SUPERVISOR_STAFF: 'SUPERVISOR_STAFF' as const,
  OTHER: 'OTHER' as const,
};

export type WorkforceStatus = 'ACTIVE' | 'INACTIVE' | 'ON_LEAVE';
export const WorkforceStatus = {
  ACTIVE: 'ACTIVE' as const,
  INACTIVE: 'INACTIVE' as const,
  ON_LEAVE: 'ON_LEAVE' as const,
};

export type MonitoringCategory =
  | 'HYGIENE'
  | 'CLEANING'
  | 'MAINTENANCE'
  | 'ANIMAL_AREA'
  | 'FEED_STORAGE'
  | 'WATER_FACILITY';

export const MonitoringCategory = {
  HYGIENE: 'HYGIENE' as const,
  CLEANING: 'CLEANING' as const,
  MAINTENANCE: 'MAINTENANCE' as const,
  ANIMAL_AREA: 'ANIMAL_AREA' as const,
  FEED_STORAGE: 'FEED_STORAGE' as const,
  WATER_FACILITY: 'WATER_FACILITY' as const,
};

export type Species = 'COW' | 'BUFFALO';
export const Species = {
  COW: 'COW' as const,
  BUFFALO: 'BUFFALO' as const,
};

export type Gender = 'MALE' | 'FEMALE';
export const Gender = {
  MALE: 'MALE' as const,
  FEMALE: 'FEMALE' as const,
};

export type AnimalStatus = 'ACTIVE' | 'SOLD' | 'DECEASED' | 'TRANSFERRED';
export const AnimalStatus = {
  ACTIVE: 'ACTIVE' as const,
  SOLD: 'SOLD' as const,
  DECEASED: 'DECEASED' as const,
  TRANSFERRED: 'TRANSFERRED' as const,
};

export type FeedType = 'GREEN_FODDER' | 'DRY_FODDER' | 'CONCENTRATE' | 'MINERAL_MIX' | 'SILAGE' | 'OTHER';
export const FeedType = {
  GREEN_FODDER: 'GREEN_FODDER' as const,
  DRY_FODDER: 'DRY_FODDER' as const,
  CONCENTRATE: 'CONCENTRATE' as const,
  MINERAL_MIX: 'MINERAL_MIX' as const,
  SILAGE: 'SILAGE' as const,
  OTHER: 'OTHER' as const,
};

export type BreedingMethod = 'NATURAL' | 'ARTIFICIAL_INSEMINATION';
export const BreedingMethod = {
  NATURAL: 'NATURAL' as const,
  ARTIFICIAL_INSEMINATION: 'ARTIFICIAL_INSEMINATION' as const,
};

export type PregnancyStatus = 'NOT_PREGNANT' | 'PENDING' | 'CONFIRMED' | 'DELIVERED';
export const PregnancyStatus = {
  NOT_PREGNANT: 'NOT_PREGNANT' as const,
  PENDING: 'PENDING' as const,
  CONFIRMED: 'CONFIRMED' as const,
  DELIVERED: 'DELIVERED' as const,
};

export type ExpenseCategory = 'FEED' | 'MEDICINE' | 'VACCINATION' | 'LABOUR' | 'ELECTRICITY' | 'WATER' | 'EQUIPMENT' | 'VETERINARY' | 'TRANSPORT' | 'OTHER';
export const ExpenseCategory = {
  FEED: 'FEED' as const,
  MEDICINE: 'MEDICINE' as const,
  VACCINATION: 'VACCINATION' as const,
  LABOUR: 'LABOUR' as const,
  ELECTRICITY: 'ELECTRICITY' as const,
  WATER: 'WATER' as const,
  EQUIPMENT: 'EQUIPMENT' as const,
  VETERINARY: 'VETERINARY' as const,
  TRANSPORT: 'TRANSPORT' as const,
  OTHER: 'OTHER' as const,
};

export type NotificationType = 'VACCINATION_OVERDUE' | 'VACCINATION_DUE_SOON' | 'EXPECTED_DELIVERY_APPROACHING' | 'LOW_MILK_PRODUCTION' | 'HIGH_HEALTH_RISK' | 'FEED_CONSUMPTION_ANOMALY' | 'SYSTEM';
export const NotificationType = {
  VACCINATION_OVERDUE: 'VACCINATION_OVERDUE' as const,
  VACCINATION_DUE_SOON: 'VACCINATION_DUE_SOON' as const,
  EXPECTED_DELIVERY_APPROACHING: 'EXPECTED_DELIVERY_APPROACHING' as const,
  LOW_MILK_PRODUCTION: 'LOW_MILK_PRODUCTION' as const,
  HIGH_HEALTH_RISK: 'HIGH_HEALTH_RISK' as const,
  FEED_CONSUMPTION_ANOMALY: 'FEED_CONSUMPTION_ANOMALY' as const,
  SYSTEM: 'SYSTEM' as const,
};

export type Severity = 'INFO' | 'WARNING' | 'HIGH';
export const Severity = {
  INFO: 'INFO' as const,
  WARNING: 'WARNING' as const,
  HIGH: 'HIGH' as const,
};
