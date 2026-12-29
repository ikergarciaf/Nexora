import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/httpClient';

type Summary = { available: boolean; patientsCreated: number; appointmentsCreated: number; appointmentsCompleted: number };

export default function TrialProgress({ endsAt }: { endsAt: string | null }) {
  const [now, setNow] = useState(Date.now);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    let active = true;
    setError(false);
    api.get<Summary>('/api/dashboard/trial-summary').then(data => { if (active) setSummary(data); })
      .catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [revision]);
  const end = endsAt ? Date.parse(endsAt) : NaN;
  const days = Number.isFinite(end) ? Math.max(0, Math.ceil((end - now) / 86400000)) : null;
  return <section aria-label="Tu prueba de Nexora" className="mb-6 rounded-2xl border border-teal-200 bg-teal-50/60 p-5 dark:border-slate-700 dark:bg-slate-800">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-800 dark:text-teal-300">Periodo de prueba</p>
        <h2 className="mt-1 text-lg font-semibold text-slate-950 dark:text-white">
          {days === 0 ? 'Tu prueba ha finalizado' : days === null ? 'Prueba en curso' : `Te quedan ${days} día${days === 1 ? '' : 's'}`}
        </h2>
        {Number.isFinite(end) && <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Fin de prueba el {new Date(end).toLocaleDateString('es-ES')}.</p>}
      </div>
      <Link to="/suscripcion" className="rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800">Ver planes y contratar</Link>
    </div>
    <h3 className="mt-5 text-sm font-semibold text-slate-800 dark:text-slate-200">Actividad durante la prueba</h3>
    {error ? <p role="status" className="mt-2 text-sm text-slate-600 dark:text-slate-300">No se pudo cargar el resumen. <button onClick={() => setRevision(value => value + 1)} className="font-semibold underline">Reintentar</button></p>
      : summary?.available ? <dl className="mt-2 grid gap-2 sm:grid-cols-3">
          {[['Pacientes añadidos', summary.patientsCreated], ['Citas creadas', summary.appointmentsCreated], ['Citas completadas', summary.appointmentsCompleted]].map(([label, count]) =>
            <div key={label} className="rounded-lg bg-white p-3 dark:bg-slate-700"><dt className="text-xs text-slate-600 dark:text-slate-300">{label}</dt><dd className="mt-1 text-xl font-semibold text-slate-950 dark:text-white">{count}</dd></div>)}
        </dl> : <p role="status" className="mt-2 text-sm text-slate-600 dark:text-slate-300">{summary ? 'No hay un periodo de prueba disponible para el resumen.' : 'Cargando resumen…'}</p>}
  </section>;
}
