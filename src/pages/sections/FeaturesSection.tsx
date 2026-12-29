import React from 'react';
import { motion } from 'motion/react';
import {
  Globe,
  Smartphone,
  FileText,
  Smile,
  Heart,
  Brain,
  Apple,
  Camera,
  Stethoscope,
  ArrowRight,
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
    description: 'Organiza citas, pacientes y servicios de tu centro.',
    icon: <Smile className="w-5 h-5" />,
    image: '/images/specialties/dental.jpg',
  },
  {
    slug: 'fisioterapia',
    name: 'Fisioterapia',
    description: 'Mantén la agenda y el seguimiento administrativo ordenados.',
    icon: <Heart className="w-5 h-5" />,
    image: '/images/specialties/fisioterapia.jpg',
  },
  {
    slug: 'psicologos',
    name: 'Psicología',
    description: 'Gestiona solicitudes y datos de contacto desde un único panel.',
    icon: <Brain className="w-5 h-5" />,
    image: '/images/specialties/psicologos.jpg',
  },
  {
    slug: 'nutricion',
    name: 'Nutrición',
    description: 'Centraliza citas, servicios y tareas de recepción.',
    icon: <Apple className="w-5 h-5" />,
    image: '/images/specialties/nutricion.jpg',
  },
  {
    slug: 'estetica',
    name: 'Medicina estética',
    description: 'Organiza la atención y la información administrativa.',
    icon: <Camera className="w-5 h-5" />,
    image: '/images/specialties/estetica.jpg',
  },
  {
    slug: 'general',
    name: 'Policlínica general',
    description: 'Configura los servicios y los datos de tu centro.',
    icon: <Stethoscope className="w-5 h-5" />,
    image: '/images/specialties/general.jpg',
  },
  {
    slug: 'web-clinicas',
    name: 'Desarrollo Web & SEO',
    description: 'Presencia web y solicitudes de cita para tu clínica.',
    icon: <Globe className="w-5 h-5" />,
    image: '/images/specialties/web-clinicas.jpg',
  },
];

const FEATURES = [
  {
    icon: <FileText className="w-5 h-5" />,
    title: 'Agenda y citas',
    description: 'Consulta las citas del centro, registra nuevas solicitudes y mantén la planificación diaria organizada.',
  },
  {
    icon: <Smile className="w-5 h-5" />,
    title: 'Gestión administrativa de pacientes',
    description: 'Mantén los datos de contacto y la información administrativa necesaria para el trabajo de recepción.',
  },
  {
    icon: <Globe className="w-5 h-5" />,
    title: 'Solicitudes de reserva online',
    description: 'Habilita un formulario de solicitud de cita cuando el flujo de tu clínica esté configurado y validado.',
  },
  {
    icon: <Smartphone className="w-5 h-5" />,
    title: 'Demostración de recepción por WhatsApp',
    description: 'Prueba el flujo conversacional en el entorno de demostración. La conexión con WhatsApp Business requiere configuración independiente.',
  },
];

const STEPS = [
  {
    number: '01',
    title: 'Elige tu especialidad',
    description:
      'Configura los datos, servicios y flujos administrativos de tu centro.',
  },
  {
    number: '02',
    title: 'Prueba el flujo de trabajo',
    description:
      'Revisa los apartados principales con información ficticia antes de incorporar datos de pacientes.',
  },
  {
    number: '03',
    title: 'Contrata cuando lo veas',
    description:
      'Revisa la propuesta y las condiciones del servicio antes de ponerlo en marcha.',
  },
];

const INTEGRATIONS = [
  { name: 'Agenda', tag: 'Planificación de citas' },
  { name: 'Pacientes', tag: 'Información administrativa' },
  { name: 'Personal', tag: 'Equipo y permisos' },
  { name: 'Servicios', tag: 'Catálogo del centro' },
  { name: 'Reservas', tag: 'Solicitudes online' },
  { name: 'Configuración', tag: 'Datos y horarios' },
];

type FeaturesSectionProps = {
  navigate: (to: string) => void;
};

export default function FeaturesSection({ navigate }: FeaturesSectionProps) {
  return (
    <>
      {/* Specialties */}
      <section id="especialidades" className="py-20 lg:py-28 bg-slate-50/60 border-y border-slate-200/70">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
          <div className="max-w-2xl mb-12">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#008477] mb-3">
              Elige tu especialidad
            </p>
            <h2 className="text-3xl lg:text-4xl font-semibold tracking-tight text-slate-900">
              Una configuración adaptada a cada clínica
            </h2>
            <p className="mt-4 text-slate-600 leading-relaxed">
              La configuración se adapta al tipo de centro. Empieza por los procesos administrativos
              que necesitas y activa únicamente los apartados que vayas a utilizar.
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
              Lo esencial para organizar tu clínica
            </h2>
            <p className="mt-4 text-slate-600 leading-relaxed">
              Sin saltar entre cuatro aplicaciones. Agenda, pacientes, personal y solicitudes de reserva en un mismo entorno.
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
              Herramientas del día a día
            </p>
            <h2 className="text-3xl lg:text-4xl font-semibold tracking-tight text-slate-900">
              Los apartados principales de Nexora
            </h2>
            <p className="mt-4 text-slate-600 leading-relaxed">
              Los módulos que ayudan a organizar el trabajo administrativo de la clínica.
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
