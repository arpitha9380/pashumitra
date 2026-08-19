export type Role = 'FARMER' | 'ADMIN';
export type Species = 'COW' | 'BUFFALO';
export type Gender = 'MALE' | 'FEMALE';
export type AnimalStatus = 'ACTIVE' | 'SOLD' | 'DECEASED' | 'TRANSFERRED';
export type FeedType = 'GREEN_FODDER' | 'DRY_FODDER' | 'CONCENTRATE' | 'MINERAL_MIX' | 'SILAGE' | 'OTHER';
export type BreedingMethod = 'NATURAL' | 'ARTIFICIAL_INSEMINATION';
export type PregnancyStatus = 'NOT_PREGNANT' | 'PENDING' | 'CONFIRMED' | 'DELIVERED';
export type ExpenseCategory = 'FEED' | 'MEDICINE' | 'VACCINATION' | 'LABOUR' | 'ELECTRICITY' | 'WATER' | 'EQUIPMENT' | 'VETERINARY' | 'TRANSPORT' | 'OTHER';

export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string;
  role: Role;
  createdAt?: string;
  updatedAt?: string;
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
  createdAt?: string;
  updatedAt?: string;
  _count?: {
    animals: number;
    expenses: number;
  };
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
  avgMilkPerAnimal?: number;
  estimatedProfit?: number;
  monthlyFeedCost: number;
  monthlyExpenses: number;
  vaccinationsDueSoon: number;
  vaccinationsOverdue: number;
  recentHealthIssues: HealthRecord[];
}
