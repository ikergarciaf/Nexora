import { useState } from 'react';
import { motion } from 'motion/react';
import { Check, ArrowRight } from 'lucide-react';

const PLANS = [
  {
    name: 'Starter',
    description: 'Para profesionales que quieren organizar su agenda y recepción.',
    monthly: 29,
    yearly: 24,
    features: [
      'Gestión administrativa de pacientes',
      'Agenda y gestión de citas',
      'Configuración de servicios y horarios',
      'Panel de actividad',
      'Acceso desde navegador',
      '1 profesional',
    ],
    cta: 'Solicitar este plan',
    highlighted: false,
  },
  {
    name: 'Pro',
    description: 'Para centros que trabajan con varios miembros del equipo.',
    monthly: 59,
    yearly: 49,
    features: [
      'Todo lo de Starter',
      'Hasta 5 profesionales',
      'Gestión de equipo y permisos',
      'Reservas públicas configurables',
      'Configuración guiada del centro',
      'Herramientas de seguimiento administrativo',
      'Todo lo incluido en Starter',
      'Hasta 5 profesionales',
      'Acompañamiento de puesta en marcha',
    ],
    cta: 'Comprar',
    highlighted: true,
  },
  {
    name: 'Web Pro',
    description: 'Para centros que también necesitan presencia web.',
    monthly: 89,
    yearly: 75,
    features: [
      'Todo el plan Pro',
      'Servicios adicionales bajo propuesta',
      'Diseño web para clínica bajo proyecto',
      'Configuración de solicitudes de cita',
      'Revisión inicial de presencia local',
      'Todo lo incluido en Pro',
      'Acompañamiento de configuración',
      'Alcance y soporte definidos en propuesta',
    ],
    cta: 'Comprar',
    highlighted: false,
  },
];

function BillingToggle({
  billing,
  onChange,
}: {
  billing: 'monthly' | 'yearly';
  onChange: (b: 'monthly' | 'yearly') => void;
}) {
  return (
    <div className="inline-flex p-1 rounded-lg bg-slate-100 ring-1 ring-slate-200/80 relative">
      {(['monthly', 'yearly'] as const).map((b) => (
        <button
          key={b}
          onClick={() => onChange(b)}
          className={`relative h-8 px-4 rounded-md text-[13px] font-medium transition-colors ${
            billing === b ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          {b === 'monthly' ? 'Mensual' : 'Anual'}
        </button>
      ))}

    </div>
  );
}

type PricingSectionProps = {
  openModal: (type: 'demo' | 'contract' | 'forgot-password' | null, data?: Record<string, string>) => void;
};

export default function PricingSection({ openModal }: PricingSectionProps) {
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('yearly');

  return (
    <>
      {/* Pricing */}
      <section id="precios" className="py-20 lg:py-28">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
          <div className="max-w-2xl mb-12">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#008477] mb-3">
              Precios
            </p>
            <h2 className="text-3xl lg:text-4xl font-semibold tracking-tight text-slate-900">
              Tarifas simples, sin sorpresas
            </h2>
            <p className="mt-4 text-slate-600 leading-relaxed">
              Precios de referencia. La propuesta final, los servicios incluidos y las condiciones se confirman antes de contratar.
            </p>
          </div>

          <div className="flex items-center gap-3 mb-10">
            <BillingToggle billing={billing} onChange={setBilling} />
            {billing === 'yearly' && (
              <span className="text-[12px] font-medium text-emerald-700 bg-emerald-50 ring-1 ring-emerald-100 px-2 py-0.5 rounded">
                Ahorra hasta 168€/año
              </span>
            )}
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            {PLANS.map((plan) => (
              <motion.div
                key={plan.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.4 }}
                className={`relative p-7 rounded-2xl bg-white ring-1 transition-all flex flex-col ${
                  plan.highlighted
                    ? 'ring-slate-900 shadow-sm'
                    : 'ring-slate-200/70 hover:ring-slate-300'
                }`}
              >
                {plan.highlighted && (
                  <div className="absolute -top-2.5 left-7 px-2 py-0.5 rounded text-[11px] font-medium bg-slate-900 text-white">
                    Recomendado
                  </div>
                )}
                <h3 className="text-lg font-semibold text-slate-900">{plan.name}</h3>
                <p className="mt-1 text-[13.5px] text-slate-500 leading-relaxed min-h-[40px]">
                  {plan.description}
                </p>
                <div className="mt-6">
                  {billing === 'monthly' ? (
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-4xl font-semibold tracking-tight text-slate-900">{plan.monthly}€</span>
                      <span className="text-[13px] text-slate-500">/mes</span>
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-baseline gap-2.5">
                        <span className="text-4xl font-semibold tracking-tight text-slate-900">{plan.yearly}€</span>
                        <span className="text-[13px] text-slate-500">/mes</span>
                        {plan.monthly > plan.yearly && (
                          <span className="text-lg text-slate-300 line-through">{plan.monthly}€</span>
                        )}
                      </div>
                      {plan.monthly > plan.yearly && (
                        <div className="mt-1">
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
                            Ahorras {(plan.monthly - plan.yearly) * 12}€/año
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
                <div className="mt-6 flex flex-col gap-2">
                  <button
                    onClick={() => openModal('demo', { plan: plan.name === 'Web Pro' ? 'PREMIUM' : plan.name === 'Pro' ? 'PRO' : 'STARTER' })}
                    className="w-full h-11 rounded-lg text-[14px] font-medium transition-colors bg-slate-900 text-white hover:bg-[#008477]"
                  >
                    Comprar
                  </button>
                  <button
                    onClick={() => openModal('demo')}
                    className="w-full h-11 rounded-lg text-[13px] font-medium transition-colors ring-1 ring-slate-300 text-slate-500 hover:text-slate-700 hover:bg-slate-50"
                  >
                    Solicitar demostración
                  </button>
                </div>
                <ul className="mt-7 space-y-3 border-t border-slate-100 pt-6">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-[14px] text-slate-700">
                      <Check className="w-4 h-4 mt-0.5 text-[#008477] shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 lg:py-28">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
          <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 px-8 py-14 lg:px-14 lg:py-20 text-center">
            <h2 className="text-3xl lg:text-4xl font-semibold tracking-tight text-white">
              Encuentra el plan adecuado para tu clínica.
            </h2>
            <p className="mt-3 text-slate-300 max-w-xl mx-auto">
              Cuéntanos cómo trabaja tu clínica y revisaremos contigo qué funciones encajan y qué configuración necesitas.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={() => openModal('demo')}
                className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-lg bg-white text-slate-900 text-[15px] font-medium hover:bg-slate-100 hover:scale-[1.02] transition-all"
              >
                Solicitar demo <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() =>
                  document.getElementById('precios')?.scrollIntoView({ behavior: 'smooth' })
                }
                className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-lg bg-white/0 ring-1 ring-white/20 text-white text-[15px] font-medium hover:bg-white/5 hover:scale-[1.02] transition-all"
              >
                Ver precios
              </button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
