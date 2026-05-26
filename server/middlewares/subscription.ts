import { Request, Response, NextFunction } from 'express';
import { PaymentRequiredError, ForbiddenError } from '../utils/errors.ts';

export const PLAN_FEATURES: Record<string, { maxStaff: number; features: string[] }> = {
  STARTER: {
    maxStaff: 1,
    features: [
      'patients', 'appointments', 'invoices_basic', 'treatments',
      'consents', 'dashboard_basic',
    ],
  },
  PRO: {
    maxStaff: 5,
    features: [
      'patients', 'appointments', 'invoices_advanced', 'treatments',
      'consents', 'dashboard_advanced', 'ai_insights', 'whatsapp',
      'campaigns', 'inventory', 'staff_management', 'firma_digital',
    ],
  },
  PREMIUM: {
    maxStaff: 999,
    features: [
      'patients', 'appointments', 'invoices_advanced', 'treatments',
      'consents', 'dashboard_advanced', 'ai_insights', 'whatsapp',
      'campaigns', 'inventory', 'staff_management', 'firma_digital',
      'clinic_website', 'public_booking', 'patient_portal',
      'analytics', 'support_247',
    ],
  },
};

const FEATURE_PLAN_MAP: Record<string, string[]> = {};
for (const [plan, config] of Object.entries(PLAN_FEATURES)) {
  for (const feature of config.features) {
    if (!FEATURE_PLAN_MAP[feature]) FEATURE_PLAN_MAP[feature] = [];
    FEATURE_PLAN_MAP[feature].push(plan);
  }
}

export const requireActiveSubscription = async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
  if (req.user?.isSuperAdmin) return next();

  if (!req.user || !req.user.tenantId) {
    throw new PaymentRequiredError('Autenticación requerida');
  }

  const isTrialActive = req.user.trialEndsAt && new Date() < new Date(req.user.trialEndsAt);
  const isSubscriptionActive = req.user.subscriptionStatus === 'active';

  if (!isTrialActive && !isSubscriptionActive) {
    throw new PaymentRequiredError(
      'Tu prueba gratuita ha terminado. Selecciona un plan para continuar usando Nexora.'
    );
  }

  next();
};

const PLAN_HIERARCHY: Record<string, number> = {
  STARTER: 0,
  PRO: 1,
  PREMIUM: 2,
};

export function requirePlanFeature(feature: string) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (req.user?.isSuperAdmin) return next();

    const minPlans = FEATURE_PLAN_MAP[feature];
    if (!minPlans) return next();

    const userPlan = req.user?.subscriptionPlan || 'STARTER';
    const userLevel = PLAN_HIERARCHY[userPlan] ?? -1;
    const minLevel = Math.min(
      ...minPlans.map(p => PLAN_HIERARCHY[p] ?? Infinity)
    );

    if (userLevel < minLevel) {
      throw new ForbiddenError(
        `Tu plan actual no incluye esta funcionalidad. Actualiza a ${minPlans[0]} para acceder.`
      );
    }

    next();
  };
}

export function getMaxStaff(plan: string): number {
  return PLAN_FEATURES[plan]?.maxStaff ?? 1;
}
