import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  phone: z.string().optional(),
  role: z.enum(['FARMER', 'ADMIN']).optional(),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const farmSchema = z.object({
  name: z.string().min(2, 'Farm name is required'),
  location: z.string().min(2, 'Location is required'),
  district: z.string().min(2, 'District is required'),
  state: z.string().min(2, 'State is required'),
  pincode: z.string().min(5, 'Valid pincode required'),
  totalArea: z.number().positive('Total area must be a positive number'),
});

export const animalSchema = z.object({
  farmId: z.number().int().positive(),
  tagNumber: z.string().min(1, 'Tag number is required'),
  name: z.string().min(1, 'Animal name is required'),
  species: z.enum(['COW', 'BUFFALO']),
  breed: z.string().min(1, 'Breed is required'),
  gender: z.enum(['MALE', 'FEMALE']),
  dateOfBirth: z.string(),
  weight: z.number().positive('Weight must be positive'),
  color: z.string().min(1, 'Color is required'),
  purchaseDate: z.string(),
  purchasePrice: z.number().nonnegative('Purchase price cannot be negative'),
  status: z.enum(['ACTIVE', 'SOLD', 'DECEASED', 'TRANSFERRED']).optional(),
});

export const healthSchema = z.object({
  animalId: z.number().int().positive(),
  recordDate: z.string(),
  condition: z.string().min(1, 'Condition is required'),
  symptoms: z.string().min(1, 'Symptoms are required'),
  diagnosis: z.string().min(1, 'Diagnosis is required'),
  treatment: z.string().min(1, 'Treatment is required'),
  medicine: z.string().min(1, 'Medicine is required'),
  veterinarian: z.string().min(1, 'Veterinarian is required'),
  notes: z.string().optional(),
});

export const vaccinationSchema = z.object({
  animalId: z.number().int().positive(),
  vaccineName: z.string().min(1, 'Vaccine name is required'),
  vaccinationDate: z.string(),
  nextDueDate: z.string(),
  veterinarian: z.string().min(1, 'Veterinarian is required'),
  notes: z.string().optional(),
});

export const feedSchema = z.object({
  animalId: z.number().int().positive(),
  feedDate: z.string(),
  feedType: z.enum(['GREEN_FODDER', 'DRY_FODDER', 'CONCENTRATE', 'MINERAL_MIX', 'SILAGE', 'OTHER']),
  quantityKg: z.number().positive('Quantity must be positive'),
  cost: z.number().nonnegative('Cost cannot be negative'),
  notes: z.string().optional(),
});

export const milkSchema = z.object({
  animalId: z.number().int().positive(),
  productionDate: z.string(),
  morningLiters: z.number().nonnegative('Morning liters cannot be negative'),
  eveningLiters: z.number().nonnegative('Evening liters cannot be negative'),
  quality: z.string().optional(),
  notes: z.string().optional(),
});

export const breedingSchema = z.object({
  animalId: z.number().int().positive(),
  breedingDate: z.string(),
  method: z.enum(['NATURAL', 'ARTIFICIAL_INSEMINATION']),
  bullBreed: z.string().min(1, 'Bull breed is required'),
  pregnancyStatus: z.enum(['NOT_PREGNANT', 'PENDING', 'CONFIRMED', 'DELIVERED']).optional(),
  expectedDeliveryDate: z.string().optional().nullable(),
  actualDeliveryDate: z.string().optional().nullable(),
  offspringCount: z.number().int().nonnegative().optional(),
  notes: z.string().optional(),
});

export const expenseSchema = z.object({
  farmId: z.number().int().positive(),
  expenseDate: z.string(),
  category: z.enum(['FEED', 'MEDICINE', 'VACCINATION', 'LABOUR', 'ELECTRICITY', 'WATER', 'EQUIPMENT', 'VETERINARY', 'TRANSPORT', 'OTHER']),
  description: z.string().min(1, 'Description is required'),
  amount: z.number().positive('Expense amount must be positive'),
});

export const saleSchema = z.object({
  animalId: z.number().int().positive(),
  saleDate: z.string(),
  buyerName: z.string().min(1, 'Buyer name is required'),
  salePrice: z.number().positive('Sale price must be positive'),
  reason: z.string().optional(),
  notes: z.string().optional(),
});
