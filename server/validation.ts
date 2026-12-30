import { z } from 'zod';
import { Request, Response, NextFunction } from 'express';

export const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email().max(255),
  password: z.string().min(8).max(128),
});

export const demoRequestSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().min(6).max(30),
  clinicType: z.string().trim().min(2).max(80),
  clinicName: z.string().trim().min(2).max(200),
  plan: z.enum(['STARTER', 'PRO', 'PREMIUM']).optional(),
  interval: z.enum(['month', 'year']).optional(),
  acceptPrivacy: z.literal(true),
}).strict();

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

export const resetPasswordSchema = z.object({
  token: z.string().uuid(),
  password: z.string().min(8).max(128),
});

export const patientSchema = z.object({
  fullName: z.string().min(1).max(200),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().max(50).optional().or(z.literal('')),
}).strict();

export const patientUpdateSchema = patientSchema.partial();

export const appointmentSchema = z.object({
  patientId: z.string().uuid(),
  doctorId: z.string().uuid().optional(),
  roomId: z.string().uuid().optional(),
  startTime: z.string().datetime(),
  durationMinutes: z.number().int().min(5).max(480).default(30),
});

const appointmentStatuses = ['SCHEDULED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'NO_SHOW'] as const;

export const appointmentUpdateSchema = z.object({
  patientId: z.string().uuid().optional(),
  doctorId: z.string().uuid().nullable().optional(),
  roomId: z.string().uuid().nullable().optional(),
  startTime: z.string().datetime().optional(),
  durationMinutes: z.number().int().min(5).max(480).optional(),
  status: z.enum(appointmentStatuses).optional(),
});

export const tenantConfigSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  slug: z.string().max(200).optional(),
  address: z.string().max(500).optional(),
  owner: z.string().max(200).optional(),
  specialty: z.string().max(100).optional(),
  description: z.string().max(2000).optional(),
  themeColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  logoUrl: z.string().max(500).optional(),
  contactPhone: z.string().max(50).optional(),
  contactEmail: z.string().email().optional().or(z.literal('')),
  publicBookingEnabled: z.literal(false).optional(),
  appointmentInterval: z.number().int().min(5).max(240).optional(),
  locale: z.string().max(10).optional(),
  timezone: z.string().min(1).max(100).refine((value) => {
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: value });
      return true;
    } catch {
      return false;
    }
  }, { message: 'Zona horaria no válida' }).optional(),
});

export const roomSchema = z.object({
  name: z.string().trim().min(1).max(100),
});

export const shiftSchema = z.object({
  userId: z.string().uuid(),
  roomId: z.string().uuid().nullable().optional(),
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
  type: z.string().trim().min(1).max(50).optional(),
  notes: z.string().max(1000).optional(),
});

export const shiftUpdateSchema = z.object({
  userId: z.string().uuid().optional(),
  roomId: z.string().uuid().nullable().optional(),
  startTime: z.string().datetime().optional(),
  endTime: z.string().datetime().optional(),
  type: z.string().trim().min(1).max(50).optional(),
  notes: z.string().max(1000).optional(),
}).refine(data => Object.keys(data).length > 0, { message: 'Debes proporcionar al menos un campo para actualizar' });

export const treatmentSchema = z.object({
  name: z.string().trim().min(1).max(200),
  description: z.string().max(2000).optional().default(''),
  category: z.string().trim().min(1).max(100).default('General'),
  duration: z.number().int().min(5).max(480).default(30),
  price: z.number().finite().min(0).max(100000).default(0),
}).strict();

export const treatmentUpdateSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  description: z.string().max(2000).optional(),
  category: z.string().trim().min(1).max(100).optional(),
  duration: z.number().int().min(5).max(480).optional(),
  price: z.number().finite().min(0).max(100000).optional(),
}).strict().refine(
  (value) => Object.values(value).some((field) => field !== undefined),
  { message: 'Debe indicarse al menos un campo para actualizar' },
);

export const checkoutSchema = z.object({
  planKey: z.enum(['STARTER', 'PRO', 'PREMIUM']),
  interval: z.enum(['month', 'year']).optional().default('month'),
});

export const demoRegisterSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email().max(255),
  phone: z.string().max(50).optional().or(z.literal('')),
  clinicType: z.string().max(100).optional(),
  clinicName: z.string().min(1).max(200),
  password: z.string().min(8).max(128),
});

export const createTenantSchema = z.object({
  name: z.string().min(1).max(200),
  specialty: z.string().max(100).optional(),
});

export const consentSchema = z.object({
  patientId: z.string().uuid(),
  title: z.string().min(1).max(200),
  content: z.string().max(10000).optional().default(''),
});

export const publicBookingSchema = z.object({
  startTime: z.string().datetime(),
  fullName: z.string().trim().min(1).max(200),
  email: z.string().trim().email().optional().or(z.literal('')),
  phone: z.string().trim().max(50).optional().or(z.literal('')),
  privacyNoticeAccepted: z.literal(true),
});

export function validate(schema: z.ZodSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: result.error.flatten().fieldErrors,
      });
      return;
    }
    req.body = result.data;
    next();
  };
}
