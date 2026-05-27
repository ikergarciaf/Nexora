import { Router } from 'express';
import prisma from '../db.ts';
import { requireAuth, getTenantId } from '../middlewares/auth.ts';
import logger from '../services/logger.ts';
import { sendEmail, escapeHtml } from '../services/emailService.ts';
import { logAudit } from '../services/audit.ts';

export const invoiceRouter = Router();

invoiceRouter.use(requireAuth);

invoiceRouter.get('/', async (req, res) => {
  try {
    const tenantId = getTenantId(req);
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 50));
    const status = req.query.status as string | undefined;

    const where: Record<string, unknown> = { tenantId };
    if (status) where.status = status;

    const [invoices, total] = await Promise.all([
      prisma.invoice.findMany({
        where,
        include: { patient: { select: { fullName: true } } },
        orderBy: { issuedDate: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.invoice.count({ where }),
    ]);

    const mapped = invoices.map(inv => ({
      id: inv.id,
      number: inv.number || `#INV-${inv.id.slice(0, 8)}`,
      date: new Date(inv.issuedDate).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' }),
      client: inv.patient?.fullName || 'Desconocido',
      amount: inv.amount / 100,
      currency: inv.currency,
      status: inv.status,
      description: inv.description || '',
    }));

    res.json({ data: mapped, total, page, limit });
  } catch (error) {
    logger.error({ error }, 'Failed to fetch invoices');
    res.status(500).json({ error: 'Error al obtener facturas' });
  }
});

invoiceRouter.post('/', async (req, res) => {
  try {
    const { patientId, amount, description, dueDate } = req.body;
    const tenantId = getTenantId(req);
    if (!patientId || !amount) return res.status(400).json({ error: 'patientId and amount are required' });
    const parsedAmount = Number(amount);
    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) return res.status(400).json({ error: 'Amount must be a positive number' });

    const patient = await prisma.patient.findUnique({ where: { id: patientId }, select: { tenantId: true } });
    if (!patient || patient.tenantId !== tenantId) {
      return res.status(404).json({ error: 'Paciente no encontrado para esta clínica' });
    }

    const year = new Date().getFullYear();
    const prefix = `FV-${year}-`;

    // Count existing invoices for this tenant in the current year
    const existingCount = await prisma.invoice.count({
      where: {
        tenantId,
        number: { startsWith: prefix },
      },
    });

    let invoice;
    let attempts = 0;
    const maxAttempts = 5;

    while (!invoice && attempts < maxAttempts) {
      const sequential = existingCount + 1 + attempts;
      const invNumber = `${prefix}${String(sequential).padStart(4, '0')}`;

      try {
        invoice = await prisma.invoice.create({
          data: {
            tenantId,
            patientId,
            number: invNumber,
            amount: amount ? Math.round(parseFloat(amount) * 100) : 0,
            description: description || '',
            currency: 'EUR',
            status: 'PENDING',
            dueDate: dueDate ? new Date(dueDate) : null,
          },
        });
      } catch {
        attempts++;
      }
    }

    if (!invoice) {
      return res.status(409).json({ error: 'Invoice number collision, please retry' });
    }

    logAudit({ tenantId, userId: req.user?.id, action: 'invoice.created', entity: 'invoice', entityId: invoice.id });
    clearInvoiceStatsCache(tenantId);
    res.status(201).json({ ...invoice, amount: invoice.amount / 100 });
  } catch (error) {
    logger.error({ error }, 'Failed to create invoice');
    res.status(500).json({ error: 'Failed to create invoice' });
  }
});

invoiceRouter.put('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!['PENDING', 'PAID', 'CANCELLED'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const data: Record<string, unknown> = { status };
    if (status === 'PAID') data.paidAt = new Date();

    const updated = await prisma.invoice.update({
      where: { id, tenantId: getTenantId(req) },
      data,
      include: { patient: { select: { fullName: true, email: true } } },
    });

    if (status === 'PAID' && updated.patient?.email) {
      const amountEur = updated.amount / 100;
      sendEmail({
        to: updated.patient.email,
        subject: 'Factura pagada — Nexora',
        text: `Hola ${updated.patient.fullName},\n\nTu factura ${updated.number || ''} por ${amountEur}€ ha sido pagada correctamente.\n\nGracias por tu confianza.\n— Nexora`,
        html: `<p>Hola <strong>${escapeHtml(updated.patient.fullName)}</strong>,</p><p>Tu factura <strong>${escapeHtml(updated.number || '')}</strong> por <strong>${amountEur}€</strong> ha sido pagada correctamente.</p><p>Gracias por tu confianza.</p><p>— Nexora</p>`,
      });
    }

    logAudit({ tenantId: getTenantId(req), userId: req.user?.id, action: `invoice.${status.toLowerCase()}`, entity: 'invoice', entityId: id });
    clearInvoiceStatsCache(getTenantId(req));
    res.json(updated);
  } catch (error) {
    logger.error({ error }, 'Failed to update invoice status');
    res.status(500).json({ error: 'Failed to update invoice' });
  }
});

const invoiceStatsCache = new Map<string, { data: Record<string, unknown>; expiry: number }>();
const INVOICE_CACHE_TTL = 30_000;

function cleanupInvoiceCache(): void {
  const now = Date.now();
  for (const [k, v] of invoiceStatsCache) {
    if (v.expiry < now) invoiceStatsCache.delete(k);
  }
}

export function clearInvoiceStatsCache(tenantId?: string): void {
  if (tenantId) {
    invoiceStatsCache.delete(tenantId);
  } else {
    invoiceStatsCache.clear();
  }
}

invoiceRouter.get('/stats', async (req, res) => {
  try {
    const tenantId = getTenantId(req);
    const cached = invoiceStatsCache.get(tenantId);
    if (cached && cached.expiry > Date.now()) return res.json(cached.data);

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [monthlyInvoices, pendingCount, paidCount] = await Promise.all([
      prisma.invoice.aggregate({
        _sum: { amount: true },
        where: { tenantId, status: 'PAID', issuedDate: { gte: thirtyDaysAgo } },
      }),
      prisma.invoice.count({ where: { tenantId, status: 'PENDING' } }),
      prisma.invoice.count({ where: { tenantId, status: 'PAID', issuedDate: { gte: thirtyDaysAgo } } }),
    ]);

    const data = { monthlyRevenue: (monthlyInvoices._sum.amount || 0) / 100, pendingCount, paidCount };
    invoiceStatsCache.set(tenantId, { data, expiry: Date.now() + INVOICE_CACHE_TTL });
    if (invoiceStatsCache.size > 500) cleanupInvoiceCache();
    res.json(data);
  } catch (error) {
    logger.error({ error }, 'Failed to fetch invoice stats');
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});
