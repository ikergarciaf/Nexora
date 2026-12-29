import Stripe from 'stripe';
import logger from './logger.ts';

let stripeClient: Stripe | null = null;

export function getStripe(): Stripe {
  if (!stripeClient) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) {
      logger.warn('STRIPE_SECRET_KEY environment variable is missing. Payments will not work.');
      throw new Error('Stripe secret key is not configured');
    }
    stripeClient = new Stripe(key, {
      maxNetworkRetries: 3,
      timeout: 30000,
    });
  }
  return stripeClient;
}

export function validateStripePrices(): string[] {
  const warnings: string[] = [];
  const plans = ['STARTER', 'PRO', 'PREMIUM'] as const;
  for (const plan of plans) {
    const monthKey = `STRIPE_PRICE_${plan}`;
    const yearKey = `STRIPE_PRICE_${plan}_YEAR`;
    const monthPrice = process.env[monthKey];
    const yearPrice = process.env[yearKey];
    if (monthPrice && yearPrice && monthPrice === yearPrice) {
      warnings.push(`${monthKey} y ${yearKey} tienen el mismo ID. Crea precios anuales separados en Stripe.`);
    }
  }
  return warnings;
}

export type BillingInterval = 'month' | 'year';

export interface PlanConfig {
  name: string;
  priceIds: Record<BillingInterval, string>;
  features: string[];
}

export const PRICING_PLANS: Record<string, PlanConfig> = {
  STARTER: {
    name: 'Starter',
    priceIds: {
      month: process.env.STRIPE_PRICE_STARTER || '',
      year: process.env.STRIPE_PRICE_STARTER_YEAR || '',
    },
    features: [
      'Agenda y gestión de citas',
      'Gestión administrativa de pacientes',
      'Configuración de servicios y clínica',
      'Panel de actividad',
      'Acceso al panel del centro',
    ],
  },
  PRO: {
    name: 'Pro',
    priceIds: {
      month: process.env.STRIPE_PRICE_PRO || '',
      year: process.env.STRIPE_PRICE_PRO_YEAR || '',
    },
    features: [
      'Todo lo incluido en Starter',
      'Gestión de equipo y permisos',
      'Herramientas de seguimiento administrativo',
      'Solicitudes de reserva con revisión manual',
      'Acompañamiento de puesta en marcha',
    ],
  },
  PREMIUM: {
    name: 'Premium',
    priceIds: {
      month: process.env.STRIPE_PRICE_PREMIUM || '',
      year: process.env.STRIPE_PRICE_PREMIUM_YEAR || '',
    },
    features: [
      'Todo lo incluido en Pro',
      'Diseño web para clínica bajo proyecto',
      'Configuración de solicitudes de cita',
      'Acompañamiento de configuración',
      'Soporte según propuesta',
    ],
  },
};

export function getPlanByPriceId(priceId: string): string | null {
  for (const [key, plan] of Object.entries(PRICING_PLANS)) {
    if (Object.values(plan.priceIds).includes(priceId)) return key;
  }
  return null;
}
