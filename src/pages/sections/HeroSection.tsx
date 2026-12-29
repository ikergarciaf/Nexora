import { ArrowDown, ArrowRight, CalendarDays, Check, Clock3, LayoutGrid, Users } from 'lucide-react';
import { NexoraLogo } from '../../components/NexoraLogo';
import { Link } from 'react-router-dom';
import { useCommercialAvailability } from '../../hooks/useCommercialAvailability';

type HeroSectionProps = {
  openModal: (type: 'demo' | 'contract' | 'forgot-password' | null, data?: Record<string, string>) => void;
};

const exampleAppointments = [
  { time: '09:00', name: 'Paciente de ejemplo 01', service: 'Primera visita', initials: 'P1' },
  { time: '10:30', name: 'Paciente de ejemplo 02', service: 'Revisión', initials: 'P2' },
  { time: '12:00', name: 'Paciente de ejemplo 03', service: 'Sesión', initials: 'P3' },
];

function AgendaPreview() {
  return (
    <figure className="relative min-w-0">
      <div className="absolute -inset-5 rounded-[2rem] bg-teal-300/25 blur-2xl" aria-hidden="true" />
      <div className="relative overflow-hidden rounded-[1.5rem] border border-white bg-white shadow-[0_24px_70px_-24px_rgba(15,70,65,0.28)] ring-1 ring-teal-900/10">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3">
          <div className="flex gap-1.5" aria-hidden="true">
            {['bg-slate-300', 'bg-slate-300', 'bg-slate-300'].map((color, i) => <span key={i} className={`h-2 w-2 rounded-full ${color}`} />)}
          </div>
          <span className="text-xs font-medium text-slate-500">Vista de ejemplo</span>
        </div>
        <div className="p-5 sm:p-7">
          <div className="mb-6 flex items-center gap-2 text-sm font-semibold text-slate-800">
            <NexoraLogo size={24} /> Nexora
            <span className="ml-auto rounded-full bg-teal-50 px-2.5 py-1 text-[11px] text-teal-800">Panel de clínica</span>
          </div>
          <div className="flex gap-2 border-b border-slate-200 pb-4 text-xs font-medium" aria-hidden="true">
            <span className="flex items-center gap-1.5 rounded-lg bg-teal-50 px-3 py-2 text-teal-800"><CalendarDays size={15} /> Agenda</span>
            <span className="flex items-center gap-1.5 px-2 py-2 text-slate-500"><Users size={15} /> Pacientes</span>
            <span className="hidden items-center gap-1.5 px-2 py-2 text-slate-500 sm:flex"><LayoutGrid size={15} /> Servicios</span>
          </div>
          <div className="mt-5 flex items-center justify-between">
            <h2 className="text-lg font-semibold tracking-tight text-slate-900">Agenda del día</h2>
            <Clock3 size={18} className="text-teal-700" aria-hidden="true" />
          </div>
          <div className="mt-4 space-y-2">
            {exampleAppointments.map(row => (
              <div key={row.time} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
                <span className="text-xs font-semibold tabular-nums text-slate-500">{row.time}</span>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-50 text-xs font-semibold text-teal-800">{row.initials}</span>
                <span className="min-w-0 flex-1 text-sm font-medium text-slate-800">{row.name}</span>
                <span className="hidden rounded-full bg-slate-100 px-2 py-1 text-[11px] text-slate-600 sm:inline">{row.service}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <figcaption className="relative mt-3 text-center text-xs text-slate-500">Vista ilustrativa con datos ficticios</figcaption>
    </figure>
  );
}

export default function HeroSection({ openModal }: HeroSectionProps) {
  const availability = useCommercialAvailability();
  return (
    <section className="overflow-hidden bg-[radial-gradient(ellipse_at_85%_35%,#d9f4ed_0%,#f2faf7_35%,#ffffff_75%)] pb-16 pt-28 lg:pb-24 lg:pt-36">
      <div className="mx-auto grid max-w-[1440px] items-center gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_0.95fr] lg:gap-16 xl:px-16">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-white/80 px-3 py-1.5 text-xs font-semibold text-teal-800">
            <span className="h-2 w-2 rounded-full bg-teal-600" /> Gestión administrativa para clínicas
          </p>
          <h1 className="mt-6 text-[clamp(2.6rem,5vw,5rem)] font-semibold leading-[1.04] tracking-[-0.055em] text-slate-950">
            Una recepción más clara para <span className="text-teal-700">tu clínica.</span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Organiza citas, consulta los datos administrativos de pacientes y coordina los servicios de tu centro desde un mismo panel.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link to={availability?.trial ? '/prueba' : '/explorar'}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-teal-800 px-6 text-sm font-semibold text-white transition-colors hover:bg-teal-900">
              {availability?.trial ? 'Probar 14 días gratis' : 'Explorar demo interactiva'} <ArrowRight size={17} />
            </Link>
            <a href="#especialidades" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 text-sm font-semibold text-slate-700 hover:border-teal-700">
              Ver especialidades <ArrowDown size={16} />
            </a>
          </div>
          <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-slate-600">
            {['Agenda y citas', 'Pacientes', 'Equipo y servicios'].map(label => (
              <li key={label} className="flex items-center gap-1.5"><Check size={15} className="text-teal-700" />{label}</li>
            ))}
          </ul>
          {availability?.proposals && <button type="button" onClick={() => openModal('demo', { type: 'quote' })}
            className="mt-5 text-sm font-semibold text-teal-800 underline underline-offset-4">
            Solicitar una demostración guiada
          </button>}
          {availability?.trial && <Link to="/explorar" className="mt-5 inline-block text-sm font-semibold text-teal-800 underline underline-offset-4 sm:ml-5">Explorar demo interactiva</Link>}
        </div>
        <AgendaPreview />
      </div>
    </section>
  );
}
