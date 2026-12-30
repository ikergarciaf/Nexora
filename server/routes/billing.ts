import { Router } from 'express';
import crypto from 'crypto';
import { requireAuth, getTenantId, requireRole } from '../middlewares/auth.ts';
import { getStripe, PRICING_PLANS, BillingInterval } from '../services/stripeService.ts';
import prisma from '../db.ts';
import logger from '../services/logger.ts';
import { validate, checkoutSchema } from '../validation.ts';
import { getAppUrl } from '../utils/appUrl.ts';

export const billingRouter = Router();

billingRouter.use(requireAuth);

billingRouter.post('/checkout', requireRole(['OWNER', 'ADMIN']), validate(checkoutSchema), async (req, res) => {
  if (process.env.BILLING_CHECKOUT_ENABLED !== 'true') {
    return res.status(503).json({ error: 'La contratación automática está desactivada. Solicita una propuesta para confirmar el alcance y las condiciones del servicio.' });
  }
  try {
    const { planKey, interval = 'month' } = req.body;
    let tenantId: string;
    try { tenantId = getTenantId(req); } catch {
      return res.status(400).json({ error: 'Selecciona una clínica primero' });
    }

    const stripeKey = process.env.STRIPE_SECRET_KEY;
    if (!stripeKey) {
      return res.status(503).json({ error: 'Pasarela de pago no disponible. Inténtalo más tarde.' });
    }
    const appUrl = getAppUrl();
    if (!appUrl) return res.status(503).json({ error: 'La dirección pública de Nexora no está configurada.' });

    const stripe = getStripe();
    const plan = PRICING_PLANS[planKey as keyof typeof PRICING_PLANS];
    if (!plan) return res.status(400).json({ error: 'Plan no válido' });

    const validInterval: BillingInterval = interval === 'year' ? 'year' : 'month';
    const priceId = plan.priceIds[validInterval];
    if (!priceId) return res.status(400).json({ error: `No hay precio configurado para el plan ${planKey} en modalidad ${validInterval}` });

    let tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) return res.status(404).json({ error: 'Clínica no encontrada' });

    if (!tenant.stripeCustomerId) {
      const customer = await stripe.customers.create({
        metadata: { tenantId },
        name: tenant.name || undefined,
        email: tenant.contactEmail || undefined,
        phone: tenant.contactPhone || undefined,
        address: tenant.address ? {
          line1: tenant.address,
          country: 'ES',
        } : undefined,
      }, { idempotencyKey: `customer_${tenantId}` });
      tenant = await prisma.tenant.update({
        where: { id: tenantId },
        data: { stripeCustomerId: customer.id },
      });
    } else {
      await stripe.customers.update(tenant.stripeCustomerId, {
        metadata: { tenantId },
        name: tenant.name || undefined,
        email: tenant.contactEmail || undefined,
        phone: tenant.contactPhone || undefined,
      }).catch(() => {});
    }

    const paymentMethods = process.env.STRIPE_PAYMENT_METHODS
      ? process.env.STRIPE_PAYMENT_METHODS.split(',').map(s => s.trim()).filter(Boolean)
      : ['card'];

    const sessionParams: Record<string, any> = {
      customer: tenant.stripeCustomerId!,
      mode: 'subscription',
      payment_method_types: paymentMethods,
      line_items: [{ price: priceId, quantity: 1 }],
      subscription_data: {
        metadata: { tenantId, planKey, interval: validInterval },
      },
      customer_update: {
        name: 'auto',
        address: 'auto',
      },
      billing_address_collection: 'required',
      tax_id_collection: { enabled: true },
      consent_collection: {
        terms_of_service: 'required',
      },
      success_url: `${appUrl}/suscripcion?purchase=success`,
      cancel_url: `${appUrl}/suscripcion?purchase=canceled`,
    };

    if (tenant.stripeSubscriptionId) {
      const portalSession = await stripe.billingPortal.sessions.create({
        customer: tenant.stripeCustomerId!,
        return_url: `${appUrl}/dashboard`,
      });
      return res.json({ url: portalSession.url, portal: true });
    }

    const idempotencyKey = `checkout_${tenantId}_${crypto.randomUUID()}`;
    const session = await stripe.checkout.sessions.create(sessionParams, {
      idempotencyKey,
    });

    res.json({ url: session.url });
  } catch (error) {
    logger.error({ error }, 'Stripe checkout error');
    res.status(500).json({ error: 'Error al iniciar el pago' });
  }
});

billingRouter.post('/portal', requireRole(['OWNER', 'ADMIN']), async (req, res) => {
  try {
    let tenantId: string;
    try { tenantId = getTenantId(req); } catch {
      return res.status(400).json({ error: 'Selecciona una clínica primero' });
    }

    if (!process.env.STRIPE_SECRET_KEY) {
      return res.status(503).json({ error: 'Pasarela de pago no disponible.' });
    }

    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant || !tenant.stripeCustomerId) {
      return res.status(400).json({ error: 'No hay un cliente de Stripe activo.' });
    }

    const appUrl = getAppUrl();
    if (!appUrl) return res.status(503).json({ error: 'La dirección pública de Nexora no está configurada.' });
    const stripe = getStripe();
    const session = await stripe.billingPortal.sessions.create({
      customer: tenant.stripeCustomerId,
      return_url: `${appUrl}/dashboard`,
    });

    res.json({ url: session.url });
  } catch (error) {
    logger.error({ error }, 'Stripe portal error');
    res.status(500).json({ error: 'Error al generar el enlace del portal' });
  }
});

billingRouter.get('/subscription', requireRole(['OWNER', 'ADMIN']), async (req, res) => {
  try {
    let tenantId: string;
    try { tenantId = getTenantId(req); } catch {
      return res.status(400).json({ error: 'Selecciona una clínica primero' });
    }

    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        subscriptionPlan: true,
        subscriptionStatus: true,
        trialEndsAt: true,
        stripeSubscriptionId: true,
        stripePriceId: true,
      },
    });
    if (!tenant) return res.status(404).json({ error: 'Clínica no encontrada' });

    res.json(tenant);
  } catch (error) {
    logger.error({ error }, 'Get subscription error');
    res.status(500).json({ error: 'Error al obtener suscripción' });
  }
});

billingRouter.get('/invoices', requireRole(['OWNER', 'ADMIN']), async (req, res) => {
  try {
    const tenantId = getTenantId(req);
    const invoices = await prisma.invoice.findMany({
      where: { tenantId, stripeInvoiceId: { not: null } },
      select: {
        id: true,
        number: true,
        amount: true,
        currency: true,
        status: true,
        issuedDate: true,
        paidAt: true,
        stripeInvoiceId: true,
        description: true,
      },
      orderBy: { issuedDate: 'desc' },
    });
    res.json({ data: invoices });
  } catch (error) {
    logger.error({ error }, 'Get invoices error');
    res.status(500).json({ error: 'Error al obtener facturas' });
  }
});

billingRouter.get('/plans', async (_req, res) => {
  const enabled = process.env.BILLING_CHECKOUT_ENABLED === 'true' && Boolean(process.env.STRIPE_SECRET_KEY);
  try {
    const plans = await Promise.all(Object.entries(PRICING_PLANS).map(async ([key, plan]) => {
      const prices: Record<string, { amount: number; currency: string } | null> = {};
      for (const interval of ['month', 'year'] as const) {
        const id = plan.priceIds[interval];
        const price = enabled && id ? await getStripe().prices.retrieve(id) : null;
        prices[interval] = price?.active && price.recurring?.interval === interval &&
          price.recurring.interval_count === 1 && price.unit_amount !== null
          ? { amount: price.unit_amount, currency: price.currency } : null;
      }
      return { key, name: plan.name, features: plan.features, prices };
    }));
    res.json({ checkoutEnabled: enabled, plans });
  } catch (error) {
    logger.error({ error }, 'Unable to load subscription prices');
    res.status(503).json({ error: 'No se pudieron consultar los precios de contratación.' });
  }
});
