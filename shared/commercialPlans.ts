export const COMMERCIAL_PLANS = {
  STARTER: {
    name: 'Starter',
    description: 'Para organizar la agenda y la recepción de un centro.',
    monthly: 29,
    yearly: 24,
    popular: false,
    features: ['Agenda y gestión de citas', 'Datos administrativos de pacientes', 'Servicios y preferencias del centro', 'Gestión de equipo', 'Panel de actividad'],
  },
  PRO: {
    name: 'Pro',
    description: 'Para centros que necesitan ayuda en la puesta en marcha.',
    monthly: 59,
    yearly: 49,
    popular: true,
    features: ['Todo lo incluido en Starter', 'Puesta en marcha asistida según propuesta', 'Revisión del flujo de recepción según propuesta'],
  },
  PREMIUM: {
    name: 'Premium',
    description: 'Para centros que también buscan apoyo con su presencia web.',
    monthly: 89,
    yearly: 75,
    popular: false,
    features: ['Todo lo incluido en Pro', 'Diseño web bajo proyecto y propuesta', 'Alcance y mantenimiento acordados por separado'],
  },
} as const;

export type CommercialPlanKey = keyof typeof COMMERCIAL_PLANS;
export const COMMERCIAL_PLAN_KEYS = Object.keys(COMMERCIAL_PLANS) as CommercialPlanKey[];
