export class AppError extends Error {
  public statusCode: number;
  public code: string;

  constructor(message: string, statusCode: number = 500, code: string = 'INTERNAL_ERROR') {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string = 'Recurso') {
    super(`${resource} no encontrado`, 404, 'NOT_FOUND');
  }
}

export class ValidationError extends AppError {
  constructor(message: string = 'Datos inválidos') {
    super(message, 400, 'VALIDATION_ERROR');
  }
}

export class AuthError extends AppError {
  constructor(message: string = 'No autorizado') {
    super(message, 401, 'AUTH_ERROR');
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = 'Acceso denegado') {
    super(message, 403, 'FORBIDDEN');
  }
}

export class PaymentRequiredError extends AppError {
  constructor(message: string = 'Se requiere suscripción activa') {
    super(message, 402, 'PAYMENT_REQUIRED');
  }
}

export class TenantContextError extends AppError {
  constructor() {
    super('No hay contexto de clínica', 400, 'TENANT_CONTEXT_MISSING');
  }
}

export function getTenantIdSafe(req: { user?: { tenantId?: string | null } }): string {
  const id = req.user?.tenantId;
  if (!id) throw new TenantContextError();
  return id;
}
