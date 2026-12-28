import { ProjectStatus } from '@cpt/types';
import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const registerSchema = z.object({
  name: z.string().min(2, 'Full name is required'),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const projectSchema = z.object({
  code: z.string().min(3, 'Project code is required (e.g., NRQ-201)'),
  name: z.string().min(3, 'Project name must be at least 3 characters'),
  location: z.string().min(3, 'Site location is required'),
  clientName: z.string().min(2, 'Client name is required'),
  status: z.nativeEnum(ProjectStatus),
  budget: z
    .number({ invalid_type_error: 'Enter a valid numeric budget' })
    .min(0, 'Budget must be 0 or more'),
});

export const towerSchema = z.object({
  code: z.string().min(2, 'Tower code is required'),
  name: z.string().min(2, 'Tower name is required'),
  totalFloors: z.number({ invalid_type_error: 'Enter floor count' }).int().min(1).max(60),
});

export const floorProgressSchema = z.object({
  progress: z.number({ invalid_type_error: 'Enter 0 to 100' }).int().min(0).max(100),
  notes: z.string().max(300, 'Max 300 characters').optional(),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;
export type ProjectFormValues = z.infer<typeof projectSchema>;
export type TowerFormValues = z.infer<typeof towerSchema>;
export type FloorProgressFormValues = z.infer<typeof floorProgressSchema>;
