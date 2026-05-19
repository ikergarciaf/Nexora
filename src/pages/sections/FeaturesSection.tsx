import React from 'react';
import { motion } from 'motion/react';
import {
  Globe,
  Smartphone,
  FileText,
  Sparkles,
  Smile,
  Heart,
  Brain,
  Apple,
  Camera,
  Stethoscope,
  ArrowRight,
  Check,
  X,
} from 'lucide-react';

type SpecialtyCard = {
  slug: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  image: string;
};

const SPECIALTIES: SpecialtyCard[] = [
  {
    slug: 'dental',
    name: 'Clínicas dentales',
    description: 'Odontograma digital, presupuestos por fases y firma online.',
    icon: <Smile className="w-5 h-5" />,
    image: '/images/specialties/dental.jpg',
  },
  {
    slug: 'fisioterapia',
    name: 'Fisioterapia',
    description: 'Mapa de dolor, bonos de sesiones y planes de ejercicio.',
    icon: <Heart className="w-5 h-5" />,
    image: '/images/specialties/fisioterapia.jpg',
  },
  {
    slug: 'psicologos',
    name: 'Psicología',
    description: 'Notas cifradas, escalas DSM-V y teleconsulta segura.',
    icon: <Brain className="w-5 h-5" />,
    image: '/images/specialties/psicologos.jpg',
  },
  {
    slug: 'nutricion',
    name: 'Nutrición',
    description: 'Diseñador de dietas IA, antropometría y portal de recetas.',
    icon: <Apple className="w-5 h-5" />,
    image: '/images/specialties/nutricion.jpg',
  },
  {
    slug: 'estetica',
    name: 'Medicina estética',
    description: 'Antes y después fotográfico, lotes y CRM de fidelización.',
    icon: <Camera className="w-5 h-5" />,
    image: '/images/specialties/estetica.jpg',
  },
  {
    slug: 'general',
    name: 'Policlínica general',
    description: 'Historia clínica universal, receta electrónica y CIE-10.',
    icon: <Stethoscope className="w-5 h-5" />,
    image: '/images/specialties/general.jpg',
  },
  {
    slug: 'web-clinicas',
    name: 'Desarrollo Web & SEO',
    description: 'Web médica profesional conectada a tu agenda con reserva online.',
    icon: <Globe className="w-5 h-5" />,
    image: '/images/specialties/web-clinicas.jpg',
  },
];

const CLIENT_LOGOS = [
  'Clínica Aurora',
  'Centro Médico Vital',
  'Dental Rivas',
  'Movimiento Fisio',
  'Nutri+',
  'Clínica Estética Soler',
];

const FEATURES = [
  {
    icon: <Globe className="w-5 h-5" />,
    title: 'Web Médica Personalizada',
    description:
      'Diseñamos y desarrollamos el sitio web oficial de tu clínica. Totalmente optimizado para buscadores (SEO) y conectado a tu agenda Nexora. Desde 399€ pago único.',
  },
  {
    icon: <Smartphone className="w-5 h-5" />,
    title: 'Secretaria IA en WhatsApp',
    description:
      'Tus pacientes agendan, cancelan o mueven citas por WhatsApp 24/7 sin que tú muevas un dedo. Nexora AI entiende el lenguaje natural.',
  },
  {
    icon: <FileText className="w-5 h-5" />,
    title: 'Historia clínica flexible',
    description:
      'Visión 360 del paciente con módulos específicos por especialidad. Firma digital de consentimientos integrada.',
  },
  {
    icon: <Sparkles className="w-5 h-5" />,
    title: 'Resúmenes Médicos IA',
    description:
      'Ahorra horas de documentación. Nuestra IA genera resúmenes clínicos precisos a partir de tus notas de sesión.',
  },
];

const STEPS = [
  {
    number: '01',
    title: 'Elige tu especialidad',
    description:
      'Cada especialidad tiene su propio entorno con las herramientas que realmente necesitas.',
  },
  {
    number: '02',
    title: 'Prueba 14 días gratis',
    description:
      'Sin tarjeta de crédito. Tu equipo trabaja desde el primer día con datos reales.',
  },
  {
    number: '03',
    title: 'Contrata cuando lo veas',
    description:
      'Plan mensual o anual, sin permanencia. Cancela cuando quieras y conserva tus datos.',
  },
];

const INTEGRATIONS = [
  { name: 'Stripe', tag: 'Cobros y suscripciones' },
  { name: 'WhatsApp', tag: 'Recordatorios al paciente' },
  { name: 'Email', tag: 'Notificaciones automáticas' },
  { name: 'PDF', tag: 'Facturación y documentos' },
  { name: 'Google', tag: 'Inicio de sesión' },
  { name: 'Gemini AI', tag: 'Asistente inteligente' },
];

const COMPARISON = [
  { feature: 'Específico por especialidad', nexora: true, excel: false, generico: false },
  { feature: 'Recordatorios automáticos', nexora: true, excel: false, generico: true },
  { feature: 'Facturación y cobros integrados', nexora: true, excel: false, generico: true },
  { feature: 'IA clínica integrada', nexora: true, excel: false, generico: false },
  { feature: 'Datos cifrados en la UE', nexora: true, excel: false, generico: true },
  { feature: 'Sin permanencia', nexora: true, excel: true, generico: false },
  { feature: 'Importación de pacientes CSV', nexora: true, excel: false, generico: false },
];

function cell(value: boolean, highlight: boolean) {
  if (value) {
    return (
      <span
        className={`inline-flex items-center justify-center w-6 h-6 rounded-full ${
          highlight ? 'bg-[#008477]/10 text-[#008477]' : 'bg-emerald-50 text-emerald-600'
        }`}
      >
        <Check className="w-3.5 h-3.5" />
      </span>
    );
  }
  return (
    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 text-slate-400">
      <X className="w-3.5 h-3.5" />
    </span>
  );
}

type FeaturesSectionProps = {
  navigate: (to: string) => void;
};

export default function FeaturesSection({ navigate }: FeaturesSectionProps) {
  return (
    <>
      {/* Trust bar */}
      <section className="py-12 border-y border-slate-200/70 bg-white">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
          <p className="text-center text-[12px] font-semibold uppercase tracking-[0.16em] text-slate-400 mb-6">
            Construido junto a clínicas reales en España
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-y-4 gap-x-8 items-center">
            {CLIENT_LOGOS.map((name) => (
              <div
                key={name}
                className="text-center text-[13.5px] font-semibold tracking-tight text-slate-400/90 hover:text-slate-600 transition-colors"
              >
                {name}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Specialties */}
      <section id="especialidades" className="py-20 lg:py-28 bg-slate-50/60 border-y border-slate-200/70">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
          <div className="max-w-2xl mb-12">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#008477] mb-3">
              Elige tu especialidad
            </p>
            <h2 className="text-3xl lg:text-4xl font-semibold tracking-tight text-slate-900">
              Una versión de Nexora para cada clínica
            </h2>
            <p className="mt-4 text-slate-600 leading-relaxed">
              Cada especialidad tiene su propia base de datos y herramientas específicas. Sin
              menús innecesarios ni funciones que nunca usarás.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {SPECIALTIES.map((s) => (
              <motion.div
                key={s.slug}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.4 }}
              >
              <button
                onClick={() => navigate(`/soluciones/${s.slug}`)}
                className="group relative text-left rounded-xl bg-white ring-1 ring-slate-200/70 hover:ring-[#008477]/40 hover:-translate-y-0.5 hover:shadow-sm transition-all overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
                  <img
                    src={s.image}
                    alt={s.name}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/30 via-transparent to-transparent" />
                  <div className="absolute top-3 left-3 w-8 h-8 rounded-lg bg-white/90 backdrop-blur text-[#008477] flex items-center justify-center ring-1 ring-white">
                    {s.icon}
                  </div>
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-start justify-between mb-1.5 gap-2">
                    <h3 className="font-semibold text-[16px] text-slate-900">{s.name}</h3>
                    <ArrowRight className="w-4 h-4 mt-1 text-slate-300 group-hover:text-[#008477] group-hover:translate-x-0.5 transition-all shrink-0" />
                  </div>
                  <p className="text-[13.5px] text-slate-500 leading-relaxed">{s.description}</p>
                </div>
              </button>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Comparison */}
      <section className="py-20 lg:py-28">
        <div className="max-w-5xl mx-auto px-6">
          <div className="max-w-2xl mb-12">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#008477] mb-3">
              ¿Por qué Nexora?
            </p>
            <h2 className="text-3xl lg:text-4xl font-semibold tracking-tight text-slate-900">
              Específico para tu especialidad
            </h2>
            <p className="mt-4 text-slate-600 leading-relaxed">
              Una herramienta hecha para clínicas: con módulos pensados por especialidad, sin
              renunciar a la simpleza de un Excel ni a la potencia de un software médico.
            </p>
          </div>

          <div className="overflow-x-auto rounded-xl ring-1 ring-slate-200/70 bg-white">
            <table className="w-full text-left text-[14px] min-w-[640px]">
              <thead className="bg-slate-50/70 text-[12px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                <tr>
                  <th scope="col" className="py-4 px-5 font-semibold">Característica</th>
                  <th scope="col" className="py-4 px-5 font-semibold text-[#008477]">Nexora</th>
                  <th scope="col" className="py-4 px-5 font-semibold">Excel / papel</th>
                  <th scope="col" className="py-4 px-5 font-semibold">Software genérico</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {COMPARISON.map((row) => (
                  <tr key={row.feature}>
                    <td className="py-4 px-5 text-slate-700">{row.feature}</td>
                    <td className="py-4 px-5">{cell(row.nexora, true)}</td>
                    <td className="py-4 px-5">{cell(row.excel, false)}</td>
                    <td className="py-4 px-5">{cell(row.generico, false)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Steps */}
      <section className="py-20 lg:py-28">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
          <div className="max-w-2xl mb-14">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#008477] mb-3">
              Cómo funciona
            </p>
            <h2 className="text-3xl lg:text-4xl font-semibold tracking-tight text-slate-900">
              Tres pasos para empezar a trabajar
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8 md:gap-10">
            {STEPS.map((step) => (
              <motion.div
                key={step.number}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.4 }}
                className="relative"
              >
                <div className="text-[12px] font-mono text-[#008477] mb-4 tracking-widest">
                  {step.number}
                </div>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">{step.title}</h3>
                <p className="text-[14.5px] text-slate-500 leading-relaxed">{step.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 lg:py-28 bg-slate-50/60 border-y border-slate-200/70">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
          <div className="max-w-2xl mb-14">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#008477] mb-3">
              Todo en un sitio
            </p>
            <h2 className="text-3xl lg:text-4xl font-semibold tracking-tight text-slate-900">
              Las funciones que tu clínica usa cada día
            </h2>
            <p className="mt-4 text-slate-600 leading-relaxed">
              Sin saltar entre cuatro aplicaciones. Agenda, ficha clínica, facturación e IA
              integradas y conectadas entre sí.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {FEATURES.map((f) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.4 }}
                className="p-6 rounded-xl bg-white ring-1 ring-slate-200/70 hover:-translate-y-0.5 hover:shadow-sm transition-all hover:ring-slate-300"
              >
                <div className="w-9 h-9 rounded-lg bg-[#008477]/10 text-[#008477] flex items-center justify-center mb-4">
                  {f.icon}
                </div>
                <h3 className="font-semibold text-[16px] text-slate-900 mb-1.5">{f.title}</h3>
                <p className="text-[14px] text-slate-500 leading-relaxed">{f.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Integrations */}
      <section className="py-20 lg:py-28">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
          <div className="max-w-2xl mb-12">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#008477] mb-3">
              Conectado con tu stack
            </p>
            <h2 className="text-3xl lg:text-4xl font-semibold tracking-tight text-slate-900">
              Integraciones que ya usas
            </h2>
            <p className="mt-4 text-slate-600 leading-relaxed">
              Nexora habla con las herramientas con las que ya trabajas. Cobros, agenda,
              recordatorios y facturación electrónica sincronizados.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {INTEGRATIONS.map((it) => (
              <div
                key={it.name}
                className="flex items-center gap-4 p-4 rounded-xl bg-white ring-1 ring-slate-200/70 hover:ring-slate-300 transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-slate-50 ring-1 ring-slate-200/70 flex items-center justify-center text-[12px] font-semibold text-slate-700">
                  {it.name.charAt(0)}
                </div>
                <div>
                  <div className="text-[14px] font-semibold text-slate-900">{it.name}</div>
                  <div className="text-[12.5px] text-slate-500">{it.tag}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

export { SPECIALTIES };
