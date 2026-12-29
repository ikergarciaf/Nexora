import { describe, it, expect, vi } from 'vitest';
import {
  registerSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema,
  patientSchema, patientUpdateSchema, appointmentSchema, appointmentUpdateSchema,
  tenantConfigSchema, checkoutSchema, demoRegisterSchema, createTenantSchema,
  publicBookingSchema, demoRequestSchema, treatmentSchema, treatmentUpdateSchema, roomSchema, shiftSchema, shiftUpdateSchema, validate,
} from '../validation';

describe('registerSchema', () => {
  it('accepts valid data', () => {
    expect(registerSchema.safeParse({ name: 'Test User', email: 'test@test.com', password: 'password123' }).success).toBe(true);
  });
  it('rejects short name', () => {
    expect(registerSchema.safeParse({ name: 'A', email: 'test@test.com', password: 'password123' }).success).toBe(false);
  });
  it('rejects invalid email', () => {
    expect(registerSchema.safeParse({ name: 'Test', email: 'bad', password: 'password123' }).success).toBe(false);
  });
  it('rejects short password', () => {
    expect(registerSchema.safeParse({ name: 'Test', email: 'test@test.com', password: '1234567' }).success).toBe(false);
  });
  it('rejects long email', () => {
    const longEmail = 'a@' + 'b'.repeat(250) + '.com';
    expect(registerSchema.safeParse({ name: 'Test', email: longEmail, password: 'password123' }).success).toBe(false);
  });
});

describe('loginSchema', () => {
  it('accepts valid login', () => {
    expect(loginSchema.safeParse({ email: 'user@test.com', password: 'any' }).success).toBe(true);
  });
  it('rejects empty password', () => {
    expect(loginSchema.safeParse({ email: 'user@test.com', password: '' }).success).toBe(false);
  });
});

describe('forgotPasswordSchema', () => {
  it('accepts valid email', () => {
    expect(forgotPasswordSchema.safeParse({ email: 'user@test.com' }).success).toBe(true);
  });
  it('rejects invalid email', () => {
    expect(forgotPasswordSchema.safeParse({ email: 'bad' }).success).toBe(false);
  });
});

describe('resetPasswordSchema', () => {
  it('accepts valid token and password', () => {
    expect(resetPasswordSchema.safeParse({ token: '550e8400-e29b-41d4-a716-446655440000', password: 'newpassword123' }).success).toBe(true);
  });
  it('rejects non-UUID token', () => {
    expect(resetPasswordSchema.safeParse({ token: 'not-uuid', password: 'newpassword123' }).success).toBe(false);
  });
  it('rejects short password', () => {
    expect(resetPasswordSchema.safeParse({ token: '550e8400-e29b-41d4-a716-446655440000', password: 'short' }).success).toBe(false);
  });
});

describe('patientSchema', () => {
  it('accepts fullName only', () => {
    expect(patientSchema.safeParse({ fullName: 'John Doe' }).success).toBe(true);
  });
  it('accepts administrative contact fields', () => {
    expect(patientSchema.safeParse({ fullName: 'John Doe', email: 'john@test.com', phone: '555-0100' }).success).toBe(true);
  });
  it('rejects clinical-record fields outside the MVP scope', () => {
    expect(patientSchema.safeParse({ fullName: 'John Doe', medicalRecord: 'Notes' }).success).toBe(false);
    expect(patientUpdateSchema.safeParse({ nutritionalPlan: 'Diet' }).success).toBe(false);
  });
  it('rejects empty fullName', () => {
    expect(patientSchema.safeParse({ fullName: '' }).success).toBe(false);
  });
  it('accepts empty email as literal', () => {
    expect(patientSchema.safeParse({ fullName: 'John', email: '' }).success).toBe(true);
  });
});

describe('patientUpdateSchema', () => {
  it('accepts empty object', () => {
    expect(patientUpdateSchema.safeParse({}).success).toBe(true);
  });
  it('accepts partial update', () => {
    expect(patientUpdateSchema.safeParse({ phone: '555-9999' }).success).toBe(true);
  });
});

describe('appointmentSchema', () => {
  const validAppointment = {
    patientId: '550e8400-e29b-41d4-a716-446655440000',
    startTime: '2026-05-14T10:00:00.000Z',
  };
  it('accepts valid appointment', () => {
    expect(appointmentSchema.safeParse(validAppointment).success).toBe(true);
  });
  it('defaults durationMinutes to 30', () => {
    const result = appointmentSchema.safeParse(validAppointment);
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.durationMinutes).toBe(30);
  });
  it('rejects non-uuid patientId', () => {
    expect(appointmentSchema.safeParse({ ...validAppointment, patientId: 'bad-id' }).success).toBe(false);
  });
  it('rejects invalid datetime', () => {
    expect(appointmentSchema.safeParse({ ...validAppointment, startTime: 'not-a-datetime' }).success).toBe(false);
  });
  it('rejects durationMinutes too low', () => {
    expect(appointmentSchema.safeParse({ ...validAppointment, durationMinutes: 2 }).success).toBe(false);
  });
  it('rejects durationMinutes too high', () => {
    expect(appointmentSchema.safeParse({ ...validAppointment, durationMinutes: 500 }).success).toBe(false);
  });
  it('accepts doctorId and roomId', () => {
    expect(appointmentSchema.safeParse({ ...validAppointment, doctorId: '550e8400-e29b-41d4-a716-446655440000', roomId: '550e8400-e29b-41d4-a716-446655440001' }).success).toBe(true);
    expect(appointmentSchema.safeParse({ ...validAppointment, doctorId: 'not-a-uuid' }).success).toBe(false);
  });
});

describe('appointmentUpdateSchema', () => {
  it('accepts empty update', () => {
    expect(appointmentUpdateSchema.safeParse({}).success).toBe(true);
  });
  it('rejects invalid status', () => {
    expect(appointmentUpdateSchema.safeParse({ status: 'INVALID_STATUS' }).success).toBe(false);
  });
  it('accepts valid status', () => {
    expect(appointmentUpdateSchema.safeParse({ status: 'COMPLETED' }).success).toBe(true);
  });
  it('accepts partial fields', () => {
    expect(appointmentUpdateSchema.safeParse({ durationMinutes: 45, roomId: '550e8400-e29b-41d4-a716-446655440000' }).success).toBe(true);
    expect(appointmentUpdateSchema.safeParse({ doctorId: null, roomId: null }).success).toBe(true);
  });
});

describe('tenantConfigSchema', () => {
  it('accepts empty object', () => {
    expect(tenantConfigSchema.safeParse({}).success).toBe(true);
  });
  it('accepts valid themeColor', () => {
    expect(tenantConfigSchema.safeParse({ themeColor: '#FF5733' }).success).toBe(true);
  });
  it('rejects invalid themeColor', () => {
    expect(tenantConfigSchema.safeParse({ themeColor: 'red' }).success).toBe(false);
  });
  it('keeps public booking disabled until clinic-specific availability is implemented', () => {
    expect(tenantConfigSchema.safeParse({ publicBookingEnabled: false }).success).toBe(true);
    expect(tenantConfigSchema.safeParse({ publicBookingEnabled: true }).success).toBe(false);
  });
  it('accepts a supported appointment interval', () => {
    expect(tenantConfigSchema.safeParse({ appointmentInterval: 30 }).success).toBe(true);
  });
  it('rejects appointment intervals outside the supported range', () => {
    expect(tenantConfigSchema.safeParse({ appointmentInterval: 2 }).success).toBe(false);
    expect(tenantConfigSchema.safeParse({ appointmentInterval: 241 }).success).toBe(false);
  });
  it('accepts a valid IANA time zone', () => {
    expect(tenantConfigSchema.safeParse({ timezone: 'Europe/Madrid' }).success).toBe(true);
  });
  it('rejects an invalid IANA time zone', () => {
    expect(tenantConfigSchema.safeParse({ timezone: 'Not/A_Timezone' }).success).toBe(false);
  });

});

describe('roomSchema', () => {
  it('accepts a trimmed room name', () => {
    expect(roomSchema.safeParse({ name: ' Sala 1 ' }).success).toBe(true);
  });
  it('rejects empty or oversized room names', () => {
    expect(roomSchema.safeParse({ name: '   ' }).success).toBe(false);
    expect(roomSchema.safeParse({ name: 'R'.repeat(101) }).success).toBe(false);
  });
});

describe('shiftSchema', () => {
  const validShift = {
    userId: '550e8400-e29b-41d4-a716-446655440000',
    startTime: '2026-05-14T10:00:00.000Z',
    endTime: '2026-05-14T11:00:00.000Z',
  };
  it('accepts a valid shift', () => {
    expect(shiftSchema.safeParse(validShift).success).toBe(true);
  });
  it('rejects invalid user IDs, timestamps and oversized notes', () => {
    expect(shiftSchema.safeParse({ ...validShift, userId: 'not-a-uuid' }).success).toBe(false);
    expect(shiftSchema.safeParse({ ...validShift, startTime: 'invalid' }).success).toBe(false);
    expect(shiftSchema.safeParse({ ...validShift, notes: 'N'.repeat(1001) }).success).toBe(false);
  });
  it('requires at least one field for updates', () => {
    expect(shiftUpdateSchema.safeParse({}).success).toBe(false);
    expect(shiftUpdateSchema.safeParse({ notes: 'Turno de mañana' }).success).toBe(true);
  });
});

describe('treatmentSchema', () => {
  it('accepts a valid treatment with defaults', () => {
    const result = treatmentSchema.safeParse({ name: 'Fisioterapia' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.duration).toBe(30);
      expect(result.data.price).toBe(0);
    }
  });

  it('rejects invalid prices, durations and unexpected fields', () => {
    expect(treatmentSchema.safeParse({ name: 'Consulta', price: -1 }).success).toBe(false);
    expect(treatmentSchema.safeParse({ name: 'Consulta', duration: 0 }).success).toBe(false);
    expect(treatmentSchema.safeParse({ name: 'Consulta', internalNotes: 'not allowed' }).success).toBe(false);
  });

  it('requires at least one valid field on updates', () => {
    expect(treatmentUpdateSchema.safeParse({}).success).toBe(false);
    expect(treatmentUpdateSchema.safeParse({ price: 35 }).success).toBe(true);
  });
});

describe('checkoutSchema', () => {
  it('accepts STARTER with default interval', () => {
    const result = checkoutSchema.safeParse({ planKey: 'STARTER' });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.interval).toBe('month');
  });
  it('accepts PRO yearly', () => {
    expect(checkoutSchema.safeParse({ planKey: 'PRO', interval: 'year' }).success).toBe(true);
  });
  it('rejects invalid planKey', () => {
    expect(checkoutSchema.safeParse({ planKey: 'INVALID' }).success).toBe(false);
  });
  it('rejects invalid interval', () => {
    expect(checkoutSchema.safeParse({ planKey: 'STARTER', interval: 'daily' }).success).toBe(false);
  });
});

describe('demoRegisterSchema', () => {
  it('accepts valid demo registration', () => {
    expect(demoRegisterSchema.safeParse({ name: 'Test', email: 'test@test.com', clinicName: 'My Clinic', password: 'password123' }).success).toBe(true);
  });
  it('rejects missing clinicName', () => {
    expect(demoRegisterSchema.safeParse({ name: 'Test', email: 'test@test.com', password: 'password123' }).success).toBe(false);
  });
});

describe('createTenantSchema', () => {
  it('accepts valid tenant data', () => {
    expect(createTenantSchema.safeParse({ name: 'My Clinic' }).success).toBe(true);
  });
  it('rejects empty name', () => {
    expect(createTenantSchema.safeParse({ name: '' }).success).toBe(false);
  });
});

describe('publicBookingSchema', () => {
  it('accepts valid booking', () => {
    expect(publicBookingSchema.safeParse({ startTime: '2026-05-14T10:00:00.000Z', fullName: 'John', privacyNoticeAccepted: true }).success).toBe(true);
  });
  it('requires explicit privacy notice acknowledgement', () => {
    expect(publicBookingSchema.safeParse({ startTime: '2026-05-14T10:00:00.000Z', fullName: 'John', privacyNoticeAccepted: false }).success).toBe(false);
  });
  it('trims contact details and rejects whitespace-only names', () => {
    const result = publicBookingSchema.safeParse({
      startTime: '2026-05-14T10:00:00.000Z',
      fullName: '  John Doe  ',
      email: '  john@example.com  ',
      phone: '  +34 600 000 000  ',
      privacyNoticeAccepted: true,
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.fullName).toBe('John Doe');
      expect(result.data.email).toBe('john@example.com');
      expect(result.data.phone).toBe('+34 600 000 000');
    }
    expect(publicBookingSchema.safeParse({
      startTime: '2026-05-14T10:00:00.000Z',
      fullName: '   ',
      privacyNoticeAccepted: true,
    }).success).toBe(false);
  });

  it('rejects missing fullName', () => {
    expect(publicBookingSchema.safeParse({ startTime: '2026-05-14T10:00:00.000Z' }).success).toBe(false);
  });
  it('rejects invalid datetime', () => {
    expect(publicBookingSchema.safeParse({ startTime: 'bad', fullName: 'John' }).success).toBe(false);
  });
});

describe('validate middleware', () => {
  it('calls next on valid data', () => {
    const schema = registerSchema;
    const req = { body: { name: 'Test', email: 'test@test.com', password: 'password123' } } as any;
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() } as any;
    const next = vi.fn();
    validate(schema)(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);
    expect(req.body).toHaveProperty('name');
  });

  it('returns 400 on invalid data', () => {
    const schema = registerSchema;
    const req = { body: { name: 'A', email: 'bad', password: 'short' } } as any;
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() } as any;
    const next = vi.fn();
    validate(schema)(req, res, next);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: 'Validation failed' }));
    expect(next).not.toHaveBeenCalled();
  });
});


describe('demoRequestSchema', () => {
  const validRequest = {
    name: 'Iker García',
    email: 'contacto@clinica.example',
    phone: '+34 600 123 456',
    clinicType: 'Fisioterapia',
    clinicName: 'Clínica Demo',
    acceptPrivacy: true,
  };

  it('accepts a complete request with privacy consent', () => {
    expect(demoRequestSchema.safeParse(validRequest).success).toBe(true);
  });

  it('accepts a selected plan and billing interval', () => {
    expect(demoRequestSchema.safeParse({ ...validRequest, plan: 'PRO', interval: 'year' }).success).toBe(true);
  });

  it('requires explicit privacy consent', () => {
    expect(demoRequestSchema.safeParse({ ...validRequest, acceptPrivacy: false }).success).toBe(false);
  });

  it('rejects invalid email and unexpected fields', () => {
    expect(demoRequestSchema.safeParse({ ...validRequest, email: 'bad' }).success).toBe(false);
    expect(demoRequestSchema.safeParse({ ...validRequest, password: 'should-not-be-sent' }).success).toBe(false);
  });
});
