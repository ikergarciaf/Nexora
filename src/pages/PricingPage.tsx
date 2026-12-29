import { useState } from 'react';
import { motion } from 'motion/react';
import { Check, ArrowRight, Sparkles, Zap, CalendarDays, Users, Globe, ChevronDown } from 'lucide-react';
import { FrontendNavbar } from '../components/FrontendNavbar';
import { useModal } from '../components/ModalContext';

const PLANS = [
  {
    name: 'Starter',
    description: 'Para profesionales que quieren organizar su agenda y recepción.',
    monthly: 29,
    yearly: 24,
    features: ['Agenda y gestión de citas', 'Gestión administrativa de pacientes', 'Configuración de servicios y zona horaria', 'Panel de actividad', 'Acceso desde navegador', 'Configuración básica del centro'],
    popular: false,
    icon: CalendarDays,
  },
  {
    name: 'Pro',
    description: 'Para centros que trabajan con varios miembros del equipo.',
    monthly: 59,
    yearly: 49,
    features: ['Todo lo incluido en Starter', 'Gestión de equipo y permisos', 'Herramientas de seguimiento administrativo', 'Acompañamiento de puesta en marcha'],
    popular: true,
    icon: Users,
  },
  {
    name: 'Premium',
    description: 'Para centros que también necesitan presencia web.',
    monthly: 89,
    yearly: 75,
    features: ['Todo lo incluido en Pro', 'Diseño web para clínica bajo proyecto', 'Revisión inicial de presencia local', 'Acompañamiento de configuración', 'Alcance y soporte definidos en propuesta'],
    popular: false,
    icon: Globe,
  },
];

const FAQ = [
  { question: '¿Cómo puedo empezar?', answer: 'Solicita una demostración. Revisaremos cómo trabaja tu clínica y prepararemos una propuesta con las funciones y el alcance que realmente necesites.' },
  { question: '¿Los precios son definitivos?', answer: 'Son importes de referencia. El precio final, la periodicidad, los impuestos y las condiciones se confirman por escrito antes de contratar.' },
  { question: '¿WhatsApp está conectado?', answer: 'No por defecto. El panel incluye una demostración interna; la conexión con WhatsApp Business requiere configuración, verificación y pruebas independientes.' },
  { question: '¿Puedo aceptar reservas online?', answer: 'Todavía no. La activación está bloqueada hasta disponer de horarios semanales, festivos y disponibilidad por profesional. Por ahora, las citas se gestionan desde el panel.' },
  { question: '¿Puedo almacenar historias clínicas?', answer: 'No en el MVP actual. Nexora se centra en agenda y gestión administrativa; no introduzcas diagnósticos, recetas, informes ni historias clínicas.' },
  { question: '¿Qué incluye la puesta en marcha?', answer: 'Se concreta en la propuesta según el número de usuarios, los procesos que quieras configurar y las integraciones que se validen.' },
];

export default function PricingPage() {
  const { openModal } = useModal();
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('monthly');
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans antialiased">
      <FrontendNavbar />
      <main>
        <section className="pt-32 pb-20 lg:pt-40 lg:pb-24">
          <div className="mx-auto w-full max-w-7xl px-6 lg:px-8">
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mx-auto mb-12 max-w-3xl text-center">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 ring-1 ring-teal-100">
                <Sparkles className="h-3.5 w-3.5" /> Planes de referencia
              </div>
              <h1 className="text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">Una propuesta clara para tu clínica</h1>
              <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Compara los niveles de servicio y solicita una propuesta. Confirmaremos contigo el alcance, las condiciones y las funciones disponibles antes de contratar.
              </p>
            </motion.div>

            <div className="mb-10 flex flex-wrap items-center justify-center gap-3">
              <div className="inline-flex rounded-xl bg-slate-100 p-1 ring-1 ring-slate-200">
                {(['monthly', 'yearly'] as const).map((value) => (
                  <button key={value} type="button" aria-pressed={billing === value} onClick={() => setBilling(value)} className={`rounded-lg px-5 py-2 text-sm font-medium transition-colors ${billing === value ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
                    {value === 'monthly' ? 'Mensual' : 'Modalidad anual'}
                  </button>
                ))}
              </div>
              {billing === 'yearly' && <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-100"><Zap className="h-3.5 w-3.5" /> Ahorro de referencia de hasta 168€/año</span>}
            </div>

            <div className="grid gap-5 lg:grid-cols-3">
              {PLANS.map((plan, index) => {
                const Icon = plan.icon;
                const price = billing === 'yearly' ? plan.yearly : plan.monthly;
                return (
                  <motion.article key={plan.name} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.08 }} className={`relative flex flex-col rounded-2xl border bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/5 ${plan.popular ? 'border-teal-300 ring-1 ring-teal-200' : 'border-slate-200'}`}>
                    {plan.popular && <span className="absolute -top-3 left-7 rounded-full bg-teal-700 px-3 py-1 text-[11px] font-semibold text-white">Recomendado</span>}
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700"><Icon className="h-5 w-5" /></div>
                      <h2 className="text-lg font-semibold text-slate-950">{plan.name}</h2>
                    </div>
                    <p className="mt-4 min-h-10 text-sm leading-relaxed text-slate-600">{plan.description}</p>
                    <div className="mt-6 flex items-baseline gap-2">
                      <span className="text-4xl font-semibold tracking-tight text-slate-950">{price}€</span>
                      <span className="text-sm text-slate-500">/mes {billing === 'yearly' ? 'equivalente' : ''}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{billing === 'yearly' ? 'Modalidad anual · importe total a confirmar' : 'Modalidad mensual · importe de referencia'}</p>
                    <button onClick={() => openModal('demo', { type: 'quote', plan: plan.name === 'Premium' ? 'PREMIUM' : plan.name === 'Pro' ? 'PRO' : 'STARTER', interval: billing === 'yearly' ? 'year' : 'month' })} className={`mt-7 inline-flex h-12 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${plan.popular ? 'bg-teal-700 text-white hover:bg-teal-800' : 'bg-slate-950 text-white hover:bg-teal-700'}`}>
                      Solicitar este plan <ArrowRight className="h-4 w-4" />
                    </button>
                    <ul className="mt-7 space-y-3">
                      {plan.features.map((feature) => <li key={feature} className="flex items-start gap-2.5 text-sm text-slate-600"><Check className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" /><span>{feature}</span></li>)}
                    </ul>
                  </motion.article>
                );
              })}
            </div>
            <p className="mx-auto mt-8 max-w-3xl text-center text-xs leading-relaxed text-slate-500">
              Los importes y prestaciones de esta página son orientativos. No se realiza ningún cargo al solicitar información o una demostración. La oferta contractual confirmará los servicios, impuestos, periodicidad, soporte y condiciones.
            </p>
          </div>
        </section>

        <section className="border-y border-slate-200 bg-slate-50 py-20">
          <div className="mx-auto max-w-3xl px-6 lg:px-8">
            <h2 className="text-center text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Preguntas frecuentes</h2>
            <div className="mt-9 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white px-6">
              {FAQ.map((item, index) => (
                <div key={item.question} className="py-5">
                  <button onClick={() => setOpenFaq(openFaq === index ? null : index)} aria-expanded={openFaq === index} className="flex w-full items-center justify-between gap-4 text-left text-sm font-semibold text-slate-900">
                    {item.question}<ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${openFaq === index ? 'rotate-180' : ''}`} />
                  </button>
                  {openFaq === index && <p className="mt-3 pr-8 text-sm leading-relaxed text-slate-600">{item.answer}</p>}
                </div>
              ))}
            </div>
            <div className="mt-10 text-center">
              <button onClick={() => openModal('demo', { type: 'quote' })} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-slate-950 px-6 text-sm font-semibold text-white transition hover:bg-teal-700">Solicitar demostración <ArrowRight className="h-4 w-4" /></button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
