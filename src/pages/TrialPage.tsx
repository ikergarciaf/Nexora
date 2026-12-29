import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { FrontendNavbar } from '../components/FrontendNavbar';
import DemoForm from '../components/forms/DemoForm';

export default function TrialPage() {
  const [state, setState] = useState<'loading' | 'available' | 'unavailable'>('loading');
  useEffect(() => {
    let active = true;
    fetch('/api/public/commercial-availability')
      .then(response => { if (!response.ok) throw new Error(); return response.json(); })
      .then(data => { if (active) setState(data.trial ? 'available' : 'unavailable'); })
      .catch(() => { if (active) setState('unavailable'); });
    return () => { active = false; };
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <FrontendNavbar />
      <main className="mx-auto grid max-w-5xl gap-10 px-5 pb-16 pt-28 md:grid-cols-2 md:items-start">
        <section>
          <p className="text-sm font-semibold text-teal-700">Nexora para clínicas</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight">Prueba Nexora durante 14 días</h1>
          <p className="mt-4 leading-relaxed text-slate-600">Crea el espacio de tu clínica y explora la agenda y la gestión administrativa. No se solicita tarjeta al registrarte.</p>
          <ul className="mt-6 space-y-3 text-sm text-slate-700">
            {['Agenda y pacientes administrativos', 'Equipo, salas y servicios', 'Elige un plan si decides continuar'].map(item => (
              <li key={item} className="flex items-center gap-2"><CheckCircle2 size={18} className="text-teal-700" />{item}</li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-slate-600">La prueba termina sin cargos automáticos. Utiliza datos ficticios durante la evaluación.</p>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          {state === 'loading' ? <p role="status" className="p-8">Consultando disponibilidad…</p>
            : state === 'available' ? <DemoForm initialData={{ type: 'trial' }} onSuccess={() => {}} />
            : <div className="p-8">
                <h2 className="text-xl font-semibold">El registro de prueba aún no está disponible</h2>
                <p className="mt-3 text-sm text-slate-600">El alta autónoma necesita que el servicio esté configurado. Puedes volver a consultar más adelante.</p>
                <Link to="/" className="mt-5 inline-block font-semibold text-teal-700 underline">Volver a Nexora</Link>
              </div>}
        </section>
      </main>
    </div>
  );
}
