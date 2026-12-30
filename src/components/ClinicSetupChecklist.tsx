import { useEffect, useState } from 'react';
import { CheckCircle2, ChevronRight, Circle } from 'lucide-react';
import { api } from '../services/httpClient';

type StepState = 'done' | 'pending' | 'unknown';
type SetupStep = { label: string; destination: string; state: StepState };

export default function ClinicSetupChecklist({ clinicConfig, onNavigate }: {
  clinicConfig: Record<string, unknown>;
  onNavigate: (view: string, action?: 'new') => void;
}) {
  const [counts, setCounts] = useState<{ services: StepState; patients: StepState; appointments: StepState }>({
    services: 'unknown', patients: 'unknown', appointments: 'unknown',
  });
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const state = (result: PromiseSettledResult<unknown>, hasItems: (value: unknown) => boolean): StepState =>
      result.status === 'fulfilled' && result.value != null ? (hasItems(result.value) ? 'done' : 'pending') : 'unknown';
    Promise.allSettled([
      api.get<unknown[]>('/api/treatments'),
      api.get<{ total: number }>('/api/patients?limit=1&page=1'),
      api.get<{ total: number }>('/api/appointments?limit=1&page=1'),
    ]).then(([services, patients, appointments]) => {
      if (!active) return;
      const hasTotal = (value: unknown) => Number((value as { total?: number }).total || 0) > 0;
      setCounts({
        services: state(services, value => Array.isArray(value) && value.length > 0),
        patients: state(patients, hasTotal),
        appointments: state(appointments, hasTotal),
      });
      setLoading(false);
    });
    return () => { active = false; };
  }, [revision]);

  const hasContact = [clinicConfig.contactEmail, clinicConfig.contactPhone]
    .some(value => typeof value === 'string' && value.trim().length > 0);
  const steps: SetupStep[] = [
    { label: 'Añadir contacto de la clínica', destination: 'configuracion', state: hasContact ? 'done' : 'pending' },
    { label: 'Crear un servicio', destination: 'tratamientos', state: counts.services },
    { label: 'Registrar un paciente administrativo', destination: 'pacientes', state: counts.patients },
    { label: 'Programar una cita', destination: 'agenda', state: counts.appointments },
  ];
  const complete = steps.filter(step => step.state === 'done').length;
  if (!loading && complete === steps.length) return null;

  return (
    <section aria-label="Puesta en marcha" className="mb-8 rounded-2xl border border-teal-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-950 dark:text-white">Primeros pasos</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Prepara la recepción con esta guía. Usa datos ficticios durante la prueba.</p>
        </div>
        <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">{complete} de {steps.length} completados</span>
      </div>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {steps.map(step => (
          <li key={step.destination}>
            <button type="button" onClick={() => onNavigate(step.destination, step.state === 'pending' && step.destination !== 'configuracion' ? 'new' : undefined)}
              className="flex min-h-11 w-full items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-left text-sm text-slate-700 hover:bg-teal-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-700">
              {step.state === 'done' ? <CheckCircle2 size={18} className="shrink-0 text-teal-700" /> : <Circle size={18} className="shrink-0 text-slate-400" />}
              <span className="flex-1">{step.label}<span className="sr-only"> {step.state === 'done' ? 'Completado' : step.state === 'unknown' ? 'Sin comprobar' : 'Pendiente'}</span></span>
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      {!loading && Object.values(counts).includes('unknown') && <p role="status" className="mt-3 text-sm text-amber-700">
        No se pudo comprobar parte del progreso. <button onClick={() => setRevision(value => value + 1)} className="font-semibold underline">Reintentar</button>
      </p>}
    </section>
  );
}
