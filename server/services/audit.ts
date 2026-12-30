import prisma from '../db.ts';

interface AuditParams {
  tenantId: string;
  userId?: string;
  action: string;
  entity: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
  ip?: string;
}

export async function logAudit(params: AuditParams): Promise<void> {
  try {
    await prisma.auditLog.create({ data: params as any });
  } catch {
    // Audit logging should never break the app
  }
}
