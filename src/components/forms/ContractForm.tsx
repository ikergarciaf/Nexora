import { ArrowRight, CalendarDays, Users, ShieldCheck, MessageCircleOff, Check } from 'lucide-react';
import { useModal } from '../ModalContext';

const SPECIALTIES: Record<string, { name: string; subtitle: string }> = {
  dental: { name: 'Clínicas dentales', subtitle: 'Recepción y organización administrativa para centros dentales.' },
  fisioterapia: { name: 'Fisioterapia', subtitle: 'Agenda y coordinación de pacientes y profesionales.' },
  nutricion: { name: 'Nutrición', subtitle: 'Gestión de citas y datos administrativos de consulta.' },
  psicologos: { name: 'Psicología', subtitle: 'Organización de agenda y tareas administrativas.' },
  estetica: { name: 'Medicina estética', subtitle: 'Gestión operativa y solicitudes de cita.' },
  general: { name: 'Centros médicos', subtitle: 'Recepción y agenda para centros con varios profesionales.' },
};

const INCLUDED = [
  'Agenda y gestión de citas',
  'Datos administrativos y de contacto de pacientes',
  'Gestión básica de profesionales y permisos',
  'Configuración de servicios y zona horaria',
  'Panel de actividad del centro',
  'Solicitudes de demostración y puesta en marcha asistida',
];

interface ContractFormProps {
  initialData?: Record<string, string>;
}

export default function ContractForm({ initialData = {} }: ContractFormProps) {
  const { openModal } = useModal();
  const specialty = initialData.specialty || 'general';
  const details = SPECIALTIES[specialty] || SPECIALTIES.general;

  return (
    <div className="mx-auto max-w-3xl px-5 py-10">
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl">
        <div className="bg-slate-950 px-8 py-9 text-white">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-teal-200">
            <CalendarDays className="h-4 w-4" /> Nexora para clínicas
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">{details.name}</h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">{details.subtitle}</p>
          <p className="mt-5 text-xs text-slate-400">Planes de referencia desde 29€/mes. El alcance y el precio final se confirman en una propuesta.</p>
        </div>

        <div className="grid gap-8 p-8 md:grid-cols-[1.2fr_0.8fr]">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Qué incluye el MVP</h2>
            <ul className="mt-5 space-y-3">
              {INCLUDED.map(item => (
                <li key={item} className="flex items-start gap-3 text-sm text-slate-600">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-4">
            <div className="rounded-2xl bg-slate-50 p-5">
              <Users className="h-5 w-5 text-teal-700" />
              <h3 className="mt-3 text-sm font-semibold text-slate-900">Puesta en marcha acompañada</h3>
              <p className="mt-2 text-xs leading-5 text-slate-500">Revisamos el flujo de recepción, el número de usuarios y la configuración necesaria antes de activar la cuenta.</p>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
              <MessageCircleOff className="h-5 w-5 text-amber-700" />
              <h3 className="mt-3 text-sm font-semibold text-amber-900">Funciones aún no incluidas</h3>
              <p className="mt-2 text-xs leading-5 text-amber-800">WhatsApp real, IA generativa, historia clínica, diagnóstico y recomendaciones clínicas no forman parte del MVP comercial actual.</p>
            </div>
            <div className="flex items-start gap-2 text-xs leading-5 text-slate-500">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
              No introduzcas datos sanitarios reales hasta completar la revisión técnica, contractual y de privacidad.
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-100 bg-slate-50 px-8 py-6 sm:flex-row">
          <p className="text-xs text-slate-500">Sin contratación automática. Recibirás una propuesta adaptada a tu centro.</p>
          <button
            type="button"
            onClick={() => openModal('demo', { type: 'quote', specialty })}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-800"
          >
            Solicitar propuesta <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
