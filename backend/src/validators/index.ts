import { z } from 'zod';

const dateStringSchema = z.string().refine((val) => !isNaN(Date.parse(val)), {
  message: 'Invalid date format. Expected valid ISO date string.',
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters'),
  email: z.string().trim().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  phone: z.string().trim().optional().nullable(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const farmSchema = z.object({
  name: z.string().trim().min(2, 'Farm name is required'),
  location: z.string().trim().min(2, 'Location is required'),
  district: z.string().trim().min(2, 'District is required'),
  state: z.string().trim().min(2, 'State is required'),
  pincode: z.string().trim().min(5, 'Valid pincode required'),
  totalArea: z.number().positive('Total area must be a positive number'),
  milkPricePerLiter: z.number().positive('Milk selling price must be positive').optional(),
});

export const animalSchema = z.object({
  farmId: z.number().int().positive('Farm ID must be a positive integer'),
  tagNumber: z.string().trim().min(1, 'Tag number is required'),
  name: z.string().trim().min(1, 'Animal name is required'),
  species: z.enum(['COW', 'BUFFALO']),
  breed: z.string().trim().min(1, 'Breed is required'),
  gender: z.enum(['MALE', 'FEMALE']),
  dateOfBirth: dateStringSchema,
  weight: z.number().positive('Weight must be positive'),
  color: z.string().trim().min(1, 'Color is required'),
  purchaseDate: dateStringSchema,
  purchasePrice: z.number().nonnegative('Purchase price cannot be negative'),
  status: z.enum(['ACTIVE', 'SOLD', 'DECEASED', 'TRANSFERRED']).optional(),
});

export const healthSchema = z.object({
  animalId: z.number().int().positive('Animal ID must be a positive integer'),
  recordDate: dateStringSchema,
  condition: z.string().trim().min(1, 'Condition is required'),
  symptoms: z.string().trim().min(1, 'Symptoms are required'),
  diagnosis: z.string().trim().min(1, 'Diagnosis is required'),
  treatment: z.string().trim().min(1, 'Treatment is required'),
  medicine: z.string().trim().min(1, 'Medicine is required'),
  veterinarian: z.string().trim().min(1, 'Veterinarian is required'),
  notes: z.string().trim().optional().nullable(),
});

export const vaccinationSchema = z.object({
  animalId: z.number().int().positive('Animal ID must be a positive integer'),
  vaccineName: z.string().trim().min(1, 'Vaccine name is required'),
  vaccinationDate: dateStringSchema,
  nextDueDate: dateStringSchema,
  veterinarian: z.string().trim().min(1, 'Veterinarian is required'),
  notes: z.string().trim().optional().nullable(),
});

export const feedSchema = z.object({
  animalId: z.number().int().positive('Animal ID must be a positive integer'),
  feedDate: dateStringSchema,
  feedType: z.enum(['GREEN_FODDER', 'DRY_FODDER', 'CONCENTRATE', 'MINERAL_MIX', 'SILAGE', 'OTHER']),
  quantityKg: z.number().positive('Quantity (Kg) must be positive'),
  cost: z.number().nonnegative('Cost cannot be negative'),
  notes: z.string().trim().optional().nullable(),
});

export const milkSchema = z.object({
  animalId: z.number().int().positive('Animal ID must be a positive integer'),
  productionDate: dateStringSchema,
  morningLiters: z.number().nonnegative('Morning liters cannot be negative'),
  eveningLiters: z.number().nonnegative('Evening liters cannot be negative'),
  quality: z.string().trim().optional().nullable(),
  notes: z.string().trim().optional().nullable(),
});

export const breedingSchema = z.object({
  animalId: z.number().int().positive('Animal ID must be a positive integer'),
  breedingDate: dateStringSchema,
  method: z.enum(['NATURAL', 'ARTIFICIAL_INSEMINATION']),
  bullBreed: z.string().trim().min(1, 'Bull breed is required'),
  pregnancyStatus: z.enum(['NOT_PREGNANT', 'PENDING', 'CONFIRMED', 'DELIVERED']).optional(),
  expectedDeliveryDate: dateStringSchema.optional().nullable(),
  actualDeliveryDate: dateStringSchema.optional().nullable(),
  offspringCount: z.number().int().nonnegative('Offspring count cannot be negative').optional(),
  notes: z.string().trim().optional().nullable(),
});

export const expenseSchema = z.object({
  farmId: z.number().int().positive('Farm ID must be a positive integer'),
  expenseDate: dateStringSchema,
  category: z.enum(['FEED', 'MEDICINE', 'VACCINATION', 'LABOUR', 'ELECTRICITY', 'WATER', 'EQUIPMENT', 'VETERINARY', 'TRANSPORT', 'OTHER']),
  description: z.string().trim().min(1, 'Description is required'),
  amount: z.number().positive('Expense amount must be positive'),
});

export const saleSchema = z.object({
  animalId: z.number().int().positive('Animal ID must be a positive integer'),
  saleDate: dateStringSchema,
  buyerName: z.string().trim().min(1, 'Buyer name is required'),
  salePrice: z.number().positive('Sale price must be positive'),
  reason: z.string().trim().optional().nullable(),
  notes: z.string().trim().optional().nullable(),
});

export const workforceSchema = z.object({
  farmId: z.number().int().positive('Farm ID must be a positive integer'),
  staffCode: z.string().trim().min(2, 'Staff ID/code is required'),
  name: z.string().trim().min(2, 'Staff name is required'),
  phone: z.string().trim().min(6, 'Valid contact number is required'),
  email: z.string().trim().email('Invalid email').optional().nullable().or(z.literal('')),
  position: z.enum([
    'MILKING',
    'ANIMAL_CARE',
    'FEEDING',
    'HYGIENE',
    'VET_ASSISTANT',
    'MAINTENANCE',
    'SUPERVISOR_STAFF',
    'OTHER',
  ]),
  responsibilities: z.string().trim().min(2, 'Responsibilities are required'),
  joiningDate: dateStringSchema,
  status: z.enum(['ACTIVE', 'INACTIVE', 'ON_LEAVE']).optional(),
  notes: z.string().trim().optional().nullable(),
});

export const monitoringPhotoSchema = z.object({
  farmId: z.number().int().positive('Farm ID must be a positive integer'),
  category: z.enum([
    'HYGIENE',
    'CLEANING',
    'MAINTENANCE',
    'ANIMAL_AREA',
    'FEED_STORAGE',
    'WATER_FACILITY',
  ]),
  title: z.string().trim().min(2, 'Photo title is required'),
  notes: z.string().trim().optional().nullable(),
  imageUrl: z.string().min(10, 'Valid photo image is required').max(6_000_000, 'Image payload too large'),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  accuracyMeters: z.number().nonnegative().optional().nullable(),
  locationLabel: z.string().trim().optional().nullable(),
  capturedAt: dateStringSchema.optional(),
});

export const farmAssignmentSchema = z.object({
  userId: z.number().int().positive().optional(),
  userEmail: z.string().trim().email('Valid user email is required').optional(),
  farmId: z.number().int().positive('Farm ID must be a positive integer'),
  role: z.enum(['OWNER', 'MULTI_FARM_MANAGER', 'FARM_MANAGER', 'SUPERVISOR']).default('FARM_MANAGER'),
  canEditRecords: z.boolean().optional(),
  canManageStaff: z.boolean().optional(),
});

export const adminUpdateUserSchema = z.object({
  role: z.enum(['SUPER_ADMIN', 'ADMIN', 'FARM_OWNER', 'MULTI_FARM_MANAGER', 'FARMER', 'FARM_MANAGER', 'SUPERVISOR']).optional(),
  isActive: z.boolean().optional(),
  name: z.string().trim().min(2).optional(),
  phone: z.string().trim().optional().nullable(),
});
