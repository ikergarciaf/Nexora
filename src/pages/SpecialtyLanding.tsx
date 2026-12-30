import { useParams } from 'react-router-dom';
import { useModal } from '../components/ModalContext';
import { FrontendNavbar } from '../components/FrontendNavbar';
import { CalendarDays, Users, ClipboardList, Globe, ArrowRight, CheckCircle2, Activity } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCommercialAvailability } from '../hooks/useCommercialAvailability';

const SPECIALTY_LABELS: Record<string, string> = {
  dental: 'clínicas dentales',
  fisioterapia: 'centros de fisioterapia',
  psicologos: 'centros de psicología',
  nutricion: 'centros de nutrición',
  estetica: 'clínicas de medicina estética',
  general: 'policlínicas y centros médicos',
};

const CORE_FEATURES = [
  { icon: CalendarDays, title: 'Agenda y citas', description: 'Consulta la planificación, registra solicitudes y mantén el estado de cada cita actualizado.' },
  { icon: Users, title: 'Gestión administrativa', description: 'Organiza los datos de contacto y la información necesaria para el trabajo diario de recepción.' },
  { icon: ClipboardList, title: 'Servicios y preferencias', description: 'Configura los servicios del centro y sus preferencias básicas.' },
  { icon: Activity, title: 'Panel de actividad', description: 'Consulta las citas, los pacientes y la actividad reciente del centro.' },
];

const RECEPTION_GUIDES: Record<string, { title: string; steps: string[] }> = {
  dental: {
    title: 'Un día en recepción dental',
    steps: ['Configura los servicios habituales, como primera visita y revisión.', 'Organiza las citas de cada profesional desde la agenda.', 'Consulta los datos de contacto y actualiza el estado de cada cita.'],
  },
  fisioterapia: {
    title: 'Un día en recepción de fisioterapia',
    steps: ['Define los servicios que ofrece el centro, como valoración y sesión.', 'Consulta la agenda del equipo para organizar las próximas visitas.', 'Localiza el contacto administrativo y actualiza las citas del día.'],
  },
  estetica: {
    title: 'Un día en recepción de estética',
    steps: ['Prepara el catálogo de servicios que gestiona recepción.', 'Organiza las citas por profesional y consulta la planificación.', 'Revisa los datos de contacto y mantén actualizado el estado de las citas.'],
  },
};

export default function SpecialtyLanding() {
  const { specialty = 'general' } = useParams<{ specialty: string }>();
  const { openModal } = useModal();
  const availability = useCommercialAvailability();
  const isWebService = specialty === 'web-clinicas';
  const label = SPECIALTY_LABELS[specialty] || 'clínicas y centros de salud';
  const title = isWebService ? 'Una web profesional para tu clínica' : `Gestión diaria para ${label}`;
  const description = isWebService
    ? 'Diseñamos una presencia web clara y adaptable a móviles para presentar tu centro y facilitar el contacto. El alcance, las integraciones y el mantenimiento se definen contigo antes de empezar.'
    : 'Nexora reúne la agenda, las solicitudes de cita y la gestión administrativa en un panel sencillo. Configura el entorno de tu centro y trabaja con una visión más clara del día a día.';
  const features = isWebService
    ? [
        { icon: Globe, title: 'Diseño adaptable', description: 'Una web clara y funcional para ordenador, tablet y móvil.' },
        { icon: ClipboardList, title: 'Información del centro', description: 'Presenta servicios, horarios, ubicación y formas de contacto.' },
        { icon: CalendarDays, title: 'Contacto y solicitudes', description: 'Incluye formularios o enlaces de reserva según el alcance acordado.' },
        { icon: CheckCircle2, title: 'Puesta en marcha', description: 'Revisamos contigo contenido, dominio, publicación y mantenimiento.' },
      ]
    : CORE_FEATURES;

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <FrontendNavbar />
      <main>
        <section className="relative overflow-hidden bg-gradient-to-br from-slate-50 via-white to-teal-50/70 pt-32 pb-20 lg:pt-40 lg:pb-28">
          <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-teal-200/30 blur-3xl" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-6 lg:grid-cols-[1.1fr_.9fr] lg:px-8">
            <div className="max-w-2xl">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 ring-1 ring-teal-100">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-600" />
                {isWebService ? 'Servicio de diseño web' : 'Gestión para clínicas'}
              </div>
              <h1 className="text-4xl font-semibold leading-tight tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">{title}</h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-600">{description}</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                {!isWebService && availability?.trial && <Link to={`/prueba?especialidad=${encodeURIComponent(specialty)}`} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-teal-700 px-6 text-sm font-semibold text-white transition hover:bg-teal-800">Probar 14 días gratis <ArrowRight className="h-4 w-4" /></Link>}
                <button onClick={() => openModal('demo', { type: 'quote', specialty })} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-slate-950 px-6 text-sm font-semibold text-white shadow-lg shadow-slate-900/10 transition hover:bg-teal-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700">
                  Solicitar una demostración <ArrowRight className="h-4 w-4" />
                </button>
                <a href="/#precios" className="inline-flex h-12 items-center justify-center rounded-xl bg-white px-6 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50">Consultar planes</a>
              </div>
              <p className="mt-4 text-xs leading-relaxed text-slate-500">La disponibilidad de cada función y de las integraciones se confirma durante la puesta en marcha.</p>
            </div>
            <div className="relative">
              <div className="absolute -inset-5 rounded-[2rem] bg-gradient-to-br from-teal-200/50 to-sky-100/40 blur-2xl" />
              <div className="relative rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_30px_80px_-40px_rgba(15,23,42,.35)]">
                <div className="mb-6 flex items-center justify-between">
                  <div><p className="text-xs font-semibold uppercase tracking-[.16em] text-slate-400">Panel de clínica</p><h2 className="mt-1 text-lg font-semibold text-slate-900">Vista general</h2></div>
                  <span className="rounded-full bg-teal-50 px-3 py-1 text-[11px] font-semibold text-teal-700">Demo visual</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: 'Agenda', value: 'Citas del centro', icon: CalendarDays },
                    { label: 'Pacientes', value: 'Datos administrativos', icon: Users },
                    { label: 'Servicios', value: 'Catálogo del centro', icon: ClipboardList },
                    { label: 'Actividad', value: 'Seguimiento del centro', icon: Activity },
                  ].map((item) => (
                    <div key={item.label} className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
                      <div className="mb-5 flex h-9 w-9 items-center justify-center rounded-xl bg-white text-teal-700 shadow-sm ring-1 ring-slate-200/70"><item.icon className="h-4 w-4" /></div>
                      <p className="text-sm font-semibold text-slate-900">{item.label}</p>
                      <p className="mt-1 text-xs text-slate-500">{item.value}</p>
                    </div>
                  ))}
                </div>
                <p className="mt-4 text-center text-[11px] text-slate-400">Ejemplo ilustrativo · No representa datos reales de una clínica</p>
              </div>
            </div>
          </div>
        </section>
        {!isWebService && RECEPTION_GUIDES[specialty] && (
          <section className="border-y border-slate-200 bg-slate-50 py-14">
            <div className="mx-auto max-w-7xl px-6 lg:px-8">
              <p className="text-xs font-semibold uppercase tracking-[.16em] text-teal-700">Guía de inicio</p>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">{RECEPTION_GUIDES[specialty].title}</h2>
              <ol className="mt-6 grid gap-4 md:grid-cols-3">
                {RECEPTION_GUIDES[specialty].steps.map((step, index) => (
                  <li key={step} className="rounded-2xl border border-slate-200 bg-white p-5 text-sm leading-relaxed text-slate-700">
                    <span className="mb-3 block font-semibold text-teal-700">Paso {index + 1}</span>{step}
                  </li>
                ))}
              </ol>
              <p className="mt-4 text-xs text-slate-500">Guía administrativa. Nexora no almacena historias clínicas ni diagnósticos.</p>
            </div>
          </section>
        )}
        <section className="py-20 lg:py-24">
          <div className="mx-auto max-w-7xl px-6 lg:px-8">
            <div className="mb-12 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[.16em] text-teal-700">Qué puedes organizar</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">Un flujo de trabajo más claro</h2>
              <p className="mt-4 leading-relaxed text-slate-600">Empieza por las tareas administrativas y valida cada proceso con tu equipo antes de usarlo en el día a día.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {features.map((feature) => (
                <article key={feature.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg hover:shadow-slate-900/5">
                  <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700"><feature.icon className="h-5 w-5" /></div>
                  <h3 className="text-base font-semibold text-slate-900">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{feature.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section className="bg-slate-950 py-16 text-white">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-6 md:flex-row md:items-center lg:px-8">
            <div><h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">¿Lo revisamos con tu clínica?</h2><p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">Cuéntanos cómo trabajáis y te mostraremos qué partes de Nexora encajan con vuestro proceso.</p></div>
            <button onClick={() => openModal('demo', { type: 'quote', specialty })} className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-6 text-sm font-semibold text-slate-950 transition hover:bg-teal-50">Solicitar demostración <ArrowRight className="h-4 w-4" /></button>
          </div>
        </section>
      </main>
    </div>
  );
}
