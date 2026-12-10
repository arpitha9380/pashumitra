export type Role =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'FARM_OWNER'
  | 'MULTI_FARM_MANAGER'
  | 'FARMER'
  | 'FARM_MANAGER'
  | 'SUPERVISOR';

export type Species = 'COW' | 'BUFFALO';
export type Gender = 'MALE' | 'FEMALE';
export type AnimalStatus = 'ACTIVE' | 'SOLD' | 'DECEASED' | 'TRANSFERRED';
export type FeedType = 'GREEN_FODDER' | 'DRY_FODDER' | 'CONCENTRATE' | 'MINERAL_MIX' | 'SILAGE' | 'OTHER';
export type BreedingMethod = 'NATURAL' | 'ARTIFICIAL_INSEMINATION';
export type PregnancyStatus = 'NOT_PREGNANT' | 'PENDING' | 'CONFIRMED' | 'DELIVERED';
export type ExpenseCategory = 'FEED' | 'MEDICINE' | 'VACCINATION' | 'LABOUR' | 'ELECTRICITY' | 'WATER' | 'EQUIPMENT' | 'VETERINARY' | 'TRANSPORT' | 'OTHER';

export type WorkforcePosition =
  | 'MILKING'
  | 'ANIMAL_CARE'
  | 'FEEDING'
  | 'HYGIENE'
  | 'VET_ASSISTANT'
  | 'MAINTENANCE'
  | 'SUPERVISOR_STAFF'
  | 'OTHER';

export type WorkforceStatus = 'ACTIVE' | 'INACTIVE' | 'ON_LEAVE';

export type MonitoringCategory =
  | 'HYGIENE'
  | 'CLEANING'
  | 'MAINTENANCE'
  | 'ANIMAL_AREA'
  | 'FEED_STORAGE'
  | 'WATER_FACILITY';

export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string;
  role: Role;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface FarmAssignment {
  id: number;
  userId: number;
  farmId: number;
  role: 'OWNER' | 'MULTI_FARM_MANAGER' | 'FARM_MANAGER' | 'SUPERVISOR';
  canEditRecords: boolean;
  canManageStaff: boolean;
  assignedAt: string;
  user?: Pick<User, 'id' | 'name' | 'email' | 'role' | 'isActive'>;
  farm?: Pick<Farm, 'id' | 'name' | 'district'>;
}

export interface Farm {
  id: number;
  userId: number;
  name: string;
  location: string;
  district: string;
  state: string;
  pincode: string;
  totalArea: number;
  milkPricePerLiter?: number;
  createdAt?: string;
  updatedAt?: string;
  user?: Pick<User, 'id' | 'name' | 'email'>;
  assignments?: FarmAssignment[];
  _count?: {
    animals: number;
    expenses: number;
    workforce?: number;
    monitoringPhotos?: number;
  };
}

export interface WorkforceMember {
  id: number;
  farmId: number;
  staffCode: string;
  name: string;
  phone: string;
  email?: string | null;
  position: WorkforcePosition;
  responsibilities: string;
  joiningDate: string;
  status: WorkforceStatus;
  notes?: string | null;
  createdAt?: string;
  updatedAt?: string;
  farm?: Pick<Farm, 'id' | 'name' | 'district'>;
}

export interface WorkforceSummary {
  totalWorkers: number;
  activeWorkers: number;
  inactiveWorkers: number;
  onLeaveWorkers: number;
  perFarmCounts: Array<{ farmId: number; farmName: string; total: number; active: number }>;
  positionCounts: Record<string, number>;
}

export interface FarmMonitoringPhoto {
  id: number;
  farmId: number;
  uploadedById: number;
  category: MonitoringCategory;
  title: string;
  notes?: string | null;
  imageUrl: string;
  latitude?: number | null;
  longitude?: number | null;
  accuracyMeters?: number | null;
  locationLabel?: string | null;
  capturedAt: string;
  createdAt?: string;
  farm?: Pick<Farm, 'id' | 'name' | 'district' | 'state'>;
  uploadedBy?: Pick<User, 'id' | 'name' | 'role' | 'email'>;
}

export interface Animal {
  id: number;
  farmId: number;
  tagNumber: string;
  name: string;
  species: Species;
  breed: string;
  gender: Gender;
  dateOfBirth: string;
  weight: number;
  color: string;
  purchaseDate: string;
  purchasePrice: number;
  status: AnimalStatus;
  createdAt?: string;
  updatedAt?: string;
  farm?: Farm;
  _count?: {
    milkRecords: number;
    healthRecords: number;
    vaccinations: number;
  };
  healthRecords?: HealthRecord[];
  vaccinations?: Vaccination[];
  feedRecords?: FeedRecord[];
  milkRecords?: MilkProduction[];
  breeding?: BreedingRecord[];
  sales?: AnimalSale[];
}

export interface HealthRecord {
  id: number;
  animalId: number;
  recordDate: string;
  condition: string;
  symptoms: string;
  diagnosis: string;
  treatment: string;
  medicine: string;
  veterinarian: string;
  notes?: string;
  createdAt?: string;
  animal?: Partial<Animal>;
}

export interface Vaccination {
  id: number;
  animalId: number;
  vaccineName: string;
  vaccinationDate: string;
  nextDueDate: string;
  veterinarian: string;
  notes?: string;
  createdAt?: string;
  animal?: Partial<Animal>;
}

export interface FeedRecord {
  id: number;
  animalId: number;
  feedDate: string;
  feedType: FeedType;
  quantityKg: number;
  cost: number;
  notes?: string;
  createdAt?: string;
  animal?: Partial<Animal>;
}

export interface MilkProduction {
  id: number;
  animalId: number;
  productionDate: string;
  morningLiters: number;
  eveningLiters: number;
  totalLiters: number;
  quality: string;
  notes?: string;
  createdAt?: string;
  animal?: Partial<Animal>;
}

export interface BreedingRecord {
  id: number;
  animalId: number;
  breedingDate: string;
  method: BreedingMethod;
  bullBreed: string;
  pregnancyStatus: PregnancyStatus;
  expectedDeliveryDate?: string;
  actualDeliveryDate?: string;
  offspringCount: number;
  notes?: string;
  createdAt?: string;
  animal?: Partial<Animal>;
}

export interface Expense {
  id: number;
  farmId: number;
  expenseDate: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  createdAt?: string;
  farm?: Partial<Farm>;
}

export interface AnimalSale {
  id: number;
  animalId: number;
  saleDate: string;
  buyerName: string;
  salePrice: number;
  reason?: string;
  notes?: string;
  createdAt?: string;
  animal?: Partial<Animal>;
}

export interface DashboardSummary {
  totalFarms: number;
  totalAnimals: number;
  activeAnimals: number;
  cowsCount: number;
  buffaloesCount: number;
  pregnantAnimals: number;
  milkTodayLiters: number;
  milkThisMonthLiters: number;
  averageMilkPerAnimal: number;
  estimatedProfitMonth: number;
  monthlyRevenue?: number;
  monthlyFeedCost: number;
  monthlyExpenses: number;
  vaccinationsDueSoon: number;
  vaccinationsOverdue: number;
  healthRiskCount?: number;
  recentHealthIssues: HealthRecord[];
  activeWorkforceCount?: number;
  monitoringPhotosCount?: number;
}

export interface FarmComparisonItem {
  farmId: number;
  farmName: string;
  district: string;
  state: string;
  activeAnimals: number;
  milk30DaysLiters: number;
  avgDailyMilkPerAnimal: number;
  feedCost30Days: number;
  totalExpenses30Days: number;
  revenue30Days: number;
  estimatedProfit30Days: number;
  activeStaff: number;
  overdueVaccines: number;
  recentHealthIssues: number;
  totalPhotos: number;
}
