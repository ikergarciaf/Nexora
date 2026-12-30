import { Router, raw } from 'express';
import { getStripe } from '../services/stripeService.ts';
import prisma from '../db.ts';
import logger from '../services/logger.ts';

export const webhookRouter = Router();

async function isEventProcessed(eventId: string): Promise<boolean> {
  try {
    await prisma.webhookEvent.create({ data: { id: eventId } });
    return false;
  } catch (err) {
    const prismaErr = err as { code?: string };
    if (prismaErr.code === 'P2002') return true;
    logger.error({ error: err, eventId }, 'WebhookEvent dedup error');
    throw err;
  }
}

async function cleanOldEvents(): Promise<void> {
  const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  try {
    const deleted = await prisma.webhookEvent.deleteMany({ where: { processedAt: { lt: cutoff } } });
    if (deleted.count > 0) logger.info({ count: deleted.count }, 'Cleaned old webhook events');
  } catch (err) {
    logger.error({ error: err }, 'Failed to clean old webhook events');
  }
}
cleanOldEvents();
setInterval(cleanOldEvents, 24 * 60 * 60 * 1000);

webhookRouter.post('/stripe', raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!sig || !webhookSecret) {
    logger.warn('Webhook called but Stripe webhook secret is missing');
    return res.status(400).send('Webhook secret missing');
  }

  let event;
  try {
    const stripe = getStripe();
    event = stripe.webhooks.constructEvent(req.body, sig as string, webhookSecret);
  } catch (err) {
    const stripeErr = err as { message: string };
    logger.error({ error: stripeErr.message }, 'Webhook signature verification failed');
    return res.status(400).send(`Error de webhook: ${stripeErr.message}`);
  }

  let alreadyProcessed: boolean;
  try {
    alreadyProcessed = await isEventProcessed(event.id);
  } catch (error) {
    logger.error({ error, eventId: event.id }, 'Unable to claim Stripe webhook event');
    return res.status(500).send('Webhook event could not be claimed');
  }
  if (alreadyProcessed) {
    logger.info({ eventId: event.id, type: event.type }, 'Webhook already processed, skipping');
    return res.json({ received: true, deduplicated: true });
  }

  try {
    const stripe = getStripe();

    switch (event.type) {
      case 'customer.updated': {
        const customer = event.data.object as any;
        const tenantId = customer.metadata?.tenantId;
        if (tenantId) {
          await prisma.tenant.update({
            where: { id: tenantId },
            data: {
              name: customer.name || undefined,
              contactEmail: customer.email || undefined,
              contactPhone: customer.phone || undefined,
              address: customer.address?.line1 || undefined,
            },
          }).catch((err: unknown) => logger.error({ error: err }, 'Failed to sync customer details from Stripe'));
          logger.info({ tenantId }, 'Customer details synced from Stripe');
        }
        break;
      }
      case 'checkout.session.completed': {
        const session = event.data.object as any;
        if (session.mode === 'subscription') {
          logger.info({ customer: session.customer, id: session.id, subscription: session.subscription }, 'Checkout session completed');
        }
        break;
      }

      case 'customer.subscription.created':
      case 'customer.subscription.updated': {
        const subscription = event.data.object as any;
        const tenantId = subscription.metadata?.tenantId;
        const planKey = subscription.metadata?.planKey;
        const interval = subscription.metadata?.interval || 'month';

        if (tenantId) {
          const subscriptionId = subscription.id;
          const priceId = subscription.items?.data?.[0]?.price?.id;
          const status = subscription.status;
          const trialEnd = subscription.trial_end ? new Date(subscription.trial_end * 1000) : null;

          const existing = await prisma.tenant.findUnique({
            where: { id: tenantId },
            select: { trialEndsAt: true },
          });

          const trialEndsAt = existing?.trialEndsAt && trialEnd && existing.trialEndsAt > trialEnd
            ? existing.trialEndsAt
            : trialEnd;

          await prisma.tenant.update({
            where: { id: tenantId },
            data: {
              stripeSubscriptionId: subscriptionId,
              stripePriceId: priceId || undefined,
              subscriptionStatus: status,
              subscriptionPlan: planKey || undefined,
              trialEndsAt,
            },
          });
          logger.info({ tenantId, status, plan: planKey, interval }, 'Subscription updated via webhook');
        }
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as any;
        const tenantId = subscription.metadata?.tenantId;

        if (tenantId) {
          await prisma.tenant.update({
            where: { id: tenantId },
            data: {
              subscriptionStatus: 'canceled',
              stripeSubscriptionId: null,
              stripePriceId: null,
            },
          });
          logger.info({ tenantId }, 'Subscription canceled via webhook');
        }
        break;
      }

      case 'invoice.paid': {
        const invoice = event.data.object as any;
        const tenantId = invoice.subscription_details?.metadata?.tenantId || invoice.metadata?.tenantId;
        const stripeInvoiceId = invoice.id;

        if (tenantId && stripeInvoiceId) {
          const existingInvoice = await prisma.invoice.findUnique({
            where: { stripeInvoiceId },
          });

          if (!existingInvoice) {
            await prisma.invoice.create({
              data: {
                id: `inv_${stripeInvoiceId}`,
                tenantId,
                number: invoice.number || `STRIPE-${stripeInvoiceId.slice(0, 8)}`,
                amount: invoice.amount_paid,
                currency: invoice.currency.toUpperCase(),
                status: 'PAID',
                description: `Suscripción ${invoice.lines?.data?.[0]?.description || ''}`,
                issuedDate: new Date(invoice.created * 1000),
                paidAt: new Date(),
                stripeInvoiceId,
              },
            });
          } else {
            await prisma.invoice.update({
              where: { stripeInvoiceId },
              data: { status: 'PAID', paidAt: new Date() },
            });
          }
          logger.info({ tenantId, invoiceId: stripeInvoiceId }, 'Invoice paid via webhook');
        }
        break;
      }

      case 'invoice.payment_failed': {
        const failedInvoice = event.data.object as any;
        const failedTenantId = failedInvoice.subscription_details?.metadata?.tenantId || failedInvoice.metadata?.tenantId;

        if (failedTenantId) {
          logger.warn({ tenantId: failedTenantId, invoiceId: failedInvoice.id }, 'Invoice payment failed');

          await prisma.tenant.update({
            where: { id: failedTenantId },
            data: { subscriptionStatus: 'past_due' },
          });

          await (stripe.invoices as any).retrieveUpcoming({
            subscription: failedInvoice.subscription,
          }).catch((err: unknown) => logger.error({ error: err }, 'Failed to retrieve upcoming invoice'));
        }
        break;
      }

      case 'charge.dispute.created':
      case 'charge.dispute.updated': {
        const dispute = event.data.object as any;
        const chargeId = dispute.charge;
        if (chargeId) {
          try {
            const charge = await stripe.charges.retrieve(chargeId) as any;
            const invoiceId: string | undefined = charge.metadata?.stripeInvoiceId || charge.invoice;
            if (invoiceId) {
              const status = dispute.status;
              const reason = dispute.reason;
              const invoice = await prisma.invoice.findFirst({
                where: { stripeInvoiceId: invoiceId as string },
                select: { id: true, tenantId: true },
              });
              if (invoice) {
                await prisma.invoice.update({
                  where: { id: invoice.id },
                  data: {
                    disputeStatus: status,
                    disputeReason: reason,
                    status: status === 'lost' ? 'DISPUTED_LOST' : 'DISPUTED',
                  },
                });
                if (status === 'lost' && invoice.tenantId) {
                  await prisma.tenant.update({
                    where: { id: invoice.tenantId },
                    data: { subscriptionStatus: 'past_due' },
                  });
                }
                logger.info({ invoiceId: invoice.id, disputeStatus: status }, 'Dispute tracked on invoice');
              }
            }
          } catch (err) {
            logger.error({ error: err, disputeId: dispute.id }, 'Failed to process dispute');
          }
        }
        break;
      }
      case 'customer.subscription.trial_will_end': {
        const trialSub = event.data.object as any;
        const trialTenantId = trialSub.metadata?.tenantId;
        if (trialTenantId) {
          logger.info({ tenantId: trialTenantId }, 'Trial will end soon');
          const tenant = await prisma.tenant.findUnique({ where: { id: trialTenantId }, select: { name: true, contactEmail: true } });
          if (tenant?.contactEmail) {
            const { sendEmail, escapeHtml } = await import('../services/emailService.ts');
            sendEmail({
              to: tenant.contactEmail,
              subject: 'Tu prueba gratuita de Nexora está terminando',
              text: `Hola,\n\nTu prueba gratuita de Nexora está por terminar. Para seguir usando todas las funciones, selecciona un plan.\n\n— Nexora`,
              html: `<p>Hola,</p><p>Tu prueba gratuita de <strong>Nexora</strong> está por terminar. Para seguir usando todas las funciones, selecciona un plan.</p><p>— Nexora</p>`,
            }).catch(err => logger.error({ error: err }, 'Failed to send trial ending email'));
          }
        }
        break;
      }
    }

    res.json({ received: true });
  } catch (dbError) {
    logger.error({ error: dbError, eventId: event.id, type: event.type }, 'Webhook DB sync error');
    await prisma.webhookEvent.delete({ where: { id: event.id } }).catch((cleanupError: unknown) => {
      logger.error({ error: cleanupError, eventId: event.id }, 'Failed to release webhook event for retry');
    });
    res.status(500).send('Error interno de sincronización');
  }
});
