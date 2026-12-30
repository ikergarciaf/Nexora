import { Router } from 'express';
import prisma from '../db.ts';
import logger from '../services/logger.ts';
import { sendEmail } from '../services/emailService.ts';
import { getTenantId } from '../middlewares/auth.ts';

export const campaignRouter = Router();

campaignRouter.get('/', async (req, res) => {
  try {
    const tenantId = getTenantId(req);
    const campaigns = await prisma.campaign.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
    });
    res.json(campaigns);
  } catch (error) {
    logger.error({ error }, 'Campaign list error');
    res.status(500).json({ error: 'Error al cargar campañas' });
  }
});

campaignRouter.post('/', async (req, res) => {
  try {
    const tenantId = getTenantId(req);
    const { name, subject, body, segment } = req.body;
    if (!name || !subject || !body) return res.status(400).json({ error: 'Faltan datos obligatorios' });
    if (typeof body !== 'string' || body.length > 100000) return res.status(400).json({ error: 'Cuerpo de campaña inválido o demasiado largo' });
    const sanitizedBody = body.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/on\w+=["'][^"']*["']/gi, '')
      .replace(/javascript:/gi, 'not-allowed:');
    const campaign = await prisma.campaign.create({
      data: { tenantId, name, subject, body: sanitizedBody, segment: segment || 'ALL' },
    });
    res.status(201).json(campaign);
  } catch (error) {
    logger.error({ error }, 'Campaign create error');
    res.status(500).json({ error: 'Error al crear campaña' });
  }
});

campaignRouter.post('/:id/send', async (req, res) => {
  try {
    const tenantId = getTenantId(req);
    const campaign = await prisma.campaign.findFirst({
      where: { id: req.params.id, tenantId },
    });
    if (!campaign) return res.status(404).json({ error: 'Campaña no encontrada' });

    const allPatients = await prisma.patient.findMany({
      where: { tenantId, email: { not: null } },
    });

    const patients = campaign.segment === 'ALL'
      ? allPatients
      : allPatients.filter(p => {
          const tags = Array.isArray(p.tags) ? (p.tags as string[]) : [];
          return tags.includes(campaign.segment);
        });

    const recipients = patients.filter(p => p.email);

    const results = await Promise.allSettled(
      recipients.map(p =>
        sendEmail({
          to: p.email!,
          subject: campaign.subject,
          text: campaign.body,
          html: campaign.body.replace(/\n/g, '<br/>').replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ''),
        })
      ),
    );

    const recipientData = recipients.map((p, i) => {
      const r = results[i];
      return {
        campaignId: campaign.id,
        patientId: p.id,
        email: p.email!,
        sentAt: r.status === 'fulfilled' && r.value ? new Date() : null,
        failed: r.status !== 'fulfilled' || !r.value,
        error: r.status === 'rejected' ? (r.reason?.message || 'Error') : (!r.value ? 'SMTP not configured' : null),
      };
    });

    await prisma.campaignRecipient.createMany({ data: recipientData });

    const sent = recipientData.filter(r => !r.failed).length;
    await prisma.campaign.update({
      where: { id: campaign.id },
      data: { status: 'SENT', sentAt: new Date() },
    });
    res.json({ success: true, sent, total: recipients.length });
  } catch (error) {
    logger.error({ error }, 'Campaign send error');
    res.status(500).json({ error: 'Error al enviar campaña' });
  }
});

campaignRouter.get('/:id/stats', async (req, res) => {
  try {
    const tenantId = getTenantId(req);
    const campaign = await prisma.campaign.findFirst({
      where: { id: req.params.id, tenantId },
    });
    if (!campaign) return res.status(404).json({ error: 'Campaña no encontrada' });

    const [sent, opened, failed] = await Promise.all([
      prisma.campaignRecipient.count({ where: { campaignId: campaign.id, failed: false } }),
      prisma.campaignRecipient.count({ where: { campaignId: campaign.id, openedAt: { not: null } } }),
      prisma.campaignRecipient.count({ where: { campaignId: campaign.id, failed: true } }),
    ]);

    res.json({
      campaign: { id: campaign.id, name: campaign.name, status: campaign.status, sentAt: campaign.sentAt },
      metrics: { sent, opened, failed, total: sent + failed, openRate: sent > 0 ? Math.round((opened / sent) * 100) : 0 },
    });
  } catch (error) {
    logger.error({ error }, 'Campaign stats error');
    res.status(500).json({ error: 'Error al obtener estadísticas' });
  }
});
